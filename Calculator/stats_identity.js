// --- Unit Stat Derivation: unit identity and its ordered conversions ---
// Identity construction, the live unit-type projection, and the permanent ability grants
// deriveUnitStats (stats.js) resolves before the stat sequence runs.

// Unit identity has three independent layers. The selected version scopes source
// template/hero ids; the base fields are editable identity; race/fantastic are fresh live
// calculation fields. R8.2 supplies the base fields directly from the UI; ordered conversions
// belong to R8.3. Keeping construction here makes every caller, including Matrix and Node
// checks, enter derivation through the same model.
// The special-unit vocabulary has one home, here, and both scopes read it from this table: the
// identity boundary below validates against it, and the page builds the `Special unit` selector
// and its version scope from the same rows (`populateSpecialUnitOptions` and
// `specialUnitAllowed`, `ui_units.js`). It lives in `data-scope="core"` because the boundary that
// has to reject an undefined key runs without a DOM, and a second list beside that boundary would
// be a copy that drifts.
// `UM_UNDEAD`, the mutation-byte bit (`unitcalc.c`:126, `overland.c`:25 as
// `F250_OL_UM_UNDEAD`). Named here so this file states the bit once instead of three times;
// `cast_execution.js` and `stats.js` still spell it as a literal, and folding those in belongs
// to the pending mutation-carrier design decision (C04 successor row), not here. Do not add a
// second definition of this bit - route a new read or write through this one.
const DOS_UM_UNDEAD = 0x20;

const SPECIAL_UNIT_DEFS = [
  { key: 'golem', label: 'Golem', versions: ['com_', 'com2_'] },
  { key: 'chosen', label: 'Chosen / Avatar', versions: ['com2_'] },
  { key: 'zombies', label: 'Zombies', versions: ['com_6.08'] },
  { key: 'catapult', label: 'Catapult', versions: ['com_6.08'] },
  { key: 'nightGoblins', label: 'Night Goblins', versions: ['com2_warlord'] },
];

// Absent and `none` both state "no special unit"; anything else must name a defined key. A key
// this build does not define is out of range and halts (`SPEC.md`, *Out-of-range values stop the
// run*): every consumer is an equality test against one of the defined keys, so carrying an unknown
// one derives an ordinary unit and reports nothing — exactly the silent inertness the rule
// forbids. Whether a *defined* key is allowed in the selected version is the separate question of
// version scope, and still clamps (`specialUnitAllowed`, `ui_units.js`).
// --- The version-scoped unit-type id table (F267.3) ---
//
// The engine has no "special unit" token. It stores one integer per unit, `unittype`
// (`Typedec.pas:246`), and every exception is an ordinary compare against it:
// `if BaseUnits[i].unittype = inferred_UnitGolem` (`Units.RecalculateUnits.pas:768`),
// `if B.unittype = ChosenUnitID` (:1611, the id `MODDING.INI` supplies) and
// `BaseUnits[UnitCaster].unittype = inferred_DemonLordUnitType`
// (`Spells.CombatSummonUnit.pas:136`). The DOS side is the same shape with literal ids:
// `unitcalc.c` hardcodes `COM1_UT_CATAPULT` 0x25, `COM1_UT_GOLEM` 0x51 and `COM1_UT_ZOMBIES`
// 0xAE, and Warlord's scripts compare `GetStat(U,STypeID,1)` against 356
// (`UnitCalcPre.CAS!NOBLOODANDIRON!+6 "%AND (GetStat(U,STypeID,1)<>356)"`).
//
// So the id is what the calculator compares, and this table is the one place an id is named. Each
// row is a version *prefix*; a version takes every matching row, more specific rows last, so
// Warlord inherits base CoM2's ids and adds its own. An id absent for the selected version means
// that version has no such unit, and `unittypeIs` below is false for every record — which is how
// the table carries the version scope that used to sit in `specialUnitDef`'s `versions` list.
//
// Ids, and where each is read:
//  - Golem 81 — `inferred_UnitGolem = 81` (`Units.RecalculateUnits.pas:107`), tested at :768 in
//    the block `Caster.exe` $00599E31..$00599E8C that sets `EncResistElements`; CoM 1 does the same
//    on `COM1_UT_GOLEM` 0x51 (`unitcalc.c:183`, tested at com1:0x8EE40).
//  - Chosen 34 — `MODDING.INI:1134` `ChosenUnitID=34`, *compared against* `B.unittype` at
//    `Units.RecalculateUnits.pas:1611` (`if B.unittype = ChosenUnitID then`; what the block goes on
//    to write is `U.race` and `U.Fantastic`, never `B.unittype`). CoM 1 has a template 34 but no
//    Chosen block, so the row is modern-only (see `specialUnitForRoster` below).
//  - Zombies 174 — `COM1_UT_ZOMBIES` 0xAE (`unitcalc.c:184`), CoM 1's constructor patch at
//    com1:0x8EE28.
//  - Catapult 37 — `COM1_UT_CATAPULT` 0x25 (`unitcalc.c:181`) in CoM 1, and `SummonedUnit=37` on
//    Construct Catapult (`spells.ini` `[12]`) in base CoM2 — Warlord's `[12]` is Water Elemental,
//    `SummonedUnit=158`. `isConstructCatapultUnit` reads it for CoM 1 only; the modern Construct
//    Catapult identity is `modernCombatSummonRealm`'s. The `com2_` row still moves cast-execution
//    qualification (Warlord type 37 stays flat, `derivation_stages.js`), so it is not dead data.
//  - Night Goblins 356 — Warlord's Goblin Night Goblins (`Calculator/units_warlord.js`), named by
//    Eternal Night's Poor Vision exemption and by Night Vision.
const UNITTYPE_IDS = [
  { prefix: 'com_6.08', ids: { golem: 81, zombies: 174, catapult: 37 } },
  { prefix: 'com2_', ids: { golem: 81, chosen: 34, catapult: 37 } },
  { prefix: 'com2_warlord', ids: { nightGoblins: 356 } },
];

function modernCombatSummonRealm(version, unittype) {
  if (isBaseCoM2Version(version)) return { 37: 'Nature', 113: 'Life' }[unittype] || null;
  if (isWarlordVersion(version)) {
    return { 158: 'Nature', 211: 'Life' }[unittype] || null;
  }
  return null;
}

// Whether the boundary record arrives with the permanent Fantastic flag already set because the
// unit was combat-summoned. `CombatSummonUnit` writes `BaseUnits[Mx].Fantastic := True` at
// $005CBFF2 and only then calls `RecalculateUnits` ($005CC061), so the permanent record is
// already Fantastic by the time recalculation — and therefore `template` rank — exists. The write
// is unconditional: an inbound scan of $005CBFC6..$005CBFFA finds the span nested inside no
// branch, and the bytes `c684826718ac0101` match the R9-G1a-R2 state-write ledger row for the
// field at `+$0CF` exactly. There is no template-37/113 or Catapult exception path (F281).
//
// This is a *separate engine write* from `a:combatSummoned`, which models the calculated
// `if Units[i].combatsummoned then Units[i].Fantastic := True` at $00599FA8 inside the
// recalculation and keeps its own citation. Both exist, which is why no record answers "not
// Fantastic" for a combat summon. DOS is not in scope: CoM 1 makes its equivalent writes after
// `Load_Battle_Unit` returns, which `dos_stat_schedule.js` already executes at that boundary.
// PROVENANCE[combatSummonedPermanent]: UNVERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; gap=the $005CBFF2 anchor review is recorded in Reference docs/Caster binary/R9-G1a-R2.evidence.md, but @Spells@CombatSummonUnit has no reviewed anchor manifest entry of its own; pointer=Reference docs/Caster binary/Spells.CombatSummonUnit.pas
function combatSummonPermanentFantastic(input, version) {
  if (!isModernVersion(version)) return false;
  return !!(input.markedAbilities?.combatSummoned || input.innateAbilities?.combatSummoned);
}

// The ids the selected version has, as one map. Rows compose in declaration order, so a more
// specific prefix overrides a broader one rather than sitting beside it.
function unittypeIdsForVersion(version) {
  const out = {};
  for (const row of UNITTYPE_IDS) {
    if (!String(version || '').startsWith(row.prefix)) continue;
    Object.assign(out, row.ids);
  }
  return out;
}

// One unit-type id, or `null` where the selected version has no such unit. The key is validated
// against `SPECIAL_UNIT_DEFS` first, so a key this build does not define halts here exactly as it
// halts at the identity boundary rather than silently naming no id.
function unittypeIdFor(version, key, context) {
  specialUnitDef(key, context || `Unit-type id for ${version || 'an unstated version'}`);
  const id = unittypeIdsForVersion(version)[key];
  return id === undefined ? null : id;
}

// The compare itself: `u.unittype = <id>`, with the two absences kept apart. A record that names
// no template carries `unittype: null` (`stats.js`, the record literal), and a version that has no
// such unit yields no id — and `null === null` would make every custom unit every special unit at
// once, so the missing id is tested before the compare.
function unittypeIs(version, unittype, key, context) {
  const id = unittypeIdFor(version, key, context);
  return id !== null && unittype === id;
}

// F309.2: CoM 1's normal ceiling, `type < 0x97`, as a predicate a custom card can answer. This is
// the one home of that reduction; every CoM 1 site that used to spell it inline calls here.
//
// Shape (b): a custom card states no permanent type byte, because the byte's domain is the roster
// index space and its value *is* a roster row — stating one contradicts every stat the same card
// states independently. Each CoM 1 site therefore reads the fact the card already states, and for
// this kind of read that fact is `!fantastic`: of the 192 CoM 6.08 roster rows, every row below
// 0x97 is non-Fantastic and every row above it is Fantastic, and no row sits at 0x97 (Settlers is
// absent from the combat roster), so the two predicates agree on every unit the calculator can
// represent. Re-derivable from `Unit rosters/CoM 6.08 unit data.json`; `unitcalc.c`:188 documents
// the constant, and F236 is where the fallback first entered, at Heavenly Light's material gate.
//
// The record matters and is not a detail. The engine test is purely `type < 0x97` on the
// **permanent** record, so a unit whose *battle* record gained `UA_FANTASTIC` — Chaos Channels,
// `unitcalc.c`:404-480 — stays eligible. A fallback reading a calculated `fantastic` would refuse
// where the engine admits, which is why every caller passes the permanent record's flag.
//
// Fail loud on both arguments: only an *absent* byte reduces, a stated value that is not a byte is
// a boundary error, and an unestablished Fantastic flag cannot silently admit. `unitCastDomain`
// refuses a malformed stated byte before the cast path reaches this at all.
function com1NormalCeilingAdmits(type, fantastic, context) {
  if (type === null) {
    if (typeof fantastic !== 'boolean') {
      throw new Error(`${context}: the card states no permanent unit type byte, so the ceiling `
        + `reduces to the permanent Fantastic flag — which is ${describeStatedValue(fantastic)}, `
        + 'not a boolean.');
    }
    return !fantastic;
  }
  if (!Number.isInteger(type) || type < 0 || type > 255) {
    throw new Error(`${context}: admission record kind ${JSON.stringify(type)}; expected an `
      + 'established byte, or none on a custom card');
  }
  return type < 0x97;
}

// Which of the defined keys the selected version offers. This is the `Special unit` selector's
// question, not the id table's: base CoM2 has unit type 37 and no `catapult` option.
function specialUnitScopedToVersion(version, def) {
  return !!def && def.versions.some(prefix => String(version || '').startsWith(prefix));
}

function specialUnitDef(key, context) {
  if (!key || key === 'none') return null;
  const def = SPECIAL_UNIT_DEFS.find(item => item.key === key);
  if (!def) {
    throw new TypeError(
      `${context || 'Special unit'} names '${key}', which this build does not define `
      + `(offered: none, ${SPECIAL_UNIT_DEFS.map(item => item.key).join(', ')}). `
      + `Retiring a key obliges the build to state a migration for states that still carry it.`);
  }
  return def;
}

// An id a caller states, or the honest absence. Absent is legitimate — a custom unit has no
// roster template and a non-hero no hero type — but a *present* value that is not an integer is a
// broken caller, and it stops being harmless the moment `unittype` becomes the field every
// type exception compares against (F267.3): a malformed template id would become an absent one,
// and an absent one matches no id, so the exception would silently not apply. That is the shape
// `CLAUDE.md` *Architecture* forbids, so it halts naming the value.
//
// The value is rendered by `describeStatedValue`, not by `JSON.stringify`: that renders `NaN` and
// both infinities as the literal `null`, so the halt would name the one value it then tells the
// caller to supply, and it throws outright on a BigInt (GPT review of F267.3).
function describeStatedValue(value) {
  if (typeof value === 'number') return String(value);          // NaN, Infinity, -Infinity, 1.5
  if (typeof value === 'bigint') return `${value}n`;            // JSON.stringify throws on these
  if (typeof value === 'symbol' || typeof value === 'function') return String(value);
  try {
    const text = JSON.stringify(value);
    return text === undefined ? String(value) : text;
  } catch (err) {
    return Object.prototype.toString.call(value);
  }
}

function statedUnitId(value, field, context) {
  if (value === undefined || value === null || value === '') return null;
  if (!Number.isInteger(value)) {
    throw new TypeError(
      `${context || 'Unit identity'} states ${field} ${describeStatedValue(value)}, which is not `
      + 'an integer. A unit that names no such id states null or nothing at all.');
  }
  return value;
}

// Absent and `''` used to be the legitimate "no race" answer a non-Fantastic custom unit gave.
// They are not one any more (F308): racelessness is not a state either engine family has, so the
// `Base race / realm` select stopped offering `None / unaligned` and no card may state it. Absent
// takes `DEFAULT_BASE_RACE` — an unfilled field, which the card fills the way it fills every other
// one — while an explicit `''` halts, because a caller that spells the retired value out is saying
// something this build no longer means rather than leaving a field blank.
//
// F320 moved this down from `card_state.js` so that `createUnitIdentity` below can apply it too.
// The card is no longer the only layer that can state an identity — `createUnitIdentity` is the
// boundary every caller reaches, roster and custom alike — and two copies of the rule would be two
// places the answer could drift. `customCardIdentity` (`card_state.js`) still calls it: the card
// layer reads down into this one, which is the direction the dependency already ran.
function statedBaseRace(value, source) {
  if (value === undefined || value === null) return DEFAULT_BASE_RACE;
  if (typeof value !== 'string') {
    throw new TypeError(
      `${source || 'Base identity'} states base race ${JSON.stringify(value)}, which is not a `
      + `string. A unit states the name of a race or realm, or nothing at all.`);
  }
  if (value === '') {
    throw new TypeError(
      `${source || 'Base identity'} states base race '', the retired 'None / unaligned' value. `
      + `Racelessness is not an engine state; a unit with no race of its own states `
      + `'${DEFAULT_BASE_RACE}' or nothing at all.`);
  }
  return value;
}

// The **input shape**: what a caller states about a unit before anything is derived from it.
// `version` is a parameter of the construction and not a member of the result (F267.6). It was on
// the object only to scope `specialUnit` against the version's defs; F267.3 turned that into the
// version-scoped id lookup `baseUnittypeId` makes, and the resolution happens where the version is
// already in hand — at `deriveUnitStats`'s boundary, whose `input.version` is the only version the
// run has. A stated identity that travelled with a `version` of its own was a second place the
// answer could be given, and `initializeUnitIdentity` had to reconcile the two.
//
// What is left of `version` here is the error context, which is why the parameter stays: a halt
// naming a malformed id says which version's identity stated it.
function createUnitIdentity(values = {}) {
  const version = typeof values.version === 'string' && values.version ? values.version : null;
  const context = `Unit identity for ${version || 'an unstated version'}`;
  const integerOrNull = (value, field) => statedUnitId(value, field, context);
  return {
    templateId: integerOrNull(values.templateId, 'templateId'),
    heroTypeId: integerOrNull(values.heroTypeId, 'heroTypeId'),
    isHero: !!values.isHero,
    baseRace: statedBaseRace(values.baseRace, context),
    baseFantastic: !!values.baseFantastic,
    specialUnit: specialUnitDef(values.specialUnit, context) ? values.specialUnit : 'none',
  };
}

// The unit type this identity states, as the integer the engine keeps: the roster template id
// where there is one, and otherwise the id the stated special-unit key names in the selected
// version. That is the whole of what `specialUnit` still does inside the derivation — it is a way
// of stating a `unittype` for a unit with no roster template, and it resolves here, once, at the
// boundary (F267.3). `null` where neither names an id.
function baseUnittypeId(version, identity) {
  if (!identity) return null;
  if (identity.templateId !== null && identity.templateId !== undefined) return identity.templateId;
  return unittypeIdFor(version, identity.specialUnit,
    `Unit identity for ${version || 'an unstated version'}`);
}

// The roster template → special-unit map, and the only reader of that question: the page takes
// both the stored identity and the `Special unit` selector's preselection from here, so no second
// copy can disagree about which roster unit is an exception.
// A template earns a key only where the version's *engine* makes the exception — not merely where
// the version's roster holds that template. CoM 6.08 does have the Chosen at template 34
// (`Unit rosters/CoM 6.08 unit data.txt`, row 34, race Life), but its engine has no Chosen block:
// `Reference docs/DOS reconstructed/unitcalc.c` hardcodes only `COM1_UT_CATAPULT` 0x25,
// `COM1_UT_GOLEM` 0x51 and `COM1_UT_ZOMBIES` 0xAE. The conversion is CoM2's alone — a
// configured-global block at `Units.RecalculateUnits.pas` $0059F747..$0059F7D8 reading
// MODDING.INI `ChosenUnitID=34` — so `chosen` is `com2_` here and in `SPECIAL_UNIT_DEFS`.
//
// `nightGoblins` is Warlord template 356, Goblin Night Goblins, and it earns a key on the same
// test: Warlord's engine names the template. The naming site is Eternal Night's Poor Vision gate,
// `(GetStat(U,STypeID,1)<>356)` at `UnitCalcPre.CAS!NOBLOODANDIRON!+6 "%AND (GetStat(U,STypeID,1)<>356)"` — the second of that gate's four terms —
// so a Night Goblin unit keeps its Ranged strength where every other non-Death, non-Undead unit
// loses 2 (F189). `GetStat(U,S,1)` is the *base* unit — "If B=0, it checks the current stats and
// abilities, if B=1 it checks the base unit" (`Reference docs/Script source/CAS
// reference/Scripts.TXT:266`) — which is the permanent record this key already stands for: a
// conversion mutates only the live `race`/`fantastic` fields and never `specialUnit`, so no live
// conversion can defeat the exemption. The exception is Warlord's alone; base CoM2 has no such
// term, hence `com2_warlord` rather than `com2_` in `SPECIAL_UNIT_DEFS`.
//
// This is the first key whose engine site is a *negative term inside another effect's gate*
// rather than a block of its own. The table's stated test is unchanged — the engine, not the
// roster, makes the exception — but it is the reason the label names the unit and not an effect.
//
// Since F267.3 this is the *reverse* of `UNITTYPE_IDS` rather than a second copy of it: a
// template earns a key when the version's id table names that id and the version's selector
// offers that key. The second half is what keeps base CoM2's template 37 out: the id table
// carries `catapult: 37` there, while `SPECIAL_UNIT_DEFS` scopes the `catapult` *option* to CoM 1.
function specialUnitForRoster(version, unit) {
  const templateId = unit && unit.templateId;
  if (!Number.isInteger(templateId)) return 'none';
  const ids = unittypeIdsForVersion(version);
  for (const def of SPECIAL_UNIT_DEFS) {
    if (!specialUnitScopedToVersion(version, def)) continue;
    if (ids[def.key] === templateId) return def.key;
  }
  return 'none';
}

function createRosterUnitIdentity(version, unit) {
  return createUnitIdentity({
    version,
    templateId: unit && unit.templateId,
    heroTypeId: unit && unit.heroTypeId,
    isHero: !!(unit && unit.isHero),
    baseRace: unit && unit.baseRace,
    baseFantastic: !!(unit && unit.baseFantastic),
    specialUnit: specialUnitForRoster(version, unit),
  });
}

function createCustomUnitIdentity(version, values = {}) {
  return createUnitIdentity({
    version,
    // A custom unit can reproduce a special template through R8.2's future selector,
    // but it never acquires a source roster/template or hero-type id.
    templateId: null,
    heroTypeId: null,
    isHero: values.isHero,
    baseRace: values.baseRace,
    baseFantastic: values.baseFantastic,
    specialUnit: values.specialUnit,
  });
}

// The combat code still accepts its historical compact unitType token. Keep that token as a
// derived compatibility boundary rather than allowing it to remain the source of identity.
// A fantastic custom unit with no realm is the unaligned/Arcane case used by the old control.
// The same `|| 'arcane'` also absorbs Fantastic + a mundane base race. Q28 records that the
// native engines can produce this pair on a live record, but define no Arcane derivation for it;
// this token remains a compatibility boundary rather than a source-authored realm.
function legacyUnitTypeFor(race, fantastic, isHero) {
  if (!fantastic) return isHero ? 'hero' : 'normal';
  const realm = {
    Life: 'life', Death: 'death', Chaos: 'chaos', Nature: 'nature',
    Sorcery: 'sorcery', Arcane: 'arcane', 'No Heal': 'unaligned',
  }[race] || 'arcane';
  return 'fantastic_' + realm;
}

function legacyUnitTypeFromIdentity(identity) {
  if (!identity) return 'normal';
  return legacyUnitTypeFor(identity.baseRace, identity.baseFantastic, identity.isHero);
}

// The same token read off a **record** rather than off an identity object. `race`, `fantastic`
// and `ishero` are the engine's own member names (`Typedec.pas:203`, and the realm/Fantastic pair
// `Units.RecalculateUnits.pas` writes), so a caller holding `B` or `U` asks this one and nothing
// has to rebuild an identity object to be asked the other (F267.4). Read at `template` rank the
// answer is the permanent unit type, because that is what the record carries there.
//
// No missing-record fallback, deliberately: `legacyUnitTypeFromIdentity` above answers `'normal'`
// for a falsy argument because the page's control readers legitimately have no identity yet, and
// this one has no such caller — its whole contract is that a record has been constructed. A
// fallback here would answer a missing-record boundary error with a plausible token instead of
// halting, which is the shape `CLAUDE.md` *Architecture* forbids (GPT review of F267.4).
function legacyUnitTypeFromRecord(u) {
  if (!u || typeof u !== 'object') {
    throw new TypeError('legacyUnitTypeFromRecord: the unit record is '
      + `${describeStatedValue(u)}, not a record. This reads a constructed record's own `
      + '`race`/`fantastic`/`ishero` members; a caller holding an identity object rather than a '
      + 'record asks legacyUnitTypeFromIdentity.');
  }
  return legacyUnitTypeFor(u.race, u.fantastic, u.ishero);
}

function legacyBaseRace(input) {
  if (typeof input.race === 'string' && input.race) return input.race;
  const match = /^fantastic_(life|death|chaos|nature|sorcery|arcane)$/.exec(input.unitType || '');
  // F320: `undefined`, not `''`. Nothing here named a race, which is an *absent* field and takes
  // `DEFAULT_BASE_RACE`; returning `''` would hand `statedBaseRace` the retired value and halt a
  // legacy input that never spelled it out.
  return match ? match[1][0].toUpperCase() + match[1].slice(1) : undefined;
}

// **The identity half of the boundary record's seed** (F267.6). The engine has no identity object:
// `Typedec.pas` keeps one flat `UnitT`, and the five members below — `race`, `fantastic`
// (`Units.RecalculateUnits.pas`'s own conversion writes), `unittype` (:246), `herotype` (:247) and
// `ishero` (:203) — are ordinary fields of it. The constructors above stay as the declaration of
// what a *caller* states, because that is a real boundary with ~90 call sites; what they no longer
// produce is a live object the derivation keeps beside the record. Their result is folded into the
// record here and does not survive the call.
//
// `initializeUnitIdentity` stood here and returned the stated shape unchanged. Everything that
// read it now reads the record: the five members are seeded from this fragment, the eager scalars
// are reads of the record, and the four predicates that used to take an identity object
// (`isConstructCatapultUnit`, `identityConversionSteps`, `spiritLinkClearsPermanentFantastic`,
// `deriveMarionettePackage`) take the record or the permanent scalar it carries.
//
// The `unittype` resolution is the one place `version` is still needed, and it is applied here
// rather than carried on the object: `input.version` is the version the run has.
function unitIdentityRecordSeed(input) {
  const supplied = input.identity;
  const stated = supplied
    ? createUnitIdentity({ ...supplied, version: input.version })
    : createCustomUnitIdentity(input.version, {
        // Legacy callers can still provide unitType while the UI migrates to independent
        // identity controls. It is translated only at this boundary.
        isHero: input.unitType === 'hero',
        baseRace: legacyBaseRace(input),
        baseFantastic: String(input.unitType || '').startsWith('fantastic_'),
      });
  return {
    race: stated.baseRace,
    fantastic: stated.baseFantastic,
    unittype: baseUnittypeId(input.version, stated),
    herotype: stated.heroTypeId,
    ishero: stated.isHero,
  };
}

// The compact token off the **calculated** record — `u.race`/`u.fantastic` as the conversions
// have left them at the reading step, and `u.ishero`, which no step writes. It is a separate
// projection from `legacyUnitTypeFromRecord` above and the difference is deliberate: the
// permanent reading collapses every non-Fantastic unit to `normal`/`hero`, while this one keeps
// the `normal_<realm>` tag a conversion can produce on a non-Fantastic unit (Sanctify's
// `u.race = 'Life'`), which is the shape `realmOfUnitType`'s callers ask about.
//
// Same fail-loud contract as the permanent reader: a falsy argument is a boundary error here,
// not a unit with no identity yet, because the only caller holds the sequence record.
function legacyUnitTypeFromLiveRecord(u) {
  if (!u || typeof u !== 'object') {
    throw new TypeError('legacyUnitTypeFromLiveRecord: the unit record is '
      + `${describeStatedValue(u)}, not a record. This reads the running record's own `
      + '`race`/`fantastic`/`ishero` members at the position it is called from.');
  }
  if (u.ishero && !u.fantastic) return 'hero';
  const realm = {
    Life: 'life', Death: 'death', Chaos: 'chaos', Nature: 'nature',
    Sorcery: 'sorcery', Arcane: 'arcane', 'No Heal': 'unaligned',
  }[u.race];
  if (!u.fantastic) return realm ? 'normal_' + realm : 'normal';
  return 'fantastic_' + (realm || 'arcane');   // Fantastic + mundane race: compatibility Q28
}

// Whether this unit is CoM 1's combat-summoned Construct Catapult, which the
// `a:constructCatapult` conversion gates on and which `deriveUnitStats` reads separately for
// CoM 1's `template:constructCatapult:weapon` patch. One predicate, so the conversion and the
// patch cannot disagree. The modern builds' Catapult identity is `a:combatSummoned:realm`'s.
//
// The type half is one compare against `unittype` (F267.3).
// Since F267.6 the unit half is the **record** — `u.unittype` and `u.ishero`, the two `UnitT`
// members the test reads — rather than an identity object plus a `meta` restating the same two
// values. Both are seeded at the boundary and no step writes either, so reading them off the
// record before the sequence runs is the same answer at every position.
function isConstructCatapultUnit(u, abilities, version) {
  return !!(!!(abilities && abilities.combatSummoned)
    && !(u && u.ishero)
    && isCoM1Version(version)
    && unittypeIs(version, u && u.unittype, 'catapult'));
}

// Spirit Link's cast (Warlord) writes the **permanent** record with selector 1 — `ABase`
// (`MASTER.CAS~"ABase=1"`): the flag, +2 Resistance, and, for a target that is Fantastic in its base
// unit data, `SMultiLabel := 14`, `AFantastic := 0` and `ALevel := 1`
// (`OLSpell.CAS!NOTAIRSUPPORT!+2..+11 "IF (SP<>SSpiritLink) THEN { GOTO" "}"`, the `SSpiritLink`
// block). The Air Support Doctrine grant makes the Fantastic and level pair on a newly created
// unit at two further sites (`COSpell.CAS` and `OLSpell.CAS`, both after the
// `IF (SP<>STAirSupportDoctrine)` branch entrance), and the Mystic
// Surge random-enchantment table makes the whole package at `R=43` (`SpellMysticSurge.CAS`); the
// calculator models one cast, so those are the same write reached another way.
//
// This is the pre-sequence spelling of `buffs:spiritLink:fantastic`, and since F263 it has one
// reader left: `buffs:spiritLink:level` (`stats_sequence.js`), the third write under the same
// `IF BASEFANTASTIC(TU)`, which ranks *behind* the Fantastic clear and so cannot re-read the
// record the clear has already falsified — the engine evaluates the block's gate once, and this
// is that latch. The cast's other write under the same gate, `SETSTAT(TU,SMultiLabel,1,14)`, used
// to travel as the `spiritLinkSentience` argument of `deriveOutlanderReformRecord` and is
// `buffs:spiritLink:sapiens` now, ranked *ahead* of the clear where the script writes it, so it
// reads the record at its own position like any other step (F245, F244.3h, F262, F263).
// The third parameter is the **permanent** Fantastic flag — `isFantasticBase`, the boundary
// record's own `fantastic` field at `template` rank — and not the running record's, which this
// step's own sibling falsifies (F267.6). Handing it the live record would be wrong for exactly the
// reason the latch exists.
function spiritLinkClearsPermanentFantastic(abilities, version, baseFantastic) {
  return isWarlordVersion(version)
    && !!(abilities && abilities.spiritLink)
    && !!baseFantastic;
}

// The identity conversions, as steps of the one derivation sequence. They write the record's
// `race` and `fantastic` fields at their own chain positions, exactly like every other step:
// there is no identity pre-pass and no fixed point, so a gate that reads the calculated identity
// reads whatever stands in the record where that gate runs (F163). The compact `unitType` token
// is projected from those two fields wherever it is needed, so no conversion reads or writes it
// and the permanent predicates stay separately available. The source identity and the editable
// base predicates remain intact; a conversion mutates only the two live fields.
//
// **This list is complete: every write of `race` or `fantastic` the derivation makes is here,
// and no step here writes anything else.** Completeness is what lets a reader name the record it
// wants by naming a position — the permanent record for a targeting gate, the record the run
// left for a combat-time classification — and know that no unlisted write can move it (F246).
// It is the reason five conversions still carry a `:race` qualifier where the
// engine block also writes a stat, and `SPEC.md`, *Deliberate deviations*, records it as such.
// Three of the five are separately gated anyway, so only two are a grouping the evidence would
// merge: `b:fieryFury:race` is the THEN arm of the one `IF (BASEFANTASTIC(U))` whose ELSE arm is
// `b:fieryFury`; the Chaos Channels breath block writes its realm whenever the mutation is
// present while the calculator's strength half additionally asks whether a channel slot is free;
// and the modern `c:noHealConversion` is the *separate* No Heal normalization block at $005A0420,
// gated on `U.CombatEnchantmentFlags[EncNoHeal]` rather than on `EncMysticSurge`, which Raise Dead
// reaches too; CoM 1's `c:mysticSurge:race` is that build's own Mystic Surge realm write.
// `c:chaosChannels:armor:race` ($0059F4A3, 0x8F6FE) and `c:blackChannels:race` (0x8F4A1) are
// the two the address map puts inside their stat block, and each is chain-adjacent to it.
// The unit is the **record** since F267.6, read once here rather than from an identity object
// beside it. Every field this list reads — `unittype`, `ishero`, `herotype` — is seeded at the
// boundary and written by no step, so the eager read is the same answer the record gives at any
// position. The `meta` object this took beside the identity is gone with it: it restated
// `isHero` and `unittype`, which are record members, and a display name no conversion reads.
// The aggregate Undead normalization's gate, shared by `c:undead` and its immunity half.
// C05.a.D / C05.a.M: the Animated disjunct is the carrier as well as the mark now. The mark alone
// could not survive an admitted cast that clears it, and it is still read because MoM holds no
// Animate Dead carrier to read instead (C05.b.D).
function undeadConversionGate(abilities, version) {
  return (unit, runCtx) => !!unit.EnchantmentFlags?.EncUndead
    || !!(Number(unit.mutations) & DOS_UM_UNDEAD)
    || hasAbil(abilities, 'undead') || hasAbil(abilities, 'animated')
    || unitEnchantmentPresent(unit, version, 'animated', runCtx.base);
}

// C01.M.c. The modern Undead normalization block's three immunity writes ($0059FBD0), on the
// calculated record where the engine makes them, so a cast-time admission reading calculated
// `illusionimmunity` sees an Undead target as the engine does. A separate factory from
// `identityConversionSteps`, whose steps write the live race and Fantastic pair alone; it shares
// `c:undead`'s gate. The published ability set also gets these bits from `applyUndeadImmunities`
// (`combat_effects.js`) at combat time, which still has to serve the flat-only Undead grants
// (Blood Lust, Vampirism, Revenant) that do not reach this gate.
function undeadImmunitySteps(abilities, version) {
  return [
    // PROVENANCE[undead:immunities]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:14:72983808652ef35682fa6526
    statStep({ id: 'undead:immunities', sourceId: 'undead', sourceLabel: 'Undead', phase: 'c',
      writes: ['illusionImmunity', 'deathImmunity', 'coldImmunity'],
      when: undeadConversionGate(abilities, version),
      apply: u => { u.illusionImmunity = true; u.deathImmunity = true; u.coldImmunity = true; } }),
  ];
}

function identityConversionSteps(u, abilities, version) {
  const sourceUnitType = u.unittype;
  // The **permanent** Fantastic flag, read here at build time for the same reason
  // `sourceUnitType` is: at this rank the record is the boundary record, so this is
  // `isFantasticBase` (`stats.js`) and not the running field this list's own steps write.
  // `training:raiseDead` is its only reader; see that step for why it wants the permanent one.
  const permanentFantastic = !!u.fantastic;
  const isCoM1 = isCoM1Version(version);
  const isModern = isModernVersion(version);
  const combatSummonedValue = !!(abilities && abilities.combatSummoned);
  const isConstructCatapult = isConstructCatapultUnit(u, abilities, version);
  const isCoM1SummonBranch = isCoM1 && combatSummonedValue && !isConstructCatapult;
  const modernSummonRealm = modernCombatSummonRealm(version, sourceUnitType);
  // Fiery Fury and Sanctify read the permanent record, not the running one: `BASEFANTASTIC(U)`
  // and `ISHERO(U)` are base-record predicates in UnitCalcPre.CAS. `BASEFANTASTIC(U)` is the base
  // unit data "before applying continuous effects such as buffs or curses"
  // (`Reference docs/Script source/CAS reference/Scripts.TXT:286`) — the record the permanent-record phases
  // leaves, so `buffs:destiny`'s `B.Fantastic := True` ($0059A390) is in it, and the unit's own
  // training-time flag is not the whole of it (F192).
  // Spirit Link's cast clears the same flag (`buffs:spiritLink:fantastic` below) and Destiny's
  // re-asserts it per pass, so the answer is the record those two `buffs` writes leave — which is
  // what `a:baseCopy` publishes as `ctx.base`, read at `b:fieryFury:race`'s own position rather
  // than restated as a constant here (F244.3h, F245).
  const isHero = !!u.ishero;
  // One predicate for Spirit Link's two conversions: both blocks gate on the same
  // `GetEnchantmentFlag(U,EncSpiritLink,1)`, and neither tests the unit's realm or Fantastic
  // state, so the pair is a set/clear of one flag rather than two separately conditioned writes.
  const spiritLinkActive = isWarlordVersion(version)
    && !!(abilities && abilities.spiritLink);
  const undeadConversionAt = undeadConversionGate(abilities, version);

  return [
    // Spirit Link's cast clears the **permanent** record's Fantastic flag —
    // `IF BASEFANTASTIC(TU) THEN { … SETSTAT(TU,AFantastic,1,0); … }`, selector 1 — so a
    // base-Fantastic target is not Fantastic in the record `a:baseCopy` publishes, and the
    // per-pass region-`b`/`d` pair below is what makes it Fantastic again inside each
    // recalculation. The gate is the block's own `BASEFANTASTIC(TU)`, read off the record at this
    // position: `spiritLinkClearsPermanentFantastic` restates it ahead of the sequence for the
    // gates that still need it there, and the two must agree. It stands ahead of `buffs:destiny`,
    // whose `B.Fantastic := True` is a write the recalculation re-makes on every pass, so a
    // Destiny unit is Fantastic again by the time the record is copied.
    // Its two siblings under the same `IF BASEFANTASTIC(TU)`. `SETSTAT(TU,ALevel,1,1)` is
    // `buffs:spiritLink:level` (`stats_sequence.js`), ranked behind this step and taking the
    // gate latched for that reason. `SETSTAT(TU,SMultiLabel,1,14)` is the **Sapiens** label and
    // is `buffs:spiritLink:sapiens` (`stats_sequence.js`), ranked *ahead* of this step because
    // the script writes it first, so it re-reads the same `BASEFANTASTIC(TU)` off the record
    // before this step falsifies it (F263). Its one modelled reader is the reform's `NOTSAPIENS`
    // entrance at
    // `UnitCalcPre.CAS!NOMAGITEKENGINE!+2..+4 "IF (BASEFANTASTIC(U)>0)" "THEN { GOTO"`, whose
    // test is `BASEFANTASTIC(U)>0 %AND (SMultiLabel<>14)` and which reads both terms off
    // `ctx.base`. It is **not** redundant
    // with this clear, which a first draft claimed: the label survives Destiny's per-pass
    // `B.Fantastic := True`, so a Spirit Link + Destiny unit is permanently Fantastic again and
    // still labelled 14, and the script's conjunction admits it (F245 review, finding 2).
    // `DisAbil.CAS`'s Bombs & Grenades line reads the same pair and is display text.
    // The citation is the `SSpiritLink` block itself, which carries this write and the
    // `IF BASEFANTASTIC(TU)` that gates it. The same pair is written at three further sites — the
    // two Air Support Doctrine grants (`COSpell.CAS` and `OLSpell.CAS`, each after
    // `IF (SP<>STAirSupportDoctrine)`) and the Mystic Surge table's `R=43` arm
    // (`SpellMysticSurge.CAS`) — all reaching the same field on the same record, so the block the
    // control names is the one cited.
    // PROVENANCE[spiritLink:fantastic]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:10:33b04c988e4846d5dfe6cfbd
    statStep({ id: 'spiritLink:fantastic', sourceId: 'spiritLink', sourceLabel: 'Spirit Link',
      phase: 'buffs', writes: ['fantastic'],
      when: u => spiritLinkActive && !!u.fantastic,
      apply: u => { u.fantastic = false; } }),
    // Destiny's identity write is a **permanent**-record write, which is why it is a `buffs` step
    // and not a region-`c` one beside the calculated package `c:destiny` carries. The block at
    // $0059A35E..$0059A633 runs `B.race := 19; B.Fantastic := True;
    // B.attackflags.supernatural := True; B.experience := 0; B.level := 1` and only then the six
    // `U.*` multipliers, so the realm and Fantastic survive into `BaseUnits` and every later
    // recalculation seeds its calculated record from them. The calculator derives the landed
    // steady state (`SPEC.md`, *Deliberate deviations*), so the permanent write stands before the
    // pipeline. That is what retires the separate `destinyActive` term the loadout and level
    // gates used to carry: the record the permanent-record phases leave is exactly what
    // `if B.Fantastic then U.level := 1` ($0059A118) and the weapon block's
    // `not B.Fantastic and not B.ishero` ($0059E2B8) read (F163). It is chained after the
    // `CreateUnit.CAS` `training`-phase steps, which state the record as the unit was built.
    // Both halves share `PROVENANCE[destiny]`, cited at `c:destiny` (`stats_sequence.js`): one
    // span, $0059A35E..$0059A633, carries the permanent writes and the calculated package alike.
    // `B.attackflags.supernatural := True` at $0059A3EB is the third permanent write of that same
    // block, and it is `buffs:destiny:supernatural` (`stats_sequence.js`) rather than a field of
    // this step: a conversion writes `race` and `fantastic` and nothing else, which is the
    // deviation *An identity conversion is its own step even where its
    // engine block also writes a stat* already records for Chaos Channels and Black Channels. The
    // two entries are chain-adjacent, so no number can depend on the split (F201).
    statStep({ id: 'destiny', sourceLabel: 'Destiny', phase: 'buffs',
      writes: ['race', 'fantastic'],
      when: () => destinyActiveForUnit(abilities, version),
      apply: u => { u.race = 'Life'; u.fantastic = true; } }),
    // No `template:zombies` step. CoM 1's Zombies are Fantastic because the unit-type table says so —
    // `COM1_UT_ZOMBIES_ABILITIES` is `UA_FANTASTIC | UA_CREATE_UNDEAD`, raw `0x0081` at file
    // `com1:0x2AED2`, which construction copies wholesale. That is template data, and
    // `units_com.js` already carries it as `baseFantastic` on templateId 174. A step re-asserting
    // it was a no-op for every roster unit, and for a custom unit it let the special-unit selector
    // override the Fantastic control the user had set. The roster owns the fact (F203).
    // CoM's caller writes calculated race/Fantastic after Load_Battle_Unit returns
    // (combat.c 0x75D56/0x75D65/0x75D6C). dos_stat_schedule.js executes these steps at
    // that initial caller boundary, retaining phase a as provenance. The constructor's
    // Catapult mutation assignment instead occurs after its saved mutation read;
    // it is a separate persistent destination there. Only the temporary flat fallback
    // retains the old single-pass placement until F279.5 removes that path.
    // PROVENANCE[combatSummoned]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:3:8b5b382b46651d5d1ddfb014
    statStep({ id: 'combatSummoned', phase: 'a', writes: ['fantastic'],
      when: () => isModern && combatSummonedValue,
      apply: u => { u.fantastic = true; } }),
    // CombatSummonUnit stores the spell realm on BaseUnits before the recalculation. The
    // calculated identity mirrors that source write for the landed record; arbitrary custom
    // types retain their stated realm because no spell source id was supplied.
    // PROVENANCE[combatSummoned:realm]: UNVERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; gap=no reviewed anchor manifest entry, and the RealmtoRace table span exceeds the 40-line anchor limit; pointer=Reference docs/Caster binary/Spells.CombatSummonUnit.pas
    statStep({ id: 'combatSummoned:realm', phase: 'a', writes: ['race', 'fantastic'],
      when: () => isModern && combatSummonedValue && !!modernSummonRealm,
      apply: u => { u.race = modernSummonRealm; u.fantastic = true; } }),
    // PROVENANCE[chosen]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:7:c9d9c1b29c14707318605a05 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/MODDING.INI@span:1:f9fdc8e8e8cb9c94edf0f936 | TABLE=Reference docs/Script source/Warlord 1.5.12.9/MODDING.INI@span:1:f9fdc8e8e8cb9c94edf0f936
    statStep({ id: 'chosen', phase: 'a', writes: ['race', 'fantastic'],
      // `B.unittype = ChosenUnitID` (`Units.RecalculateUnits.pas:1611`) is the write this block
      // tests, so the gate is the record's own id compare (F267.3).
      when: u => isModern && unittypeIs(version, u.unittype, 'chosen'),
      apply: u => { u.race = 'Life'; u.fantastic = true; } }),
    // CoM 1's Catapult arm of the combat-summon race test (com1:0x75D65). The modern Construct
    // Catapult and Call to Arms Paladins identities are `combatSummoned:realm`'s, the one modern
    // writer of a combat summon's realm (G06.S).
    // PROVENANCE[constructCatapult]: VERIFIED versions=com_6.08; sources=Reference docs/DOS reconstructed/combat.c@span:33:d95c9aa843da2010e42b8f16
    statStep({ id: 'constructCatapult', phase: 'a', writes: ['race', 'fantastic'],
      when: () => isConstructCatapult,
      apply: u => { u.race = 'Nature'; u.fantastic = true; } }),
    // CoM 1's other combat-summon arm. `bu->race = RACE_LIFE` for Paladins (com1:0x75D56) and
    // `RACE_NATURE` for Centaurs and Catapults (com1:0x75D65), then the unconditional
    // `bu->Abilities |= UA_FANTASTIC` at com1:0x75D6C. The Catapult half of that race test is the
    // step above, which is why this one takes the branch the Construct Catapult predicate leaves.
    // PROVENANCE[summonBranch]: VERIFIED versions=com_6.08; sources=Reference docs/DOS reconstructed/combat.c@span:33:d95c9aa843da2010e42b8f16
    statStep({ id: 'summonBranch', phase: 'a', writes: ['race', 'fantastic'],
      when: () => isCoM1SummonBranch,
      apply: u => {
        if (sourceUnitType === 113) u.race = 'Life';
        if (sourceUnitType === 54) u.race = 'Nature';
        u.fantastic = true;
      } }),
    // The Chaos Channels breath block writes the realm beside the fire-breath assignment in
    // every engine, but not in the same region. `Caster.exe` makes it at $00599EE8, ahead of
    // the UnitCalcPre hook, so the modern builds keep phase `a`; the DOS builds make it inside
    // `BU_Apply_Specials` at 131:0x8F720 / com1:0x8F474, one block past the demon-wings write
    // the chains already place in region `c`, so their half is `c` at that address (F103).
    // Both MoM builds set the realm alone — a race at or above the first fantastic value is
    // fantastic there whether or not `UA_FANTASTIC` is set (`unitcalc.c`, the
    // `bu->race >= RACE_FIRST_FANTASTIC` test) — so writing both fields here matches all five.
    // PROVENANCE[chaosChannels:fireBreath:race]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:6:b9b73d98478711f2be56c0a9 | Reference docs/DOS reconstructed/unitcalc.c@span:7:8ee2be8fe3596d5bdc7acc0a | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:6:c39e26f9ccd713b815403313
    ...['a', 'c'].map(phase => statStep({
      id: 'chaosChannels:fireBreath:race', sourceId: 'chaosChannels:fireBreath',
      sourceLabel: 'Chaos Channels', phase, writes: ['race', 'fantastic'],
      // C04.M: the modern block's own test is `Units[i].EnchantmentFlags[EncCCBreath]`, the
      // merged aggregate, which the carrier `buffs:ccFireBreath:cast` (flat) or the admitted
      // [93] request (native) fills. The DOS half still reads the mark (C04.D owns it).
      when: u => (isModern ? !!u.EnchantmentFlags.EncCCBreath
        : !!abilVal(abilities, 'ccFireBreath', false)),
      apply: u => { u.race = 'Chaos'; u.fantastic = true; } })),
    // Spirit Link's first write, and the head of region `b`: `SETSTAT(U,AFantastic,0,1)` at
    // `UnitCalcPre.CAS!NOSPIRITLINK!-11 "SETSTAT(U,AFantastic,0,1);"`, record selector `0` — the calculated record — with no test of the
    // unit's own Fantastic state above it. The region-`d` `spiritLink` step below clears the same
    // field, so the two are a fixed point only at the end of the derivation; every read between
    // them takes a Fantastic unit. Both share `PROVENANCE[spiritLink]`, cited at that step.
    statStep({ id: 'spiritLink', phase: 'b', writes: ['fantastic'],
      when: () => spiritLinkActive,
      apply: u => { u.fantastic = true; } }),
    // PROVENANCE[marionetteChanneler]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:18:7fc6696ac3aab07e8d549913
    statStep({ id: 'marionetteChanneler', phase: 'b', writes: ['fantastic'],
      when: () => version === MARIONETTE_VERSION
        && u.herotype === MARIONETTE_HERO_TYPE_ID
        && !!(abilities && abilities.channeler),
      apply: u => { u.fantastic = true; } }),
    // The THEN arm of Fiery Fury's one `IF (BASEFANTASTIC(U))`; `b:fieryFury` is its ELSE arm.
    // PROVENANCE[fieryFury:race]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:17:e0211f9ae323b4ad5ba16aa7
    statStep({ id: 'fieryFury:race', sourceId: 'fieryFury', sourceLabel: 'Fiery Fury',
      phase: 'b', writes: ['race', 'fantastic'],
      // C08.M: a record read, for the reason `ffRegularBonusAt` (`stats.js`) states — this is the
      // THEN arm of the same `GETENCHANTMENTFLAG(U,EncFieryFury,0)` test its ELSE arm asks.
      when: (u, ctx) => !!u.EnchantmentFlags.EncFieryFury && !!ctx.base.fantastic,
      apply: u => { u.race = 'Chaos'; u.fantastic = true; } }),
    // The early script is behind INCOMBAT; its Life and clergy-Fantastic writes are
    // independent. Both execution modes read the positioned calculated aggregate carrier.
    // PROVENANCE[sanctify]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:9:e23e1931b3ccaf4ea86bae2e
    statStep({ id: 'sanctify', sourceLabel: 'Sanctify', phase: 'b', writes: ['race'],
      when: u => !!u.incombat && !!u.EnchantmentFlags.EncSanctify,
      apply: u => { u.race = 'Life'; } }),
    // PROVENANCE[sanctify:fantastic]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:9:e23e1931b3ccaf4ea86bae2e
    statStep({ id: 'sanctify:fantastic', sourceId: 'sanctify', sourceLabel: 'Sanctify',
      phase: 'b', writes: ['fantastic'],
      when: (u, ctx) => !!u.incombat && !!u.EnchantmentFlags.EncSanctify
        && !!ctx.base.clergy && !u.ishero,
      apply: u => { u.fantastic = true; } }),
    // UnitCalc's late correction precedes its INCOMBAT guard. Compiled conversion may
    // overwrite the earlier Life race, so this is a separate write in both contexts.
    // PROVENANCE[sanctify:lateRace]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS@span:14:90644dfc7df6d99cd8c8157a
    statStep({ id: 'sanctify:lateRace', sourceId: 'sanctify', sourceLabel: 'Sanctify',
      phase: 'd', writes: ['race'],
      when: u => !!u.EnchantmentFlags.EncSanctify && u.race !== 'Life',
      apply: u => { u.race = 'Life'; } }),
    // PROVENANCE[chaosChannels:flight]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:5:2ae7951f1bbf4272fb3fb151 | Reference docs/DOS reconstructed/unitcalc.c@span:6:e09942f2ee9f377d85168241 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:11:81ed5af7fe4aa5e7b8bcf958
    statStep({ id: 'chaosChannels:flight',
      sourceLabel: 'Chaos Channels', phase: 'c', writes: ['race', 'fantastic'],
      // C04.M: modern reads `U.EnchantmentFlags[EncCCFlight]` ($0059F330), as the breath block.
      when: u => (isModern ? !!u.EnchantmentFlags.EncCCFlight
        : !!abilVal(abilities, 'ccFlight', false)),
      apply: u => { u.race = 'Chaos'; u.fantastic = true; } }),
    // PROVENANCE[chaosChannels:armor:race]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:7:bd2b6b86ac7fbcc85505a039 | Reference docs/DOS reconstructed/unitcalc.c@span:6:2202b972a2c87abe05bad467 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:8:490bf1c3cfe8b5827cde324a
    statStep({ id: 'chaosChannels:armor:race', sourceId: 'chaosChannels:armor',
      sourceLabel: 'Chaos Channels', phase: 'c', writes: ['race', 'fantastic'],
      // C04.M: modern reads `U.EnchantmentFlags[EncCCArmor]` ($0059F4A3), as the breath block.
      when: u => (isModern ? !!u.EnchantmentFlags.EncCCArmor
        : !!abilVal(abilities, 'ccDefense', false)),
      apply: u => { u.race = 'Chaos'; u.fantastic = true; } }),
    // Warlord is out of scope rather than gated: `UnitCalc.CAS` recasts the spell as Frenzy and
    // sets `EncBloodLust` only afterwards, so the compiled region-`c` block never sees the flag.
    // PROVENANCE[bloodLust]: VERIFIED versions=com_6.08,com2_1.05.11; sources=Reference docs/DOS reconstructed/unitcalc.c@span:7:43a34010d4b8c511782d0586 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:13:ef98ab4f1bd2277cbd5fb59a | Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS@span:10:22628deef93aef7a52582f1a
    statStep({ id: 'bloodLust', sourceLabel: 'Blood Lust', phase: 'c',
      writes: ['race', 'fantastic'],
      when: () => hasAbil(abilities, 'bloodLust'),
      apply: u => { u.race = 'Death'; u.fantastic = true; } }),
    // PROVENANCE[blackChannels:race]: VERIFIED versions=mom_1.31,mom_cp_1.60.00; sources=Reference docs/DOS reconstructed/unitcalc.c@span:19:4a92e2a9611b35504558f854
    statStep({ id: 'blackChannels:race', sourceId: 'blackChannels',
      sourceLabel: 'Black Channels', phase: 'c', writes: ['race', 'fantastic'],
      when: () => hasAbil(abilities, 'blackChannels'),
      apply: u => { u.race = 'Death'; u.fantastic = true; } }),
    // One conversion for both controls: CoM 1's Animated block writes the Death realm itself,
    // and `Caster.exe`'s Animated block sets `EncUndead` for the aggregate normalization that
    // follows it. `c:animated` carries the same block's stat half.
    // PROVENANCE[undead]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:5:e9bb34d05b36853748045d37 | Reference docs/DOS reconstructed/unitcalc.c@span:8:204c1ca5e5884733de92e687 | Reference docs/DOS reconstructed/unitcalc.c@span:19:6f6aeaf7cbc23a280cd7996e | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:17:b7e9d476a7f9ec33bbaca56c | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:10:53a2c4bd769924b58f286c8d
    statStep({ id: 'undead', sourceLabel: 'Undead', phase: 'c', writes: ['race', 'fantastic'],
      when: undeadConversionAt,
      apply: u => { u.race = 'Death'; u.fantastic = true; } }),
    // The No Heal normalization block, $005A0420..$005A04A9 — `if U.CombatEnchantmentFlags`
    // `[EncNoHeal] then U.race := 21; U.Fantastic := True`, immediately after the Mystic Surge
    // block that derives the flag. A separate block with a separate gate, so a separate step.
    // CoM 1 alone. Its block is gated on the Mystic Surge enchantment itself — `if (ench &
    // UE_MYSTIC_SURGE) { bu->race = rt_Fantastic_No_Realm; }` at com1:0x8F79E — not on a No Heal
    // flag, so it is a Mystic Surge write and not the shared conversion the modern builds have.
    // PROVENANCE[mysticSurge:race]: VERIFIED versions=com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:8:185c85844cf35c344b38d022
    statStep({ id: 'mysticSurge:race', sourceId: 'mysticSurge', sourceLabel: 'Mystic Surge',
      phase: 'c', writes: ['race', 'fantastic'],
      // C10.d.D: CoM 1 reads the live three-layer enchantment aggregate at this position. The
      // step is CoM 1's alone (`steps.js`); the modern builds reach the conversion through
      // `c:noHealConversion` instead.
      when: (u, runCtx) => unitEnchantmentPresent(u, version, 'mysticSurge', runCtx.base),
      apply: u => { u.race = 'No Heal'; u.fantastic = true; } }),
    // The modern builds' shared No Heal conversion, `$005A0420..$005A04A9`: `if
    // U.CombatEnchantmentFlags[EncNoHeal] then U.race := 21; U.Fantastic := True`. One block with
    // two flag sources, so one step with a disjunctive gate rather than a step per source.
    //
    // C05.b.M made the two arms asymmetric, and the asymmetry is what the two sources are:
    //
    // - **Raise Dead** writes the flag on the permanent record *before* the recalculation runs
    //   (`raiseDead:cast`, above), so by this position it stands in the aggregate and the arm is a
    //   record read. That is what the migration buys: an admitted cast that cleared the card's mark
    //   would still be seen here.
    // - **Mystic Surge** derives the flag inside this same recalculation, $005A016D, immediately
    //   above this block — so there is nothing for `a:modernEnchantmentMerge` to fold. Since
    //   C10.d.M that arm is the literal read of the calculated `u.CombatEnchantmentFlags[EncNoHeal]`
    //   that `c:mysticSurge` writes at its own rank. Base CoM2's script tail
    //   (`mysticSurge:script:noHeal`) also stores the flag on the permanent record, which the merge
    //   folds like Raise Dead's; both arms then agree.
    //
    // Reading the merged aggregate rather than `u.CombatEnchantmentFlags` directly is exact for
    // this flag: the cast's write is the only source outside the recalculation, so the two agree
    // wherever the difference could show. Warlord adds a third source — Frenzy's
    // `SETCOMBATENCHANTMENTFLAG(U,EncNoHeal,1,1)` at `UnitCalc.CAS!NOTFOCUSMAGIC!+8 "SETCOMBATENCHANTMENTFLAG(U,EncNoHeal,1,1);"`, inside the Blood Lust
    // block — which is C06's and is modelled by neither arm today.
    // PROVENANCE[noHealConversion]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:23:662a6a49c604798625ed7e49
    statStep({ id: 'noHealConversion', sourceLabel: 'No Heal', phase: 'c',
      writes: ['race', 'fantastic'],
      when: (u, runCtx) => !!u.CombatEnchantmentFlags?.EncNoHeal
        || unitEnchantmentPresent(u, version, 'raiseDead', runCtx.base),
      apply: u => { u.race = 'No Heal'; u.fantastic = true; } }),
    // CoM 1 alone: the resurrection writes `bu->race = rt_Fantastic_No_Realm` directly at
    // com1:0xAB2B8, with no flag and no recalculation block behind it. Its rank here is deduced —
    // the write is a combat-spell one, made at the unit's creation moment rather than by this
    // routine. Its `training` position is deduced because the resurrection site orders no other
    // creation-time identity write against it.
    //
    // **C05.c.D records that CoM 1's Raise Dead is not a cast request and needs no carrier.** The
    // whole routine is reconstructed — `CMB_Raise_Dead`, `combat.c`:5208-5372 — and it allocates
    // no enchantment bit: it *clears* `bu->enchantments` (com1:0xAB27A/0xAB280) and `u->enchantments`
    // (com1:0xAB324/0xAB32A) and then writes the race. So there is nothing for a `buffs` cast step
    // to write and nothing for a later block to read, which is why the origin table keeps the DOS
    // row a query input.
    //
    // **Its admission is located, and the one card-statable clause of it is this step's `when`.**
    // The candidate scan at com1:0xAB08F..0xAB0C6 (`combat.c`:5226-5243) skips a battle unit on
    // five tests, and only one of them is a property a card states:
    //
    // | Test | com1 | Card-statable |
    // |---|---|---|
    // | `bu->status <= BUS_UNKNOWN_3` | 0xAB08F | no — combat slot state |
    // | `bu->controller_idx != player_idx` | 0xAB09C | no — the calculator has no owner axis |
    // | `bu->race >= RACE_FIRST_FANTASTIC` | 0xAB0A3 | **yes** — the card's permanent Fantastic flag |
    // | `bu->status == BUS_GONE` / `== BUS_UNKNOWN_3` | 0xAB0AA / 0xAB0B1 | no — combat slot state |
    // | `u->wp == UNIT_WP_GONE` | 0xAB0C6 | no — persistent-roster state |
    //
    // `bu->race >= RACE_FIRST_FANTASTIC` is exactly the calculator's permanent Fantastic
    // predicate: a fantastic race is one whose id sorts at or above the first fantastic race, and
    // `baseFantastic` is the same fact on the card. So a permanently Fantastic CoM 1 unit could
    // never have been a `CMB_Raise_Dead` candidate, and this step refuses it rather than
    // publishing a record the routine cannot produce — the unit would otherwise lose its realm
    // (`fantastic_chaos` → `fantastic_unaligned`, `liveRace` → `No Heal`) and with it every
    // realm-gated consumer: Exorcise, Dispel Evil, the holy bonuses, Eternal Night.
    //
    // **This is a precondition on a creation-time write, not a cast admission.** The step keeps
    // the `training` rank F249 placed and owns; a `when` does not re-rank it, and nothing here
    // routes the write through the native executor. The permanent flag is the right read for the
    // same reason `spiritLinkClearsPermanentFantastic` takes one: the scan reads the unit as it
    // was built, and this list's own later steps (`c:noHealConversion`, `buffs:destiny`, the
    // Chaos Channels pair) falsify the running field.
    //
    // The other four clauses stay unmodelled, and that is a statement about the card rather than
    // about the evidence: the calculator has no combat-slot status, no owner axis and no
    // persistent roster, so none of them can be false for a card the page can produce.
    //
    // MoM is a separate matter again: no 131/160 writer or admission is located at all (census
    // `G-RD`, C05.d.D), and the two MoM builds reach `c:undead` instead of this step.
    // PROVENANCE[raiseDead]: VERIFIED versions=com_6.08; sources=Reference docs/DOS reconstructed/combat.c@span:38:1261faf60c16514c7ab3e276 | Reference docs/DOS reconstructed/combat.c@span:18:d39e4b22dd54b930ac009ce3
    statStep({ id: 'raiseDead', sourceLabel: 'Raise Dead', phase: 'training',
      writes: ['race', 'fantastic'],
      when: () => hasAbil(abilities, 'raiseDead') && !permanentFantastic,
      apply: u => { u.race = 'No Heal'; u.fantastic = true; } }),
    // Spirit Link's second write, clearing what `b:spiritLink` asserted.
    // PROVENANCE[spiritLink]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:5:344debdbb9d0f10a4e4b26a1 | Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS@span:1:15d81b9f3b72c934c9219502 | Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:10:33b04c988e4846d5dfe6cfbd
    statStep({ id: 'spiritLink', phase: 'd', writes: ['fantastic'],
      when: () => spiritLinkActive,
      apply: u => { u.fantastic = false; } }),
  ];
}

// F246 deleted `targetingIdentity` from here. It replayed the conversion list on a scratch
// record so that a read wanting the record the recalculation *leaves* could be answered ahead of
// the sequence. Every such read is now classified: a cast-time **targeting** gate reads the
// permanent record `a:baseCopy` publishes, and a **combat-time** classification reads the record
// the run itself left, resolved below the run in `deriveUnitStats`.

// The ability keys a grant hoist can write that some step then reads. Each is a field of
// `statRecord`, seeded from the effective ability set, so the step that reads it asks the record
// at its own position instead of taking the ability as a pre-sequence constant (F202). This is
// what a positioned grant needs: five of the keys below already carry one — `lucky`, `trueSight`,
// `fireImmunity`, `lightningResist` and `mechanical`, listed as such further down — and a reader
// that took any of them as a constant would answer from the wrong rank.
//
// Membership is "granted by a hoist **and** read by a step", not the whole grantable set: a key
// no step reads needs no field, and a read that is itself part of a hoist moves with that hoist.
//
const POSITIONED_GRANT_FIELDS = [
  'lucky',        // positioned Basilica and Pillar training grants,
                  // `b:marionette:books:lucky`, `b:divineProtection`  ->  `c:lucky`
  'armorclad',    // `training:armorclad`  ->  `training:magitekScience`'s Armorclad gate
  'powerEngine',  // `training:powerEngine`  ->  `training:energyCannon`,
                  // `d:energyCannonThreshold` and the post-chain Destruction write
  'mechanical',   // `buffs:rebuild` (non-hero only, F217.3)  ->  `training:artificer`,
                  // `d:mechanicalExpert`
  'rebuild',      // `buffs:rebuild:cast`, `b:marionette:strayedPackage`
                  //   ->  `buffs:rebuild` / `b:rebuild`
  // The strayed Marionette package's own read side. `UnitCalcPre.CAS` writes the permanent
  // `EncTransmuteEquipment` in the strayed block at `UnitCalcPre.CAS!STRAYEDMARIONETTE!+7 "SETENCHANTMENTFLAG(U,EncTransmuteEquipment,1,1);"` and the hero augmentation 298 lines
  // later opens on `GetEnchantmentFlag(U,EncTransmuteEquipment,1)` — the permanent flag, read at
  // its own rank — so `b:transmuteEquipment:heroAugment`'s gate is a record read and the two ranks
  // are what order it (F244.3f). `rebuild` above is the same shape one block further on. Since
  // F256.2 the flag also arrives from the cast's own control, at `buffs:transmuteEquipment:cast`,
  // so the augmentation is reachable by a hero that is no Marionette at all — which is what
  // retired the step's Marionette-flavoured id.
  // The block's own skip: `IF (GETOLENCHANTMENTFLAG(U,EncSpellLock,1)>0) THEN { GOTO
  // "NOLONGERSTRAYEDMARIONETTE" }` refuses the seven writes on a Wanderer that already carries
  // Spell Lock, and `b:marionette:spellLock` sets the overland source one rank later.
  // Native execution reads that source at this gate; its card-marked cast is
  // attempted after initial recalculation, so only a previously retained lock
  // can close the gate on the first pass.
  'spellLock',    // `b:marionette:spellLock`  ->  `b:marionette:strayedPackage`'s skip
  'trueSight',    // `buffs:trueSight:cast`/`b:eyeOfHeaven` -> `c:trueSight`, `d:trueSight`
  'fireImmunity',    // `b:insulation`, `b:marionette:books:fireImmunity`  ->  `c:innerPower`
  'lightningResist', // `b:insulation`, `b:marionette:books:lightningResist`  ->  `c:innerPower`
  'magicImmunity',   // template, Basilica training, the DOS `immunities:magicImmunity:marked`
                     //   and modern `c:magicImmunity:enchantment`  ->  the nine
                     //   `debuffs:*:cast` gates (modern: through the carrier, C01.M.c)
  'flying',       // `training:temporalDrive`  ->  `b:bombsGrenades`'s qualification gate
  'illusion',     // `b:marionette:ascension:illusion`  ->  the Illusion malus inside `b:trueLight`
  // The Sapiens label, `SMultiLabel = 14` (F263). The `NOTSAPIENS` gate's second term reads it —
  // `GETSTAT(U,SMultiLabel,1)`, selector 1, the permanent record — so the six region-`b` steps
  // `outlanderSapiensAt` gates read it off `ctx.base` beside the `BASEFANTASTIC(U)` term F262
  // positioned. The `sapiens` control seeds it and `buffs:spiritLink:sapiens` is the cast's write.
  'sapiens',      // the template seed and `buffs:spiritLink:sapiens`  ->  `outlanderSapiensAt`
  // F343. Favored Terrain's three terrain terms, `GETSTAT(U,AForester,0)`, `AMountaineer` and
  // `AWaterwalking` (`UnitCalc.CAS!NOTANGLINGROOT!`), read off the calculated record at
  // `d:favoredTerrain`: the template seed, `training:naturalSelection:wildGame:forester`, the
  // Marionette books and Inner Power in region `b`, and `c:landLinking:terrainAbilities`.
  'forester',
  'mountaineer',
  'waterWalking', // the template seed alone
];

// The ability keys a **positioned grant step** writes. Each is a record field seeded from the
// pre-grant ability set, written at the rank its own engine block has, and read back into the
// published ability set after the chain — the shape F199 gave the curse flags, one layer out
// (F200). `POSITIONED_GRANT_FIELDS` above is the read side of the same move: a key some step
// gates on. A key here is one no hoist writes any more, so the record is its only carrier and the
// post-chain read-back is what hands it to combat resolution.
//
// Keys appear in both lists when a positioned write also has a positioned reader:
// `fieryBlade` (`training:lavaSmelter:flameBlade` writes it; `c:flameBlade` and `c:metalFires`
// read it, and the weapon result field reads the finished record — F244.3c),
// `armorclad` and `powerEngine` (`training:armorclad` and `training:powerEngine` write them;
// `training:magitekScience` reads the first and `training:energyCannon` the second — and, since
// F244.3e, `training:temporalDrive` reads the second too — each at the
// position the script's own upgrade route reads its `GETENCHANTMENTFLAG` at — F244.3d),
// `flying` (`training:temporalDrive` writes it and `b:bombsGrenades`'s qualification gate reads it,
// which is the interaction that retired F209's last flag-versus-delta ruling — F244.3e),
// `lucky` (`b:divineProtection` writes it, `c:lucky` reads it, and combat resolution reads the
// finished value — `combat_phases.js`, MoM 1.31's enemy melee penalty), `trueSight`
// (`buffs:trueSight:cast`/`b:eyeOfHeaven` write it, `c:trueSight` and `d:trueSight` read it), `fireImmunity` and
// `lightningResist` (`b:insulation` writes them, `c:innerPower`'s eligibility test reads them),
// and `mechanical` (`buffs:rebuild` writes it — the hero-branch `b:rebuild` does not, because its
// script line writes the calculated record and every reader asks for the permanent one, F217.3 —
// while `training:artificer` and `d:mechanicalExpert` read it — and take opposite answers, because the writes are cast-time and
// the retort's read is training-time, F208).
const POSITIONED_GRANT_WRITES = [
  'magicImmunity',    // training:sanctaBasilica:paladinsMagicImmunity, `c:magicImmunity:enchantment`,
                      // `d:hierophany:immunities` (clear); the DOS cast shares the field
  'largeShield',      // `b:magitekEngine`, `d:rust` (clear), `d:fortification`
  'rebuild',          // `buffs:rebuild:cast` — the cast's own flag. On both lists for the
                      // reason the five below are: `buffs:rebuild` and `b:rebuild` read it at
                      // their own rank, and combat resolution reads the finished value
                      // (`applyRebuildEffects`, `combat_effects.js`), so the record has to be
                      // its carrier in both directions (F244.3b review, finding 3).
  'missileImmunity',  // `d:fortification`'s already-shielded arm, `d:hillfort`,
                      // `training:lavaSmelter:missileImmunity`
  // The other four Lava Smelter grants (F244.3c). The three carry the card's own mark two
  // different ways. `weaponImmunity` has one control, a `template` row and no marked row, so its
  // seed carries the mark and the training write adds the mineral pair's. `missileImmunity` is
  // the same shape: its seed carries the **innate** control and the training write adds the
  // pair's on top; Hillfort is a later calculated write (`d:hillfort`, T01) and Guardian Wind has
  // its own native carrier. Fiery Blade has no control of its own. The elemental
  // pair instead writes native enchantment arrays, shared with its independent casts.
  'weaponImmunity',   // `training:lavaSmelter:weaponImmunity`
  // The Outlander reform's three flag grants (F244.3d). `armorclad` and `powerEngine` have no
  // control of any kind, so their `training` step is the only source in any version;
  // `resistMagic` has an enchantment control in all five, whose mark arrives at
  // `buffs:resistMagic:cast`, and a Marionette book grant beside it. C01.M migrated the key's
  // **modern** half onto the native carrier, so this list is now the DOS route alone for it:
  // `buffs:resistMagic:cast` writes this scalar on the three DOS builds and
  // `CombatEnchantmentFlags.EncResistMagic` on the two modern ones, `training:magitekScience`
  // writes `EnchantmentFlags.EncResistMagic`, and `b:marionette:books:resistMagic` follows
  // `UNIT_ENCHANTMENT_FIELDS` and writes the carrier too. The key stays on the list because the
  // DOS scalar is still live and C01.D owns its cell.
  'armorclad',        // `training:armorclad`
  'powerEngine',      // `training:powerEngine`
  'resistMagic',      // `training:magitekScience`, `buffs:resistMagic:cast`
  // The Anti-Gravity Drive block's three permanent writes and the `!COMBATOVERRIDE!` Doom write
  // (F244.3e). `haste` and `illusionImmunity` have a control of their own whose mark reaches the
  // record its own way — Haste is a cast enchantment with no `template` row, so
  // `buffs:haste:cast` carries it, while Illusion Immunity is a template ability and its seed
  // does; `flying` is a Warlord-only template ability, and `energyWeaponry` has no control at all,
  // so the step is its one source.
  // **`haste` is no longer on this list**, and its removal is the one thing C10 did here that its
  // C01/C02 siblings could not do for theirs. C10.a.D moved the DOS half onto
  // `BATTLE_UNIT.Combat_Effects` and C10.a.M moved the modern half onto
  // `CombatEnchantmentFlags[EncHaste]`, and `training:temporalDrive` - the key's other writer, and
  // the reason `resistMagic` and `shatter` each left a dead scalar behind - was converted in the
  // same change to write `EnchantmentFlags[EncHaste]`, the permanent record its own script line
  // names. So no build writes the scalar for this key any more and nothing reads it back: keeping
  // the seed would be a second path kept alive for nothing, which the contract's
  // compatibility-only rule forbids.
  'flying',           // `training:temporalDrive`
  'energyWeaponry',   // `d:energyWeaponry`
  'deathImmunity',    // `b:divineProtection`
  'lucky',            // `b:divineProtection`
  'rage',             // `training:altarOfTheMoon`
  'poisonImmunity',   // `training:altarOfTheMoon`, `d:venom`
  'blackpowder',      // `training:militaryWorkshop`
  'armorPiercing',    // `training:militaryWorkshop`, `d:blazeOfGlory`
  'energyCannon',     // `training:energyCannon`
  'wallCrusher',      // `b:bombsGrenades`, `d:blazeOfGlory`
  'firstStrike',      // `d:zeal`, `d:blazeOfGlory` (clear)
  'negateFirstStrike', // `d:zeal` (C14.b)
  'mechanical',       // `buffs:rebuild` — `SETSTAT(TU,SCustomAttribute,1,1)`; the hero
                      // branch writes selector 0, which nothing reads (F217.3)
  'supernatural',     // `buffs:destiny:supernatural` — `B.attackflags.supernatural := True`
  'trueSight',        // `buffs:trueSight:cast` and `b:eyeOfHeaven`
  'undead',           // native EncUndead / UM_UNDEAD -> `c:undead`
  'illusionImmunity', // `c:trueSight`, `training:temporalDrive`
  'fireImmunity',     // `b:insulation`
  'lightningResist',  // `b:insulation`
  'coldImmunity',     // `b:insulation`
  // The strayed Marionette package's two flag writes and the Spell Lock write that follows it
  // (F244.3f). `transmuteEquipment` has a cast enchantment control in Warlord since F256.2 and no
  // `template` row, so `buffs:transmuteEquipment:cast` carries the card's mark the way
  // `buffs:haste:cast` and `buffs:spellLock:cast` carry theirs, and this region-`b` write adds
  // the strayed branch's on top; `charmed` is a template ability in all five and its seed carries the card's mark,
  // with this write adding the branch's on top; `spellLock` is a cast enchantment in all three
  // CoM-era engines, so its `buffs` origin covers them and this region-`b` write is Warlord's
  // alone. In native execution the baseline script write precedes the requested
  // cast; a retained overland lock can instead win the package gate. `rebuild` is on the list
  // above already — `buffs:rebuild:cast` writes it too.
  'charmed',            // `b:marionette:strayedPackage`
  'spellLock',          // `b:marionette:spellLock`
  // The owned Marionette branch's flag grants (F244.3g). Eleven keys join here; the fourteen the list
  // already carried — `largeShield`, `missileImmunity`, `weaponImmunity`, `resistMagic`,
  // `deathImmunity`, `lucky`, `poisonImmunity`, `armorPiercing`, `wallCrusher`, `firstStrike`,
  // `illusionImmunity`, `fireImmunity`, `lightningResist` and `coldImmunity` — take the branch's
  // write on top of whatever their own step or seed already put there.
  //
  // Three groups, by how the card's own mark reaches the record. `stoningImmunity`, `illusion`,
  // `invisibility`, `bloodSucker` and `createUndead` are template abilities, so their seed carries the mark and the
  // branch's write adds to it — `bloodSucker`'s control is Warlord's alone, which is the only
  // version this branch runs in anyway. `bless` has no `template` row: its only control is a cast
  // enchantment, so `buffs:bless:cast` carries the card's mark, the way `haste` and `spellLock` are
  // carried (`permanentCastFlagSteps`). `forester` and `mountaineer` are Warlord template
  // abilities since F343, so their seed carries the card's mark and the branch's write adds to
  // it, as do Wild game's, Inner Power's and Land Link's; Favored Terrain reads them (the read
  // list above). And `healer`, `counterImmunity`,
  // `healingAura` have no control of any kind in any version, so the branch's
  // step is their one source — each stands for a real engine write (`AHealer`,
  // `ACounterImmunity`, `AHealingAura`) that no modelled reader
  // consumes, so the record carries them and combat resolution reads past them.
  'forester',         // `b:marionette:books:forester`, `training:naturalSelection:wildGame:forester`,
                      // `c:landLinking:terrainAbilities`
  'mountaineer',      // `b:marionette:books:mountaineer`, `b:innerPower:mountaineer`,
                      // `c:landLinking:terrainAbilities`
  'stoningImmunity',  // `b:marionette:books:stoningImmunity`
  'healer',           // `b:marionette:books:healer`
  'counterImmunity',  // `b:marionette:ascension:counterImmunity`
  'illusion',         // `b:marionette:ascension:illusion` — also on the read list above
  'bless',            // `b:marionette:ascension:bless`, `buffs:bless:cast`
  'bloodSucker',      // `b:marionette:ascension:bloodSucker`
  'createUndead',     // Template flag plus Marionette and Vampirism calculated grants.
  'invisibility',     // `b:marionette:ascension:invisibility`
  'healingAura',      // `b:marionette:ascension:healingAura`
  // Spirit Link's first write inside `IF BASEFANTASTIC(TU)`, `SETSTAT(TU,SMultiLabel,1,14)`
  // (F263). The key is dual-source in neither direction — its one control is the Warlord
  // `ABILITY_DEFS` `sapiens`, so the seed carries the card's mark and this step adds the cast's
  // on top, the way `charmed` and `flying` take theirs.
  'sapiens',            // `buffs:spiritLink:sapiens`
];

// The same move for the three ability fields that carry a **value** rather than a flag. They are
// seeded verbatim instead of through `!!`, and read back on the same rule, so an absent key stays
// absent. `poison` is written by four positioned steps in a row — `training:altarOfTheMoon`'s two
// `STypeID` branches assign it, then `training:militaryWorkshop`, `training:motherFungus` and `d:venom`
// each make the script's `<>100` increment — and the chain is what orders them; the merge that
// used to do this restated their precedence by hand and lost one increment (F201). `lifeSteal` is
// written by `training:altarOfTheMoon`'s Witchdoctor branch and by `d:pneumaField`.
// `discipline` joined them in F244.3d. Its value is `'overland'` or `'combat'`, the calculator's
// distinction between where the spell was cast, which the engine's single `EncDiscipline` flag
// does not carry; `training:militaryDrilling` writes the overland one and `buffs:discipline:cast`
// overwrites it with whatever the card states, which is the precedence the retired
// `discipline === 'combat' ? 'combat' : 'overland'` merge stated by hand. `c:discipline` reads it
// off the record at its own position, and the finished record answers the Combat-Discipline First
// Strike cancellation.
// The strayed Marionette's four hero-ability grants joined them in F244.3f. Each is a
// `SETHEAB(W,48,HA…,<n>)` — a rank on the wizard's hero record rather than a flag — and the
// script states 2 for Sage, Mechanical Master, Ritual Master and Arcane Ward. None has a control
// or a `template` row in any version, so `b:marionette:strayedPackage` is their one source and an
// absent key stays absent everywhere else.
// The owned Marionette branch's four value grants joined them in F244.3g. `stoningTouch`,
// `exorcise` and `destruction` are numeric card abilities whose seed carries the card's own value
// and whose ascension write overwrites it — the script's `SETSTAT(U,AF…,0,<n>,1)` is an assignment,
// not an increment. `regeneration` is the one increment in the whole branch
// (`SETSTAT(U,SRegeneration,0,GETSTAT(U,SRegeneration,0)+2)`), and it has no control and no
// `template` row in any version, so `b:marionette:ascension:regeneration` is its one source. `poison` and
// `lifeSteal` were already here and take the branch's assignment like any other write at its rank.
const POSITIONED_GRANT_VALUE_WRITES = ['poison', 'lifeSteal', 'discipline',
  'sage', 'mechanicalMaster', 'ritualMaster', 'arcaneWard',
  'stoningTouch', 'exorcise', 'destruction', 'regeneration'];

// Lava Smelter (Warlord): five independent mineral-pair grants, each a permanent write the owning
// city makes and each its own `training` step (F244.3c). A unit receives them when the city builds
// it — `CreateUnit.CAS` 494-498, the five writes inside the `ISBUILT(C,BLavaSmelter)` block that
// runs between `!NOACADEMY!` and `!NOLAVASMELTER!` — and Upgrade & Retrain applies the same five
// later to any existing non-Fantastic unit (`OverlandEndTurn.CAS` 527-551, each behind a
// "does it already have it" skip). The two entrances are one modelled step at the creation
// position, for the reason `training:armorclad` is (`stats_manifests.js`).
//
// Until F244.3c the five were a pre-sequence hoist merged into the ability map, and the reason
// given for keeping the Fiery Blade half there was that `hasWarlordBlade` (`stats.js`) had no rank
// to read it at. It has one now: the two blade consumers that are steps read `fieryBlade` off the
// record at their own position, and the weapon *result* field reads the record the run leaves.
// That is what re-opens F202's ruling — see the F244.3c report.
//
// The grants write the record: elemental flags use its native EnchantmentFlags array,
// the other three use positioned fields. Final projections feed combat resolution. The Wall-of-Fire
// siege effect is not modelled here (it has its own global toggle).
//
// Each step id is the reviewed anchor's own name rather than the key's, so moving these five
// citations off the retired transform and onto the steps leaves their
// `provenance_verified_anchors.json` bindings untouched.
//
// `unitType` is the **permanent** unit type the caller resolved, which is the
// block's one gate outside the mineral tests: `OverlandEndTurn.CAS!NOMAGITEKSCI!+2 "IF (BASEFANTASTIC(U)>0) THEN { GOTO"`
// `IF (BASEFANTASTIC(U)>0) THEN { GOTO "NOOUTLANDERUPGRADE"; }` stands upstream of the retrain
// entrance, and the creation entrance is unreachable for a summoned Fantastic unit. A `training`
// step runs before `a:baseCopy`, so the gate takes the permanent type as a closure constant rather
// than off `ctx.base` — the rule `ORIGIN_PHASE` states (`stats_origins.js`). There is no race and
// no hero term in either block; the two `preset_vacuity_sweep` declarations on
// `lavaSmelterUpgradeRetrainNonDwarfWarlord` and `lavaSmelterUpgradeRetrainHeroWarlord` are what
// pin that.
//
// `marked` is the ability set the card states. The legacy `lavaSmelter` selector is still read so
// old presets and share payloads keep loading; new UI state uses the five independent booleans and
// can therefore carry every applicable pair at once.
// The version scope is `STEP_VERSION_SCOPES`' (`steps.js`), so these carry no version term.
function lavaSmelterGrantSteps(unitType, marked) {
  const fantasticBase = (unitType || '').startsWith('fantastic_');
  const legacy = marked.lavaSmelter || 'none';
  // The body every one of them has: the mineral pair's own control or the legacy selector's value
  // is the mark, the permanent Fantastic test is the block's shared gate, and the write is the
  // flag. Written once so a grant cannot be added without the gate that admits it. The test is the
  // retrain entrance's own `BASEFANTASTIC`, and it is the user's ruling for the `CreateUnit.CAS`
  // entrance, which has none: Fantastic units cannot be built in a city (CLAUDE.md, F341).
  const grant = (key, control, legacyValue, label) => ({
    sourceId: control, sourceLabel: label, writes: [key],
    when: () => !fantasticBase && (!!marked[control] || legacy === legacyValue),
    apply: u => { u[key] = true; } });
  return [
    // PROVENANCE[lavaSmelter:weaponImmunity]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS@span:20:6b832639e6e0656624d526f2 | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:19:60c5b098b00fb24b111ce36e | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:40:6041faab8107a7e9e3594201 | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:5:19b52f5f80442e39e3d39683
    statStep({ id: 'lavaSmelter:weaponImmunity', phase: 'training',
      ...grant('weaponImmunity', 'lavaSmelterWeaponImmunity', 'weaponImmunity', 'Lava Smelter: Weapon Imm.') }),
    // PROVENANCE[lavaSmelter:missileImmunity]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS@span:21:b4b1a5faba3c07399d273ecc | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:19:60c5b098b00fb24b111ce36e | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:40:6041faab8107a7e9e3594201 | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:11:d560f73eb0a27ed8c05f0521
    statStep({ id: 'lavaSmelter:missileImmunity', phase: 'training',
      ...grant('missileImmunity', 'lavaSmelterMissileImmunity', 'missileImmunity', 'Lava Smelter: Missile Imm.') }),
    // What the flag then *does* is not cited here: the Resistance and Defence bonuses are
    // `effectiveResistance:resistElements` and `effectiveDefense:resistElements`
    // (`combat_effects.js`), which own the `Combat.ResolutionHelpers.pas` and `MODDING.INI` spans
    // that prove them. This anchor cites the write alone (F244.3c review, finding 1).
    // PROVENANCE[lavaSmelter:resistElementsAlias]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS@span:23:d6475291cbd817aedb8be4d2 | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:19:60c5b098b00fb24b111ce36e | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:40:6041faab8107a7e9e3594201 | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:23:02ffaad30254a68cf55740f4
    statStep({ id: 'lavaSmelter:resistElementsAlias', phase: 'training',
      ...grant('resistElements', 'lavaSmelterResistElements', 'resistElem', 'Lava Smelter: Resist Elem.'),
      writes: ['EnchantmentFlags'], recordValues: true,
      apply: u => { u.EnchantmentFlags.EncResistElements = true; } }),
    // The Defence bonus is `effectiveDefense:elementalArmor`'s (`combat_effects.js`), which owns
    // the effect's spans; this anchor cites the write alone (F244.3c review, finding 1).
    // PROVENANCE[lavaSmelter:elementalProtection]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS@span:23:d6475291cbd817aedb8be4d2 | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:19:60c5b098b00fb24b111ce36e | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:40:6041faab8107a7e9e3594201 | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:23:02ffaad30254a68cf55740f4
    statStep({ id: 'lavaSmelter:elementalProtection', phase: 'training',
      ...grant('elementalArmor', 'lavaSmelterElementalArmor', 'elementalArmor', 'Lava Smelter: Elem. Armor'),
      writes: ['EnchantmentFlags'], recordValues: true,
      apply: u => { u.EnchantmentFlags.EncElementalArmor = true; } }),
    // PROVENANCE[lavaSmelter:flameBlade]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS@span:24:03c7f203c08a93035f9d5921 | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:19:60c5b098b00fb24b111ce36e | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:40:6041faab8107a7e9e3594201 | Reference docs/Script source/Warlord 1.5.12.9/OverlandEndTurn.CAS@span:29:9803f0d614b7957485b50536
    statStep({ id: 'lavaSmelter:flameBlade', phase: 'training',
      ...grant('fieryBlade', 'lavaSmelterFieryBlade', 'flameBlade', 'Lava Smelter: Fiery Blade'),
      writes: ['EnchantmentFlags'], recordValues: true,
      apply: u => { u.EnchantmentFlags.EncFlameBlade = true; } }),
  ];
}

// An immunity refuses the curses it blocks — at the curse's own cast, not by a later strip. The
// immunity is enforced where the spell lands, so an immune unit simply never acquires the flag,
// and nothing later removes one it does carry (`RecalculateUnits` has six flag clears, none a
// curse and none gated on an immunity). Each curse is therefore a `debuffs:<curse>` write whose
// own `when` reads the immunity fields off the record at its own position, and an immune unit
// never receives the flag rather than receiving it and having it stripped (the user's ruling of
// 2026-09-02; F244.3b retired `immunities:immunityCurseGating`, which was the stand-in).
// The calculator has no cast order, so it assumes the immunity is the pre-existing one — innate,
// cast overland, or cast earlier in combat — which is the common case and the only one a single
// ability set can represent. `SPEC.md`, *Deliberate deviations*, states the assumption; the
// record's `magicImmunity` and `illusionImmunity` are seeded by the template phase, so they stand
// before any `debuffs` write asks.
// Magic Immunity's half is the cited mechanism: both engine families make the target's
// resistance unreachable for any spell carrying a realm, so the roll cannot fail. Modern sets
// Result := 100 against a `Random(10) + 1` roll; DOS adds 30 against a d10.
// F250.4 maps the DOS player-target Sorcery/Illusion refusal to the calculated battle
// attributes, and the modern Illusion-byte loader and conditional animation/caller links
// to the existing calculated-target guard. Runtime loading, earlier admission and live
// state across opaque calls remain qualified. See the DOS F250.4.dos.evidence.md and
// modern F250.4.modern.evidence.md; the A32 AI test is a separate path.
// The PROVENANCE below remains the Magic Immunity resistance mechanism only.
// F250.1's versioned record census is in
// `Reference docs/Caster binary/F250.1.spell-classification.evidence.md`.
// Both modern INI legends document default Magic Immunity blocking, and all identified
// records omit NonMagic. That paragraph is under damage-spell parameters: omission alone
// does not establish each curse handler's admission, and modern metadata is not DOS evidence.
// The three Warp controls share one candidate record without an EnchantmentID. Nausea has
// no Nausea-named record; F250.4 identifies its Conjuring Pact backing spell below.
// Modern group/index assignments and selected continuations are mapped in F250.2. Runtime
// installation conditions, DOS binding and named Illusion caller/flag binding remain separate.
// Hierophany carries the flag ([239]) and is excluded; its cast handler agrees — `COSpell.CAS`
// lines 400-413 roll Resistance with no Magic Immunity test — as does the Warlord 1.5.12.7 manual
// changelog, "Spell Hierophany now works properly against magic immunity".
// F250.4 identifies nausea's backing spell as Warlord Conjuring Pact [343], EncConjuringPact=94,
// NonMagic=True. UnitCalcPre reads its base combat flag and directly changes current stats on
// nonfantastic units. This synthetic nausea input's Magic Immunity gate remains unsupported.
// Do **not** reach for `ACCurse`/`ACGlobalEffect` to decide this. That block is AI weighting for
// strategic off-screen combat — "use these values to set the spells strength and type of effect"
// (`spells.ini` lines 244-256) — not a resolution mechanism, and it disagrees with the flag: Mind
// Storm carries no `ACCurse` yet is an ordinary blocked curse.
// The exclusions are the effects that make no per-unit resistance roll, so nothing ever consults
// the immunity. Black Prayer, Eternal Night's Darkness and Temporal Twist are **combat globals,
// not unit enchantments**: every engine gates them on a side-indexed global rather than a flag on the unit
// — `inferred_CombatGlobals[3 - ownCG][CGBlackPrayer] > 0` and `inferred_CombatGlobals[...]
// [CGDarkness] > 0` (`Units.RecalculateUnits.pas`), `combat_enchantments[CE_BLACK_PRAYER_*]` and
// `[CE_DARKNESS_*]` (`unitcalc.c`). No flag is ever rolled onto the unit, which is also why their
// spell records carry no `NonMagic`: the flag governs a roll these effects never make. Their
// writes are `PROVENANCE[blackPrayer]` and `PROVENANCE[darkness]`. Mislead/Liability are absent
// for the same reason at one remove — the spell's own roll gates only the targeted unit, and the
// Misfortune/Jinx debuff then spreads to every normal unit in the army with no per-unit check.
// Temporal Twist is absent for the combat-global reason Black Prayer and Darkness are, and it was
// on this list until 2026-09-03. Warlord's block gates on `HASCOMBATGLOBAL(W,CGTemporalTwist,2)`
// (`UnitCalc.CAS`, the `!NOTEMPORALTWIST!` block) — a side-wide test — and carries no per-unit
// flag and no immunity term of any kind, so there is no roll for Magic Immunity to refuse. The
// spell writes the global (`COSpell.CAS`), a combat can open with it already set
// (`EnterCombat.CAS`), and it expires on a one-in-three roll each turn (`CombatEndTurn.CAS`);
// none of those touches the unit. Its `ACCurse` absence in `spells.ini` is not the evidence — that
// block is AI weighting, as the paragraph above says.
const MAGIC_IMMUNITY_GATED_CURSES = [
  'weakness', 'blackSleep', 'shatter', 'vertigo',
  'warpAttack', 'warpDefense', 'warpResist', 'nausea', 'mindStorm',
];
const ILLUSION_IMMUNITY_GATED_CURSES = ['mindStorm', 'vertigo'];

// Every non-stat field the sequence record carries, in one list. The four lists above say what
// each key is *for* — read at a rank, written at a rank, or a value rather than a flag — and this
// is what the seed iterates.
const SEEDED_NON_STAT_KEYS = Object.freeze([...new Set([
  ...POSITIONED_GRANT_VALUE_WRITES, ...MAGIC_IMMUNITY_GATED_CURSES,
  ...POSITIONED_GRANT_FIELDS, ...POSITIONED_GRANT_WRITES,
])]);

function modernDualSourceCastSteps(marked = null) {
  return [
    // PROVENANCE[fear:combatSource]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F250.2.combat.reconstruction.md@span:26:9e097ad3a0b501e61a0fab92
    statStep({ id: 'fear:combatSource', sourceId: 'fear', sourceLabel: 'Cloak of Fear',
      phase: 'buffs', writes: ['CombatEnchantmentFlags'], recordValues: true,
      when: () => marked === null || !!marked.fear,
      apply: u => { u.CombatEnchantmentFlags.EncCloakofFear = true; } }),
    // PROVENANCE[immolation:combatSource]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F250.2.combat.reconstruction.md@span:26:9e097ad3a0b501e61a0fab92
    statStep({ id: 'immolation:combatSource', sourceId: 'immolation', sourceLabel: 'Immolation',
      phase: 'buffs', writes: ['CombatEnchantmentFlags'], recordValues: true,
      when: () => marked === null || !!marked.immolation,
      apply: u => { u.CombatEnchantmentFlags.EncImmolation = true; } }),
  ];
}

function modernDualSourceConsumerSteps() {
  return [
    // PROVENANCE[fear:enchantment]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:3:d1844d244bd04995abd57169
    statStep({ id: 'fear:enchantment', sourceId: 'fear', sourceLabel: 'Cloak of Fear',
      phase: 'c', writes: ['fear'], when: u => !!u.EnchantmentFlags.EncCloakofFear,
      apply: u => { u.fear = true; } }),
    // PROVENANCE[immolation:enchantment]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:7:1451cde64dab1128c8c33789
    statStep({ id: 'immolation:enchantment', sourceId: 'immolation', sourceLabel: 'Immolation',
      phase: 'c', writes: ['immolation'], when: u => !!u.EnchantmentFlags.EncImmolation,
      apply: u => { u.immolation = true; } }),
    // PROVENANCE[immolation:coldImmunity]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:7:1451cde64dab1128c8c33789
    statStep({ id: 'immolation:coldImmunity', sourceId: 'immolation', sourceLabel: 'Immolation',
      phase: 'c', writes: ['coldImmunity'], when: u => !!u.EnchantmentFlags.EncImmolation,
      apply: u => { u.coldImmunity = true; } }),
    // C01.M.b. Invisibility's modern cast half reaches the ability field here and nowhere else:
    // the aggregate flag, which `a:modernEnchantmentMerge` built from the permanent, item, combat
    // and overland layers, sets `UnitT.invisible` - a set, not an assignment, so the innate bit the
    // template seed carried survives it. Between Wind Walking and True Sight in region c.
    // PROVENANCE[invisibility:enchantment]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:3:7883cfc5a782642471fbf12c
    statStep({ id: 'invisibility:enchantment', sourceId: 'invisibility', sourceLabel: 'Invisibility',
      phase: 'c', writes: ['invisibility'], when: u => !!u.EnchantmentFlags.EncInvisibility,
      apply: u => { u.invisibility = true; } }),
    // C01.M.c. Magic Immunity's modern cast half, the same shape: the aggregate flag sets
    // `UnitT.magicimmunity`, a set rather than an assignment, so the innate bit survives. Directly
    // after Guardian Wind's block ($0059FD93) and before Flame Blade's ($0059FE47).
    // PROVENANCE[magicImmunity:enchantment]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:3:53bf33a278759e2b628a33dc
    statStep({ id: 'magicImmunity:enchantment', sourceId: 'magicImmunity',
      sourceLabel: 'Magic Immunity', phase: 'c', writes: ['magicImmunity'],
      when: u => !!u.EnchantmentFlags.EncMagicImmunity,
      apply: u => { u.magicImmunity = true; } }),
  ];
}

// Whether an ability map's value for a key is a **statement** rather than the control's off
// position (F253.1). The card hands `deriveUnitStats` its whole control surface on every call and
// a version-gated control is reset rather than omitted (`applyVersionGating`, `card_state.js`), so
// the off value has to mean "nothing said" or the seed's halt fires on every card.
//
// **What "off" is belongs to the control, not to a token list.** `abilityValueIsActive`
// (`ability_gating.js`) is the one home for that rule and this asks it rather than restating it:
// an unticked checkbox is `false`, a select's off is its *first option*, an empty `num` is `0` —
// and a `numcheck`'s off is `null` alone, because `0` there is a ticked box stating a zero
// modifier, which the combat consumers read as present. A blanket `value !== 0` swallowed exactly
// that case (review, finding 1): `exorcise: 0` in a MoM build is a stated key the version cannot
// carry and must halt like `exorcise: -1`.
//
// A key with no control at all takes the fallback: anything but absence and `false` is a
// statement, since there is no off position to respect and a caller stating such a key is already
// out of band.
let abilityDefsByCalcKey = null;
function abilityDefsForCalcKey(key) {
  if (!abilityDefsByCalcKey) {
    abilityDefsByCalcKey = new Map();
    for (const def of abilityUiDefs()) {
      const calcKey = def.calcKey || def.key;
      if (!abilityDefsByCalcKey.has(calcKey)) abilityDefsByCalcKey.set(calcKey, []);
      abilityDefsByCalcKey.get(calcKey).push(def);
    }
  }
  return abilityDefsByCalcKey.get(key) || [];
}
function markedControlVisibleInVersion(key, version) {
  const defs = ENCHANTMENT_DEFS.filter(def => (def.calcKey || def.key) === key);
  return defs.length === 0 || defs.some(def => !abilityVersionGated(def, version));
}
function abilityValueStatesGrant(key, value) {
  // Absence first, and not through the def: a select's off test is `value !== options[0][0]`,
  // which reads an *unstated* key as active. The maps here are partial — a card states only the
  // controls it has — so absence has to be answered before the control is asked.
  if (value == null) return false;
  const defs = abilityDefsForCalcKey(key);
  if (defs.length) return defs.some(def => abilityValueIsActive(def, value));
  return value !== false;
}

// The record seed, by origin (F244.3b; F252.3; F252.4). F244's rule is that the record starts as the
// roster template and nothing else, and every modification is a positioned write on top of it, so
// a key is seeded only where `abilityOriginIsTemplate` (`stats_origins.js`) gives it a `template`
// row in this version. Every other origin the key has takes a step at the phase
// `abilityOriginPhases` names — `debuffs:*:cast` for the nine curses, the `buffs:*:cast` writes
// for the beneficial casts the roster template cannot state (`permanentCastFlagSteps` below), and
// the positioned grant steps already in the chain for the rest.
//
// **The seed reads the innate half (F252.3).** `innate` is what the unit was *built* with — the
// `ABILITY_DEFS` controls plus the version's own special-value block — and it is the only source a
// `template` write can have. It used to be the merged map, which meant a card marking an
// enchantment that names a template-capable calc key had its *cast* seeded at `template` rank: the
// engine makes that write at the cast, and a step reading the field between the two ranks saw the
// cast's bit before it existed. `invisibility` was the one key where that actually happened, and
// `buffs:invisibility:cast` below is now its write.
//
// **There is no exception left for the two marked immunities (F252.4).** `magicImmunity` and
// `missileImmunity` were seeded `false` unconditionally while `immunities:*:marked` read the
// *merged* map: the seed had to stand aside or the phase would have restated a bit the template
// row had already hoisted. Both now seed from the innate half like every other `template` row, and
// the two `immunities` steps read the marked half alone, so the record carries the innate bit at
// `template` rank and the cast's bit at `immunities` rank — the OR at the grant position, and
// idempotent because the second write is a set onto the same field (F252.2, shape 1).
//
// The guard is the fail-loud half of the same rule: a template-seeded key the marked half also
// contributes to must have a positioned marked write to land in, or the mark would be dropped in
// silence. `abilityMarkedWriteIsPositioned` (`stats_origins.js`) is what asks, so the answer comes
// off the origin table rather than a hand list here.
//
// The seed carries only innate values. Any pre-sequence write to a seeded key must
// be positioned; deletion remains legal for derived-state normalization.
function seedNonStatRecordFields(version, innate, effective, supplied) {
  const seed = {};
  for (const key of new Set([...SEEDED_NON_STAT_KEYS, ...Object.keys(UNIT_ENCHANTMENT_FIELDS)])) {
    const isValueField = POSITIONED_GRANT_VALUE_WRITES.includes(key);
    // Did a pre-sequence transform write this key? The test is a *write*, not truthiness: a
    // transform writing an unseeded value key to `0` read as false under the earlier spelling and
    // was seeded away in silence (F244.3g review, finding 7). The `!= null` term is what keeps a
    // *deletion* legal — `deriveOutlanderReformRecord` strips its derived output names on purpose.
    const transformWrote = effective[key] !== supplied[key] && effective[key] != null;
    if (transformWrote) {
      throw new Error(`seedNonStatRecordFields: '${key}' cannot take a transform seed in ${version}, `
        + 'yet a pre-sequence transform wrote it. Give the write a positioned step '
        + '(Calculator/stats_sequence.js) — no seed carry is offered any more (F244.3g).');
    }
    if (abilityOriginIsTemplate(key, version)) {
      // Does the marked half change what the seed would carry? For a flag that is a change in
      // truthiness, so an enchantment control the card merely offers and leaves unticked is not a
      // contribution; for a value field any stated difference is.
      const markedContributes = markedControlVisibleInVersion(key, version) && (isValueField
        ? (supplied[key] !== innate[key] && supplied[key] != null)
        : (!!supplied[key] !== !!innate[key]));
      if (markedContributes && !abilityMarkedWriteIsPositioned(key, version)) {
        throw new Error(`seedNonStatRecordFields: '${key}' is seeded from the innate half in `
          + `${version}, and the marked half also states it, but no positioned `
          + 'immunities/buffs/debuffs step writes it there. Give the cast its own step '
          + '(Calculator/stats_identity.js) and file it in ABILITY_KEY_ORIGINS — the seed may not '
          + 'carry a cast at template rank (F252.3).');
      }
      seed[key] = isValueField ? innate[key] : !!innate[key];
      continue;
    }
    // A control hidden by this version's UI gate is not part of the record contract, even when
    // a low-level fixture states it directly. Ignore that out-of-scope mark before the fail-loud
    // origin checks below; visible controls still require an origin and an admitted write.
    // The caller's own statement of a key this version cannot carry anywhere (F253.1). The seed
    // has no template row to put it in and no transform wrote it, so the two arms below erase it;
    // where the key also has **no origin row at all in this version** there is no positioned step
    // waiting for it either, and the erasure is silent and total. That is the opposite of the
    // fail-loud rule (`CLAUDE.md`, *Architecture*), so it halts naming the key, the version and the
    // origins the table does offer.
    //
    // **The rule is "no origin row", not "no template row"** — the wider one would fire on every
    // cursed unit, since 42–43 seeded keys per version lack a template row and the nine curses are
    // among them, each landing in its own `debuffs:<curse>:cast` step which reads the marked half.
    // Those keys are erased from the *seed* on purpose and written at their own rank.
    //
    // The map read is `effective`, the map as the pre-sequence transforms leave it, not `supplied`:
    // a transform **deletion** is a deliberate erasure and must stay legal
    // (`deriveOutlanderReformRecord` strips its derived output names, `blackpowder` among them),
    // and a transform *write* has already halted above.
    //
    // **A control's *off* value states nothing, and that is the opposite reading from the
    // transform guard's** — deliberately, because the baseline differs. There the comparison is
    // against the map before the transform ran, so writing `0` where nothing stood is a write
    // (F244.3g). Here there is no before: the caller hands over the whole control surface every
    // time, version-gated controls reset to their own off value rather than being omitted
    // (`applyVersionGating`, `card_state.js`), so a control at rest says nothing about its key.
    // Reading `!= null` here halts on every MoM card, which all carry `discipline: 'none'` for a
    // select the version hides. Which value is "at rest" is the control's own answer, above.
    if (abilityValueStatesGrant(key, effective[key])) {
      const offered = abilityOriginsInVersion(key, version);
      if (offered.length === 0) {
        throw new Error(`seedNonStatRecordFields: '${key}' is stated as `
          + `${JSON.stringify(effective[key])} in the input for ${version}, `
          + 'but the origin table gives the key no row in that version at all — no template seed '
          + 'and no positioned step — so the record could only drop it in silence. Expected: a key '
          + 'with at least one origin row for this version in Calculator/stats_origins.js. The '
          + `table offers '${key}' only in `
          + `${abilityOriginRows(key).flatMap(row => row.versions).filter(
            (item, index, all) => all.indexOf(item) === index).join(', ') || '(no version)'}. `
          + 'Either the control is being set outside its version scope, or the key needs its row '
          + 'and its positioned write (F253.1).');
      }
      // The other half of the same erasure (F253.2). The key *does* have a row here, so F253.1's
      // test passes — but every write the row names is admitted by a **different input key**, so
      // the caller's own statement gates nothing and the seed drops it just as silently. Warlord
      // `fieryBlade` is the case the item was filed on: `training:lavaSmelter:flameBlade` writes
      // it, and its `when` reads `lavaSmelterFieryBlade`, the mineral pair's control.
      //
      // `abilityKeyAdmitsOwnWrite` (`stats_origins.js`) is what asks, off the table's own
      // `admits` field, so the halt and the table cannot drift. It answers *yes* for a `template`
      // row (the seed carries the statement), for a `nonRecord` or `derived` row (nothing seeds
      // the key, but the input map is read directly and the statement is heard), and for any
      // write row whose gate reads this key — which is the ordinary `debuffs:<curse>:cast` and
      // `buffs:<spell>:cast` shape, and why this fires on no cursed unit.
      if (!abilityKeyAdmitsOwnWrite(key, version)) {
        throw new Error(`seedNonStatRecordFields: '${key}' is stated as `
          + `${JSON.stringify(effective[key])} in the input for ${version}, and the origin table `
          + 'does give the key rows there, but every one of them is admitted by a different input '
          + 'key, so stating this key reaches no write and the record could only drop it in '
          + 'silence. Expected: a key whose statement admits at least one of its own writes. What '
          + `the table has for '${key}' in ${version}: `
          + `${abilityAdmissionSummary(key, version).join('; ')}. Those are the inputs each write `
          + 'is reached through, not a guarantee that stating one lands it. Either state them '
          + 'instead of this key, or give the key a control and a write of its own and record what '
          + 'reaches it on the row (`admits`, Calculator/stats_origins.js) (F253.2).');
      }
    }
    if (!UNIT_ENCHANTMENT_FIELDS[key]) seed[key] = isValueField ? undefined : false;
  }
  return seed;
}
// The display name each cast write carries in the chain; the ids are `<key>:cast`, so the label
// is what a tooltip reader sees beside the flag.
const CURSE_CAST_LABELS = Object.freeze({
  weakness: 'Weakness', blackSleep: 'Black Sleep', shatter: 'Shatter', vertigo: 'Vertigo',
  warpAttack: 'Warp Creature', warpDefense: 'Warp Creature', warpResist: 'Warp Creature',
  nausea: 'Conjuring Pact nausea', mindStorm: 'Mind Storm',
});

// The Magic Immunity cast. Hillfort, which once shared this shape through Missile Immunity, is
// the positioned calculated write `d:hillfort` (T01).
//
// C01.M.c forks the modern arm onto the native carrier, as C01.M.b did for Invisibility; the three
// DOS builds keep the scalar until C01.D's cell is built. The modern layer is the *combat* one,
// chosen on `resistMagic:cast`'s ground: `spells.ini` [69] is `CastingLocation=2` in base CoM2
// (the legend's "same as 0") and 6 in Warlord ("Overland and combat"), both admit either arm, the
// card's one boolean cannot say which made the write, and both layers fold into the aggregate at
// `a:modernEnchantmentMerge` that `c:magicImmunity:enchantment` reads. Warlord's Power of Sorcery
// package writes this layer for this flag (`COSpell.CAS!POWEROFNATURE!+9 "SETCOMBATENCHANTMENTFLAG(TU,EncMagicImmunity,1,1);"`),
// which is corroboration and not the source: it is not the ordinary Magic Immunity cast.
//
// On the modern builds the field this step used to set is now set by the region-c derivation, so
// on the temporary flat path, where every `debuffs:*:cast` gate ranks ahead of region `c`, the
// curse gate reads the carrier instead (`curseRefusedByImmunity`, below).
function markedImmunitySteps(version, marked) {
  const isCoM2 = isModernVersion(version);
  return [
    // PROVENANCE[magicImmunity:marked]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=no supported source reconstructs the Magic Immunity cast writing its flag onto the permanent record, so the immunities rank this write takes is the calculator's own ordering ruling — the Warlord building grant that does write it (CreateUnit.CAS~"SETSTAT(U,AMagicImmunity,1,1)") is positioned separately at training rank and is not evidence for this one; pointer=Reference docs/Caster binary/Combat.ResolutionHelpers.pas
    statStep({ id: 'magicImmunity:marked', phase: 'immunities',
      sourceId: 'magicImmunity', sourceLabel: 'Magic Immunity',
      writes: [isCoM2 ? 'CombatEnchantmentFlags' : 'magicImmunity'],
      ...(isCoM2 ? { recordValues: true } : {}),
      when: () => !!marked.magicImmunity,
      apply: u => {
        if (!isCoM2) { u.magicImmunity = true; return; }
        u.CombatEnchantmentFlags[UNIT_ENCHANTMENT_FIELDS.magicImmunity.modern] = true;
      } }),
  ];
}

// Whether the immunities standing on the record at this step's own position block the curse on
// the temporary flat path and on handlers whose named stages have not been separated. The nine
// `debuffs:*:cast` steps below keep that defensive gate rather than restating its citation.
// A qualified named handler may be more exact: F330 admits DOS Vertigo past the target screen and
// records Magic Immunity as a later guaranteed resistance failure before this step is invoked.
// F250.4 establishes local engine Illusion-refusal predicates; equivalence to this positioned
// flag/True Sight shortcut still depends on each remaining record and schedule migration.
// `record` is the sequence record — `magicImmunity` and `illusionImmunity` are seeded by the
// template phase and `trueSight` is written by `buffs:trueSight:cast`, all of which rank ahead of every
// `debuffs` step, so the answer is a positioned read rather than a projection of the finished set.
// `eyeOfHeaven` stays a captured nonRecord input in this implementation. Warlord UnitCalcPre
// grants current True Sight at the early recalculation hook, under the owning wizard's combat
// global test (F250.4.script-reconciliation.md). That grant does not establish this pre-cast
// shortcut's timing. F250.4 maps the local player-path guards separately; no other version
// receives this Eye of Heaven shortcut here.
// STAT-FORMULA[curseImmunityRefusal]
// PROVENANCE[curseImmunityRefusal]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Combat.ResolutionHelpers.pas@span:2:52d7a21af8d678318152f8fc | Reference docs/Caster binary/Combat.ResolutionHelpers.pas@span:3:402d57bfe8325957749d4792 | Reference docs/DOS reconstructed/combat.c@span:4:1a301c9fa03a6936a7e8bf35 | Reference docs/DOS reconstructed/combat.c@span:10:e890804f95697a32ae069372
function curseRefusedByImmunity(record, key, version, eyeOfHeaven) {
  const eye = isWarlordVersion(version) && eyeOfHeaven;
  const trueSight = !!record.trueSight
    || (isModernVersion(version)
      ? !!(record.EnchantmentFlags?.EncTrueSight
        || record.CombatEnchantmentFlags?.EncTrueSight
        || record.OverlandEnchantmentFlags?.EncTrueSight)
      : !!(Number(record.enchantments) & 0x00400000));
  const illusionImmune = !!(record.illusionImmunity || trueSight || eye);
  // C01.M.c. The modern marked Magic Immunity is a carrier now (`immunities:magicImmunity:marked`)
  // and the field is derived from it only at region c, so at this rank the flag is what stands.
  // This is the flat-path stand-in, read the way the True Sight term above is. Cast-path
  // admission does not ask this function: the engine's refusal reads the calculated
  // `magicimmunity` byte, after the region-d Hierophany clear, and
  // `modernUnitCurseImmunityRefusal` (`cast_execution.js`) is that read for the C02 curses.
  const magicImmune = !!record.magicImmunity || (isModernVersion(version)
    && !!(record.EnchantmentFlags?.EncMagicImmunity
      || record.CombatEnchantmentFlags?.EncMagicImmunity
      || record.OverlandEnchantmentFlags?.EncMagicImmunity));
  if (magicImmune && MAGIC_IMMUNITY_GATED_CURSES.includes(key)) return true;
  return illusionImmune && ILLUSION_IMMUNITY_GATED_CURSES.includes(key);
}

// One `debuffs:<curse>:cast` write per curse flag. Each migrated body below names its native
// destination; the remaining keys use the scalar cast helper. Immunity refusal is asked at
// the cast rank. A32 reconstructs the generic DOS battle Combat_Effects store; modern casts
// write BaseUnits combat flags, copied and aggregated by recalculation.
// F250.3.reconciliation.md maps DOS consumers/stores and qualifies named runtime bindings.
// The refusal mechanism has its own VERIFIED anchor; named admission is a separate claim.
//
// `marked` is the marked half alone. Innate-only cases in `runMarkedDebuffPhaseChecks`
// (`tools/unit_checks/ability_origins.js`) guard against treating a template statement as a cast.
// The seed's positioned-write check verifies producer availability, a separate claim.
//
// Shatter and Black Sleep have no scalar carrier left on any build: C02.D/C02.D.c gave the three DOS builds
// the evidenced battle store `BATTLE_UNIT.Combat_Effects`
// (`dosShatterCastBody`, `DOS_COMBAT_EFFECT_FIELDS`) and C02.M gives the two modern ones
// `BaseUnits[].CombatEnchantmentFlags[EncShatter]` (`modernShatterCastBody`). Rust's qualified handler writes native EncRust
// after F276's calculated target-time admission; its final publication and region-d readers use
// that carrier, while the older flat placement still projects weaponMaterial. Qualified Rust
// clears its nine permanent targets inside `modern.cast.script`. Hierophany, Mislead and Soul
// Flay retain their separate unfinished migrations; see runMarkedDebuffPhaseChecks.
// C02.D. Shatter's DOS body: the `BUE_SHATTER` store and the gate that admits it. It is a
// function beside `curseCastSteps` rather than an arm inside its `cast` helper because that helper
// is the shape the still-unmigrated curses share — the mark is the value and a scalar field is the
// carrier — and this one shares neither.
function dosShatterCastBody(version, marked, eyeOfHeaven) {
  return {
    sourceId: 'shatter', sourceLabel: CURSE_CAST_LABELS.shatter,
    writes: ['Combat_Effects'], recordValues: true,
    // F308.4: the gate is the immunity refusal **and the class-16 target class**, both at this
    // rank, because this step is the cast. The engine reads `bu->race` once, when the spell is
    // cast, on the battle unit as the last recalculation left it; the recompute consumer it used
    // to ride carries no race, hero or unit-type test at all (A32 finding 6). Reading it here is
    // therefore the engine's own placement, not a projection of one.
    //
    // What the record is at this rank depends on the execution path, and that is the engine's
    // distinction rather than this file's. On the migrated cast path the request is attempted
    // after `initializeDosCastState` has run a complete load/constructor/battlefield pass, so the
    // record really is the one a recalculation left - a CoM 1 combat-summoned Catapult reads race
    // `Nature` here, the byte `a:constructCatapult` wrote.
    //
    // **On the temporary flat path there is no preceding pass, and that is a named cost rather
    // than a claim.** `debuffs` ranks ahead of region `a` there, so a flat-mode CoM 1
    // combat-summoned Catapult reads its seed race `Generic` = 14 and is admitted where
    // `c:shatter` used to refuse it on the converted `Nature`. `modernShatterCastBody` states the
    // same cost for the modern family's `a:combatSummoned` / `a:chosen`. The answer is the same on
    // both: the flat path has no record a recalculation left to read, a second copy of the term
    // guarded to flat runs is the compatibility path `CLAUDE.md` does not keep, and F279.5 owns
    // the path's removal. No corpus fixture is in either state.
    when: u => !!marked.shatter && !curseRefusedByImmunity(u, 'shatter', version, eyeOfHeaven)
      && dosShatterTargetClassAdmitted(u, `Shatter ${version} debuffs:shatter:cast target class`),
    apply: u => {
      u.Combat_Effects = (u.Combat_Effects | dosCombatEffectFieldFor('shatter')) >>> 0;
    },
  };
}

// C02.D.b. Weakness is the class-13 sibling of Shatter in the DOS engines, but its cast gate is
// not identical. SPELLDAT record 162 supplies effect mask 0x0020 on all three builds and the
// generic resolver ORs that mask into `BATTLE_UNIT.Combat_Effects`. MoM 1.31 and CP 1.60 refuse
// a target whose native `Attribs_1` has Death Immunity (0x0040); CoM 1's record-162 branch skips
// the realm-immunity block, so the same bit does not refuse there. The calculator's landed-curse
// convention still leaves resistance itself outside the model.
function dosWeaknessDeathImmunityRefuses(record, version) {
  if (isCoM1Version(version)) return false;
  if (Number.isInteger(record.Attribs_1)) return !!(record.Attribs_1 & 0x0040);
  // The temporary flat placement predates the native cast record. Its logical projection is the
  // compatibility read until F279.5 removes that path; qualified cast execution always takes the
  // native word above.
  return !!record.deathImmunity;
}

function dosWeaknessCastBody(version, marked, eyeOfHeaven) {
  return {
    sourceId: 'weakness', sourceLabel: CURSE_CAST_LABELS.weakness,
    writes: ['Combat_Effects'], recordValues: true,
    when: u => !!marked.weakness
      && !curseRefusedByImmunity(u, 'weakness', version, eyeOfHeaven)
      && !dosWeaknessDeathImmunityRefuses(u, version)
      && !dosCombatEffectPresent(u, 'weakness'),
    apply: u => {
      u.Combat_Effects = (u.Combat_Effects | dosCombatEffectFieldFor('weakness')) >>> 0;
    },
  };
}

// C02.D.c. Black Sleep is record 165 (0xA5), class 13, Death realm, with effect mask 0x0040
// in all three DOS builds. F323 binds the named player cast to the generic Combat_Effects store.
// Unlike Weakness, CoM 1 has no spell-id exception here: Death Immunity refuses Black Sleep on
// every DOS build. The successful resistance roll remains represented by the shared landed-curse
// convention rather than simulated here.
function dosBlackSleepDeathImmunityRefuses(record) {
  if (Number.isInteger(record.Attribs_1)) return !!(record.Attribs_1 & 0x0040);
  // Temporary flat execution has no native Attribs_1 record. Keep its logical projection only
  // until F279.5 removes that path; qualified cast execution always reads the native word above.
  return !!record.deathImmunity;
}

function dosBlackSleepCastBody(version, marked, eyeOfHeaven) {
  return {
    sourceId: 'blackSleep', sourceLabel: CURSE_CAST_LABELS.blackSleep,
    writes: ['Combat_Effects'], recordValues: true,
    when: u => !!marked.blackSleep
      && !curseRefusedByImmunity(u, 'blackSleep', version, eyeOfHeaven)
      && !dosBlackSleepDeathImmunityRefuses(u)
      && !dosCombatEffectPresent(u, 'blackSleep'),
    apply: u => {
      u.Combat_Effects = (u.Combat_Effects | dosCombatEffectFieldFor('blackSleep')) >>> 0;
    },
  };
}

function dosVertigoCastBody(version, marked, eyeOfHeaven) {
  return {
    sourceId: 'vertigo', sourceLabel: CURSE_CAST_LABELS.vertigo,
    writes: ['Combat_Effects'], recordValues: true,
    when: u => !!marked.vertigo && !curseRefusedByImmunity(u, 'vertigo', version, eyeOfHeaven),
    apply: u => {
      u.Combat_Effects = (u.Combat_Effects | dosCombatEffectFieldFor('vertigo')) >>> 0;
    },
  };
}

function dosMindStormCastBody(version, marked, eyeOfHeaven) {
  return {
    sourceId: 'mindStorm', sourceLabel: CURSE_CAST_LABELS.mindStorm,
    writes: ['Combat_Effects'], recordValues: true,
    when: u => !!marked.mindStorm && !curseRefusedByImmunity(u, 'mindStorm', version, eyeOfHeaven),
    apply: u => {
      u.Combat_Effects = (u.Combat_Effects | dosCombatEffectFieldFor('mindStorm')) >>> 0;
    },
  };
}

// C03.D. Warp Creature's DOS body, one per chosen effect. It is the same shape as
// `dosShatterCastBody` next door — the `BUE_*` store and the gate that admits it — and it is a
// factory rather than three functions because the three cells differ in exactly one thing, the
// bit, which `DOS_COMBAT_EFFECT_FIELDS` already names.
//
// **One cast sets one bit**, and that is the whole of what F250.3's writer selection decides.
// The spell's own helper at `0xAE020` (reached from the id-89 caller's far call at `0x82DA3`,
// operand `0428:002A`, in every build) picks which of the three masks to OR, and the two engine
// families pick differently: 1.31 maps an opaque helper's 1/2/3 to Attack/Defense/Resistance and
// *retries* when the chosen bit already stands, while CP 1.60 and CoM 1 run a bounded cascade
// whose every completed path ends in exactly one OR-store
// (`Reference docs/DOS reconstructed/F250.3.warp.evidence.md`, *Result*). Neither family can
// produce two bits from one cast, and neither is a term of admission: the choice happens after
// the resistance gate at `0x82D91` has already admitted the cast.
//
// So the calculator's three independent controls are **three stated outcomes**, not one cast
// sampled three ways, and that is why each gets its own step with its own gate rather than one
// step choosing among them. A card marking two of them states two casts, which both families
// reach — 1.31 by retrying past the bit it already set, 1.60/CoM 1 by the cascade's later arms —
// and the calculator does not model which cast came first, because the stores commute: each is an
// OR of a distinct bit into the same word.
//
// What is **not** modelled, and is named here rather than filled in: 1.31's retry has no local
// limit, so an all-three-set record is an unbounded loop in the engine. The evidence declines to
// call that infinite (it would additionally need unchanged memory and a helper restricted to
// 1..3), and the calculator has no cast history in which a third mark could be the cast that
// hangs. A card with all three marked is read as the three effects standing, which is the state
// the consumers see either way.
function dosWarpCastBody(key, version, marked, eyeOfHeaven) {
  return {
    sourceId: key, sourceLabel: CURSE_CAST_LABELS[key],
    writes: ['Combat_Effects'], recordValues: true,
    // The immunity refusal is the whole gate, and unlike Shatter's there is no target class
    // beside it. That is a statement about the **reconstructed extent**, not a closed question:
    // within it the writer is invoked on the resistance gate's signed-positive return at
    // `0x82D91` alone, and no target-class predicate appears - but the class-5 prefix's opaque
    // call `0418:0043` and the excluded sibling bodies leave full admission outside the unit
    // (`F250.3.warp.evidence.md`, *Named routing and scope*). So none is invented here, and none
    // is claimed absent either; this is the same shape C02.D kept open for the class-16 race read.
    // The resistance roll itself is not a term: the calculator's stated convention is that a
    // landed curse passed it (`CLAUDE.md`).
    when: u => !!marked[key] && !curseRefusedByImmunity(u, key, version, eyeOfHeaven),
    apply: u => {
      u.Combat_Effects = (u.Combat_Effects | dosCombatEffectFieldFor(key)) >>> 0;
    },
  };
}

// C02.M. Shatter's modern body, and it is a separate function beside `dosShatterCastBody` for the
// same reason that one is beside `curseCastSteps`' `cast` helper: the store is a native carrier
// rather than the synthetic scalar the eight unmigrated curses share.
//
// The layer is the **combat** one, and here that is read off the record rather than chosen:
// `spells.ini` gives both builds' Shatter `CastingLocation=255`, the file legend's "Combat only",
// so there is no overland arm to be ambiguous about. That is a stronger answer than the one
// `resistMagic:cast` and `ironSkin:cast` can give, where `CastingLocation` admits either arm and
// the card's single boolean cannot say which one wrote.
//
// The gate is the immunity refusal **and the group-16 normal-unit term**, exactly as the DOS
// body's is, and F308.4 put both here for the reason stated there: the term is a cast-time target
// class, and `Units.RecalculateUnits.pas`:2341 - the block that reads the landed flag - tests the
// flag alone. `modernShatterTargetClassAdmitted` is the one home for the predicate, and the
// handler's admission calls the same function. The immunity term is the flat placement's alone
// (F348, `handlerAdmits`): the monotonicity argument below does not hold for Magic Immunity,
// which Warlord Hierophany clears on the calculated record and leaves on the permanent one.
//
// The field is `Units[u].Fantastic`, the **calculated** record (`F264.1.evidence.md`, the group-16
// row, against the group-15 mirror's permanent read). On the migrated cast path the write
// destination is the permanent `BaseUnits[0]`, so this `when` is handed the permanent record while
// the handler's admission asks the calculated one - and that is not a disagreement the pair can
// lose. Base CoM2 holds no chain step that clears `fantastic`; the three clearing writes are
// `buffs:spiritLink:fantastic`, `d:spiritLink` and `cast_execution.js`'s script arm, all gated on
// `spiritLinkActive`, which is Warlord-only, and Warlord is not group-16 gated. So across a
// base-CoM2 recalculation calculated `fantastic` is monotone over permanent `fantastic`, and an
// admission that admits on the calculated record cannot meet a `when` that refuses on the
// permanent one. That is an argument about the current step set: a base-CoM2 step that cleared
// `fantastic` would turn an admitted request into one that writes nothing, and the structural
// pair in `derivation_stages` is what fails when it does.
//
// **The temporary flat path reads the pre-conversion record, and that is a named cost rather than
// a claim.** `debuffs` ranks ahead of region `a` there, and base CoM2 has `a`-rank steps that
// *set* `fantastic` - `a:combatSummoned`, `a:combatSummoned:realm`, `a:chosen` - so a flat-mode
// combat-summoned or Chosen base-CoM2 card marked Shatter is admitted here where `c:shatter` used
// to refuse it. The DOS body's closing paragraph states the same cost for
// `a:constructCatapult` / `a:summonBranch`, and the answer is the same on both families: the flat
// path has no record a recalculation left to read, a second copy of the term guarded to flat runs
// is the compatibility path `CLAUDE.md` does not keep, and F279.5 owns the path's removal. No
// corpus fixture is in either state.
function modernShatterCastBody(version, marked, eyeOfHeaven, handlerAdmits) {
  return {
    sourceId: 'shatter', sourceLabel: CURSE_CAST_LABELS.shatter,
    writes: ['CombatEnchantmentFlags'], recordValues: true,
    when: u => !!marked.shatter
      && (handlerAdmits || !curseRefusedByImmunity(u, 'shatter', version, eyeOfHeaven))
      && modernShatterTargetClassAdmitted(u, version,
        `Shatter ${version} debuffs:shatter:cast target class`),
    apply: u => {
      u.CombatEnchantmentFlags[
        requiredModernEnchantmentFlag('shatter', version)] = true;
    },
  };
}

function modernWeaknessCastBody(version, marked, eyeOfHeaven, handlerAdmits) {
  return {
    sourceId: 'weakness', sourceLabel: CURSE_CAST_LABELS.weakness,
    writes: ['CombatEnchantmentFlags'], recordValues: true,
    when: u => !!marked.weakness
      && (handlerAdmits || !curseRefusedByImmunity(u, 'weakness', version, eyeOfHeaven)),
    apply: u => {
      u.CombatEnchantmentFlags[requiredModernEnchantmentFlag('weakness', version)] = true;
    },
  };
}

// Both modern [165] records are combat-only group-13 curses. The native store is on
// BaseUnits; recalculation copies it into the aggregate read by combat and spells.
function modernBlackSleepCastBody(version, marked, eyeOfHeaven, handlerAdmits) {
  return {
    sourceId: 'blackSleep', sourceLabel: CURSE_CAST_LABELS.blackSleep,
    writes: ['CombatEnchantmentFlags'], recordValues: true,
    when: u => !!marked.blackSleep
      && (handlerAdmits || !curseRefusedByImmunity(u, 'blackSleep', version, eyeOfHeaven)),
    apply: u => {
      u.CombatEnchantmentFlags[requiredModernEnchantmentFlag('blackSleep', version)] = true;
    },
  };
}

// C03.M. Vertigo, Mind Storm and Warp Creature's three outcomes on the two modern builds. Every
// row is `CastingLocation=255` (base `spells.ini`:1226/:1430/:1761, Warlord :1528/:1737/:2074),
// so the store is the combat layer: the generic store `$5CA1F0` for Vertigo and Mind Storm, and
// `WarpCreatureEffect`'s `$5C8EEF` into the same `BaseUnits[].CombatEnchantmentFlags` for Warp
// (`F250.2.combat.reconstruction.md`). One Warp outcome key is one Warp cast whose `Random(3)`
// draw landed on that index; the admitted handler (`cast_execution.js`) owns the draw's
// reachability. The immunity term is the flat placement's alone, as `handlerAdmits` states at
// `curseCastSteps`.
function modernC03CurseCastBody(key, version, marked, eyeOfHeaven, handlerAdmits) {
  return {
    sourceId: key, sourceLabel: CURSE_CAST_LABELS[key],
    writes: ['CombatEnchantmentFlags'], recordValues: true,
    when: u => !!marked[key]
      && (handlerAdmits || !curseRefusedByImmunity(u, key, version, eyeOfHeaven)),
    apply: u => {
      u.CombatEnchantmentFlags[requiredModernEnchantmentFlag(key, version)] = true;
    },
  };
}

// The modern flag name for a version-scoped carrier, fail-loud where the build holds none. The
// accessor returns `null` off-scope and a `null` dereference would read as "no such flag" only by
// accident, so the halt names the key and the version instead.
function requiredModernEnchantmentFlag(key, version) {
  const field = unitEnchantmentFieldFor(key, version);
  if (!field || !field.modern) {
    throw new Error(`requiredModernEnchantmentFlag: '${key}' has no modern enchantment flag in `
      + `${version} (UNIT_ENCHANTMENT_FIELDS, Calculator/stats_identity.js)`);
  }
  return field.modern;
}

// `handlerAdmits` (F348) is set by the modern C02 cast handler alone (`cast_execution.js`), whose
// admission asks the immunity refusal of the calculated record the engine reads. The write routine
// runs on the permanent `BaseUnits[0]`, which still carries an innate Magic Immunity a Hierophany
// request has cleared from the calculated record, so the modern Shatter, Weakness and Black Sleep
// bodies drop their own immunity term there. C03.M's modern Vertigo, Mind Storm and Warp bodies
// (`modernC03CurseCastBody`) take the same parameter from their own handler. The term stays for the flat placement, which has no
// admission; F279.5 removes it with that path.
function curseCastSteps(version, marked, eyeOfHeaven, handlerAdmits = false) {
  const isWarlord = isWarlordVersion(version);
  // C02.D: the three DOS builds store a battle curse in `BATTLE_UNIT.Combat_Effects`, not in a
  // scalar record field. C02.M: the two modern builds store one in
  // `BaseUnits[].CombatEnchantmentFlags`. Shatter, Weakness and Black Sleep are migrated on both
  // families, and C03.D/C03.M migrate Vertigo, Mind Storm and Warp Creature's three on both; only
  // Warlord's `nausea` keeps the synthetic scalar.
  const dos = isDOSVersion(version);
  // The body every one of them has: the mark is the value, and the immunities on the record at
  // this position are the gate. Written once so a step cannot fire without the gate that admits
  // it, the way `immunityStrippedCurses` used to serve the strip's gate and write together.
  const cast = key => ({ sourceId: key, sourceLabel: CURSE_CAST_LABELS[key], writes: [key],
    when: u => !!marked[key] && !curseRefusedByImmunity(u, key, version, eyeOfHeaven),
    apply: u => { u[key] = true; } });
  return [
    // PROVENANCE[weakness:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=Both halves are located. DOS SPELLDAT record 162 is class 13, Death realm and effect mask 0x0020 on all three builds. F322 reconstructs its target, repeat, versioned Death-Immunity gate and generic Combat_Effects writer, while unitcalc.c:3777-3806 consumes the bit. Modern spells.ini [162] fixes EnchantmentID=13 and CastingLocation=255. F250.2 locates the combat flag store and recalculation merge. The mark-as-landed assumption remains the shared deliberate deviation.; pointer=Reference docs/DOS reconstructed/F322.evidence.md
    statStep({ id: 'weakness:cast', phase: 'debuffs',
      ...(dos ? dosWeaknessCastBody(version, marked, eyeOfHeaven)
        : modernWeaknessCastBody(version, marked, eyeOfHeaven, handlerAdmits)) }),
    // PROVENANCE[blackSleep:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=Both named stores are located. DOS F323 binds SPELLDAT record 165 to class 13, Death realm, effect mask 0x0040, the repeat and Death-Immunity refusals, the generic Combat_Effects store and the versioned immediate continuation. Modern spells.ini [165] fixes group 13, EnchantmentID=46 and combat-only CastingLocation=255, and F250.2 locates that combat flag store and merge. The mark-as-landed assumption remains the shared deliberate deviation.; pointer=Reference docs/DOS reconstructed/F323.evidence.md
    statStep({ id: 'blackSleep:cast', phase: 'debuffs',
      ...(dos ? dosBlackSleepCastBody(version, marked, eyeOfHeaven)
        : modernBlackSleepCastBody(version, marked, eyeOfHeaven, handlerAdmits)) }),
    // C02.D and C02.M. **Neither arm of this step is the undifferentiated flag write any more.**
    // The DOS arm writes `BUE_SHATTER` into `BATTLE_UNIT.Combat_Effects`, the store A32 located,
    // at the rank the class-13/16 resolver makes it; the modern arm writes `EncShatter` into
    // `BaseUnits[].CombatEnchantmentFlags`, the combat layer both builds' `CastingLocation=255`
    // forces. What keeps the id UNVERIFIED is no longer a missing store on either side but the
    // assumption every `debuffs` cast step shares — that the card's mark is evidence the cast
    // landed — which is `CLAUDE.md`'s stated deviation rather than a gap in the sources.
    //
    // The gate on both arms is the immunity refusal **and the cast-time target class**, which
    // F308.4 moved here from `c:shatter`. Each arm's body owns its own form of the class - the
    // DOS race byte, the modern group-16 Fantastic read - and the reason it belongs at a cast
    // rank rather than a recompute rank is stated once in each body. What is at this rank is read
    // at it on both execution paths: the flat placement has no admission of its own, and the cast
    // path's handler calls the same predicate at the same rank, so the two cannot answer
    // differently.
    // PROVENANCE[shatter:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=both halves are located now. A32 binds SPELLDAT record 88's class byte 0x10 and effect word 0x00000010 to the generic class-13/16 resolver's OR into BATTLE_UNIT.Combat_Effects at 131:0x822E5 160:= com1:= (combat.c:1780), and the DOS consumer reads the same bit at 131:0x90AD1 160:0x90AD1 com1:0x907DC. On the modern side spells.ini [88] base / [272] Warlord give EnchantmentID=11 and CastingLocation=255, F250.2 establishes the BaseUnits.CombatEnchantmentFlags store and the recalculation that aggregates it, and Units.RecalculateUnits.pas:2341 is the consumer. What remains unverified is the assumption every debuffs cast step makes, that the card's mark is evidence the cast landed, which CLAUDE.md states as a deliberate deviation rather than a source gap. See Reference docs/DOS reconstructed/F250.3.reconciliation.md.; pointer=Reference docs/Caster binary/F250.2.combat.evidence.md
    statStep({ id: 'shatter:cast', phase: 'debuffs',
      ...(dos ? dosShatterCastBody(version, marked, eyeOfHeaven)
        : modernShatterCastBody(version, marked, eyeOfHeaven, handlerAdmits)) }),
    // PROVENANCE[vertigo:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=F324 closes the DOS named player binding, target-screen repeat/Illusions refusal, later Magic-Immunity resistance failure, generic Combat_Effects 0x0001 store and build-specific continuation. On the modern builds (C03.M) spells.ini [53] fixes group 13, EnchantmentID=25, CastingLocation=255 and Illusion=True, F250.2 locates the generic combat store at $5CA1F0 and CombatSpellEffect's Illusion/Magic Immunity guards, and F347 the ValidUnitSpellTarget tail, whose refusals of this row coincide with those guards. The card mark is assumed landed by the calculator convention when no evidenced guaranteed failure applies.; pointer=Reference docs/DOS reconstructed/F324.evidence.md
    statStep({ id: 'vertigo:cast', phase: 'debuffs',
      ...(dos ? dosVertigoCastBody(version, marked, eyeOfHeaven)
        : modernC03CurseCastBody('vertigo', version, marked, eyeOfHeaven, handlerAdmits)) }),
    // C03.D. The three Warp Creature steps below take the evidenced battle store on the three DOS
    // builds, the way Shatter's does above. They are three steps for one spell, and
    // `dosWarpCastBody` is the one home for why that reads the engine correctly rather than
    // splitting a single cast into three. Their modern arms are C03.M's
    // (`modernC03CurseCastBody`): each key is one [89] cast whose draw landed on that index.
    // PROVENANCE[warpAttack:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=the DOS half is located - F250.3 reconstructs SPELLDAT record 89's class-5 routing through the dispatcher [81F4C,81F6F) and the id-89 caller at 0x82D59 to the writer at 0xAE020, whose three OR-stores are battle Combat_Effects 0x0080/0x0100/0x0200 and whose consumers are 131:[90A23,90A66)/[90A66,90AAD)/[90AAD,90ACE) 160:= com1:[90749,90776)/[90776,90795)/[90795,907AA). Two things inside the DOS half stay open and are not defaulted: full admission is outside that unit (the class-5 prefix's opaque 0418:0043 call and the excluded sibling bodies), and the post-cast continuation is version-split - 1.31 and 1.60 call BU_Construct at 0x82DFD and BU_Apply_Battlefield_Effects at 0x82E16 from the id-89 caller's local tail, while CoM 1 jumps from 0x82DAC to the external 0x82E53 boundary and performs none of it, so no recalculation is placed on its cast path. Reusing continueDosCombatCast on all three is the migration's assumption, named at the handler. The modern half (C03.M) is located: F250.2 maps WarpCreatureEffect to BaseUnits.CombatEnchantmentFlags indices 6/7/8 behind CombatSpellEffect's slot-89 dispatch and Magic Immunity guard, and F347 supplies the slot-89 admission arm, the tail and the Random(3) range. What remains unverified on both sides is the assumption every debuffs cast step makes, that the card's mark is evidence the cast landed, which CLAUDE.md states as a deliberate deviation rather than a source gap. See Reference docs/DOS reconstructed/F250.3.warp.evidence.md.; pointer=Reference docs/Caster binary/F250.2.combat.evidence.md
    statStep({ id: 'warpAttack:cast', phase: 'debuffs',
      ...(dos ? dosWarpCastBody('warpAttack', version, marked, eyeOfHeaven)
        : modernC03CurseCastBody('warpAttack', version, marked, eyeOfHeaven, handlerAdmits)) }),
    // PROVENANCE[warpDefense:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=the DOS half is located - F250.3 reconstructs SPELLDAT record 89's class-5 routing through the dispatcher [81F4C,81F6F) and the id-89 caller at 0x82D59 to the writer at 0xAE020, whose three OR-stores are battle Combat_Effects 0x0080/0x0100/0x0200 and whose consumers are 131:[90A23,90A66)/[90A66,90AAD)/[90AAD,90ACE) 160:= com1:[90749,90776)/[90776,90795)/[90795,907AA). Two things inside the DOS half stay open and are not defaulted: full admission is outside that unit (the class-5 prefix's opaque 0418:0043 call and the excluded sibling bodies), and the post-cast continuation is version-split - 1.31 and 1.60 call BU_Construct at 0x82DFD and BU_Apply_Battlefield_Effects at 0x82E16 from the id-89 caller's local tail, while CoM 1 jumps from 0x82DAC to the external 0x82E53 boundary and performs none of it, so no recalculation is placed on its cast path. Reusing continueDosCombatCast on all three is the migration's assumption, named at the handler. The modern half (C03.M) is located: F250.2 maps WarpCreatureEffect to BaseUnits.CombatEnchantmentFlags indices 6/7/8 behind CombatSpellEffect's slot-89 dispatch and Magic Immunity guard, and F347 supplies the slot-89 admission arm, the tail and the Random(3) range. What remains unverified on both sides is the assumption every debuffs cast step makes, that the card's mark is evidence the cast landed, which CLAUDE.md states as a deliberate deviation rather than a source gap. See Reference docs/DOS reconstructed/F250.3.warp.evidence.md.; pointer=Reference docs/Caster binary/F250.2.combat.evidence.md
    statStep({ id: 'warpDefense:cast', phase: 'debuffs',
      ...(dos ? dosWarpCastBody('warpDefense', version, marked, eyeOfHeaven)
        : modernC03CurseCastBody('warpDefense', version, marked, eyeOfHeaven, handlerAdmits)) }),
    // PROVENANCE[warpResist:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=the DOS half is located - F250.3 reconstructs SPELLDAT record 89's class-5 routing through the dispatcher [81F4C,81F6F) and the id-89 caller at 0x82D59 to the writer at 0xAE020, whose three OR-stores are battle Combat_Effects 0x0080/0x0100/0x0200 and whose consumers are 131:[90A23,90A66)/[90A66,90AAD)/[90AAD,90ACE) 160:= com1:[90749,90776)/[90776,90795)/[90795,907AA). Two things inside the DOS half stay open and are not defaulted: full admission is outside that unit (the class-5 prefix's opaque 0418:0043 call and the excluded sibling bodies), and the post-cast continuation is version-split - 1.31 and 1.60 call BU_Construct at 0x82DFD and BU_Apply_Battlefield_Effects at 0x82E16 from the id-89 caller's local tail, while CoM 1 jumps from 0x82DAC to the external 0x82E53 boundary and performs none of it, so no recalculation is placed on its cast path. Reusing continueDosCombatCast on all three is the migration's assumption, named at the handler. The modern half (C03.M) is located: F250.2 maps WarpCreatureEffect to BaseUnits.CombatEnchantmentFlags indices 6/7/8 behind CombatSpellEffect's slot-89 dispatch and Magic Immunity guard, and F347 supplies the slot-89 admission arm, the tail and the Random(3) range. What remains unverified on both sides is the assumption every debuffs cast step makes, that the card's mark is evidence the cast landed, which CLAUDE.md states as a deliberate deviation rather than a source gap. See Reference docs/DOS reconstructed/F250.3.warp.evidence.md.; pointer=Reference docs/Caster binary/F250.2.combat.evidence.md
    statStep({ id: 'warpResist:cast', phase: 'debuffs',
      ...(dos ? dosWarpCastBody('warpResist', version, marked, eyeOfHeaven)
        : modernC03CurseCastBody('warpResist', version, marked, eyeOfHeaven, handlerAdmits)) }),
    // PROVENANCE[mindStorm:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=F325 closes the DOS named player binding, target-screen repeat/Illusions refusal, resolver-local Magic/Illusions guards, Combat_Effects 0x0008 store and build-specific continuation. On the modern builds (C03.M) spells.ini [67] fixes group 14, EnchantmentID=14, CastingLocation=255 and Illusion=True, and F250.2 locates the generic combat store at $5CA1F0 and the Illusion guard. Group 14 skips the Magic Immunity guard, so a Magic-Immune target's refusal is F347's target-tail T9, which runs under the CLAUDE.md Immunitycheck ruling (modernUnitCurseImmunityRefusal). The card mark is assumed landed by the calculator convention when no evidenced guaranteed refusal applies.; pointer=Reference docs/DOS reconstructed/F325.evidence.md
    statStep({ id: 'mindStorm:cast', phase: 'debuffs',
      ...(dos ? dosMindStormCastBody(version, marked, eyeOfHeaven)
        : modernC03CurseCastBody('mindStorm', version, marked, eyeOfHeaven, handlerAdmits)) }),
    // The Warlord Conjuring Pact script writes current hit/block stats, not a nausea flag.
    // PROVENANCE[nausea:cast]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=F250.4 identifies Conjuring Pact [343], EncConjuringPact94 and NonMagic=True. UnitCalcPre reads its base combat flag, tests current Fantastic and writes current hit/block stats for nonfantastic units. This synthetic permanent nausea flag and its Magic Immunity refusal are not those source operations. Complete Conjuring Pact admission remains separate from the known script effect.; pointer=Reference docs/Caster binary/F250.4.script-reconciliation.md
    ...(isWarlord ? [statStep({ id: 'nausea:cast', phase: 'debuffs', ...cast('nausea') })] : []),
  ];
}

// The beneficial cast writes the record carries that no roster template can state: True Sight
// (all five engines), Rebuild (Warlord), and — since F244.3d — Resist Magic (all five) and
// Discipline (CoM2 and Warlord). Each is a `buffs`-origin key with no `template` row
// (`stats_origins.js`), so the seed cannot carry it and the cast's own permanent write is a
// step, at the rank every other `buffs` write takes.
//
// All are **UNVERIFIED**, declared rather than exempted (F244.3b review, finding 4). The write is
// the card's mark and has no eligibility gate to cite, and no supported source in this tree
// reconstructs either cast putting its flag on the permanent record. What each pointer names is
// the strongest thing that *is* reconstructed: for True Sight the compiled read of
// `U.EnchantmentFlags[EncTrueSight]`, which proves the permanent record carries the flag; for
// Rebuild the cast block `PROVENANCE[rebuildEffectDerivation]` (`combat_effects.js`) already cites
// for the package it confers. The audited anchors for the *effects* stay on the steps that read
// the flag — `c:trueSight` / `d:trueSight`, and `buffs:rebuild` / `b:rebuild`.
// F244.3d added two more, for the same reason and with the same shape. Resist Magic and Discipline
// each became a record field when the Outlander reform's training grant of it was positioned
// (`training:magitekScience` and `training:militaryDrilling`, `combat_abilities.js`), and neither
// has a `template` row either — both are cast enchantments — so the card's own mark needs a
// `buffs` write of its own or the seed would drop it. Discipline is the one that carries a value
// rather than a flag: the engine has a single `EncDiscipline`, and overland-versus-combat is the
// calculator's distinction, so the cast writes whichever the card states and thereby overrides the
// `overland` the earlier training grant wrote.
// Bless joined them in F244.3g, when the owned Marionette branch's Life-ascension
// `SETENCHANTMENTFLAG(U,EncBless,1,1)` became `b:marionette:ascension:bless` and made `bless` a
// record field. Its control is a cast enchantment with no `template` row, so the same rule applies.
// **`marked` is the marked half alone, for all eight (F252.5).** A `buffs:<key>:cast` step claims
// *the card's cast* put the flag on the permanent record, and only the `ENCHANTMENT_DEFS` half
// states a cast. The parameter used to be the merged card set, which could not support that claim
// for a dual-source key: `invisibility` was re-sourced in F252.3 and the other seven follow here.
// Seven of the eight — True Sight, Resist Magic, Discipline, Rebuild, Haste, Spell Lock, Bless —
// have no `template` row, so no ability control names them and the merged map *was* the marked
// half for each; re-sourcing them moves no number and makes the claim true by construction rather
// than by coincidence of which controls exist today. Adding an ability control for any of the
// seven would have made the old spelling wrong in silence.
//
// It is also no longer the pre-transform map for a *transform* reason. That distinction was
// F244.3d's: the effective map carried the Marionette book package's grants of `resistMagic` and
// `rebuild`, which are not casts. F244.3g positioned all thirty-nine of those grants as steps, so
// no preparation helper writes these ability keys. The marked half is the card's own
// `ENCHANTMENT_DEFS` reading, which no transform touches.
// **The Discipline cast's target gate** (F254.2), from
// `Reference docs/Caster binary/F254.1 Discipline eligibility.md`.
//
// The exclusion both tooltips used to claim is a spell-*targeting* rule and not an effect rule.
// `Reference docs/Caster binary/Units.RecalculateUnits.pas` applies Discipline's whole stat package
// with no `ishero`, `Fantastic`, `race` or `unittype` term — one compiled routine shared by both
// modern builds — so `c:discipline` is right to be ungated and stays so. Every refusal lives in
// `@Spelltargeting@ValidUnitSpellTarget` (`$0053DB78`, reconstructed for F264.1 in
// `Reference docs/Caster binary/F264.1.evidence.md`) at cast time, which is this step.
//
// Two arms of that routine bear on Discipline, selected by its `spells.ini` row:
//   * `SpellTypeGroup=15` (`SGUnitBuffNormalUnit`) takes the group-15 arm at `$0053DC9A`, which
//     refuses a target whose **permanent** `Fantastic` is set (`SPTMustBeNormal`). Both builds:
//     base CoM2's `[221] Discipline` and Warlord's `[221] Tactical Drill` / `[271] Discipline` all
//     carry group 15.
//   * `NonHero=True` takes the table-driven arm at `$0053DF46`, which refuses a hero on the
//     **permanent** `ishero` (`SPTNoHeroes`). **Base CoM2 only** — neither Warlord Discipline row
//     carries `NonHero`, and Warlord's Discipline demonstrably reaches heroes by other routes
//     (Power of Life, Mystic Surge), so a hero term there would be a defect and not a refinement.
//
// Both reads are positional, not hoisted. `ctx.base` does not exist at this rank — `a:baseCopy`
// (`stats_sequence.js`) publishes it four phases later — and is not what the engine reads anyway:
// `buffs` *is* the permanent-record phase, so the running `u.fantastic` here **is**
// `BaseUnits[u].Fantastic` as of this cast. The precedent is `naturalSelectionEligibleAt`
// (`stats.js`), not F263's `ctx.base` gates. `buffs:destiny` sets the flag and ranks *after* this
// step in both modern manifests (`stats_manifests.js`); `buffs:spiritLink:fantastic` clears it and
// ranks after it in the Warlord manifest, the only one that carries it (`SCOPE_WARLORD`,
// `steps.js`). Under the chain's declared cast order a Discipline cast that precedes
// Apotheosis therefore lands, which is the ruling and not an accident. `u.ishero` is written by no
// step, so its position is immaterial.
//
// `training:militaryDrilling` (`combat_abilities.js`) is deliberately untouched by this: none of
// Warlord's five non-cast routes to the flag tests hero, and its Fantastic term is F245's declared
// hybrid rather than a match for either entrance.
function disciplineCastTargetAdmitted(u, version) {
  const isWarlord = isWarlordVersion(version);
  if (u.fantastic) return false;
  return isWarlord ? true : !u.ishero;
}

// Native enchantment carrier identities, shared by presence writes and readers.
//
// C09.a.D widens an entry with an optional `versions` list: the builds whose records carry this
// enchantment at all. The shape is additive — every entry keeps its `dos` mask and its `modern`
// flag name, so the seven `.dos` arithmetic sites and `FLAME_BLADE_FIELD`'s aliasing by both
// `flameBlade` and `fieryBlade` are untouched — and an entry naming no `versions` is carried by
// all five, which is what every pre-existing entry means today.
//
// **The list states presence, not a differing mask value.** No key's mask differs between builds;
// what differs is whether the build has the carrier at all, and for two of this row's three keys
// it does not. `UE_FOCUS_MAGIC = UE_STONE_SKIN` (0x0800) and `UE_ORIHALCON = UE_GIANT_STRENGTH`
// (0x08000000) are `#define` aliases in `unitcalc.c` (:42, :58), so a raw-bit presence test for
// Stone Skin or Giant Strength against a CoM 1 record would read Focus Magic's or Orihalcon's bit
// and answer a different question. Reading every mask through `unitEnchantmentFieldFor` below is
// what makes that unrepresentable rather than merely avoided — and "unrepresentable" is a claim
// the entry itself has to carry, because the accessor is *not* the only expression that indexes
// this map. Eleven sites still read `UNIT_ENCHANTMENT_FIELDS[key]` directly (`cast_execution.js`,
// `stats.js`, this file), each from a fixed key list that happens to exclude these keys, so
// convention alone would leave the guarantee resting on those lists never growing. A
// version-scoped entry therefore answers `versions` and nothing else: its `dos` and `modern`
// getters halt, and the accessor resolves the entry against a version to reach the value.
// `ability_origins` pins the guard so removing it goes red rather than quiet.
const CARRIER_BEHIND_ACCESSOR = new WeakMap();
function versionScopedCarrier(fields, versions) {
  const guard = name => {
    throw new Error(`UNIT_ENCHANTMENT_FIELDS: '${name}' was read directly off a version-scoped `
      + 'enchantment carrier. Read it through unitEnchantmentFieldFor(key, version), which answers '
      + 'null where the build compiles no such carrier: the raw bit belongs to whichever effect '
      + 'reused the slot (CoM 1 reuses 0x0800 for Focus Magic and 0x08000000 for Orihalcon).');
  };
  const entry = Object.freeze({ versions,
    get dos() { return guard('dos'); }, get modern() { return guard('modern'); } });
  CARRIER_BEHIND_ACCESSOR.set(entry, Object.freeze({ ...fields, versions }));
  return entry;
}
const FLAME_BLADE_FIELD = Object.freeze({ modern: 'EncFlameBlade', dos: 0x00100000 });
// Stone Skin and Giant Strength are compiled into the two MoM builds alone: CoM 1 dropped both
// blocks and reused their slots (`unitcalc.c`, the Iron Skin block at com1:0x8F71F has no
// `else if (ench & UE_STONE_SKIN)` arm and no Giant Strength block follows), and the modern
// engine has neither — `Units.RecalculateUnits.pas` names `EncIronSkin` ($005A091D) and no
// `EncStoneSkin` or `EncGiantStrength` anywhere.
// C09.c.D / C09.c.M: the CoM-family half of the same hazard. CoM 1 renamed nine enchantment
// slots and 0x80 is one of them, so a build outside this scope holds a different effect in it.
// C05.b.M: the two builds that hold a No Heal enchantment flag at all. The DOS engines write the
// race directly and allocate no bit for it.
const UNIT_ENCHANTMENT_FIELDS = Object.freeze({
  resistElements: { modern: 'EncResistElements', dos: 0x0200 },
  elementalArmor: { modern: 'EncElementalArmor', dos: 0x0400 },
  trueSight: { modern: 'EncTrueSight', dos: 0x00400000 },
  bless: { modern: 'EncBless', dos: 0x02000000 },
  holyArmor: { modern: 'EncHolyArmor', dos: 0x20000000 },
  invulnerability: { modern: 'EncInvulnerability', dos: 0x80000000 },
  flameBlade: FLAME_BLADE_FIELD,
  // Fiery Blade names the permanent-source publication of this same native enchantment.
  fieryBlade: FLAME_BLADE_FIELD,
  guardianWind: { modern: 'EncGuardianWind', dos: 0x00000002 },
  transmuteEquipment: { modern: 'EncTransmuteEquipment' },
  rust: { modern: 'EncRust' },
  // C09.a.D / C09.a.M. Iron Skin is the one of the three every build carries: `UE_IRON_SKIN`
  // 0x1000 in all three DOS builds (131:0x8F4C8, com1:0x8F71F) and `EncIronSkin` = 21 in both
  // modern ones (`MASTER.CAS`, `Units.RecalculateUnits.pas` $005A091D).
  ironSkin: { modern: 'EncIronSkin', dos: 0x1000 },
  stoneSkin: versionScopedCarrier({ dos: 0x0800 }, SCOPE_MOM),
  giantStrength: versionScopedCarrier({ dos: 0x08000000 }, SCOPE_MOM),
  // C09.b.D / C09.b.M. Lionheart is carried by all five: `UE_LION_HEART` 0x04000000 on the three
  // DOS engines — a slot no build reuses, unlike its Stone Skin and Giant Strength neighbours —
  // and `EncLionheart` = 43 in both modern ones (`Units.RecalculateUnits.pas` $005A04A9).
  lionheart: { modern: 'EncLionheart', dos: 0x04000000 },
  // Endurance is *not* a scoped carrier, and that is the opposite of the pair above. All three
  // DOS builds hold it at the same bit — `UE_ENDURANCE` 0x00002000 (`unitcalc.c`:44), one header
  // covering all three, with items granting it on MoM at 131:0x8E201 — so no build reuses the
  // slot and a raw-bit read answers Endurance's own question everywhere. What MoM lacks is the
  // *stat block*, not the carrier: `defense += 2` is com1:0x8F439 alone (`unitcalc.c`:991-995),
  // and MoM's one consumer of the bit is movement, `moves2 += 2` at 131:0x9860E
  // (`unitcalc.c`:1800-1801), which this calculator does not model. CP 1.60's extra to-block
  // line at 160:0x8F02D is `NOT EXECUTED` (`unitcalc.c`:2459-2460). The stat-side scope is
  // therefore carried where it belongs — `buffs:endurance:cast` and `c:endurance` are
  // SCOPE_COM_PLUS (`steps.js`), and the origin table gives the key no MoM row, so a MoM card
  // stating Endurance halts in `seedNonStatRecordFields` (F253.1).
  endurance: { modern: 'EncEndurance', dos: 0x00002000 },
  // C09.c.D / C09.c.M. Land Linking is a *scoped* carrier, and for Stone Skin's reason rather
  // than Endurance's: CoM 1 renamed the slot, so the bit means something else on MoM.
  // `UE_LAND_LINK` is a `#define` alias of `UE_PATH_FINDING` 0x00000080 (`unitcalc.c`:36-37), and
  // a raw-bit presence test against a MoM record would answer Path Finding's question instead of
  // this one. MoM also compiles no Land Link block at all, on a **branch scan rather than an
  // address annotation**: `unitcalc.c` splits `BU_Apply_Specials` by the preprocessor, MoM/CP
  // holding `:736-968` and CoM 1 `:970` onward, and a scan of `:736-968` for
  // `UE_PATH_FINDING|UE_LAND_LINK|0x00000080` returns nothing. The annotations cannot be read for
  // this: the CoM 1 branch header (`:970-972`) states that every statement in that branch is
  // `131:— 160:—` and carries the com1 address alone, so a com1-only annotation on the Land Link
  // block is the branch convention, not evidence about MoM. MoM's use of the bit is movement,
  // which this calculator does not model. `EncLandLink` = 19 in both modern builds
  // (`SharedConstants.pas`:754, `MASTER.CAS`).
  //
  // The item-power namespace collides on the same number — `IP_PATHFINDING` 0x80 with
  // `IP_COM1_LAND_LINK` as its CoM 1 alias (`unitcalc.c`:248-249) — and the DOS presence test ORs
  // `item_enchantments`, so the accessor guard is what keeps that read build-correct too.
  //
  // The scope is CoM-family-wide even though the CoM2-named control is hidden on Warlord: Nature
  // Link is a rename of this same calc key and writes this same flag, so Warlord carries it.
  landLinking: versionScopedCarrier({ dos: 0x80, modern: 'EncLandLink' }, SCOPE_COM_PLUS),
  // C05.a.D / C05.a.M. Animate Dead is a *scoped* carrier for Land Linking's reason rather than
  // Endurance's: the two DOS engine families hold different effects in bit 0x10, so a raw-bit read
  // against a MoM record would answer Black Channels' question. `unitcalc.c`:32-33 is the header -
  // `#define UE_BLACK_CHANNELS 0x00000010UL` with `#define UE_ANIMATED UE_BLACK_CHANNELS`
  // annotated `CoM 1 alias` - and the two blocks sit in **mutually exclusive preprocessor
  // branches**, which is what settles it: `BU_Apply_Specials` splits at `unitcalc.c`:736
  // (`#if BUILD == MOM131 || BUILD == CP160`, through `:968`) and at `:970`
  // (`#elif BUILD == COM1`, through `:1205`). Black Channels is `:768`, inside the first; Animated
  // is `:1031`, inside the second. They are not one block under two names, and their writes
  // differ: MoM's is melee +2 / ranged +1 / defence +1 / **resistance +1** with Illusion, Cold and
  // Poison Immunity, CoM 1's is melee +1 / ranged +1 / defence +1 / **to-hit +1** with Weapon
  // Immunity and Death, Cold and Illusion Immunity, and no resistance term at all.
  //
  // The `com1:0x8F4D0` on the MoM block's own annotation header at `:768` is the branch
  // convention and not a claim about CoM 1: com1:0x8F4D0 is separately annotated on the CoM 1
  // Animated block at `:1030`, which is the block that address belongs to.
  //
  // MoM is therefore outside the scope because it holds no Animate Dead carrier *at all*, not
  // merely no block for one. C05.b.D is blocked on exactly that, and the census instruction is
  // "131/160 Animate Dead cast backing store remains G-C; never identify it with C1 Animated
  // merely by label" (`Reference docs/Stat derivation control census.md`). MoM's `animated`
  // control keeps the marked route it has always had.
  //
  // `EncAnimated` = 50 in both modern builds (`Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"EncAnimated = 50;"` base, `MASTER.CAS~"EncAnimated = 50;"` Warlord,
  // `SharedConstants.pas`:785).
  animated: versionScopedCarrier({ dos: 0x10, modern: 'EncAnimated' }, SCOPE_COM_PLUS),
  // C04.D. The MoM complement of the entry directly above, and deliberately carrying no second
  // copy of its evidence: the `animated` comment is the one home for the 0x10 slot, the
  // `#define` alias and the two mutually exclusive `BU_Apply_Specials` branches. What this entry
  // adds is only the other side of that same fact — the two MoM builds hold Black Channels in the
  // bit, so they are the `versions` list, and CoM 1 holds Animated while the modern engines
  // allocate no Black Channels flag at all.
  blackChannels: versionScopedCarrier({ dos: 0x10 }, SCOPE_MOM),
  // C05.b.M. No Heal is the modern engines' carrier and theirs alone, and that asymmetry is the
  // finding rather than a scope convenience. `EncNoHeal` = 62 in both modern builds
  // (`SharedConstants.pas`:797, `Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"EncNoHeal = 62;"` base and `MASTER.CAS~"EncNoHeal = 62;"` Warlord); the Raise Dead cast writes
  // it on the permanent record's combat layer (`Spells.InitializeCombatSpellcasting.pas`:85, byte
  // write $005CD265) and the conversion at $005A0420 is its only reader.
  //
  // CoM 1 holds no such flag at all, which is why this entry is version-scoped rather than given a
  // `dos` mask: its Mystic Surge block writes the race during recalculation (`unitcalc.c`:1118,
  // com1:0x8F79E) and its Raise Dead writes it at the resurrection site (`combat.c`:5325,
  // com1:0xAB2B8), each directly, with no enchantment bit between them. A `dos` mask here would
  // have to name a bit no DOS build allocates.
  //
  // The entry is keyed by the calc key and names the engine flag, as `fieryBlade` above is: no
  // engine flag is called Raise Dead, and `EncNoHeal` is what its cast writes.
  raiseDead: versionScopedCarrier({ modern: 'EncNoHeal' }, SCOPE_MODERN),
  // C01.D. Righteousness is a *scoped* carrier for Stone Skin's reason rather than Endurance's:
  // CoM 1 renamed the slot, so the bit means something else there. `UE_SHADOW_ATTACK` is a
  // `#define` alias of `UE_RIGHTEOUSNESS` 0x40000000 (`unitcalc.c`:61-62), recorded again as the
  // repurposing in `R6.1a.evidence.md`:316 and `R6.1g.evidence.md`:206, so a raw-bit presence test
  // against a CoM 1 record would answer Shadow Attack's question instead of this one. The control
  // is offered on the two MoM builds alone for the same reason (`enchantments.js`, `MoM only`).
  //
  // The consumers read the three-carrier OR, which is what `unitEnchantmentPresent` computes:
  // `Combat_Effective_Resistance` builds `_UNITS[].enchantments | item_enchantments |
  // bu->enchantments` at 131:0x99015..0x99039 and adds +30 against Chaos or Death at
  // 131:0x990C7/0x990D5 (`combat.c`:2059-2064); `Battle_Unit_Defense_Special` builds the same OR
  // at 131:0x9A597..0x9A5D2 and sets `DEF_SPECIAL_FULL` at 131:0x9A728 / 160:0x9A728
  // (`combat.c`:2391-2409); the damage entry tests it at 131:0x870D4 (`combat.c`:2620-2622); and
  // MoM's spell-target test rejects a Chaos or Death spell at 131:0x80DBB..0x80E53
  // (`combat.c`:1698-1702).
  //
  // **1.31 and CP 1.60 read different carrier sets in one of those four**, and the calculator does
  // not model the difference. 1.31's `Battle_Unit_Defense_Special` tests the permanent record and
  // the battle mask only — `(_UNITS[bu->unit_idx].enchantments & UE_RIGHTEOUSNESS) ||
  // (bu->enchantments & UE_RIGHTEOUSNESS)`, 131:0x9A6D6..0x9A720 — while CP 1.60 folds the test
  // onto the three-carrier OR at 160:0x9A6D6, leaving 1.31's block as an unreachable orphan
  // (`R6.2e.evidence.md`:312-360, :797). The two agree except on an *item*-sourced Righteousness,
  // which this calculator has no source for: hero equipment is post-MVP (CLAUDE.md), no item power
  // grants the bit outside `Apply_Item_Powers` at 131:0x8E42A (`unitcalc.c`:1442), and no card
  // states it. So the divergence is unobservable here rather than resolved.
  righteousness: versionScopedCarrier({ dos: 0x40000000 }, SCOPE_MOM),
  // C01.M. Resist Magic is the **opposite** of the four scoped entries above: every one of the
  // five builds allocates the slot and no build reuses it, so the entry names both identities and
  // takes no `versions` list. `UE_RESIST_MAGIC` is 0x00040000 on all three DOS engines
  // (`unitcalc.c`:47, one header covering all three, with no CoM 1 alias line beside it - contrast
  // `UE_STONE_SKIN`/`UE_FOCUS_MAGIC` at :41-42 and `UE_RIGHTEOUSNESS`/`UE_SHADOW_ATTACK` at
  // :61-62), and `EncResistMagic` = 23 in both modern ones (`Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"EncResistMagic = 23;"` base, `MASTER.CAS~"EncResistMagic = 23;"`
  // Warlord, `SharedConstants.pas`:758, re-declared at `Combat.ResolutionHelpers.pas`:54).
  //
  // **Only the modern half is migrated.** C01.M owns the modern cell; the DOS cell is C01.D's and
  // is still unbuilt, so the three DOS builds keep the scalar `resistMagic` route
  // `buffs:resistMagic:cast` writes there, and no DOS reader asks `unitEnchantmentPresent` for
  // this key. The `dos` mask is recorded anyway because withholding it is the one thing this map
  // cannot do honestly: a `versionScopedCarrier` naming the modern builds would assert that MoM
  // and CoM 1 hold no Resist Magic carrier, and `unitEnchantmentPresent` would then answer `false`
  // for a bit those engines really do allocate.
  //
  // The modern consumer is the aggregate read rather than a layer read:
  // `if (realm <> 0) and Units[i].EnchantmentFlags[EncResistMagic]` at
  // `Combat.ResolutionHelpers.pas`:128, which `attackSpecific:effectiveResistance:resistMagic`
  // (`combat_effects.js`) owns.
  resistMagic: { modern: 'EncResistMagic', dos: 0x00040000 },
  // C01.M.b. Invisibility is unscoped for Resist Magic's reason, surveyed separately: every
  // build allocates the slot and none reuses it. `UE_INVISIBILITY` is 0x00008000 on all three DOS
  // engines (`unitcalc.c`:45, no alias line beside it; written by the item accumulation for all
  // three at `:1412-1413`, 131:0x8E23A / com1:0x8E20D), and `EncInvisibility` = 28 in both modern
  // ones (`Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"EncInvisibility = 28;"` base,
  // `MASTER.CAS~"EncInvisibility = 28;"` Warlord). Only the modern half is migrated;
  // C01.D owns the DOS cell and the DOS `buffs:invisibility:cast` keeps its scalar write.
  //
  // The key is **dual-source**, and the two halves are two engine fields rather than one: the
  // innate half is `UnitT.invisible` (+$0D5), which the template seed carries, and the cast half
  // is this flag, which the modern engine turns into that same field at region c
  // (`if U.EnchantmentFlags[EncInvisibility] then U.invisible := True`,
  // `Units.RecalculateUnits.pas`:1485, $0059E7B6..$0059E810) - `c:invisibility:enchantment`.
  // So the seed keeps writing the scalar for the innate half even though the key has a carrier.
  invisibility: { modern: 'EncInvisibility', dos: 0x00008000 },
  // C01.M.c. Magic Immunity is unscoped for the same reason: `UE_MAGIC_IMMUNITY` is 0x00080000 on
  // all three DOS engines (`unitcalc.c`:48, no alias line beside it), and `EncMagicImmunity` = 30
  // in both modern ones (`Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"EncMagicImmunity = 30;"`
  // base, `MASTER.CAS~"EncMagicImmunity = 30;"` Warlord). Only the modern half is migrated; C01.D owns
  // the DOS cell and the DOS `immunities:magicImmunity:marked` keeps its scalar write.
  //
  // Dual-source like Invisibility: the innate half is `UnitT.magicimmunity` (+$C6), which the
  // template seed carries, and the cast half is this flag, which the modern engine turns into that
  // same field at region c (`if U.EnchantmentFlags[EncMagicImmunity] then U.magicimmunity := True`,
  // `Units.RecalculateUnits.pas`:1667-1668, $0059FDED..$0059FE47) - `c:magicImmunity:enchantment`.
  magicImmunity: { modern: 'EncMagicImmunity', dos: 0x00080000 },
  // C02.M. Shatter is a *scoped* carrier, and its scope is the one shape none of the entries
  // above has: the two DOS engine families do hold the curse, but they hold it in a **different
  // address space**, not in a reused slot of this word. `DOS_COMBAT_EFFECT_FIELDS` below is their
  // home — `BUE_SHATTER` `0x0010` in `BATTLE_UNIT.Combat_Effects` — so giving this entry a `dos`
  // mask would name a bit of the enchantment word that Shatter never occupies, and `0x0010` there
  // is Black Channels on MoM and Animated on CoM 1 (the `animated` entry above is the one home for
  // that slot). The nearest precedent is `raiseDead`: a `versions` list naming the modern builds
  // and no `dos` mask at all. The difference is why — `raiseDead`'s DOS engines write the race
  // directly with no carrier between, while these write a carrier this map cannot address.
  //
  // `EncShatter` = 11 in both modern builds (`Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"EncShatter = 11;"` base, `MASTER.CAS~"EncShatter = 11;"` Warlord,
  // `SharedConstants.pas`:746), and the consumer is the aggregate read
  // `if U.EnchantmentFlags[EncShatter] then` (`Units.RecalculateUnits.pas`:2341), which
  // `c:shatter` owns.
  shatter: versionScopedCarrier({ modern: 'EncShatter' }, SCOPE_MODERN),
  // C02.M.b. Slot [162] in both modern builds uses EncWeakness=13 and a combat-only layer;
  // base CoM2 assigns group 13 and Warlord assigns group 14. The DOS builds carry Weakness in
  // BATTLE_UNIT.Combat_Effects, which this enchantment-word map cannot address.
  weakness: versionScopedCarrier({ modern: 'EncWeakness' }, SCOPE_MODERN),
  blackSleep: versionScopedCarrier({ modern: 'EncBlackSleep' }, SCOPE_MODERN),
  // C03.M. Vertigo [53] and Mind Storm [67] take their `spells.ini` `EnchantmentID` (25, 14) and
  // Warp Creature [89] the three indices `WarpCreatureEffect` stores (6/7/8, $5C8E9C..$5C8EBA);
  // the names are `MASTER.CAS`'s in both builds (`EncWarpAttack = 6`, `EncWarpDefense = 7`,
  // `EncWarpResist = 8`, `EncMindStorm = 14`, `EncVertigo = 25`). Scoped to the modern builds for
  // Weakness' reason: the DOS builds carry all
  // five in `BATTLE_UNIT.Combat_Effects` (C03.D, C03.D.b, C03.D.c).
  vertigo: versionScopedCarrier({ modern: 'EncVertigo' }, SCOPE_MODERN),
  mindStorm: versionScopedCarrier({ modern: 'EncMindStorm' }, SCOPE_MODERN),
  warpAttack: versionScopedCarrier({ modern: 'EncWarpAttack' }, SCOPE_MODERN),
  warpDefense: versionScopedCarrier({ modern: 'EncWarpDefense' }, SCOPE_MODERN),
  warpResist: versionScopedCarrier({ modern: 'EncWarpResist' }, SCOPE_MODERN),
  // C10.a.M. Haste takes Shatter's scope for Shatter's reason, with the sign of the effect
  // reversed: the three DOS engines do carry Haste, but in `BATTLE_UNIT.Combat_Effects`
  // (`DOS_COMBAT_EFFECT_FIELDS.haste`, `BUE_HASTE` `0x0800`, which C10.a.D migrated), an address
  // space this map's `dos` masks cannot name. `0x0800` in the *enchantment* word is Stone Skin on
  // MoM and Focus Magic on CoM 1 (`unitcalc.c`:41-42, and the `stoneSkin` entry above is the one
  // home for that slot), so a `dos` mask here would name a bit Haste never occupies.
  //
  // `EncHaste` = 15 in both modern builds (`Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"EncHaste = 15;"` base, `MASTER.CAS~"EncHaste = 15;"` Warlord,
  // `SharedConstants.pas`:750, re-declared at `Combat.PerformAttacks.pas`:41). The consumers read
  // the aggregate, which is what `unitEnchantmentPresent` answers for a modern build:
  // `if Units[au].EnchantmentFlags[EncHaste] then j := 2` at `Combat.PerformAttacks.pas`:95
  // ($005B33E2, the ranged repeat) and again at :152 ($005B3772, the attacker gaze/breath/thrown
  // repeat), which `combat.js`:117-118 owns through the granted-ability projection.
  haste: versionScopedCarrier({ modern: 'EncHaste' }, SCOPE_MODERN),
  // C10.b.D / C10.b.M. CoM 1 allocates UE_FOCUS_MAGIC=0x0800 while both modern builds allocate
  // EncFocusMagic=49. The two MoM builds are deliberately outside this carrier: their 0x0800 is
  // Stone Skin. F326 binds the CoM 1 player cast to the battle `enchantments` layer and its target
  // screen tests the union of that word, `item_enchantments` and the persistent unit word.
  focusMagic: versionScopedCarrier({ modern: 'EncFocusMagic', dos: 0x00000800 }, SCOPE_COM_PLUS),
  // C10.c.D / C10.c.M. CoM 1 and the modern builds share the control but not the native layer.
  // F327 proves UE_SPELL_LOCK=0x00004000 in CoM 1's persistent/item/battle enchantment words and
  // the player cast's exact battle-layer write. The two MoM builds remain outside the scope.
  spellLock: versionScopedCarrier({ modern: 'EncSpellLock', dos: 0x00004000 }, SCOPE_COM_PLUS),
  // C10.d.D. CoM 1 aliases this slot with MoM's Eldritch Weapon, so the scope is as important as
  // the literal mask. F328 binds Mystic Surge record 94 to the class-1 battle-layer writer and
  // its three-carrier duplicate test. C10.d.M adds the modern carrier: `spells.ini` [94] is
  // `EnchantmentID=32` in both modern builds and `EncMysticSurge = 32` in both `MASTER.CAS`, and
  // the compiled group-1 combat store writes it into `BaseUnits[].CombatEnchantmentFlags`
  // ($5C9FD3, `Caster binary/F250.2.combat.evidence.md`). The recalculation block reads the
  // aggregate (`Units.RecalculateUnits.pas`, `if U.EnchantmentFlags[EncMysticSurge]`).
  mysticSurge: versionScopedCarrier({ modern: 'EncMysticSurge', dos: 0x00200000 }, SCOPE_COM_PLUS),
});

// C02.D. The DOS battle-unit effects do **not** live in the map above, and the separation is the
// engine's rather than this file's convenience: `UNIT_ENCHANTMENT_FIELDS`' `dos` masks name bits
// of the 32-bit enchantment word that `_UNITS[].enchantments`, `bu->item_enchantments` and
// `bu->enchantments` all share, which is what `unitEnchantmentPresent` ORs. A battle curse is
// stored nowhere in that word. It is stored in `BATTLE_UNIT.Combat_Effects`, a separate 16-bit
// battle-unit field at `+0x22` (`combat.c`:5995) whose bit list is `unitcalc.c`:107-118, repeated
// for the two names `combat.c` needs at `combat.c`:76 and `:151` with the same values. Giving
// these keys a `dos` mask would put them in the wrong address space, exactly as C04.D declined to
// put the Chaos Channels mutation bits there.
//
// The word is **not version-scoped**: `unitcalc.c`:107 is one header covering all three DOS
// builds, and every consumer block below reads the same bit on each — 131:0x90AD1, 160:0x90AD1
// and com1:0x907DC all test `BUE_SHATTER`. No build reuses a slot here, so a raw-bit read answers
// the same question everywhere and no `versions` list is needed.
//
// C02.D.b adds Weakness's 0x0020 and C02.D.c adds Black Sleep's 0x0040. C03.D adds the three
// Warp Creature bits; C03.D.b adds Vertigo's 0x0001 and C03.D.c adds Mind Storm's 0x0008.
//
// C10.a.D adds `haste`, and it is the **first beneficial** effect in this word. That is the
// engine's arrangement rather than a reclassification: `unitcalc.c`:107-118 is one bit list, and
// `BUE_HASTE` `0x0800` sits in it beside the curses with no separating layer. So the word is not
// "the DOS battle curses" any more, and the name it carries — `Combat_Effects` — is the engine's
// own. Nothing about the accessors changes; what changes is that `dosCombatEffectPresent` is now
// also asked a friendly question.
const DOS_COMBAT_EFFECT_FIELDS = Object.freeze({
  // SPELLDAT record 53 names Vertigo with class 13 and effect mask 0x0001 in all three DOS
  // builds (F250.3.mind-truesight.raw.md); the consumers test BUE_VERTIGO in unitcalc.c:3761-3774.
  vertigo: 0x0001,
  // SPELLDAT record 67 supplies class 14, Sorcery and low effect mask 0x0008 in all three
  // builds. The class-14 writer ORs this mask into battle +0x22 at 0x82520, and the
  // recalculation consumers test BUE_MIND_STORM (F250.3.mind-truesight.evidence.md).
  mindStorm: 0x0008,
  // A32 binds the bit to the spell twice over: the identical executable `Combat_Effects` table at
  // `0x2D27E` has entry 4 at `0x2D2A6` naming `Shatter` with mask `0x0010`, and all three
  // `SPELLDAT.LBX` files give record 88 class byte `+0x15 = 0x10` (class 16, the mundane curse)
  // and effect word `+0x20 = 0x00000010` — the word the generic class-13/16 resolver ORs into
  // (`A32.evidence.md` calls it a dword; `A32_spell_effect_mask` reads `uint16_t`, `combat.c`:1620)
  // the field at `131:0x822E5` (`A32.evidence.md`, *Data binding*; `combat.c`:1780).
  shatter: 0x0010,
  // C02.D.b. SPELLDAT record 162 names Weakness as class 13 with effect mask 0x0020 in all
  // three DOS builds. F322 reconstructs the generic writer's OR into `Combat_Effects`; the
  // consumer tests `BUE_WEAKNESS` in unitcalc.c:3777-3806 on those same builds.
  weakness: 0x0020,
  // C02.D.c. SPELLDAT record 165 names Black Sleep as class 13, Death realm, with effect mask
  // 0x0040 in all three builds. F323 binds the named player admission and successful generic OR
  // store to this same BATTLE_UNIT.Combat_Effects bit. Combat and direct-spell readers consume
  // the bit without a recalculation-produced scalar.
  blackSleep: 0x0040,
  // C03.D. Warp Creature's three, bound the same way twice over. `unitcalc.c`:113-115 names
  // `BUE_WARPED_ATTACK` `0x0080`, `BUE_WARPED_DEFENSE` `0x0100` and `BUE_WARPED_RESIST` `0x0200`
  // from the consumer side, and F250.3's reconstruction of the spell's own writer at `0xAE020`
  // ORs those same three masks from the producer side, matching them consumer-for-consumer
  // (`F250.3.warp.evidence.md`, *Result*): `131:[90A23,90A66)` `160:=` `com1:[90749,90776)` for
  // Attack, `131:[90A66,90AAD)` `com1:[90776,90795)` for Defense and `131:[90AAD,90ACE)`
  // `com1:[90795,907AA)` for Resistance. The record is SPELLDAT 89, class 5, realm byte 2 in
  // every build, routed through the dispatcher at `[81F4C,81F6F)` to the class-5 table entry at
  // `0x82B84` and the id-89 caller at `0x82D59`.
  //
  // Three keys for one spell, and the three-way split is the calculator's control surface rather
  // than the engine's: the engine has one Warp Creature whose writer chooses among three masks,
  // and the card states which of the three landed. `dosWarpCastBody` is the one home for why that
  // is a faithful reading.
  warpAttack: 0x0080,
  warpDefense: 0x0100,
  warpResist: 0x0200,
  // C10.a.D. Haste, and the binding here is **consumer-side only** — which is a weaker binding
  // than Shatter's or Warp's, and is named as such rather than dressed up. `unitcalc.c`:117 gives
  // `BUE_HASTE` `0x0800`, `combat.c`:77 repeats it, and the four reads that make Haste mean
  // anything all test this bit of this word in every build that compiles them:
  // the ranged repeat at `131:0x9935C 160:= com1:=` (`combat.c`:3743), the thrown/breath repeat at
  // `131:0x994FD..0x99517 160:= com1:=` (`combat.c`:3848), the defender counter repeat at
  // `131:0x99857 160:= com1:—` (`combat.c`:4004, the MoM-only arm the deliberate CoM 1 difference
  // records) and the attacker melee repeat at `131:0x9996C 160:= com1:=` (`combat.c`:4066).
  // CoM 1's movement doubling at `com1:0x9F23D/0x9F243` (`unitcalc.c`:1927) reads the same bit and
  // is out of scope.
  //
  // What is **not** here is a producer that is this cast. The one reconstructed writer of the bit
  // is a hero item's Haste power inside the recompute — `if (_ITEMS[item_idx].Powers & IP_HASTE)
  // bu->Combat_Effects |= BUE_HASTE` at `131:0x9021F 160:= com1:=` (`unitcalc.c`:3418) — which the
  // census names as a separate producer and says outright is not this step's writer (*Stat
  // derivation control census*, the `enchantment:haste ← hero item Haste power` row). Equipment is
  // out of scope, so nothing models it; it is named because it is why an observed Haste bit cannot
  // be attributed to a cast in the engine, and because it ORs into the same word this step writes,
  // which is what makes the cast's write survive a recompute rather than be rebuilt by one.
  //
  // The census keeps this cell at `G-C` — "the particular cast's full validator, backing-store
  // grant/clear write and caller-to-recalc boundary have not been located in this reading". The
  // migration does not change that, and the handler (`cast_execution.js`) is where the admission
  // it uses instead is stated. What the migration does claim is narrower and is fully evidenced:
  // the DOS store for Haste is this bit of this word, not a scalar the engine has no field for.
  haste: 0x0800,
});

// The one accessor for a DOS battle-effect bit. An unknown key halts for
// `unitEnchantmentFieldFor`'s reason: a typo is a wiring mistake, not an absent effect.
function dosCombatEffectFieldFor(key) {
  const mask = DOS_COMBAT_EFFECT_FIELDS[key];
  if (!mask) {
    throw new Error(`dosCombatEffectFieldFor: '${key}' has no DOS Combat_Effects bit. The map `
      + 'holds the migrated battle effects only (DOS_COMBAT_EFFECT_FIELDS, '
      + 'Calculator/stats_identity.js); an unmigrated one still takes its scalar record field.');
  }
  return mask;
}

// Whether the effect stands on the battle unit at this position. `Combat_Effects` is the whole
// carrier — there is no second layer to OR, unlike the enchantment word's three — and the field
// is fail-loud rather than defaulted: a record without it has not been through the DOS load
// clear, and answering `false` would invent the answer.
function dosCombatEffectPresent(record, key) {
  const mask = dosCombatEffectFieldFor(key);
  const word = record && record.Combat_Effects;
  if (!Number.isInteger(word)) {
    throw new TypeError(`dosCombatEffectPresent: Combat_Effects=${describeStatedValue(word)}; `
      + 'expected the integer battle-unit effect word the DOS load clears to 0');
  }
  return !!(word & mask);
}

// C02.D. Shatter's DOS target class: the class-16 human target predicate, as one rule with one
// home. Its callers are `dosShatterCastBody` above and the C02.D handler's admission
// (`cast_execution.js`) - the cast on each execution path, which F308.4 established is where the
// engine asks it; this function owns *what the engine asks*.
//
// The human cast dispatches SPELLDAT class 16 to target type 11 and admits it only for an enemy
// battle unit whose live `BATTLE_UNIT.race` is below `RACE_FIRST_FANTASTIC` (`combat.c`:1753-1764,
// `A32_human_shatter_target`, `131:0x85F0F..0x85F50 160:= com1:=`; A32 finding 1, matching
// "Target: one normal unit", `Reference docs/CoM helptext.txt`:612). Heroes stay eligible because
// their race byte is mundane, which A32 states outright: "no Shatter path rejects `Hero_Slot >= 0`".
//
// The **controller** half of that helper is not a term here. `bu->controller_idx == 0` rejects the
// caster's own units, so the test the engine makes is "the target is not mine"; the calculator has
// one unit and one card, a curse's caster is by construction the other player, and every cast
// record it builds carries `owner_idx: 0` (`cast_execution.js`). So the term is satisfied by
// construction rather than modelled, and spelling it as `controller_idx !== 0` — the buff
// handlers' test inverted — would refuse every card instead.
//
// The race read is the byte, not the Fantastic flag, and that is a change of answer rather than of
// spelling: a non-Fantastic unit carrying a realm race (Sanctify's `u.race = 'Life'`, or a
// `normal_death` card) has a race byte at or above 15 and the engine refuses it, while the
// `isNormalUnitType(unitTypeAt(u))` term this replaces admitted it. `dosRaceByteForGate` is the
// one home for that comparison (G05.D).
//
// **A32 says no calculator change is needed here, and this overrides that.** Its scope section
// concludes "This confirms the calculator's existing normal-unit-plus-hero scope; no calculator
// behavior, specification, or test change is needed" (`A32.evidence.md`:14-18). The argument it
// rests on is that all 35 `isHero` records in the MoM 1.31 roster carry `baseFantastic: false`,
// which shows the two formulations agree on *shipped roster records*. It does not extend to the
// cards this calculator can build: a custom unit stating a realm race with the Fantastic flag
// clear, and a unit a conversion gives `u.race = 'Life'`, are records no roster holds, and the two
// formulations answer differently for both.
function dosShatterTargetClassAdmitted(record, site) {
  // Fail loud rather than defaulting, as `survivalInstinctActiveForUnit` does at the sibling race
  // gate (`combat_abilities.js`): `dosRaceByteForGate` answers `-1` for an absent race, which this
  // comparison would read as *admitted*, so a record that never reached the gate at all would pass
  // it in silence.
  if (!record || typeof record !== 'object') {
    throw new TypeError(`${site}: the unit record is ${describeStatedValue(record)}, not a record. `
      + 'This block compares the running record\'s own `race` byte against a race threshold.');
  }
  // The literal 15 is `RACE_FIRST_FANTASTIC` (`combat.c`:143, with :143-152 enumerating the
  // 0x10..0x15 realms above it), spelled as the two existing `dosRaceByteForGate` gates spell it.
  // The engine's human compare is **signed** - `(int8_t)bu->race < RACE_FIRST_FANTASTIC`, whose
  // `JGE` A32 flags at `A32.evidence.md`:57-61, against the AI path's `(uint8_t)` - and over
  // `DOS_RACE_BYTES`' 0..21 the two widths agree, so the table's answer is the byte's answer.
  return dosRaceByteForGate(record.race, site) < 15;
}

// C02.M / F308.4. Shatter's modern target class, the group-16 counterpart of
// `dosShatterTargetClassAdmitted` above and a function beside it for the same reason: one rule,
// one home, called by `modernShatterCastBody` and by the C02.M handler's admission so the two
// cannot answer differently.
//
// The engine's arm is `SPTMustBeNormal` on `Units[u].Fantastic` (`$0053DD20`, F264.1's group-16
// row, against the group-15 buff mirror's permanent read at `$0053DCC5`). Whether a build reaches
// the arm at all is its own `spells.ini` record, which `modernShatterNormalUnitGated`
// (`cast_execution.js`) owns; a build that does not reach it has no target class here.
//
// Fail loud rather than defaulting, for the reason the DOS sibling gives: `!record.fantastic`
// would read an absent field as *admitted*, so a record that never carried the field would pass
// the class in silence.
function modernShatterTargetClassAdmitted(record, version, site) {
  if (!modernShatterNormalUnitGated(version)) return true;
  if (!record || typeof record !== 'object') {
    throw new TypeError(`${site}: the unit record is ${describeStatedValue(record)}, not a record. `
      + 'This block reads the fantastic field the group-16 normal-unit arm tests.');
  }
  if (typeof record.fantastic !== 'boolean') {
    throw new TypeError(`${site}: fantastic=${describeStatedValue(record.fantastic)}; expected the `
      + 'boolean the group-16 normal-unit arm reads on `Units[u].Fantastic`.');
  }
  return !record.fantastic;
}

// The one accessor for a carrier identity. It answers the version question every reader of the
// map now has to ask, and returns `null` where this build holds no such carrier. An unknown key
// halts, as it did before: a typo is a wiring mistake, not an absent enchantment.
function unitEnchantmentFieldFor(key, version) {
  const field = UNIT_ENCHANTMENT_FIELDS[key];
  if (!field) throw new Error(`unitEnchantmentFieldFor: unknown enchantment '${key}'`);
  if (!field.versions) return field;
  if (!versionInScope(version, field.versions)) return null;
  // The resolved identity, which is the only object whose mask can be read.
  return CARRIER_BEHIND_ACCESSOR.get(field);
}

function unitEnchantmentPresent(record, version, key, permanent) {
  const field = unitEnchantmentFieldFor(key, version);
  // No carrier in **this map** in this build, which is narrower than "the effect cannot stand
  // here". For a reused slot - Stone Skin's, Land Linking's, Righteousness' - the two do coincide
  // and reading the raw bit would answer whichever effect took the slot. For a key whose store is
  // a *different address space* they do not: `shatter` is scoped to the modern builds here, yet a
  // DOS record really can carry the curse, in `BATTLE_UNIT.Combat_Effects`
  // (`DOS_COMBAT_EFFECT_FIELDS` below, which `dosCombatEffectPresent` is the accessor for). A DOS
  // caller asking *this* function about such a key gets `false` and must ask the other one.
  // `false` rather than a throw, because the granted-ability projection (`stats.js`) depends on it.
  if (!field) return false;
  if (isModernVersion(version)) {
    // Fail loud rather than defaulting: an entry that names no modern flag and no `versions` has
    // not said whether this build carries it, and answering `false` would be inventing the answer.
    if (!field.modern) {
      throw new Error(`unitEnchantmentPresent: '${key}' names no modern enchantment flag and no `
        + `version scope, so ${version}'s answer for it is not established `
        + '(UNIT_ENCHANTMENT_FIELDS, Calculator/stats_identity.js)');
    }
    return !!record.EnchantmentFlags[field.modern];
  }
  for (const carrier of ['enchantments', 'item_enchantments']) {
    if (!Number.isInteger(record[carrier])) {
      throw new TypeError(`unitEnchantmentPresent: calculated ${carrier}=${record[carrier]}; expected an integer enchantment mask`);
    }
  }
  const overland = requiredCastField(permanent, 'enchantments', 'permanent enchantment carrier');
  if (!Number.isInteger(overland)) throw new TypeError(`unitEnchantmentPresent: permanent enchantments=${overland}; expected an integer enchantment mask`);
  return !!((overland | record.enchantments | record.item_enchantments) & field.dos);
}

// One native writer per cast, shared by the admitted handler and F279.5's temporary
// flat placement. Admission and continuation belong to the positioned caller.
function elementalCastSteps(version, marked) {
  const modern = isModernVersion(version);
  const cast = key => ({
    sourceId: key, sourceLabel: key === 'resistElements' ? 'Resist Elements' : 'Elemental Armor',
    writes: [modern ? 'CombatEnchantmentFlags' : 'enchantments'], recordValues: true,
    when: () => !!marked[key],
    apply: u => {
      const field = UNIT_ENCHANTMENT_FIELDS[key];
      if (modern) u.CombatEnchantmentFlags[field.modern] = true;
      else u.enchantments |= field.dos;
    },
  });
  return [
    // PROVENANCE[resistElements:cast]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F250.2.combat.reconstruction.md@span:26:9e097ad3a0b501e61a0fab92 | Reference docs/DOS reconstructed/combat.c@span:22:19f4eaf7bdd41f759eb6e2dc
    statStep({ id: 'resistElements:cast', phase: 'buffs', ...cast('resistElements') }),
    // PROVENANCE[elementalArmor:cast]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F250.2.combat.reconstruction.md@span:26:9e097ad3a0b501e61a0fab92 | Reference docs/DOS reconstructed/combat.c@span:22:19f4eaf7bdd41f759eb6e2dc
    statStep({ id: 'elementalArmor:cast', phase: 'buffs', ...cast('elementalArmor') }),
  ];
}

// F272.2b: the three protection spells share the combat cast source shape. Modern UnitT stores
// them in the combat enchantment layer; DOS carries them in the battle-unit enchantment mask.
// Aggregate readers remain engine-owned so a marked card cannot publish a protection without a
// native source carrier.
function protectionCastStep(version, marked, key) {
  const modern = isModernVersion(version);
  const labels = { bless: 'Bless', holyArmor: 'Holy Armor', invulnerability: 'Invulnerability' };
  return { sourceId: key, sourceLabel: labels[key],
    writes: [modern ? 'CombatEnchantmentFlags' : 'enchantments'], recordValues: true,
    when: () => !!marked[key], apply: u => {
      const field = UNIT_ENCHANTMENT_FIELDS[key];
      if (modern) u.CombatEnchantmentFlags[field.modern] = true;
      else u.enchantments = (u.enchantments | field.dos) >>> 0;
    } };
}

// C09.a.D / C09.a.M: the physical armor/strength casts. One native writer per cast, shared by the
// admitted handler and F279.5's temporary flat placement, exactly as the elemental pair above is.
// Admission and continuation belong to the positioned caller.
//
// All three are emitted for every build and the canonical scope drops the two the build does not
// compile (`steps.js`), which is the same route `c:stoneSkin` already takes. The `apply` still
// asks `unitEnchantmentFieldFor` and halts on a missing carrier rather than writing a slot some
// other effect owns.
function physicalSkinCastSteps(version, marked) {
  const modern = isModernVersion(version);
  const labels = { ironSkin: 'Iron Skin', stoneSkin: 'Stone Skin', giantStrength: 'Giant Strength' };
  const cast = key => ({
    sourceId: key, sourceLabel: labels[key],
    writes: [modern ? 'CombatEnchantmentFlags' : 'enchantments'], recordValues: true,
    when: () => !!marked[key],
    apply: u => {
      const field = unitEnchantmentFieldFor(key, version);
      if (!field) {
        throw new Error(`${key}:cast has no ${version} enchantment carrier; expected a build whose `
          + 'record holds this enchantment (UNIT_ENCHANTMENT_FIELDS, Calculator/stats_identity.js)');
      }
      if (modern) u.CombatEnchantmentFlags[field.modern] = true;
      else u.enchantments = (u.enchantments | field.dos) >>> 0;
    },
  });
  return [
    // The modelled layer is the combat one, and that is a choice rather than a consequence:
    // `spells.ini` [24] is `CastingLocation=0`, the file legend's "overland and combat", so the
    // engine admits either arm and the card's single boolean cannot say which one made the write.
    // Both merge into the selector-0 aggregate the consumer reads, so the two are
    // indistinguishable downstream. This is the reasoning `insulation:cast` states for the same
    // byte (C11.M, above).
    // PROVENANCE[ironSkin:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=the consumer is reconstructed on both engine families - `unitcalc.c` 131:0x8F4C8 and com1:0x8F71F, and `Units.RecalculateUnits.pas` $005A091D - and both modern builds' `spells.ini` [24] fixes the record's SpellTypeGroup (1), CastingLocation (0) and EnchantmentID (21), which is what the modern admission is read off. What is unverified is the cast's own write of its own carrier: no supported source reconstructs one, no SPELLDAT class or SI is recorded for Iron Skin on the DOS side, and that the card's mark is evidence the cast landed is the calculator's own assumption, stated in CLAUDE.md under Damage calculator purpose and non-goals; pointer=Reference docs/Script source/CoM2 1.05.11 base/spells.ini
    statStep({ id: 'ironSkin:cast', phase: 'buffs', ...cast('ironSkin') }),
    // PROVENANCE[stoneSkin:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00; gap=the consumer is reconstructed at `unitcalc.c` 131:0x8F4FB as the else-arm of the Iron Skin block, and the slot is MoM's alone - CoM 1 dropped the block and reused 0x0800 for Focus Magic (`unitcalc.c`:42). What is unverified is the cast's own write of its own carrier: MoM ships no spell table this project has transcribed, no SPELLDAT class or SI is recorded for Stone Skin, and that the card's mark is evidence the cast landed is the calculator's own assumption; pointer=Reference docs/DOS reconstructed/unitcalc.c
    statStep({ id: 'stoneSkin:cast', phase: 'buffs', ...cast('stoneSkin') }),
    // PROVENANCE[giantStrength:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00; gap=the consumer is reconstructed at `unitcalc.c` 131:0x8F5F4, and the slot is MoM's alone - CoM 1 reused 0x08000000 for Orihalcon (`unitcalc.c`:58). What is unverified is the cast's own write of its own carrier: MoM ships no spell table this project has transcribed, no SPELLDAT class or SI is recorded for Giant Strength, and that the card's mark is evidence the cast landed is the calculator's own assumption; pointer=Reference docs/DOS reconstructed/unitcalc.c
    statStep({ id: 'giantStrength:cast', phase: 'buffs', ...cast('giantStrength') }),
  ];
}

// C09.b.D / C09.b.M: the figure-dependent life buffs. One native writer per cast, shared by the
// admitted handler and F279.5's temporary flat placement, exactly as the packages above are.
// Admission and continuation belong to the positioned caller.
//
// The two keys write different modern layers, and that is read off `spells.ini` rather than
// chosen. Lionheart [141] is `CastingLocation=0` — the file legend's overland-and-combat — so the
// engine admits either arm, the card's single boolean cannot say which, and the combat arm is
// modelled exactly as `ironSkin:cast` and `insulation:cast` model theirs. Endurance [123] is
// `CastingLocation=1`, overland only, in **both** modern builds, so there is no combat arm to
// choose between: its store is the overland layer and its request leads the chain. Both layers
// merge into the selector-0 aggregate at `a:modernEnchantmentMerge`, so the region-c consumers
// read either one the same way.
//
// On DOS both are the battle enchantment mask, and every DOS build carries both bits:
// `UE_LION_HEART` 0x04000000 and `UE_ENDURANCE` 0x00002000 (`unitcalc.c`:56, :44), neither of
// them a slot any build reuses. The accessor is still asked for the mask rather than the bit
// being inlined, so a key whose carrier a build does not hold would halt here instead of writing
// a slot another effect owns. Endurance's *stat* scope is a different question and is held
// elsewhere: MoM compiles no Endurance block — only the movement consumer at 131:0x9860E, which
// is out of scope — so `buffs:endurance:cast` is SCOPE_COM_PLUS and MoM's origin table gives the
// key no row.
function lifeBuffCastSteps(version, marked) {
  const modern = isModernVersion(version);
  const labels = { endurance: 'Endurance', lionheart: 'Lionheart' };
  const modernLayer = { endurance: 'OverlandEnchantmentFlags', lionheart: 'CombatEnchantmentFlags' };
  const cast = key => ({
    sourceId: key, sourceLabel: labels[key],
    writes: [modern ? modernLayer[key] : 'enchantments'], recordValues: true,
    when: () => !!marked[key],
    apply: u => {
      const field = unitEnchantmentFieldFor(key, version);
      if (!field) {
        throw new Error(`${key}:cast has no ${version} enchantment carrier; expected a build whose `
          + 'record holds this enchantment (UNIT_ENCHANTMENT_FIELDS, Calculator/stats_identity.js)');
      }
      if (modern) u[modernLayer[key]][field.modern] = true;
      else u.enchantments = (u.enchantments | field.dos) >>> 0;
    },
  });
  return [
    // PROVENANCE[endurance:cast]: UNVERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=the consumer is reconstructed on both engine families - `unitcalc.c` com1:0x8F439 writes the CoM 1 defence pair, and `Units.RecalculateUnits.pas` $0059EC03..$0059EE76 writes the modern figure-divided hit points - and both modern builds' `spells.ini` [123] fixes the record's SpellTypeGroup (1), CastingLocation (1) and EnchantmentID (37), which is what the modern admission is read off. What is unverified is the cast's own write of its own carrier: no supported source reconstructs one, no SPELLDAT class or SI is recorded for Endurance on the DOS side, and that the card's mark is evidence the cast landed is the calculator's own assumption, stated in CLAUDE.md under Damage calculator purpose and non-goals; pointer=Reference docs/Script source/CoM2 1.05.11 base/spells.ini
    statStep({ id: 'endurance:cast', phase: 'buffs', ...cast('endurance') }),
    // PROVENANCE[lionheart:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=the consumer is reconstructed on both engine families - `unitcalc.c` 131:0x8F73D and com1:0x8F660, and `Units.RecalculateUnits.pas` $005A04A9..$005A091D - and both modern builds' `spells.ini` [141] fixes the record's SpellTypeGroup (1), CastingLocation (0) and EnchantmentID (43), which is what the modern admission is read off. What is unverified is the cast's own write of its own carrier: no supported source reconstructs one, MoM ships no spell table this project has transcribed and no SPELLDAT class or SI is recorded for Lionheart on any DOS build, and that the card's mark is evidence the cast landed is the calculator's own assumption, stated in CLAUDE.md under Damage calculator purpose and non-goals; pointer=Reference docs/Script source/CoM2 1.05.11 base/spells.ini
    statStep({ id: 'lionheart:cast', phase: 'buffs', ...cast('lionheart') }),
  ];
}

// C09.c.D / C09.c.M: the terrain-link cast. One native writer, shared by the admitted handler and
// F279.5's temporary flat placement, exactly as the packages above are. Admission and
// continuation belong to the positioned caller.
//
// **One key, one carrier, two spells and two engine blocks.** Warlord renames Land Linking to
// Nature Link and its control aliases this calc key (`enchantments.js`), so a single cast writes
// the flag that both `c:landLinking` (the Fantastic-gated melee/defence/breath package) and
// Warlord's `b:natureLink` (+1 resistance, every unit) read. Both gates read the carrier, which is
// what keeps the second of them reachable once the mark is cleared — and it is what the Warlord
// script itself does: `UnitCalcPre.CAS!NODIVINEPROTECT!+5 "IF (GetEnchantmentFlag(U,EncLandLink,0)=0) %AND (GETITEMPOWER(U,55)=0) THEN { GOTO"` opens the Nature Link arm on
// `GetEnchantmentFlag(U,EncLandLink,0)` or item power 55.
//
// The modern layer differs per build, and that is read off `spells.ini` [16] rather than chosen.
// Base CoM2's Land Linking is `CastingLocation=1` — overland only, by the file's own legend — so
// its store is the overland layer and its request leads the chain, as Endurance's does. Warlord's
// Nature Link is `CastingLocation=2`, the legend's "same as 0", so it is castable in combat and
// takes the combat layer and an ordinary combat position. Both layers merge into the selector-0
// aggregate at `a:modernEnchantmentMerge`, so each build's region-b/c consumers read either the
// same way. On DOS it is the battle enchantment mask, CoM 1 being the one DOS build with the
// carrier at all.
function terrainLinkCastSteps(version, marked) {
  const modern = isModernVersion(version);
  const warlord = isWarlordVersion(version);
  const modernLayer = warlord ? 'CombatEnchantmentFlags' : 'OverlandEnchantmentFlags';
  return [
    // PROVENANCE[landLinking:cast]: UNVERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=the consumer is reconstructed on both engine families - `unitcalc.c` com1:0x8F75C writes the Fantastic-gated melee/defence/breath package, and `Units.RecalculateUnits.pas` $005A09FB..$005A0D03 writes the modern one - and both modern builds' `spells.ini` [16] fixes the record's SpellTypeGroup (1) and EnchantmentID (19), with the CastingLocation byte differing between them (1 on base CoM2, 2 on Warlord), which is what the modern admission and the store layer are read off. What is unverified is the cast's own write of its own carrier: no supported source reconstructs one, no SPELLDAT class or SI is recorded for Land Linking on the DOS side, and that the card's mark is evidence the cast landed is the calculator's own assumption, stated in CLAUDE.md under Damage calculator purpose and non-goals; pointer=Reference docs/Script source/CoM2 1.05.11 base/spells.ini
    statStep({ id: 'landLinking:cast', phase: 'buffs',
      sourceId: 'landLinking', sourceLabel: warlord ? 'Nature Link' : 'Land Linking',
      writes: [modern ? modernLayer : 'enchantments'], recordValues: true,
      when: () => !!marked.landLinking,
      apply: u => {
        const field = unitEnchantmentFieldFor('landLinking', version);
        if (!field) {
          throw new Error(`landLinking:cast has no ${version} enchantment carrier; expected a `
            + 'build whose record holds this enchantment (UNIT_ENCHANTMENT_FIELDS, '
            + 'Calculator/stats_identity.js)');
        }
        if (modern) u[modernLayer][field.modern] = true;
        else u.enchantments = (u.enchantments | field.dos) >>> 0;
      } }),
  ];
}

// C05.a.D / C05.a.M: Animate Dead's cast. One native writer, shared by the admitted handler and
// F279.5's temporary flat placement, exactly as the packages above are. Admission and continuation
// belong to the positioned caller.
//
// **The modern store layer is evidenced rather than chosen, and it is the one place C05.a.M is
// better off than C05.c.M.** `spells.ini` [195] is `CastingLocation=254`, which the file's own
// legend (`:226`) reads as "Combat only. (same as 255)", so there is no overland arm to choose
// between - the combat layer is the only one the record admits. A second and independent witness
// says the same: the one shipped script line that writes the flag at all,
// `Reference docs/Script source/CoM2 1.05.11 base/SpellMysticSurge.CAS~"SETCOMBATENCHANTMENTFLAG TU,EncAnimated,ABase,1;"`, writes it as `SETCOMBATENCHANTMENTFLAG TU,EncAnimated,ABase,1`. Both
// layers merge into the selector-0 aggregate at `a:modernEnchantmentMerge`, so the region-`c`
// consumer reads it the same way whichever one had been written.
//
// What that record does *not* supply is the admission, and this step does not pretend otherwise.
// [195] is `SpellTypeGroup=5` - the legend's bare "Other" - with `Category=0`, `ACSummon=10` and
// **no `EnchantmentID` at all**, so none of C09's group-1 admission shape is available, and no
// shipped script writes `EncAnimated` as an Animate Dead cast: the only occurrences in either
// script set are the `EncAnimated = 50` constant and base CoM2's Mystic Surge random grant, which
// Warlord's own `SpellMysticSurge.CAS` does not even carry (its R=30 is Colossal Strength).
// C05.c.M owns that gap and is blocked on it; this row stops at the carrier and its consumers.
//
// On DOS it is the battle enchantment mask, CoM 1 being the one DOS build with the carrier at all.
function animatedCastSteps(version, marked) {
  const modern = isModernVersion(version);
  return [
    // PROVENANCE[animated:cast]: UNVERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=the consumer is reconstructed on both engine families - `unitcalc.c` com1:0x8F4D0 writes the melee/ranged/defence/to-hit package with its Weapon Immunity and identity grants, and `Units.RecalculateUnits.pas` $0059F7D8..$0059FBD0 writes the modern one - and both modern builds' `spells.ini` [195] fixes the record's SpellTypeGroup (5) and CastingLocation (254, the legend's combat-only), which is what the store layer is read off. What is unverified is the cast's own write of its own carrier and its admission: [195] is group 5, the legend's bare "Other", and carries no EnchantmentID, no shipped script writes EncAnimated as an Animate Dead cast, the census files the DOS cast backing store as G-C and the modern one as MG-cast, and that the card's mark is evidence the cast landed is the calculator's own assumption, stated in CLAUDE.md under Damage calculator purpose and non-goals; pointer=Reference docs/Script source/CoM2 1.05.11 base/spells.ini
    statStep({ id: 'animated:cast', phase: 'buffs',
      sourceId: 'animated', sourceLabel: 'Animate Dead',
      writes: [modern ? 'CombatEnchantmentFlags' : 'enchantments'], recordValues: true,
      when: () => !!marked.animated,
      apply: u => {
        const field = unitEnchantmentFieldFor('animated', version);
        if (!field) {
          throw new Error(`animated:cast has no ${version} enchantment carrier; expected a build `
            + 'whose record holds this enchantment (UNIT_ENCHANTMENT_FIELDS, '
            + 'Calculator/stats_identity.js)');
        }
        if (modern) u.CombatEnchantmentFlags[field.modern] = true;
        else u.enchantments = (u.enchantments | field.dos) >>> 0;
      } }),
  ];
}

// C01.D: Righteousness, the two MoM builds' alone. One native writer, shared by the admitted
// handler and F279.5's temporary flat placement, exactly as the packages above are.
//
// The function returns nothing on CoM 1 for the reason the carrier entry states: that engine
// renamed the 0x40000000 slot to Shadow Attack, so there is no Righteousness to write there, and
// the control is hidden outside MoM. `steps.js` carries the same scope for the id.
//
// No SPELLDAT class and no SI is recorded for Righteousness on any DOS build — a search of the
// transcribed DOS evidence returns only the consumer sites (`R6.2d.evidence.md`:43-46,
// `R6.2e.evidence.md`:312-360, `R6.1a.evidence.md`:316) — so C08.D's class-keyed admission cannot
// be mirrored here and the handler takes the evidenced non-class form instead, as C09.a.D, C09.b.D
// and C09.c.D each do. That is a recorded gap rather than a derivation.
function righteousnessCastSteps(version, marked) {
  if (!unitEnchantmentFieldFor('righteousness', version)) return [];
  return [
    // PROVENANCE[righteousness:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00; gap=the consumers are reconstructed on the MoM builds alone - `combat.c` 131:0x990C7/0x990D5 adds +30 resistance against Chaos or Death, 131:0x9A728 and 160:0x9A728 set the full defense special, 131:0x870D4 rejects the damage entry and 131:0x80DBB..0x80E53 refuses a Chaos or Death spell target - and `unitcalc.c`:61-62 fixes the slot as `UE_RIGHTEOUSNESS` 0x40000000 with CoM 1 aliasing it to Shadow Attack. What is unverified is the cast's own write of its own carrier: MoM ships no spell table this project has transcribed, no SPELLDAT class or SI is recorded for Righteousness, the one reconstructed writer of the bit is the item-power accumulator at 131:0x8E42A (`unitcalc.c`:1442) rather than a cast, and that the card's mark is evidence the cast landed is the calculator's own assumption, stated in CLAUDE.md under Damage calculator purpose and non-goals; pointer=Reference docs/DOS reconstructed/unitcalc.c
    statStep({ id: 'righteousness:cast', phase: 'buffs',
      sourceId: 'righteousness', sourceLabel: 'Righteousness',
      writes: ['enchantments'], recordValues: true,
      when: () => !!marked.righteousness,
      apply: u => {
        const field = unitEnchantmentFieldFor('righteousness', version);
        if (!field) {
          throw new Error(`righteousness:cast has no ${version} enchantment carrier; expected a `
            + 'build whose record holds this enchantment (UNIT_ENCHANTMENT_FIELDS, '
            + 'Calculator/stats_identity.js)');
        }
        u.enchantments = (u.enchantments | field.dos) >>> 0;
      } }),
  ];
}

// C04.D: Black Channels' cast, the two MoM builds' alone.
//
// Unlike Righteousness and Animate Dead beside it, **this cast's own writes are located and
// address-backed**, so the steps below are VERIFIED rather than an assumed cast shape. The MoM
// overland unit-enchantment writer is reconstructed instruction by instruction in
// `overland.c`'s `overland_writer_splice` (file 131:0xB36D9, 160:=, com1:=): its common head ORs
// the spell record's two mask words into `_UNITS[unit].enchantments` and stores them back
// (131:0xB3714/0xB3718), and a per-spell tail follows. Two of those tails are spell-keyed, and
// both are spell-table indices: `di == 0x82` calls out and stores the result into
// `_UNITS[unit].level` (131:0xB3738), and `di == 0xAF` ORs
// `UM_UNDEAD` into `_UNITS[unit].mutations` (131:0xB374F..0xB3762).
// That 0xAF is Black Channels is a **data witness, not a behaviour match**: SPELLDAT.LBX
// record 0xAF is named `Black Channels` in MoM 1.31 and CP 1.60 and carries mask word
// +0x20 = 0x0010 = `UE_BLACK_CHANNELS`, dumped with the reader that produced the record-131
// True Sight image (`F250.3.overland.evidence.md`, `Spell record 0xAF, read directly`).
// The citations below cannot carry that fact - the audit forbids citing prose, and no
// reconstructed source file holds the table - so the value `0x10` this step writes is
// witnessed by the cited consumer block, and the *index* by that dump.
// The raw bytes are `cmp di, 0xaf` / `or al, 0x20` / `mov es:[bx+0x17], al`
// (`F250.3.overland.raw.md`:55-67), on the same `_UNITS` far pointer `[0x9EC2]` and stride 0x20
// that `unitcalc.c` uses, and `+0x17` is the mutation byte (`overland.c`:19).
//
// **Both writes are on the permanent record**, which is why this handler's routine writes
// `persistent` where every DOS cast migrated before it writes `calculated`. Black Channels is an
// overland enchantment, not a combat one: the store is `_UNITS[].enchantments`, the layer
// `BU_Apply_Specials` receives from the *constructor* call, and the mutation write is the
// persistent byte the constructor reads as its own argument.
//
// The Black Channels tail is MoM's alone: `com1:—` on every line of it (`overland.c`:300-319),
// matching the control's own two-build scope and the carrier entry above.
//
// What is **not** located is the admission — the eligibility, target and cost tests that decide
// whether the cast happens at all sit outside the traced unit
// (`F250.3.overland.evidence.md`:19-20). The handler therefore takes the same evidenced non-class
// DOS form C09.a.D, C05.a.D and C01.D take, and that is a recorded gap rather than a derivation.
function blackChannelsCastSteps(version, marked) {
  if (!unitEnchantmentFieldFor('blackChannels', version)) return [];
  return [
    // PROVENANCE[blackChannels:cast]: VERIFIED versions=mom_1.31,mom_cp_1.60.00; sources=Reference docs/DOS reconstructed/overland.c@span:34:e197571c72996d4f641a8e3a | Reference docs/DOS reconstructed/unitcalc.c@span:17:5fd34c13b5f957f90a4a25e6
    statStep({ id: 'blackChannels:cast', phase: 'buffs',
      sourceId: 'blackChannels', sourceLabel: 'Black Channels',
      writes: ['enchantments'], recordValues: true,
      when: () => !!marked.blackChannels,
      apply: u => {
        const field = unitEnchantmentFieldFor('blackChannels', version);
        if (!field) {
          throw new Error(`blackChannels:cast has no ${version} enchantment carrier; expected a `
            + 'build whose record holds this enchantment (UNIT_ENCHANTMENT_FIELDS, '
            + 'Calculator/stats_identity.js)');
        }
        u.enchantments = (u.enchantments | field.dos) >>> 0;
      } }),
    // The same cast's second write, and a separate step because it is a separate engine store to a
    // separate field at a separate address. `c:undead` already reads the 0x20 mutation bit, so
    // this is the write that makes a Black-Channelled MoM unit Undead — which is what the spell
    // does in the game and what the calculator did not model before C04.D.
    // PROVENANCE[blackChannels:cast:undead]: VERIFIED versions=mom_1.31,mom_cp_1.60.00; sources=Reference docs/DOS reconstructed/overland.c@span:20:6ab695d081e8a387d4c21676
    statStep({ id: 'blackChannels:cast:undead', phase: 'buffs',
      sourceId: 'blackChannels', sourceLabel: 'Black Channels',
      writes: ['mutations'], recordValues: true,
      when: () => !!marked.blackChannels,
      apply: u => { u.mutations = ((Number(u.mutations) || 0) | DOS_UM_UNDEAD) & 0xFF; } }),
  ];
}

// C05.b.M: Raise Dead's cast, the modern builds' alone. `Spells.InitializeCombatSpellcasting.pas`
// reconstructs the whole `sp = SRaiseDead` case ($005CD1FF..$005CD372), and one of its writes is a
// carrier this calculator models: `B^.CombatEnchantmentFlags[EncNoHeal] := True` at $005CD265, on
// the **permanent** record's combat layer, which `a:modernEnchantmentMerge` then folds into the
// aggregate `c:noHealConversion` reads.
//
// The rest of that case is deliberately not here. `RemoveAllEnchantments`, the damage and status
// clears and the half-strength `Totaldamage` are the resurrection's own state writes, which the
// card states as its starting damage and enchantment selection rather than replaying (CLAUDE.md,
// "Only total Damage Taken is a starting-state input"); `Displayrace := False` and the two
// `RecalculateUnits` calls are the recalculation this chain already is.
//
// CoM 1 gets no row: `combat.c`:5325 (com1:0xAB2B8) writes `bu->race` at the resurrection site with
// no enchantment flag, so `training:raiseDead` is that engine's whole representation and F249 owns
// its rank.
function raiseDeadCastSteps(version, marked) {
  if (!isModernVersion(version)) return [];
  return [
    // PROVENANCE[raiseDead:cast]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Spells.InitializeCombatSpellcasting.pas@span:28:deb5b65ff17f3f2812792a90
    statStep({ id: 'raiseDead:cast', phase: 'buffs',
      sourceId: 'raiseDead', sourceLabel: 'Raise Dead',
      writes: ['CombatEnchantmentFlags'], recordValues: true,
      when: () => !!marked.raiseDead,
      apply: u => {
        const field = unitEnchantmentFieldFor('raiseDead', version);
        if (!field) {
          throw new Error(`raiseDead:cast has no ${version} No Heal carrier; expected a build whose `
            + 'record holds this enchantment (UNIT_ENCHANTMENT_FIELDS, Calculator/stats_identity.js)');
        }
        u.CombatEnchantmentFlags[field.modern] = true;
      } }),
  ];
}

function protectionCastSteps(version, marked) {
  // PROVENANCE[holyArmor:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=direct-cast admission and call timing are assumed from the shared protection source shape; pointer=Reference docs/DOS reconstructed/unitcalc.c
  // PROVENANCE[invulnerability:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=direct-cast admission and call timing are assumed from the shared protection source shape; pointer=Reference docs/DOS reconstructed/unitcalc.c
  return [
    statStep({ id: 'holyArmor:cast', phase: 'buffs', ...protectionCastStep(version, marked, 'holyArmor') }),
    statStep({ id: 'invulnerability:cast', phase: 'buffs', ...protectionCastStep(version, marked, 'invulnerability') }),
  ];
}

function dosInvulnerabilityWeaponImmunityStep() {
  // PROVENANCE[invulnerability:weaponImmunity]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; gap=the native specials write is known, but this calculator's carrier-to-reader projection remains scoped to F272.2b; pointer=Reference docs/DOS reconstructed/unitcalc.c
  return statStep({ id: 'invulnerability:weaponImmunity', phase: 'c',
    sourceId: 'invulnerability', sourceLabel: 'Invulnerability',
    writes: ['weaponImmunity'], when: u => !!(u.enchantments & 0x80000000),
    apply: u => { u.weaponImmunity = true; } });
}

// Source creation grants needed by Rust's persistent clear targets. The Glider's
// later overland-only repair does not run during a combat recalculation.
function rustTargetTrainingSteps() {
  return [
    // PROVENANCE[transmuteEquipment:materialGrant]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=CreateUnit.CAS permanent grant is explicit, material input preparation retains existing creation eligibility assumptions pending F279.4; pointer=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS
    statStep({ id: 'transmuteEquipment:materialGrant', phase: 'training',
      sourceId: 'transmuteEquipment', sourceLabel: 'Transmute Equipment: materials',
      writes: ['EnchantmentFlags'], recordValues: true,
      when: u => u.weaponMaterial === 'adamantium' && u.armorMaterial === 'orihalcon',
      apply: u => { u.EnchantmentFlags.EncTransmuteEquipment = true; } }),
    // PROVENANCE[glider:guardianWind]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=creation presence write for native type 360 is explicit, the later owner-turn overland repair is outside the combat preparation projection; pointer=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS
    statStep({ id: 'glider:guardianWind', phase: 'training', sourceId: 'guardianWind',
      sourceLabel: 'Glider: Guardian Wind', writes: ['EnchantmentFlags'], recordValues: true,
      when: u => u.unittype === 360,
      apply: u => { u.EnchantmentFlags.EncGuardianWind = true; } }),
  ];
}

// Native presence stores at the temporary flat placement. F279.5 removes that
// placement once admission and the complete invocation closure are qualified.
function remainingRustTargetCastSteps(version, marked) {
  const modern = isModernVersion(version);
  const isWarlord = isWarlordVersion(version);
  const labels = { guardianWind: 'Guardian Wind', flameBlade: 'Flame Blade', fieryFury: 'Fiery Fury' };
  // C08.M: Fiery Fury's flag is named here rather than in `UNIT_ENCHANTMENT_FIELDS`, and that is
  // a statement about the key, not a shortcut. That map is the set of carriers every version can
  // hold — `seedNonStatRecordFields` seeds its keys on all five engines and halts on one with no
  // origin row — while Fiery Fury is Warlord's own spell (`spells.ini` [86], `EnchantmentID=84`),
  // absent from both MoM builds and CoM 1. Putting it there would state a DOS carrier that no DOS
  // record has.
  const modernFlag = key => (key === 'fieryFury' ? 'EncFieryFury' : UNIT_ENCHANTMENT_FIELDS[key].modern);
  const write = key => ({ sourceId: key,
    sourceLabel: labels[key],
    writes: [modern ? 'CombatEnchantmentFlags' : 'enchantments'], recordValues: true,
    when: () => !!marked[key], apply: u => {
      if (modern) u.CombatEnchantmentFlags[modernFlag(key)] = true;
      else u.enchantments |= UNIT_ENCHANTMENT_FIELDS[key].dos;
    } });
  return [
    // PROVENANCE[guardianWind:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=native source presence only, existing whole-run fallback retains assumed admission and call timing pending F279.4/F279.5; pointer=Reference docs/Stat derivation control census.md
    statStep({ id: 'guardianWind:cast', phase: 'immunities', ...write('guardianWind') }),
    // PROVENANCE[flameBlade:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=native source presence only, existing whole-run fallback retains assumed admission and call timing pending F279.4/F279.5; pointer=Reference docs/Stat derivation control census.md
    statStep({ id: 'flameBlade:cast', phase: 'buffs', ...write('flameBlade') }),
    // C08.M. Warlord's Fiery Fury had no carrier step at all: every consumer read the card's
    // ability map directly, so the flag existed only as an input and native execution — which
    // clears the mark and admits the cast instead — had nothing to read. It takes the combat
    // carrier because `spells.ini` [86] is `CastingLocation=0`, castable either way, and the
    // combat arm is the modelled one.
    // F282 corrects this block's citation. It used to point at `COSpell.CAS`, saying that file
    // "writes it the same way it writes the blade and the wind". It does not: `COSpell.CAS` has no
    // `SP=SFieryFury` branch at all, and its one `EncFieryFury` write (`COSpell.CAS!POWEROFSORCERY!+7 "SETCOMBATENCHANTMENTFLAG(TU,EncFieryFury,1,1);"`) sits inside the
    // Power of Chaos mass-grant, between `IF (SP<>SPowerOfChaos)` and `!POWEROFCHAOS!`, which is a
    // different spell granting a bundle of flags. The combat cast is the engine's own; the only
    // scripted handler for this spell is the overland arm,
    // `OLSpell.CAS~"IF (SP=SFieryFury) THEN {"`, which writes the permanent and overland layers
    // and never the combat one.
    // PROVENANCE[fieryFury:cast]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=native source presence only, existing whole-run fallback retains assumed admission and call timing pending F279.4/F279.5. The combat write is engine-native, so no script grounds it and the pointer names the overland arm instead; pointer=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS
    ...(isWarlord ? [statStep({ id: 'fieryFury:cast', phase: 'buffs', ...write('fieryFury') })] : []),
  ];
}

// C10.a.D. Haste's DOS body: the `BUE_HASTE` store, and nothing else. It is a function of its own
// rather than an arm inside `permanentCastFlagSteps`' `flag` helper for the reason
// `dosShatterCastBody` is one beside `curseCastSteps`' `cast` helper — that helper's shape is "the
// mark is the value and a scalar record field is the carrier", and this store is neither.
//
// **The gate is the mark alone, unchanged from the flat placement it replaces.** No immunity term
// joins it: `curseRefusedByImmunity` is the curse gate and Haste is a friendly buff, and the two
// DOS buff bodies already migrated — Righteousness (`righteousnessCastSteps`) and Black Channels
// (`blackChannelsCastSteps`) — carry no immunity term either. Adding one would be inventing a
// refusal no reconstructed source states, which is the opposite of what this migration is for.
// The handler's admission (`cast_execution.js`) is where the terms that *are* claimed live.
//
// The store is the battle record, so the write is `calculated`: `BATTLE_UNIT.Combat_Effects` is a
// battle-unit field at `+0x22`, not a permanent one, which is why this body's handler writes the
// layer Shatter's does and not the layer Black Channels' does.
function dosHasteCastBody(marked) {
  return {
    sourceId: 'haste', sourceLabel: 'Haste',
    writes: ['Combat_Effects'], recordValues: true,
    when: () => !!marked.haste,
    apply: u => {
      u.Combat_Effects = (u.Combat_Effects | dosCombatEffectFieldFor('haste')) >>> 0;
    },
  };
}

// C10.a.M. Haste's modern body, beside the DOS one above for the reason `modernShatterCastBody`
// sits beside `dosShatterCastBody`: the two families store the same effect in two different
// address spaces, and one `flag` helper cannot spell both.
//
// **The layer is the combat one, and the two builds reach that answer differently.** Base CoM2's
// `spells.ini` [77] is `CastingLocation=255`, the file legend's "Combat only", so the layer is
// forced exactly as Shatter's is. Warlord's [77] is `6` — "Overland and combat", the legend's
// four-times-cost arm — so its layer is *chosen*, on `resistMagic:cast`'s and `ironSkin:cast`'s
// stated ground: the card carries one boolean and cannot say which arm made the write, both
// layers merge into the selector-0 aggregate at `a:modernEnchantmentMerge`, and the consumer
// reads the aggregate either way. The combat arm is the one this calculator models.
//
// The gate is the mark alone, as the DOS body's is. `curseRefusedByImmunity` gates curses and
// Haste is a friendly buff; the migrated modern buff bodies beside it — `resistMagic:cast`,
// `ironSkin:cast` — carry no immunity term either, their records being `SpellTypeGroup=1` with no
// target predicate. The admission terms this row does claim are at the handler
// (`cast_execution.js`).
function modernHasteCastBody(version, marked) {
  return {
    sourceId: 'haste', sourceLabel: 'Haste',
    writes: ['CombatEnchantmentFlags'], recordValues: true,
    when: () => !!marked.haste,
    apply: u => {
      u.CombatEnchantmentFlags[requiredModernEnchantmentFlag('haste', version)] = true;
    },
  };
}

// C10.d.M. The deterministic statements `SpellMysticSurge.CAS` makes after its draw loop, one list
// per build. The loop itself writes nothing in the modelled outcome (CLAUDE.md, Deliberate
// deviations: modern Mystic Surge's random draws are not modelled), so what follows it reads the
// record exactly as the compiled store left it. Every statement here writes the base unit
// (`ABase=1`, `MASTER.CAS~"ABase=1;"`), and none recalculates (`Scripts.TXT`, the
// `SET*ENCHANTMENTFLAG` entry: "executing this will NOT trigger unit stat recalculation").
//
// Warlord's third statement, the Doom Mastery Chaos Channels completion
// (`SpellMysticSurge.CAS~",GEDoomMastery)>0)"`), is not a step: its first operand is the owner's
// `GEDoomMastery`, which no input states. Its second operand reads the generic `EncCC*` flags,
// which no modelled writer sets before this position, so the statement is false over every record
// the qualified domain admits; `mysticSurgeScriptTail` (`cast_execution.js`) halts if that ever
// stops holding, and `modernC10dRefusals` keeps a card marking a Chaos Channels outcome beside it
// out of the qualified domain.
function modernMysticSurgeScriptTailSteps(version, cast) {
  if (isBaseCoM2Version(version)) {
    return [
      // PROVENANCE[mysticSurge:script:noHeal]: UNVERIFIED versions=com2_1.05.11; gap=the write is the script's last, unconditional line, `CoM2 1.05.11 base/SpellMysticSurge.CAS~"SETCOMBATENCHANTMENTFLAG TU,EncNoHeal,ABase,1"`, reached after the draw loop in every run, and what is unreconstructed is that the compiled cast's RunScript(ImportedI32($708914)) at $5CA001 runs this script, which MODDING.INI MysticSurgeScript=SpellMysticSurge names but no reconstruction binds (F349); pointer=Reference docs/Script source/CoM2 1.05.11 base/SpellMysticSurge.CAS
      statStep({ id: 'mysticSurge:script:noHeal', phase: 'buffs',
        sourceId: 'mysticSurge', sourceLabel: 'Mystic Surge: script No Heal',
        writes: ['CombatEnchantmentFlags'], recordValues: true,
        when: () => !!cast.mysticSurge,
        apply: u => { u.CombatEnchantmentFlags.EncNoHeal = true; } }),
    ];
  }
  if (isWarlordVersion(version)) {
    return [
      // The script reads the three generic flags; the record carries the two material ones as the
      // weapon and armour material fields (`transmuteEquipment:materials` gives the equivalence),
      // which is also what `transmuteEquipment:materialGrant` reads for the same pair.
      // PROVENANCE[mysticSurge:script:transmute]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the gate and write are the script's own post-loop block, `SpellMysticSurge.CAS~"%AND (GETENCHANTMENTFLAG(TU,EncTransmuteEquipment,ABase)=0)"`, and what is unreconstructed is that the compiled cast's RunScript(ImportedI32($708914)) at $5CA001 runs this script, which MODDING.INI MysticSurgeScript=SpellMysticSurge names but no reconstruction binds (F349); pointer=Reference docs/Script source/Warlord 1.5.12.9/SpellMysticSurge.CAS
      statStep({ id: 'mysticSurge:script:transmute', phase: 'buffs',
        sourceId: 'mysticSurge', sourceLabel: 'Mystic Surge: script Transmute Equipment',
        writes: ['EnchantmentFlags'], recordValues: true,
        when: u => !!cast.mysticSurge && u.weaponMaterial === 'adamantium'
          && u.armorMaterial === 'orihalcon' && !u.EnchantmentFlags.EncTransmuteEquipment,
        apply: u => { u.EnchantmentFlags.EncTransmuteEquipment = true; } }),
    ];
  }
  throw new Error(`modernMysticSurgeScriptTailSteps: ${version} ships no SpellMysticSurge.CAS; `
    + 'expected com2_1.05.11 or com2_warlord_1.5.12.9 (Calculator/stats_identity.js)');
}

function permanentCastFlagSteps(version, marked, useNativeCarriers = false) {
  const isWarlord = isWarlordVersion(version);
  const isCoM2 = isModernVersion(version);
  const isCoM1 = isCoM1Version(version);
  const cast = marked || {};
  const flag = (key, label) => ({ sourceId: key, sourceLabel: label, writes: [key],
    when: () => !!cast[key],
    apply: u => { u[key] = true; } });
  const disciplineValue = () => (cast.discipline === 'combat' ? 'combat' : 'overland');
  return [
    // Warlord's two cast handlers store EncUndead in the permanent generic layer before the
    // recalculation they affect. Vampirism's late UnitCalc write repeats that store only after
    // this pass's classifier/light readers; it becomes visible through the next pass's merge.
    // C06.M.d: native execution runs this same store as OLSpell's SVampirism arm, after the
    // admitted [257] overland store and its local recalculation (`vampirismOverlandScriptSteps`,
    // `cast_execution.js`). The flat path still assumes admission and a following recalculation.
    // PROVENANCE[vampirism:undeadCast]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:8:ae3d8dc66781e869d83acbaa
    ...(isWarlord ? [statStep({ id: 'vampirism:undeadCast', phase: 'buffs',
      sourceId: 'vampirism', sourceLabel: 'Vampirism: Undead',
      writes: ['EnchantmentFlags'], recordValues: true,
      when: () => !!cast.vampirism,
      apply: u => { u.EnchantmentFlags.EncUndead = true; } })] : []),
    // C06.M.c: native execution runs this same store as COSpell's SRevenant arm, after the admitted
    // [256] combat store and before the common tail's recalculation (`revenantScriptSteps`,
    // `cast_execution.js`). The flat path still assumes admission and a following recalculation.
    // PROVENANCE[revenant:undeadCast]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS@span:3:6d47f9da2fa86fd972f40ae4
    ...(isWarlord ? [statStep({ id: 'revenant:undeadCast', phase: 'buffs',
      sourceId: 'revenant', sourceLabel: 'Revenant: Undead',
      writes: ['EnchantmentFlags'], recordValues: true,
      when: () => !!cast.revenant,
      apply: u => { u.EnchantmentFlags.EncUndead = true; } })] : []),
    // PROVENANCE[trueSight:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=F250.2 establishes BaseUnits combat and overland-layer stores consistent with modern True Sight index 41. See Reference docs/Caster binary/F250.2.overland-store.evidence.md. Modern local group/index assignments and combat/overland continuation order are known. Runtime installation, full admission and flag-layer/pass equivalence remain open. See Reference docs/Caster binary/F250.2.truesight-continuation.evidence.md. DOS F250.3 reconstructs distinct battle-enchantment and overland _UNITS.enchantments writers, including the conditional CoM1 Status clear. Named runtime binding, enclosing timing and full-pass equivalence remain conditional. See Reference docs/DOS reconstructed/F250.3.reconciliation.md.; pointer=Reference docs/Caster binary/F250.2.combat.evidence.md
    statStep({ id: 'trueSight:cast', phase: 'buffs', sourceId: 'trueSight', sourceLabel: 'True Sight',
      writes: [useNativeCarriers ? (isCoM2 ? 'CombatEnchantmentFlags' : 'enchantments') : 'trueSight'],
      ...(useNativeCarriers ? { recordValues: true } : {}),
      when: () => !!cast.trueSight,
      apply: u => {
        const field = UNIT_ENCHANTMENT_FIELDS.trueSight;
        if (!useNativeCarriers) u.trueSight = true;
        else if (isCoM2) u.CombatEnchantmentFlags[field.modern] = true;
        else u.enchantments = (u.enchantments | field.dos) >>> 0;
      } }),
    // PROVENANCE[teleporting:cast]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the native permanent flag store and full admission boundary remain bounded by F272.5; pointer=Reference docs/F279.4.migration-plan.md
    ...(isWarlord ? [statStep({ id: 'teleporting:cast', phase: 'buffs', sourceId: 'teleporting',
      sourceLabel: 'Planewalking', writes: ['teleporting'],
      when: () => useNativeCarriers && !!cast.teleporting,
      apply: u => { u.teleporting = true; } })] : []),
    // PROVENANCE[undead:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=direct Undead cast carrier admission and full invocation boundary remain bounded by F272.5; pointer=Reference docs/F279.4.migration-plan.md
    statStep({ id: 'undead:cast', phase: 'buffs', sourceId: 'undead', sourceLabel: 'Undead',
      writes: [useNativeCarriers ? (isCoM2 ? 'EnchantmentFlags' : 'mutations') : 'undead'],
      ...(useNativeCarriers ? { recordValues: true } : {}),
      when: () => !!cast.undead,
      apply: u => {
        if (!useNativeCarriers) u.undead = true;
        else if (isCoM2) u.EnchantmentFlags.EncUndead = true;
        else u.mutations = (u.mutations | DOS_UM_UNDEAD) >>> 0;
      } }),
    // C01.M migrates the modern half of this cast onto its native carrier; the three DOS builds
    // keep the scalar until C01.D's cell is built. The modelled modern layer is the *combat* one,
    // and that is the same choice `ironSkin:cast` and `insulation:cast` state for the same reason:
    // both builds' `spells.ini` [41] is `CastingLocation=2`, the file legend's "same as 0", so the
    // engine admits the overland and the combat arm alike and the card's single boolean cannot say
    // which one made the write. Both layers merge into the selector-0 aggregate at
    // `a:modernEnchantmentMerge`, so the consumer reads either the same way. Warlord's own scripts
    // write both layers for this flag - `SETCOMBATENCHANTMENTFLAG(TU,EncResistMagic,1,1)` in
    // `COSpell.CAS!POWEROFNATURE!+5 "SETCOMBATENCHANTMENTFLAG(TU,EncResistMagic,1,1);"` (Power of Sorcery) and `SETENCHANTMENTFLAG(TU,EncResistMagic,1,1)` in
    // `OLSpell.CAS!NOTSPELLOFRETURN!+22 "SETENCHANTMENTFLAG(TU,EncResistMagic,1,1);"` (the Tattoo Magic overland arm) - which is corroboration and not the
    // source: neither of those is the ordinary compiled Resist Magic cast.
    // PROVENANCE[resistMagic:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=Warlord does reconstruct a Resist Magic cast writing the permanent flag, at `OLSpell.CAS!NOPERMENCHANT!-59 "SETENCHANTMENTFLAG(TU,EncResistMagic,1,1)"`, and `Reference docs/Caster binary/Units.RecalculateUnits.pas` reconstructs the modern aggregation the flag is then read through. Neither covers this step's claim. The script write stands behind the Tattoo Magic research gate at `OLSpell.CAS!NOPERMENCHANT!-74 "IF (SPELLSTATE(W,STattooMagic)<>2) THEN { GOTO"` while the step is unconditional, the four other engines have no reconstructed writer at all, and no source makes the card's mark evidence that the cast landed - which is the calculator's own assumption, stated in SPEC.md under Deliberate deviations; pointer=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS
    statStep({ id: 'resistMagic:cast', phase: 'buffs',
      sourceId: 'resistMagic', sourceLabel: 'Resist Magic',
      writes: [isCoM2 ? 'CombatEnchantmentFlags' : 'resistMagic'],
      ...(isCoM2 ? { recordValues: true } : {}),
      when: () => !!cast.resistMagic,
      apply: u => {
        if (!isCoM2) { u.resistMagic = true; return; }
        u.CombatEnchantmentFlags[UNIT_ENCHANTMENT_FIELDS.resistMagic.modern] = true;
      } }),
    // PROVENANCE[discipline:cast]: UNVERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; gap=Warlord does reconstruct a Tactical Drill cast writing the permanent flag, at `OLSpell.CAS!NOPERMENCHANT!-5 "SETENCHANTMENTFLAG(TU,EncDiscipline,1,1)"`, and `Reference docs/Caster binary/Units.RecalculateUnits.pas` reconstructs the modern aggregation the value is read through. Neither covers this step's claim. The script write stands behind the Tattoo Magic research gate at `OLSpell.CAS!NOPERMENCHANT!-74 "IF (SPELLSTATE(W,STattooMagic)<>2) THEN { GOTO"` while the step is unconditional, base CoM2 has no reconstructed writer of its own, and overland-versus-combat is a calculator distinction the single EncDiscipline flag does not carry, so the card states it. What is *not* left unverified is the step's target gate, `disciplineCastTargetAdmitted` above: the permanent-Fantastic refusal and base CoM2's hero refusal are read off the spell rows' SpellTypeGroup=15 and NonHero=True by `@Spelltargeting@ValidUnitSpellTarget`, stated in `Reference docs/Caster binary/F254.1 Discipline eligibility.md`; pointer=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS
    ...(isCoM2 ? [statStep({ id: 'discipline:cast', phase: 'buffs',
      sourceId: 'discipline', sourceLabel: 'Discipline', writes: ['discipline'],
      when: u => (cast.discipline === 'overland' || cast.discipline === 'combat')
        && disciplineCastTargetAdmitted(u, version),
      apply: u => { u.discipline = disciplineValue(); } })] : []),
    // PROVENANCE[rebuild:cast]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=F250.4 confirms OLSpell clears target base overland EncRebuild then sets base generic EncRebuild for SRebuild before the nonhero package. The writer and selectors are source-present. This single flag step does not represent the overland clear or establish the enclosing target and cast/recalculation boundary.; pointer=Reference docs/Caster binary/F250.4.script-reconciliation.md
    ...(isWarlord ? [statStep({ id: 'rebuild:cast', phase: 'buffs', ...flag('rebuild', 'Rebuild') })] : []),
    // Transmute Equipment joined them in F256.2. The block is two writes, not one, and they are
    // two steps for that reason: the permanent flag is written for every admitted target, and a
    // second arm behind `IF ((ISHERO(TU))=0)` re-equips a non-hero with the three material flags.
    // The flag is what the hero augmentation `b:transmuteEquipment:heroAugment` reads at its own
    // rank 298 lines later in `UnitCalcPre.CAS`, so a hero takes the stat package and a non-hero
    // takes the materials — the two arms are disjoint by construction, as the script has them.
    //
    // This retains the existing flat assumed-admission placement. The native overland
    // conversion stores below are ready for the separately qualified overland handler.
    // PROVENANCE[transmuteEquipment:cast]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the write itself is reconstructed: `OLSpell.CAS!NOTTRANSMUTEEQUIPMENT!-10..-9 "SETOLENCHANTMENTFLAG(TU,EncTransmuteEquipment,1,0)" "SETENCHANTMENTFLAG(TU,EncTransmuteEquipment,1,1)"` is the Transmute Equipment cast writing the permanent flag, unconditionally and in this step's one version. What is left unverified is the same thing every buffs cast step leaves unverified - that the card's mark is evidence the cast landed - plus the target gate, which is read off the `spells.ini` [264] row's `SpellTypeGroup=15` through `@Spelltargeting@ValidUnitSpellTarget` rather than off any line of the script, and F254.1's evidence file is where that routine is reconstructed and F250 owns the promotion decision; pointer=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS
    ...(isWarlord ? [statStep({ id: 'transmuteEquipment:cast', phase: 'buffs',
      sourceId: 'transmuteEquipment', sourceLabel: 'Transmute Equipment',
      writes: ['EnchantmentFlags', 'OverlandEnchantmentFlags'], recordValues: true,
      when: u => !!cast.transmuteEquipment && !u.fantastic,
      apply: u => { u.EnchantmentFlags.EncTransmuteEquipment = true;
        u.OverlandEnchantmentFlags.EncTransmuteEquipment = false; } })] : []),
    // The non-hero arm. Three material flags in one block —
    // `SETENCHANTMENTFLAG(TU,EncMagic,1,1)`, `EncAdamant`, `EncOrihalcon` — and the calculator's
    // record carries the weapon half as one quality field rather than three flags, so the pair of
    // writes here is what those three flags come to. `Units.RecalculateUnits.pas` reads the
    // weapon quality as separate tests in which `EncAdamant` overrides `EncMithril` and `EncMagic`
    // alone keeps 0 ($00598ED9..$00598F43), so all three flags standing together *is*
    // `weaponMaterial = 'adamantium'`; `EncOrihalcon` is `armorMaterial` outright
    // (`training:armorQuality`, `stats_sequence.js`). Both are assignments rather than the floor
    // `training:artificer` makes of its lone `EncMagic`, because adamantium and orihalcon are the
    // top of their ladders: no material the card can already state survives them.
    // PROVENANCE[transmuteEquipment:materials]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the three flag writes are reconstructed at `OLSpell.CAS!NOTTRANSMUTEEQUIPMENT!-8..-5 "IF ((ISHERO(TU))=0) THEN {" "SETENCHANTMENTFLAG(TU,EncOrihalcon,1,1)"`, and the quality ladder they resolve to is reconstructed at `Reference docs/Caster binary/Units.RecalculateUnits.pas` ($00598ED9..$00598F43). What is unverified is the cast-landed assumption and the same group-15 target gate PROVENANCE[transmuteEquipment:cast] names; pointer=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS
    ...(isWarlord ? [statStep({ id: 'transmuteEquipment:materials', phase: 'buffs',
      sourceId: 'transmuteEquipment', sourceLabel: 'Transmute Equipment: re-equip',
      writes: ['weaponMaterial', 'armorMaterial'],
      when: u => !!cast.transmuteEquipment && !u.fantastic && !u.ishero,
      apply: u => { u.weaponMaterial = 'adamantium'; u.armorMaterial = 'orihalcon'; } })] : []),
    // C11.M gives Insulation the carrier every other modern cast already has. Until now its one
    // consumer, `b:insulation` (`stats_sequence.js`), read the card's ability map directly, so
    // the flag existed only as an input and native execution — which clears the mark and admits
    // a request instead — had nothing to write and nothing to read. The layer modelled is the
    // combat one, and that is a choice rather than a consequence: `spells.ini` [252] is
    // `CastingLocation=0`, the legend's "overland and combat", so the engine admits either arm
    // and the card's single boolean cannot say which one made the write. The two are
    // indistinguishable downstream because both merge into the selector-0 aggregate this flag is
    // read through. Insulation has no script arm of its own — the sites below write the same
    // flag for *other* spells and so corroborate the layer rather than this write
    // (`COSpell.CAS~"SETCOMBATENCHANTMENTFLAG(TU,EncInsulation,1,1);"`, the Power of Chaos arm,
    // and the Mystic Surge draw at
    // `SpellMysticSurge.CAS~"IF (R=31) THEN { SETCOMBATENCHANTMENTFLAG(TU,EncInsulation,ABase,1); }"`),
    // and what the ordinary recalculation then merges into the aggregate selector 0 names.
    // The flag is named here rather than in `UNIT_ENCHANTMENT_FIELDS` for the reason
    // `fieryFury:cast` states: that map is seeded on all five engines and Insulation is Warlord's
    // own spell, absent from both MoM builds, CoM 1 and base CoM2.
    // PROVENANCE[insulation:cast]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=Insulation has no script arm of its own: its cast is the compiled generic store for spells.ini record [252], and the COSpell/SpellMysticSurge/EnterCombat lines naming EncInsulation belong to Power of Chaos, a Mystic Surge draw and a neutral-defender buff respectively, so they corroborate the layer rather than this write. Two things are therefore assumed: the ordinary cast-landed assumption every buffs cast step carries, and the arm, since CastingLocation=0 is the legend's overland-and-combat and only the combat half is modelled; pointer=Reference docs/Script source/Warlord 1.5.12.9/spells.ini
    ...(isWarlord ? [statStep({ id: 'insulation:cast', phase: 'buffs',
      sourceId: 'insulation', sourceLabel: 'Insulation',
      writes: ['CombatEnchantmentFlags'], recordValues: true,
      when: () => !!cast.insulation,
      apply: u => { u.CombatEnchantmentFlags.EncInsulation = true; } })] : []),
    // C14.a gives Warlord's three offensive unit enchantments the carrier Insulation got in C11.M,
    // for the same reason: each has one consumer, and each consumer asks the record through
    // selector 0, the calculated aggregate:
    // `UnitCalcPre.CAS!NOBERSERK!-8 "IF (GETENCHANTMENTFLAG(U,EncBerserk,0)=0) THEN { GOTO"`,
    // `UnitCalc.CAS!NOVAMPIRISM!+3 "IF (GetEnchantmentFlag(U,EncShadowStrike,0)=0) THEN { GOTO"` and
    // `UnitCalc.CAS!IMMUNETOROT!+15 "IF (GetEnchantmentFlag(U,EncBlazeOfGlory,0)=0) THEN { GOTO"`. None of the three spells has a script arm of its own
    // (`COSpell.CAS` and `OLSpell.CAS` test no `SP=SBerserk`, `SShadowStrike` or `SBlazeOfGlory`),
    // so each cast is the compiled generic group-1 store alone, which writes the combat layer
    // `a:modernEnchantmentMerge` folds into that aggregate. The flag is named at the step for the
    // reason `insulation:cast` gives: these are Warlord's own records, absent from every other build.
    // Shadow Strike is `spells.ini` [255] `CastingLocation=0`, overland and combat, so its combat
    // arm is a modelling choice exactly as Insulation's is.
    // PROVENANCE[shadowStrike:cast]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=Shadow Strike has no script arm of its own: its cast is the compiled generic group-1 store for spells.ini record [255], EnchantmentID=78, and the COSpell/EnterCombat/SpellMysticSurge/UnitCalcPre lines naming EncShadowStrike belong to Power of Death, a neutral-defender buff, a Mystic Surge draw and the Death Ascension hero grant, so they corroborate the layer rather than this write. Two things are assumed: the ordinary cast-landed assumption every buffs cast step carries, and the arm, since CastingLocation=0 is the legend's overland-and-combat and only the combat half is modelled; pointer=Reference docs/Caster binary/F250.2.combat.reconstruction.md
    ...(isWarlord ? [statStep({ id: 'shadowStrike:cast', phase: 'buffs',
      sourceId: 'shadowStrike', sourceLabel: 'Shadow Strike',
      writes: ['CombatEnchantmentFlags'], recordValues: true,
      when: () => !!cast.shadowStrike,
      apply: u => { u.CombatEnchantmentFlags.EncShadowStrike = true; } })] : []),
    // Blaze of Glory is [253], `CastingLocation=255`, combat only, and `NonHero=True`. The
    // `!u.ishero` term is the flat path's stand-in for that record's `SPTNoHeroes` refusal, which
    // F264.1 reads off the **permanent** `ishero` ($0053DF71), as `transmuteEquipment:materials`
    // stands in for its own gate. Native execution never reaches a hero card
    // (`unitCastDomain` refuses the hero constructor), so there the term is inert.
    // STAT-FORMULA[blazeOfGlory:cast]
    // PROVENANCE[blazeOfGlory:cast]: VERIFIED versions=com2_warlord_1.5.12.9; sources=TABLE=Reference docs/Script source/Warlord 1.5.12.9/spells.ini@span:19:b059b141aedda079e4078f7d | Reference docs/Caster binary/F250.2.combat.reconstruction.md@span:26:9e097ad3a0b501e61a0fab92
    ...(isWarlord ? [statStep({ id: 'blazeOfGlory:cast', phase: 'buffs',
      sourceId: 'blazeOfGlory', sourceLabel: 'Blaze of Glory',
      writes: ['CombatEnchantmentFlags'], recordValues: true,
      when: u => !!cast.blazeOfGlory && !u.ishero,
      apply: u => { u.CombatEnchantmentFlags.EncBlazeOfGlory = true; } })] : []),
    // Berserk is [280], group 1, `CastingLocation=255`, `EnchantmentID=85` and `Disabled=True`:
    // no wizard casts it. The control states the Troll Medicineman's charge
    // (`UNITS.INI` [150] `Spellability=280`), and the file's own note is that a disabled spell
    // must also be removed from "unit spell abilities", which Warlord does not do here.
    // PROVENANCE[berserkWarlord:cast]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the write is the compiled generic group-1 combat store for spells.ini record [280], EnchantmentID=85, but the route that reaches it is a unit Spellability charge, and whether a charge is targeted and stored through the same ValidUnitSpellTarget ladder and store as a wizard's cast was not read (F254.1 section 7 names the same gap for the Centurion's Discipline charge). The COSpell/EnterCombat/SpellMysticSurge/UnitCalcPre lines naming EncBerserk belong to Power of Chaos, a neutral-defender buff, a Mystic Surge draw and the Chaos Boon hero grant; pointer=Reference docs/Caster binary/F254.1 Discipline eligibility.md
    ...(isWarlord ? [statStep({ id: 'berserkWarlord:cast', phase: 'buffs',
      sourceId: 'berserkWarlord', sourceLabel: 'Berserk',
      writes: ['CombatEnchantmentFlags'], recordValues: true,
      when: () => !!cast.berserkWarlord,
      apply: u => { u.CombatEnchantmentFlags.EncBerserk = true; } })] : []),
    // C14.b gives three more Warlord unit enchantments the same carrier, for the same reason.
    // Each has no script arm of its own (`COSpell.CAS` and `OLSpell.CAS` test no `SP=SZeal`,
    // `SVenom` or `SColossalStrength`), and each consumer reads the flag through selector 0:
    // `UnitCalc.CAS!NOTWEAKNESS!+3 "IF (GETENCHANTMENTFLAG(U,EncZeal,0)=0) %OR (GETITEMPOWER(U,78)>0) THEN { GOTO"`,
    // `UnitCalc.CAS!NOTPLANEWALK!+3 "IF (GetEnchantmentFlag(U,EncVenom,0)=0) THEN { GOTO"` and
    // `UnitCalc.CAS!NOCOMBAT!+5 "IF (GetEnchantmentFlag(U,EncColossalStrength,0)=0) THEN { GOTO"`.
    // Zeal is [240], `CastingLocation=255` and `Disabled=True`: it reaches a unit through the
    // Inquisitors' and Grand Inquisitor's `Spellability=240` charge (`UNITS.INI` [231], [276]),
    // Berserk's shape. Venom [244] and Colossal Strength [246] are `CastingLocation=0`, and only
    // their combat arm is modelled, as Shadow Strike's is.
    // PROVENANCE[zeal:cast]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the write is the compiled generic group-1 combat store for spells.ini record [240], EnchantmentID=73, but the record is Disabled=True and the route that reaches a unit is the Inquisitors' Spellability=240 charge, and whether a charge is targeted and stored through the same ValidUnitSpellTarget ladder and store as a wizard's cast was not read (F254.1 section 7 names the same gap for the Centurion's Discipline charge). The COSpell/EnterCombat/SpellMysticSurge/UnitCalcPre lines naming EncZeal belong to Power of Life, a neutral-defender buff, a Mystic Surge draw and item power 78; pointer=Reference docs/Caster binary/F254.1 Discipline eligibility.md
    ...(isWarlord ? [statStep({ id: 'zeal:cast', phase: 'buffs',
      sourceId: 'zeal', sourceLabel: 'Zeal',
      writes: ['CombatEnchantmentFlags'], recordValues: true,
      when: () => !!cast.zeal,
      apply: u => { u.CombatEnchantmentFlags.EncZeal = true; } })] : []),
    // PROVENANCE[venom:cast]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=Venom has no script arm of its own: its cast is the compiled generic group-1 store for spells.ini record [244], EnchantmentID=74, and the COSpell/EnterCombat/SpellMysticSurge lines naming EncVenom belong to Power of Nature, a neutral-defender buff and a Mystic Surge draw, so they corroborate the layer rather than this write. Two things are assumed: the ordinary cast-landed assumption every buffs cast step carries, and the arm, since CastingLocation=0 is the legend's overland-and-combat and only the combat half is modelled; pointer=Reference docs/Caster binary/F250.2.combat.reconstruction.md
    ...(isWarlord ? [statStep({ id: 'venom:cast', phase: 'buffs',
      sourceId: 'venom', sourceLabel: 'Venom',
      writes: ['CombatEnchantmentFlags'], recordValues: true,
      when: () => !!cast.venom,
      apply: u => { u.CombatEnchantmentFlags.EncVenom = true; } })] : []),
    // PROVENANCE[colossalStrength:cast]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=Colossal Strength has no script arm of its own: its cast is the compiled generic group-1 store for spells.ini record [246], EnchantmentID=75, and the COSpell/EnterCombat/SpellMysticSurge/UnitCalcPre lines naming EncColossalStrength belong to Power of Nature, a neutral-defender buff, a Mystic Surge draw and item power 83, so they corroborate the layer rather than this write. Two things are assumed: the ordinary cast-landed assumption every buffs cast step carries, and the arm, since CastingLocation=0 is the legend's overland-and-combat and only the combat half is modelled; pointer=Reference docs/Caster binary/F250.2.combat.reconstruction.md
    ...(isWarlord ? [statStep({ id: 'colossalStrength:cast', phase: 'buffs',
      sourceId: 'colossalStrength', sourceLabel: 'Colossal Strength',
      writes: ['CombatEnchantmentFlags'], recordValues: true,
      when: () => !!cast.colossalStrength,
      apply: u => { u.CombatEnchantmentFlags.EncColossalStrength = true; } })] : []),
    // C15 gives Divine Protection the same carrier. [278] is group 15, `CastingLocation=0`,
    // `EnchantmentID=86`, with no script arm of its own (`COSpell.CAS` and `OLSpell.CAS` test no
    // `SP=SDivineProtection`); its consumer reads the flag through selector 0,
    // `UnitCalcPre.CAS!NOKHAN!+3 "IF (GETENCHANTMENTFLAG(U,EncDivineProtection,0)=0) THEN { GOTO"`.
    // Group 15 refuses a permanently Fantastic target (F264.1 $0053DCC5), and the `!u.fantastic`
    // term is the flat path's stand-in for that refusal, as `!u.ishero` is Blaze of Glory's; under
    // native execution the handler has already refused such a card, so there the term is inert.
    // PROVENANCE[divineProtection:cast]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=Divine Protection has no script arm of its own: its cast is the compiled generic group-15 store for spells.ini record [278], EnchantmentID=86, and the COSpell/EnterCombat/SpellMysticSurge/UnitCalcPre lines naming EncDivineProtection belong to Power of Life, a neutral-lair buff, a Mystic Surge draw, Righteous Ward and item power 52, so they corroborate the layer rather than this write. Two things are assumed: the ordinary cast-landed assumption every buffs cast step carries, and the arm, since CastingLocation=0 is the legend's overland-and-combat and only the combat half is modelled; pointer=Reference docs/Caster binary/F250.2.combat.reconstruction.md
    ...(isWarlord ? [statStep({ id: 'divineProtection:cast', phase: 'buffs',
      sourceId: 'divineProtection', sourceLabel: 'Divine Protection',
      writes: ['CombatEnchantmentFlags'], recordValues: true,
      when: u => !!cast.divineProtection && !u.fantastic,
      apply: u => { u.CombatEnchantmentFlags.EncDivineProtection = true; } })] : []),
    // C04.M gives the three modern Chaos Channels marks their native carrier. `spells.ini` [93]
    // is `SpellTypeGroup=5`, `CastingLocation=1` and names no `EnchantmentID` in both builds, so
    // there is no generic store: the one writer is `@Spells@ChaosChannelsEffect`, which sets
    // exactly one byte of `BaseUnits.OverlandEnchantmentFlags` — `EncCCArmor` `+$58F` at
    // $005C42BE, `EncCCFlight` `+$58E` at $005C42EC, `EncCCBreath` `+$58D` at $005C431A — and
    // nothing else (`Reference docs/Caster binary/F346.evidence.md`). A mark states which outcome
    // was drawn (`Engine verification evidence.md` D39, *E02.a decision*). The consumers read the
    // selector-0 aggregate that `a:modernEnchantmentMerge` folds the overland layer into. No
    // stand-in rides on these: the helper's exclusions and the two spell-93 refusals are the
    // native handler's admission (`cast_execution.js`), and the temporary flat placement keeps
    // the mark-driven result it had.
    // PROVENANCE[ccDefense:cast]: UNVERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; gap=the store itself is F346's exact helper write of BaseUnits.OverlandEnchantmentFlags[EncCCArmor] at $005C42BE. What is assumed is that the card's mark states the helper drew Armor, which is E02.a's decision and still awaits the user, and on the flat path that the cast was admitted; pointer=Reference docs/Caster binary/F346.evidence.md
    ...(isCoM2 ? [statStep({ id: 'ccDefense:cast', phase: 'buffs',
      sourceId: 'chaosChannels:armor', sourceLabel: 'Chaos Channels',
      writes: ['OverlandEnchantmentFlags'], recordValues: true,
      when: () => !!cast.ccDefense,
      apply: u => { u.OverlandEnchantmentFlags.EncCCArmor = true; } })] : []),
    // PROVENANCE[ccFireBreath:cast]: UNVERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; gap=the store itself is F346's exact helper write of BaseUnits.OverlandEnchantmentFlags[EncCCBreath] at $005C431A. What is assumed is that the card's mark states the helper drew Breath, which is E02.a's decision and still awaits the user, and on the flat path that the cast was admitted; pointer=Reference docs/Caster binary/F346.evidence.md
    ...(isCoM2 ? [statStep({ id: 'ccFireBreath:cast', phase: 'buffs',
      sourceId: 'chaosChannels:fireBreath', sourceLabel: 'Chaos Channels',
      writes: ['OverlandEnchantmentFlags'], recordValues: true,
      when: () => !!cast.ccFireBreath,
      apply: u => { u.OverlandEnchantmentFlags.EncCCBreath = true; } })] : []),
    // PROVENANCE[ccFlight:cast]: UNVERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; gap=the store itself is F346's exact helper write of BaseUnits.OverlandEnchantmentFlags[EncCCFlight] at $005C42EC. What is assumed is that the card's mark states the helper drew Flight, which is E02.a's decision and still awaits the user, and on the flat path that the cast was admitted; pointer=Reference docs/Caster binary/F346.evidence.md
    ...(isCoM2 ? [statStep({ id: 'ccFlight:cast', phase: 'buffs',
      sourceId: 'chaosChannels:flight', sourceLabel: 'Chaos Channels',
      writes: ['OverlandEnchantmentFlags'], recordValues: true,
      when: () => !!cast.ccFlight,
      apply: u => { u.OverlandEnchantmentFlags.EncCCFlight = true; } })] : []),
    // Haste joined them in F244.3e for the same reason Resist Magic and Discipline joined in
    // F244.3d: the Anti-Gravity Drive reform's permanent `EncHaste` write became
    // `training:temporalDrive`, so `haste` is a record field, and its only control is a cast
    // enchantment with no `template` row — without this step the seed would drop the card's mark.
    //
    // C10.a.D forked it. On the three DOS builds the write is no longer that scalar: it is
    // `BATTLE_UNIT.Combat_Effects |= BUE_HASTE`, the word every DOS consumer of Haste actually
    // tests (`dosHasteCastBody` above, `DOS_COMBAT_EFFECT_FIELDS`). The fork is on the build
    // family and not on `useNativeCarriers`, because the DOS consumers were converted in **both**
    // execution modes — the same choice C02.D and C03.D made for `Combat_Effects`, and the reason
    // there is no second DOS path to keep working.
    //
    // C10.a.M took the other arm. The two modern builds no longer write the scalar either: the
    // store is `BaseUnits[].CombatEnchantmentFlags[EncHaste]` (`modernHasteCastBody` above), which
    // `a:modernEnchantmentMerge` folds into the calculated `EnchantmentFlags` the engine's own
    // repeat gates read (`Combat.PerformAttacks.pas`:95, :152). **No build is left on the scalar
    // for this key after this row**, which is why the granted-ability projection (`stats.js`)
    // branches rather than being guarded, and why `training:temporalDrive`
    // (`combat_abilities.js`), Warlord's other Haste writer, had to be converted in the same
    // change: it writes the *permanent* `EnchantmentFlags` its own script line names, and leaving
    // it on the scalar would have deleted the grant outright.
    // PROVENANCE[haste:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=the Haste cast's own writer is located in no supported source on any of the five builds, and C10.a.D did not locate it either - what that row established is the DOS *store*, `BUE_HASTE` 0x0800 in `BATTLE_UNIT.Combat_Effects`, bound consumer-side by `combat.c`:3743/:3848/:4004/:4066 and producer-side only by the unrelated hero-item power at `unitcalc.c`:3418, so the census keeps this cell at G-C. On the modern side C10.a.M located the spell record and not the writer: `spells.ini` [77] is `SpellTypeGroup=1`, `EnchantmentID=15` in both builds, with `CastingLocation=255` base and 6 Warlord, and `EncHaste`=15 with the two calculated-record repeat gates at `Combat.PerformAttacks.pas`:95/$005B33E2 and :152/$005B3772 - but the cast's own store into `BaseUnits[].CombatEnchantmentFlags` is reconstructed in no supported source. What the scripts do reconstruct is a *training* write of the same flag - `CreateUnit.CAS!HASEVILPRESENCE!+75 "SETENCHANTMENTFLAG(U,EncHaste,ABase,1)"`, which is training:temporalDrive and not this step - and reads of it on neighbouring units at `UnitCalcPre.CAS!NOZOMBIEMASTERY!+42 "%AND (GETENCHANTMENTFLAG(UNITONTILE(P,OX,OY,N),EncHaste,1)>0)"`, which prove the permanent record carries the flag but not that a cast is what put it there. The corpus's other EncHaste writers are a different record: `COSpell.CAS~"SETCOMBATENCHANTMENTFLAG(TU,EncHaste,1,1)"` (Power of Sorcery) and `SpellMysticSurge.CAS~"SETCOMBATENCHANTMENTFLAG(TU,EncHaste,ABase,1)"` set the *combat* enchantment flag, which is not the permanent one this step writes, and base CoM2's only writer is the same Mystic Surge line. The four non-Warlord engines have no reconstructed permanent writer at all, and no source makes the card's mark evidence that the cast landed - the calculator's own assumption, stated in CLAUDE.md under Damage calculator purpose and non-goals, the paragraph beginning `Generally, the calculator should assume that unit curses have succeeded`; pointer=Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS
    statStep({ id: 'haste:cast', phase: 'buffs',
      ...(isCoM2 ? modernHasteCastBody(version, cast) : dosHasteCastBody(cast)) }),
    // PROVENANCE[focusMagic:cast]: UNVERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=F326 proves CoM 1 record 47's player admission, battle-layer 0x0800 store and named constructor-before-battlefield continuation, but the automatic/AI selector and three post-store opaque call bodies remain unreconstructed, while the modern generic group-1 stores are reconstructed at F250.2 and a marked modern card still assumes the requested cast landed; pointer=Reference docs/DOS reconstructed/F326.evidence.md
    ...(isCoMPlusVersion(version) ? [statStep({ id: 'focusMagic:cast', phase: 'buffs',
      sourceId: 'focusMagic', sourceLabel: 'Focus Magic',
      writes: [isCoM2 ? (isWarlord ? 'CombatEnchantmentFlags' : 'OverlandEnchantmentFlags') : 'enchantments'],
      recordValues: true, when: () => !!cast.focusMagic,
      apply: u => {
        if (isCoM2) {
          u[isWarlord ? 'CombatEnchantmentFlags' : 'OverlandEnchantmentFlags'].EncFocusMagic = true;
        } else {
          u.enchantments = (u.enchantments | 0x00000800) >>> 0;
        }
      } })] : []),
    // C10.c.D / C10.c.M. F327 proves the CoM 1 request writes UE_SPELL_LOCK 0x4000 to the battle
    // enchantment layer. The modern [54] records use the generic overland group-1 store. Native
    // execution therefore writes each engine's own layer; the temporary flat fallback retains the
    // scalar until F279.5 removes that whole-run path. Warlord's strayed Marionette can establish
    // the overland flag before the later marked request is attempted.
    // PROVENANCE[spellLock:cast]: UNVERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=F327 proves CoM 1 record 54's player admission, battle-layer 0x4000 store and named constructor-before-battlefield continuation, but automatic/AI selection and five post-store opaque call bodies remain unreconstructed, while the modern marked request assumes successful cast after evidenced group-1 admission/store/continuation conditional on runtime loading and returning helpers; pointer=Reference docs/DOS reconstructed/F327.evidence.md
    ...(!useNativeCarriers && (isCoM1 || isCoM2) ? [statStep({ id: 'spellLock:cast', phase: 'buffs',
      ...flag('spellLock', 'Spell Lock') })] : []),
    ...(useNativeCarriers && (isCoM1 || isCoM2) ? [statStep({ id: 'spellLock:cast', phase: 'buffs',
      sourceId: 'spellLock', sourceLabel: 'Spell Lock',
      writes: [isCoM2 ? 'OverlandEnchantmentFlags' : 'enchantments'],
      recordValues: true, when: () => !!cast.spellLock,
      apply: u => {
        if (isCoM2) u.OverlandEnchantmentFlags.EncSpellLock = true;
        else u.enchantments = (u.enchantments | 0x00004000) >>> 0;
      } })] : []),
    // C10.d.D. The fixed part of CoM 1 Mystic Surge is a literal battle-enchantment high-word
    // OR. This carrier write is deterministic; the helper that precedes it performs opaque random
    // grants and is represented by the executor boundary, not by sampling or inventing outcomes.
    // Flat execution uses this same native carrier so every CoM 1 consumer has one record source.
    // C10.d.M: the modern builds store `EncMysticSurge` in `BaseUnits[].CombatEnchantmentFlags`,
    // the compiled group-1 combat store at $5C9FD3, before `SpellMysticSurge.CAS` runs. The flat
    // path writes the same carrier, so both paths' consumers read one record source.
    // PROVENANCE[mysticSurge:cast]: UNVERIFIED versions=com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=F328 proves CoM 1 record 94's player admission, opaque random-grant helper, battle-layer 0x00200000 store and named constructor-before-battlefield continuation, but the helper's RNG range/distribution/termination and automatic/AI selection remain unreconstructed. On the modern builds the group-1 combat store at $5C9FD3 (F250.2.combat.reconstruction.md) writes BaseUnits[].CombatEnchantmentFlags[32] for spells.ini [94] and then runs the MysticSurgeScript, the binding of ImportedI32($708914) to that script handle is F349's and unreconstructed, and a marked modern card assumes the requested cast landed; pointer=Reference docs/Caster binary/F250.2.combat.reconstruction.md
    ...(isCoM1 || isCoM2 ? [statStep({ id: 'mysticSurge:cast', phase: 'buffs',
      sourceId: 'mysticSurge', sourceLabel: 'Mystic Surge',
      writes: [isCoM2 ? 'CombatEnchantmentFlags' : 'enchantments'],
      recordValues: true, when: () => !!cast.mysticSurge,
      apply: u => {
        if (isCoM2) u.CombatEnchantmentFlags.EncMysticSurge = true;
        else u.enchantments = (u.enchantments | 0x00200000) >>> 0;
      } })] : []),
    ...(isCoM2 ? modernMysticSurgeScriptTailSteps(version, cast) : []),
    // Bless joined them in F244.3g, and for the fifth time the mechanism forced it: the owned
    // Marionette's Life-ascension arm writes `SETENCHANTMENTFLAG(U,EncBless,1,1)`, so `bless`
    // became a record field, and its only control is a cast enchantment with no `template` row —
    // without this step the seed would drop the card's mark and the two Bless riders
    // (`effectiveResistance:bless` and `effectiveDefense:bless`, `combat_effects.js`) would stop
    // firing in all five versions. Scope is every engine, which is where the control is offered.
    // PROVENANCE[bless:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=the Bless *cast's* own write of the permanent flag is reconstructed in no supported source, and the three things that are reconstructed each establish something narrower. (1) The spell record establishes that the cast exists - `spells.ini` [121] Bless in the Warlord set, Realm 4, casting cost 7, EnchantmentID 51, CastingLocation 2 - but says nothing about which record the cast writes. (2) One permanent EncBless write **is** reconstructed and it is not a Bless cast at all: the Consecration city enchantment grants it to units the city produces, at `COSpell.CAS~": New effect of Consecration, Temple/Cathedral enchant unit with Bless (not permanent) :"+5 "SETENCHANTMENTFLAG(NEWU,EncBless,1,1)"`, behind a Tattoo Magic research gate that routes to SETOLENCHANTMENTFLAG instead when the research is absent. That is a training-time writer with no control, not this step. (3) The corpus's other EncBless writer sets the *combat* record rather than the permanent one, and it is not the Bless cast either: `COSpell.CAS~"SETCOMBATENCHANTMENTFLAG(TU,EncBless,1,1)"` is one line of the **Power of Life** package, inside `COSpell.CAS~"IF (SP<>SPowerOfLife) THEN { GOTO"`, which grants eleven Life enchantments at once (F244.3g review, finding 8 - the earlier text called it a generic reapplication block, which misidentified the writer). And every reconstructed reader is spelled GETENCHANTMENTFLAG(U,EncBless,0), selector 0, which `Reference docs/Caster binary/Units.RecalculateUnits.pas` builds by OR-ing the base, item, combat and overland layers, so no reader identifies which record supplied the flag. What is left unverified is therefore the calculator's own assumption that a marked flag means the cast landed, stated in CLAUDE.md under Damage calculator purpose and non-goals, the paragraph beginning `Generally, the calculator should assume that unit curses have succeeded`, plus the narrower question of whether the permanent record is the right home for this key at all; pointer=Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS
    statStep({ id: 'bless:cast', phase: 'buffs', ...protectionCastStep(version, cast, 'bless') }),
    // Invisibility joined them in F252.3, and it is the first that joined for the *source* reason
    // rather than the record-field one. `invisibility` was already a record field
    // (`b:marionette:ascension:invisibility` writes it), and it is one of the nine dual-source calc
    // keys: an ability control states the unit was built Invisible and an enchantment control
    // states the cast. While the seed read the merged map the cast rode the `template` seed; since
    // the seed reads the innate half alone, the cast needs its own rank, and this is it.
    //
    // The write is a **set**, not a toggle, so seeding the innate bit and setting it again here is
    // idempotent — which is what makes two positioned writes of one dual-source boolean safe
    // (F252.2, shape 1). That the derivation is a set is what the reconstructed reads show; that
    // this is the *rank* the engine makes the cast's write at is the calculator's own ordering
    // ruling (`CLAUDE.md`, the phase table), not something those addresses establish.
    // Scope is every engine, which is where the enchantment control is offered.
    // PROVENANCE[invisibility:cast]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; gap=three separate things are unverified here and the reconstructed reads establish none of them. (1) **The writer.** No supported source reconstructs an Invisibility cast writing a permanent flag on the unit. (2) **The backing store.** The reads that do exist are of an *aggregate*: `if U.EnchantmentFlags[EncInvisibility] then U.invisible := True` ($0059E7B6..$0059E810) sits after `Reference docs/Caster binary/Units.RecalculateUnits.pas` has already combined the permanent, item, combat and overland layers into `EnchantmentFlags` ($0059DCF2..$0059DDC3), so the reader cannot say which layer supplied the bit — the DOS side is the same shape, since `if (ench & UE_INVISIBILITY) bu->Abilities |= UA_INVISIBILITY` (`Reference docs/DOS reconstructed/unitcalc.c`, com1:0x8F32B) reads an accumulator built from item powers among others (`IP_INVISIBILITY`, 131:0x8E223). So neither read is evidence that the permanent record is where a cast Invisibility lives. (3) **The rank.** This step writes the permanent record ahead of recalculation, where CLAUDE.md's phase table puts a cast — the recalculation addresses above are a *later* derivation of the ability field from the flag and do not locate the cast's own write. What those addresses do establish, and all this step relies on them for, is that the derivation is a **set** onto the ability field rather than an assignment that could clear a template bit - which is why the innate seed and this write compose. The assumption that a marked flag means the cast landed is the calculator's own, stated in CLAUDE.md under Damage calculator purpose and non-goals, the paragraph beginning `Generally, the calculator should assume that unit curses have succeeded`; pointer=Reference docs/Caster binary/Units.RecalculateUnits.pas
    //
    // C01.M.b forks the modern arm onto the native carrier; the three DOS builds keep the scalar
    // until C01.D's cell is built. The modern layer is the *combat* one, chosen on
    // `resistMagic:cast`'s ground: both builds' `spells.ini` [62] is `CastingLocation=0`, which
    // admits the overland and the combat arm alike, the card's one boolean cannot say which made
    // the write, and both layers fold into the selector-0 aggregate at `a:modernEnchantmentMerge`
    // that `c:invisibility:enchantment` reads. Warlord's Power of Sorcery package writes this layer
    // for this flag (`COSpell.CAS!POWEROFNATURE!+8 "SETCOMBATENCHANTMENTFLAG(TU,EncInvisibility,1,1);"`),
    // which is corroboration and not the source: it is not the ordinary Invisibility cast.
    statStep({ id: 'invisibility:cast', phase: 'buffs',
      sourceId: 'invisibility', sourceLabel: 'Invisibility',
      writes: [isCoM2 ? 'CombatEnchantmentFlags' : 'invisibility'],
      ...(isCoM2 ? { recordValues: true } : {}),
      when: () => !!cast.invisibility,
      apply: u => {
        if (!isCoM2) { u.invisibility = true; return; }
        u.CombatEnchantmentFlags[UNIT_ENCHANTMENT_FIELDS.invisibility.modern] = true;
      } }),
  ];
}

// Divine Protection's grant is `b:divineProtection` (`stats_sequence.js`), a positioned write to
// the record's `deathImmunity` and `lucky` fields (F200).

// Fortification's grant is `d:fortification` (`stats_sequence.js`), a positioned write whose
// already-shielded test reads the record at its own rank (F200).

// Insulation's grant is `b:insulation` (`stats_sequence.js`), a positioned write to the record's
// `fireImmunity`, `lightningResist` and `coldImmunity` fields (F200).

const MARIONETTE_VERSION = 'com2_warlord_1.5.12.9';
const MARIONETTE_HERO_TYPE_ID = 48;
const MARIONETTE_REALMS = ['nature', 'sorcery', 'chaos', 'life', 'death'];
// The projectile retype the owned branch writes, by primary realm: ids 37, 34, 31, 35 and 33
// (`UnitCalcPre.CAS!NOVAMPIRISM!+26 "SETSTAT(U,SRangedType,0,37);"`,
// `UnitCalcPre.CAS!NOTNATUREMARIONETTESPELL!+4 "SETSTAT(U,SRangedType,0,34);"`,
// `UnitCalcPre.CAS!NOTSORCERYMARIONETTESPELL!+4 "SETSTAT(U,SRangedType,0,31);"`,
// `UnitCalcPre.CAS!NOTCHAOSMARIONETTESPELL!+4 "SETSTAT(U,SRangedType,0,35);"`,
// `UnitCalcPre.CAS!NOTLIFEMARIONETTESPELL!+4 "SETSTAT(U,SRangedType,0,33);"`). Every one of them is a
// `SETSTAT(U,SRangedType,0,…)` — record selector `0`, the calculated record — so this value is
// what the region-`b` step `b:marionette:rangedType` writes, not part of the permanent record.
// All five ids are `IsMagic=Yes` with nothing else the modern engine reads, so all five are the
// one modern token; the realm the script's arms select is a spell-flavour choice the engine
// attaches to the projectile nowhere (`SPEC.md`, *Deliberate deviations*).
const MARIONETTE_RANGED_TYPES = {
  nature: 'magic', sorcery: 'magic', chaos: 'magic', life: 'magic', death: 'magic',
};
// The ascension block's own second retype, for a Chaos primary alone: `SRangedType = 30`
// (`UnitCalcPre.CAS!ENDOFMARIONETTESPELLSELECT!+80 "SETSTAT(U,SRangedType,0,30);"`), beside the Wall Crusher and Armor Piercing grants of the same three
// lines. Id 30 is the lightning-bolt projectile, a token of its own, so this is a second write
// at a second position — `b:marionette:ascensionRangedType`, after the book grants — and not
// something the primary arm's value already covers.
const MARIONETTE_ASCENSION_RANGED_TYPES = { chaos: 'magic_lightning' };
const MARIONETTE_SPELLS = {
  nature: { base: 'Web', ascended: 'Ice Bolt', conjurer: 'Water Elemental' },
  sorcery: { base: 'AEther Sparks', ascended: 'Psionic Blast', conjurer: 'Phantom Beast' },
  chaos: { base: 'Fire Bolt', ascended: 'Lightning Bolt', conjurer: 'Fire Elemental' },
  life: { base: 'Healing', ascended: 'Exaltation', conjurer: 'Unicorns' },
  death: { base: 'Life Drain', ascended: 'Syphon Life', conjurer: 'Werewolves' },
};

function marionetteBookCount(abilities, realm) {
  const key = `marionette${realm[0].toUpperCase()}${realm.slice(1)}Books`;
  return Math.max(0, Math.trunc(Number(abilities[key]) || 0));
}

// --- The owned branch's thirty-one grants, one entry per engine write (F244.3g) ---
//
// Every write the owned Marionette branch makes, in `UnitCalcPre.CAS` order, as data: the five
// `b:marionette:books:*` and twenty-six `b:marionette:ascension:*` steps read it
// (`stats_sequence.js`), and so does the package's display list, so the thresholds and values have
// one home. Until F244.3g these were `grant(...)` calls inside `deriveMarionettePackage` that merged
// into the ability map before the sequence started; F244's rule is that the record starts as the
// roster template and nothing else, so each is a positioned region-`b` write now.
//
// **One entry per engine write, not per block.** `CLAUDE.md`'s *Architecture* section requires each
// engine write to be its own step with its own citation, and the grouping this subtask first used —
// one step per realm — could not express the order either: `SETSTAT(U,SRangedType,0,30)` sits on the
// third line of the Chaos arm, after Wall Crusher and Armor Piercing and before the Life arm's
// Exorcise, which a single ascension step cannot straddle.
//
// Every one of the thirty-one is in `UnitCalcPre.CAS`, the precalc script hook, which is what makes
// the phase `b`. Twenty-eight are `SETSTAT(U,…,0,…)` — record selector `0`, the calculated record.
// Three are `SETENCHANTMENTFLAG(U,Enc…,1,1)`, selector `1`, the **permanent** record: Resist Magic at
// `UnitCalcPre.CAS!ENDOFMARIONETTESPELLSELECT!+24 "SETENCHANTMENTFLAG(U,EncResistMagic,1,1);"`, Bless at `UnitCalcPre.CAS!ENDOFMARIONETTESPELLSELECT!+84 "SETENCHANTMENTFLAG(U,EncBless,1,1);"` and Invisibility at
// `UnitCalcPre.CAS!ENDOFMARIONETTESPELLSELECT!+96 "SETENCHANTMENTFLAG(U,EncInvisibility,1,1);"`. Permanent storage says what a later recalculation
// reads, not that the write happens earlier than the hook containing it, so all three keep this
// phase — the ruling F244.3f made for the strayed package's eight.
//
// Three gate shapes, and the entry says which. `over` is the script's own comparison,
// `BOOKS(W,<realm>) > n`, kept verbatim rather than restated as `>= n+1`; `primary` is
// `IF (PRIMARY=<realm>)`, the ascension block's five mutually exclusive arms; and `ascension` marks
// the twenty-one writes behind
// `IF (SPELLSTATE(W,SMarionetteAscension)<>2) THEN { GOTO "NOTMARIONETTEASCENSION"; }`.
//
// `delta` marks the one grant that is an increment rather than an assignment:
// `SETSTAT(U,SRegeneration,0,GETSTAT(U,SRegeneration,0)+2)`. Everything else is a `SET`, so a card
// value the record already carries is overwritten, which is what the script does.
const MARIONETTE_OWNED_GRANTS = Object.freeze({
  forester: { realm: 'nature', over: 1, label: 'Forester', value: true },
  mountaineer: { realm: 'nature', over: 1, label: 'Mountaineer', value: true },
  poisonImmunity: { realm: 'nature', over: 2, label: 'Poison Immunity', value: true },
  stoningImmunity: { realm: 'nature', over: 4, label: 'Stoning Immunity', value: true },
  largeShield: { realm: 'sorcery', over: 1, label: 'Large Shield', value: true },
  missileImmunity: { realm: 'sorcery', over: 2, label: 'Missile Immunity', value: true },
  resistMagic: { realm: 'sorcery', over: 4, label: 'Resist Magic', value: true },
  firstStrike: { realm: 'chaos', over: 1, label: 'First Strike', value: true },
  fireImmunity: { realm: 'chaos', over: 2, label: 'Fire Immunity', value: true },
  lightningResist: { realm: 'chaos', over: 4, label: 'Lightning Resist', value: true },
  healer: { realm: 'life', over: 1, label: 'Healer', value: true },
  illusionImmunity: { realm: 'life', over: 2, label: 'Illusion Immunity', value: true },
  lucky: { realm: 'life', over: 4, label: 'Lucky', value: true },
  coldImmunity: { realm: 'death', over: 1, label: 'Cold Immunity', value: true },
  deathImmunity: { realm: 'death', over: 2, label: 'Death Immunity', value: true },
  weaponImmunity: { realm: 'death', over: 4, label: 'Weapon Immunity', value: true },
  poison: { realm: 'nature', primary: true, ascension: true, label: 'Poison 10', value: 10 },
  stoningTouch: { realm: 'nature', primary: true, ascension: true, label: 'Stoning Touch -2', value: -2 },
  counterImmunity: { realm: 'sorcery', primary: true, ascension: true, label: 'Counter Immunity', value: true },
  illusion: { realm: 'sorcery', primary: true, ascension: true, label: 'Illusion', value: true },
  wallCrusher: { realm: 'chaos', primary: true, ascension: true, label: 'Wall Crusher', value: true },
  armorPiercing: { realm: 'chaos', primary: true, ascension: true, label: 'Armor Piercing', value: true },
  exorcise: { realm: 'life', primary: true, ascension: true, label: 'Exorcise -4', value: -4 },
  bless: { realm: 'life', primary: true, ascension: true, label: 'Bless', value: true },
  bloodSucker: { realm: 'death', primary: true, ascension: true, label: 'Blood Sucker', value: true },
  createUndead: { realm: 'death', primary: true, ascension: true, label: 'Create Undead', value: true },
  regeneration: { realm: 'nature', over: 4, ascension: true, label: 'Regeneration +2', value: 2, delta: true },
  invisibility: { realm: 'sorcery', over: 4, ascension: true, label: 'Invisibility', value: true },
  destruction: { realm: 'chaos', over: 4, ascension: true, label: 'Destruction 0', value: 0 },
  healingAura: { realm: 'life', over: 4, ascension: true, label: 'Healing Aura', value: true },
  lifeSteal: { realm: 'death', over: 4, ascension: true, label: 'Life Steal -1', value: -1 },
});

// Does this grant's own test pass, for a package? The branch term is the step's, not this
// function's: a step's `when` is `marionetteOwned && marionetteOwnedGrantFires(...)`.
function marionetteOwnedGrantFires(entry, pkg) {
  if (entry.ascension && !pkg.ascended) return false;
  if (entry.primary) return pkg.primary === entry.realm;
  return pkg.books[entry.realm] > entry.over;
}

// The chain label a reader sees beside the write, built from the entry rather than restated.
function marionetteOwnedGrantSource(entry) {
  const realm = entry.realm[0].toUpperCase() + entry.realm.slice(1);
  if (entry.primary) return `${realm} Ascension`;
  return `${entry.over + 1}+ ${realm} books${entry.ascension ? ', Ascension' : ''}`;
}

// Everything a grant's step is except its id and its citation, so the thirty-one `statStep` calls in
// `stats_sequence.js` state only what is theirs. They are written out one by one rather than mapped,
// because a formula id is discovered by matching the literal step-constructor call that opens with
// it, so an id built at run time would carry no anchor at all.
function marionetteOwnedGrantStep(key, pkg, owned) {
  const entry = MARIONETTE_OWNED_GRANTS[key];
  const native = UNIT_ENCHANTMENT_FIELDS[key];
  return {
    sourceId: 'marionetteChanneler',
    sourceLabel: `Marionette (Channeler): ${marionetteOwnedGrantSource(entry)}`,
    phase: 'b',
    writes: native ? ['EnchantmentFlags', 'enchantments'] : [key],
    when: () => owned && marionetteOwnedGrantFires(entry, pkg),
    apply: u => {
      if (native) {
        if (u.EnchantmentFlags) u.EnchantmentFlags[native.modern] = true;
        else u.enchantments = (u.enchantments | native.dos) >>> 0;
      } else {
        u[key] = entry.delta ? (Number(u[key]) || 0) + entry.value : entry.value;
      }
    },
  };
}

// The display list of what the owned branch confers, in the script's own order. It is a label list
// and a source of nothing — the thirty-one steps make every write — and it reads the same table they
// do, so the two cannot drift.
function marionetteOwnedGrantLabels(pkg) {
  return Object.values(MARIONETTE_OWNED_GRANTS)
    .filter(entry => marionetteOwnedGrantFires(entry, pkg))
    .map(entry => entry.label);
}

// The package carries the branch, the wizard facts its blocks are gated on, its spell and charge
// metadata, and — for the owned branch alone — the realm retype value `b:marionette:rangedType`
// writes. It grants no ability key at all since F244.3f and F244.3g: the strayed branch's eight
// writes and the owned branch's thirty-one are positioned region-`b` steps. It carries no permanent
// ranged type: the Wanderer's own is `UNITS.INI [362] RangedType=30`, read from the roster record.
// The block's entrance is three tests, not two: `IF ( ISHERO(U) = 0 ) THEN { GOTO "NOTHERO"; }`
// at `UnitCalcPre.CAS!NOVAMPIRISM!+3 "IF ( ISHERO(U) = 0 ) THEN { GOTO"` stands ahead of the hero-type test, and the whole Marionette
// region — both branches, the two later augmentation blocks and everything to
// `UnitCalcPre.CAS!NOTHERO!` — lies inside it. The hero flag was missing here until F244.3f: a
// record stating hero type 48 with `isHero` false took the strayed branch and received all eight
// permanent writes the script would have skipped. It is unreachable from the page, because
// `heroTypeId` comes from the roster record and only the Wanderer carries 48, but the checks
// themselves constructed exactly that identity, so the invariant could not be asserted instead.
// **The citations are the branch's own extent, which shrank twice.** They used to run 83-301 and
// 364-394 — every grant of both branches. The strayed span went when F244.3f made those writes
// steps, and the grant spans (194-301) go here for the same reason: each is now cited by the step
// that makes the write, and a formula citing a write it does not make is the defect F244.3f's
// review named. What is left is exactly what this function still decides: the branch entrance with
// the initial `SCHARGE` (first span), the five spell-selection arms and their `SRangedType` writes
// (the next three), the Chaos ascension arm's second retype (the fifth — the value
// `ascensionRangedType` carries, which stays a package constant, so the write it names has to be
// here even though `b:marionette:ascensionRangedType` makes it), and the ascension gate with its
// `SCHARGE` recompute (the last).
//
// **The charge store at `UnitCalcPre.CAS!NOTMARIONETTEASCENSION!+2 "SETSTAT(U,SSpellCharges,1,SCHARGE);"` is named
// and not cited, deliberately.** It is where the engine stores the charge count this function
// computes, and no span can carry it honestly: the write is unconditional in its own region — both
// arms converge on `!NOTMARIONETTEASCENSION!` — so the nearest gate that decides whether it runs is
// the branch entrance 270 lines above, and the audit requires each citation to show a gate beside
// its write. An earlier revision of this entry reached back to line 354 to pick up the Enchanter
// retort's `IF`, which gates nothing here, and said so in a comment. Disclosing that a check is
// being satisfied syntactically does not make the citation true, so the span is gone (F244.3g
// review, finding 3). What the two `SCHARGE` assignments the citations *do* carry establish is the
// value; where the engine puts it is a mention.
// The unit is the **record** since F267.6: `ishero` and `herotype` are the two `UnitT` members
// this gate reads (`Typedec.pas:203`, `:247`), and neither is written by a step.
// STAT-FORMULA[marionettePackage]
// PROVENANCE[marionettePackage]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:13:54bbc38ee124177d63ae69f4 | Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:39:58a1f4eccd319a76072204a6 | Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:40:278fa1f3acca365b536cf823 | Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:19:55ebed8c65ed05b617bc2a17 | Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:5:7452b4dcbe1df6aa43cdb7a0 | Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS@span:5:87ea1b34ea4f73c02d6092e4
function deriveMarionettePackage(u, abilities, version) {
  if (version !== MARIONETTE_VERSION || !(u && u.ishero)
      || u.herotype !== MARIONETTE_HERO_TYPE_ID) {
    return { abilities, package: null };
  }

  // A Wanderer recalculated without a Channeler owner takes the one-time strayed branch.
  // Its eight persistent writes are **not** made here: `UnitCalcPre.CAS!STRAYEDMARIONETTE!` is a
  // region-`b` block like every other in this file, so each takes its rank in the sequence —
  // `b:marionette:strayedPackage` for the seven behind the Spell Lock skip and
  // `b:marionette:spellLock` for the one outside it (`stats_sequence.js`, F244.3f). What the
  // package still carries is the branch itself, which `marionetteStrayed` supplies as those
  // steps' `when` and the ranged-slot selection reads.
  // `grantedAbilities` is the display list of what the branch confers, not a source of any of it.
  if (!abilities.channeler) {
    const grantedAbilities = [
      'Transmute Equipment', 'Rebuild', 'Sage', 'Mechanical Master',
      'Ritual Master', 'Charmed', 'Arcane Ward', 'Spell Lock',
    ];
    return {
      abilities,
      // The strayed branch writes no ranged type at all (`UnitCalcPre.CAS!STRAYEDMARIONETTE!+0..+28 "!STRAYEDMARIONETTE!" "!NOLONGERSTRAYEDMARIONETTE!"`), so the
      // package projects none: the Wanderer's Chaos ranged type 30 at zero strength is its own
      // roster record's (`UNITS.INI [362]`), and Transmute Equipment's later +2 `SRanged` write
      // activates that latent channel wherever the record states it.
      package: { state: 'strayed', spellLock: true, grantedAbilities },
    };
  }

  const primary = MARIONETTE_REALMS.includes(abilities.marionettePrimary)
    ? abilities.marionettePrimary : 'nature';
  const books = Object.fromEntries(MARIONETTE_REALMS.map(realm => [realm, marionetteBookCount(abilities, realm)]));
  const ascended = !!abilities.marionetteAscension;
  const conjurer = !!abilities.marionetteConjurer;
  const baseSkill = Math.max(0, Math.trunc(Number(abilities.marionetteBaseSkill) || 0));
  const attackBonus = Math.trunc(baseSkill / 30);
  const defenseBonus = Math.trunc(baseSkill / 50);
  const primaryBooks = books[primary];
  const charges = ascended
    ? Math.max(1, Math.trunc(primaryBooks / 2))
    : 1 + Math.trunc(primaryBooks / 2);
  const spellSet = MARIONETTE_SPELLS[primary];
  const spell = ascended ? (conjurer ? spellSet.conjurer : spellSet.ascended) : spellSet.base;

  // The owned branch's thirty-one grants are **not** made here either, since F244.3g. Each is its
  // own region-`b` step — `b:marionette:books:<key>` for the sixteen book writes and
  // `b:marionette:ascension:<key>` for the fifteen ascension ones (`stats_sequence.js`), all reading
  // `MARIONETTE_OWNED_GRANTS` above. What the package
  // carries is the block's *inputs* — the primary realm, the five book counts and the ascension
  // flag, all wizard facts the unit record does not hold — plus the three outputs that are not
  // ability keys at all and stay constants: the spell, the charge count and the two ranged types.
  // `luckyPhaseB` went with the grants. It was a write-only derived flag standing for no engine
  // write — the Life-book grant it accompanied is `SETSTAT(U,ALucky,0,1)` and nothing else — so it
  // is retired the way F198 and F244.3e retired theirs rather than given a step.
  return {
    abilities,
    package: {
      state: 'owned', primary, books, ascended, conjurer, baseSkill,
      attackBonus, defenseBonus,
      rangedType: MARIONETTE_RANGED_TYPES[primary],
      ascensionRangedType: ascended ? (MARIONETTE_ASCENSION_RANGED_TYPES[primary] || null) : null,
      spell, charges,
      grantedAbilities: marionetteOwnedGrantLabels({ books, ascended, primary }),
    },
  };
}

// Outlander controls expose the researched reform/building conditions, not their derived labels,
// so these names are outputs and never accepted inputs.
const DERIVED_OUTLANDER_STATE_KEYS = [
  'armorclad',
  'blackpowder',
  'bombsGrenades',
  'energyCannon',
  'energyCannonDestruction',
  'energyWeaponry',
  'powerEngine',
  'upgradedExplosive',
];

// Names that used to be on the list above and are not ability keys of any kind now: each was a
// label for a block gate no engine flag stands behind, and each is a `reform` field since F244.3e,
// the way F198 handled `battleArmor` and `magitekEngine`. They are stripped for the reason the
// list above is — a stale saved state or share link from an older build still carries them, and
// publishing a name the derivation no longer produces would contradict the record — but they are
// **not** in the origin table and must not be, because nothing writes them (F244.3e review,
// finding 1). Two lists rather than one because that difference is the whole point: the keys above
// are outputs this build still makes.
const RETIRED_OUTLANDER_STATE_KEYS = [
  'pneumaField',
  'psychoForce',
  'temporalGravityDrive',
];

// The reform block's eligibility gates, for the versions that have no Outlander reforms at all.
// Every positioned reform write reads its `when` from here — the four F244.3d gave a `training`
// step, the region-`b` steps F198 gave one, and the temporal-drive and `!COMBATOVERRIDE!` writes
// F244.3e positioned — and so do the two research states read outside the block.
const NO_OUTLANDER_REFORM = Object.freeze({
  sapiensOwned: false,
  battleArmorEligible: false, magitekEngine: false,
  ballisticsTraining: false, xenopsychology: false, radio: false, xenoveterinary: false,
  armorclad: false, powerEngine: false, magitekScience: false, militaryDrilling: false,
  energyBeamWeapons: false, rocketry: false,
  temporalEngineering: false, psychoConverter: false, pneumaReactor: false,
  combatSoldierOwned: false,
});

// Returns the ability set with the reform's derived output names stripped, **and** the block's
// eligibility record. It grants nothing any more, which is why it is no longer named for grants
//
// Nine of the states it used to derive were ability labels no engine flag stands behind —
// `EncBattleArmor` and `EncMagitek` occur nowhere in the 38 `.CAS` files, and neither do the
// Psycho Force, Pneuma Field and Temporal Gravity Drive names — and each was only ever the `when`
// of a step the chain already has, so they are `reform` fields read by those predicates instead of
// keys merged into the unit's abilities (F198, extended by F244.3e). The states that *do* stand
// for an engine write became positioned steps: Armorclad, Power Engine, Resist Magic and
// Discipline in F244.3d, and Haste, Flying and Illusion Immunity — the Anti-Gravity Drive block's
// three permanent writes — plus Energy Weaponry's calculated-record Doom write in F244.3e.
//
// **The seven keys F244.3e positioned were not region-`b` grants.** The item filed them as such,
// and no `UnitCalcPre.CAS` line makes any of them: the file's one Anti-Gravity block
// (`UnitCalcPre.CAS!NOZOMBIEMASTERY!+5 "IF (SPELLSTATE(W,STMagitekAntiGravityDrive)<>2) THEN { GOTO"`) is an overland stack scan that *reads*
// `EncHaste` and `AIllusionImmunity` on neighbouring transports and writes `AStealth`, a movement
// stat outside the calculator's record (F139). The three real writes are `CreateUnit.CAS`'s
// creation block and `OverlandEndTurn.CAS`'s upgrade pass, both permanent — the `training` phase —
// and the three `!COMBATOVERRIDE!` states are region `d`.
//
// Every `BASEFANTASTIC(U)` in this block is the **permanent** record: the base unit data "before
// applying continuous effects such as buffs or curses" (`Reference docs/Script source/CAS
// reference/Scripts.TXT:286`), which carries Destiny's `B.Fantastic := True` at $0059A390 (F192).
// No such term is computed here any more, because this function runs before the sequence and the
// permanent record is only published at `a:baseCopy`: each of the three states that carried one —
// the `NOTSAPIENS` tail, Battle Armor and the `!COMBATOVERRIDE!` soldier gate — is a predicate
// below, reading `ctx.base.fantastic` at the rank of the step asking. Every step they gate is
// region `b` or later, so the copy has been published (F262). The one live-Fantastic gate in the
// block is Xenoveterinary's `IF FANTASTIC(U)` (`UnitCalcPre.CAS!COMRADENOTSURVIVE!+16 "IF FANTASTIC(U) THEN {"`),
// and that term is not here either: it is the positional `when` of `b:outlanderXenoveterinary`.
function deriveOutlanderReformRecord(abilities, version, isHero = false) {
  if (!isWarlordVersion(version)) {
    return { abilities, reform: NO_OUTLANDER_REFORM };
  }

  // These names are outputs, never accepted inputs. Besides keeping the UI to one
  // source of truth, stripping them here prevents stale saved state or a caller from
  // bypassing the reform/building prerequisites. The retired names go with them: they are
  // outputs of no build at all now, so a raw mark of one must not reach the published map.
  const fundamentalAbilities = { ...abilities };
  for (const key of DERIVED_OUTLANDER_STATE_KEYS) delete fundamentalAbilities[key];
  for (const key of RETIRED_OUTLANDER_STATE_KEYS) delete fundamentalAbilities[key];

  const outlanderWizard = !!fundamentalAbilities.outlanderWizard;
  // All fifteen reform spell states are owned by an Outlander wizard, and that ownership is now an
  // explicit term on every read rather than a deletion from the map (F244.3d). The deletion made
  // the gate invisible at the reading site and made the published ability set depend on which
  // wizard owns the unit, which is not something the engine's unit record carries at all: the
  // research state is `SPELLSTATE(W,ST…)`, a *wizard* field the scripts test beside the unit's
  // (`CreateUnit.CAS`, `OverlandEndTurn.CAS`). `research` below is the one home for the test.
  // Every read inside this function was already spelled `outlanderWizard && …` — directly, or
  // through the Sapiens tail, `powerEngine` or the combat-soldier gate, each of which carries the
  // term — so the deletion changed nothing here. The reads outside it take the gate from the
  // `reform` record's own fields instead.
  const research = key => outlanderWizard && !!fundamentalAbilities[key];
  // Rebuild permanently writes Mechanical for non-heroes. Its hero branch is
  // encounter-only and cannot receive overland Power Engine/Armorclad upgrades. Sourced on
  // PROVENANCE[rebuild] (combat_abilities.js) and PROVENANCE[rebuildEffectDerivation]
  // (combat_effects.js), both out of this block's anchor window.
  const permanentMechanical = !!fundamentalAbilities.mechanical
    || (!!fundamentalAbilities.rebuild && !isHero);
  const armorclad = research('armorcladReform') && permanentMechanical;
  // `UnitCalcPre.CAS!NOTSAPIENS!+2 "IF (BASEFANTASTIC(U)>0) THEN { GOTO"` closes the whole tail on `BASEFANTASTIC(U)>0`, and the +3 branch at
  // `UnitCalcPre.CAS!NOTSAPIENS!+6..+12 "IF (GETENCHANTMENTFLAG(U,EncArmorClad,1)=0)" "}"` restates it beside `EncArmorClad` index 1 and `SCustomAttribute` index 1 — three
  // permanent-record terms in one test.
  // The `BASEFANTASTIC(U)>0` term is not here: `b:battleArmor` reads it off `ctx.base` at its own
  // region-`b` rank through `outlanderBattleArmorAt` (F262). What stays is the rest of the test.
  const battleArmorEligible = research('armorcladReform') && !permanentMechanical;
  const powerEngine = research('heatPowerEngine') && permanentMechanical;
  // The `NOTSAPIENS` gate, `UnitCalcPre.CAS!NOMAGITEKENGINE!+2..+4 "IF (BASEFANTASTIC(U)>0)" "THEN { GOTO"`. `b:bombsGrenades` reads the same one.
  //
  // The full test is `BASEFANTASTIC(U)>0 %AND (GETSTAT(U,SMultiLabel,1)<>14)`, and 14 is the
  // Sapiens label — `DisAbil.CAS` prints "Sapiens" on it. `sapiens` is the control that states
  // it, and Spirit Link's cast is a second writer: its `SETSTAT(TU,SMultiLabel,1,14)` runs under
  // the same `IF BASEFANTASTIC(TU)` as the Fantastic clear, so a Spirit-Linked base-Fantastic
  // unit carries the label. That is not redundant with the clear, because the label survives a
  // later write that makes the unit permanently Fantastic again: Destiny's `B.Fantastic := True`
  // is re-made on every recalculation pass and stands after the clear in the chain, and it does
  // not touch `SMultiLabel`. So a Spirit Link + Destiny unit is Fantastic here and still labelled
  // 14, and the script's conjunction admits it (F245 review, finding 2).
  //
  // **Both halves of the gate are record reads now (F263).** `BASEFANTASTIC(U)>0` is
  // `outlanderSapiensAt`'s `ctx.base.fantastic` read (F262) and `GETSTAT(U,SMultiLabel,1)` is its
  // `ctx.base.sapiens` read: selector 1 is "the base unit"
  // (`Reference docs/Script source/CAS reference/Scripts.TXT:270`), so the label is the permanent
  // record's like the flag beside it, and the record `a:baseCopy` publishes carries both. The
  // `sapiens` control seeds the field at `template` rank and `buffs:spiritLink:sapiens`
  // (`stats_sequence.js`) is the cast's write, which is what retired the `spiritLinkSentience`
  // parameter this function used to take. What is left here is the one term no record field can
  // answer: wizard ownership, exactly as `combatSoldierOwned` below.
  const sapiensOwned = outlanderWizard;
  // `UnitCalcPre.CAS!NOXENOVET!+2..+4 "IF (GETENCHANTMENTFLAG(U,EncPowerEngine,0)=0)" "NOMAGITEKENGINE"`: the block's own gate is the *calculated* `EncPowerEngine` flag,
  // which no region-`b` write reaches before this point, so the derived permanent state answers it.
  const magitekEngine = powerEngine && research('magitekEngineering');
  // Military Drilling's Fantastic term is **not** here, and that is the difference between this
  // state and the four permanent ones above. `training:militaryDrilling` is the one `training`
  // step in the reform whose block carries a `BASEFANTASTIC(U)` test
  // (`OverlandEndTurn.CAS!NOMAGITEKSCI!+2 "IF (BASEFANTASTIC(U)>0) THEN { GOTO"`), and a
  // `training` step ranks ahead of every permanent-record write the pipeline makes, so gating it
  // on the record those writes *leave* would be a gate reading a later phase. It reads
  // `u.fantastic` at its own rank instead, the way `training:temporalDrive` reads `u.powerEngine`
  // and `training:magitekScience` reads `u.armorclad` (F245, on the user's ruling). The four
  // states above keep their `baseFantastic` term because every step they gate is region `b` or
  // later, where the permanent record is the finished one.
  //
  // **Which history this represents, and that the source does not settle it.** The block has two
  // entrances. At creation the unit is being built and no cast has reached it, so
  // `BASEFANTASTIC(U)` is the template flag and the grant lands. At the `OverlandEndTurn.CAS`
  // upgrade pass — which runs every turn, on a unit that may have been Apotheosised or Spirit
  // Linked since — it is the flag those casts left, and the grant is closed. The two genuinely
  // disagree for such a unit, the calculator models one step at the creation position, and this
  // gate is therefore the **creation** history. Nothing in the scripts ranks the two entrances
  // for a given unit; the model picks one, and this comment is the record of which.
  const militaryDrilling = research('militaryDrilling');

  return {
    // Nothing is granted here any more. Every write the reform makes is a positioned step, and
    // this record is what supplies each one's `when`:
    //   `training:armorclad`, `training:powerEngine`, `training:magitekScience`,
    //   `training:militaryDrilling` (F244.3d) — the permanent `CreateUnit.CAS` /
    //   `OverlandEndTurn.CAS` writes of Armorclad, Power Engine, Resist Magic and Discipline;
    //   `training:temporalDrive` (F244.3e) — the Anti-Gravity Drive block's Haste, Flying and
    //   Illusion Immunity, permanent writes at the same two entrances;
    //   `d:energyWeaponry`, `d:psychoForce`, `d:pneumaField` (F244.3e) — the three
    //   `UnitCalc.CAS!COMBATOVERRIDE!` Outlander-soldier effects;
    //   `b:battleArmor`, `b:magitekEngine`, `b:outlanderXenoveterinary`, `b:bombsGrenades`,
    //   `b:outlanderBallisticsTraining`, `b:outlanderXenopsychology`, `b:outlanderRadio` (F198).
    // Large Shield is not granted here either: it is the Magitek Engine block's fourth write,
    // `SETSTAT(U,ALargeShield,0,1)` at `UnitCalcPre.CAS!NOXENOVET!+9 "SETSTAT(U,ALargeShield,0,1);"`, inside the same reviewed span as the
    // To-Defend one, so it is a second field of `b:magitekEngine` and lands at that rank — which
    // is what lets the region-`d` Fortification block see it (F200).
    abilities: fundamentalAbilities,
    reform: {
      // The one term of the `NOTSAPIENS` gate that no record read can supply, for
      // `outlanderSapiensAt` to finish at the asking step's rank (F262, F263). Its two record
      // terms — the permanent Fantastic flag and the Sapiens label — are read off `ctx.base`
      // there.
      sapiensOwned,
      battleArmorEligible,
      magitekEngine,
      // The research state alone: the `NOTSAPIENS` gate the same tail puts in front of these
      // three is `outlanderSapiensAt`, made at each step's own rank rather than folded in here.
      ballisticsTraining: research('ballisticsTraining'),
      xenopsychology: research('xenopsychology'),
      radio: research('radio'),
      // The research state alone. `IF FANTASTIC(U)` (`UnitCalcPre.CAS!COMRADENOTSURVIVE!+16 "IF FANTASTIC(U) THEN {"`) is the calculated
      // record at region `b`, so it is the step's own `when` and not a term here (F198).
      xenoveterinary: research('xenoveterinary'),
      // The `when` of the four positioned training writes (F244.3d). Each is the block's own gate
      // with the record read left out, because the record cannot answer it at the `training`
      // phase: `permanentMechanical` carries Rebuild's permanent `SCustomAttribute` write, which
      // `buffs:rebuild` makes two phases later, and the overland entrance these steps also stand
      // for reaches a unit that was cast on long before. `armorclad` is the exception in the other
      // direction — `training:magitekScience` reads the *flag* off the record, which is what
      // `OverlandEndTurn.CAS`'s own `GETENCHANTMENTFLAG(U,EncArmorClad,1)` gate does — so
      // `magitekScience` here is the research state alone.
      armorclad,
      powerEngine,
      magitekScience: research('magitekScience'),
      militaryDrilling,
      // The two research states read outside this function, gated here so the reading site does
      // not have to restate the ownership test the deleted map mutation used to make implicitly
      // (F244.3d). `energyBeamWeapons` is `training:energyCannon`'s and `d:energyCannonThreshold`'s
      // `SPELLSTATE(W,STMagitekBeamWeapon)=2` — and, since F244.3e, `d:energyWeaponry`'s;
      // `rocketry` is the Blackpowder source's.
      energyBeamWeapons: research('energyBeamWeapons'),
      rocketry: research('rocketry'),
      // The three research states F244.3e's steps take, each the state alone for the reason
      // `xenoveterinary` above is: the rest of every one of those blocks' gates is a record read
      // the step itself makes at its own rank.
      //
      // `temporalEngineering` is `training:temporalDrive`'s `SPELLSTATE(W,STMagitekAntiGravityDrive)=2`
      // (`CreateUnit.CAS!HASEVILPRESENCE!+74 "IF (SPELLSTATE(W,STMagitekAntiGravityDrive)=2) THEN {"`). Its Power Engine term is not here: the overland
      // entrance spells it `IF (GETENCHANTMENTFLAG(U,EncPowerEngine,1)>0)`
      // (`OverlandEndTurn.CAS!NOANTIGRAVITY!-8 "IF (GETENCHANTMENTFLAG(U,EncPowerEngine,1)>0) THEN {"`), a permanent-record read the step makes off
      // `u.powerEngine` — the flag `training:powerEngine` wrote one rank earlier, exactly as
      // `training:magitekScience` reads `u.armorclad` (F244.3d).
      // `psychoConverter` and `pneumaReactor` are `d:psychoForce`'s and `d:pneumaField`'s
      // `SPELLSTATE(W,STMagitekPsycheForceConverter)=2` and `SPELLSTATE(W,STMagitekPneumaReactor)=2`.
      temporalEngineering: research('temporalEngineering'),
      psychoConverter: research('psychoConverter'),
      pneumaReactor: research('pneumaReactor'),
      // The one term of the `!COMBATOVERRIDE!` Outlander-soldier gate that no record field can
      // answer: wizard ownership. The other three are record reads the three region-`d` steps
      // make through `outlanderCombatSoldierAt` below — the permanent Fantastic flag included,
      // since F262.
      combatSoldierOwned: outlanderWizard,
    },
  };
}

// The permanent record, for the reform predicates below. `a:baseCopy` publishes it and every step
// that asks one of them is region `b` or later, so a missing copy is a composition defect rather
// than a rank a caller can legitimately ask from (`CLAUDE.md`, *Architecture*: fail-loud on
// out-of-range values).
function outlanderBaseRecord(runCtx) {
  if (!runCtx || !runCtx.base) {
    throw new Error(
      'deriveOutlanderReformRecord: an Outlander reform gate asked for the permanent record '
      + 'before a:baseCopy published it. Every step these gates serve is region `b` or '
      + 'later; a `training`-phase or earlier caller is a positioning defect.');
  }
  return runCtx.base;
}

function outlanderBaseFantastic(runCtx) {
  return !!outlanderBaseRecord(runCtx).fantastic;
}

// The `NOTSAPIENS` tail's gate, at the rank of the step asking:
// `BASEFANTASTIC(U)>0 %AND (GETSTAT(U,SMultiLabel,1)<>14)` (`UnitCalcPre.CAS!NOMAGITEKENGINE!+2..+4 "IF (BASEFANTASTIC(U)>0)" "THEN { GOTO"`).
// **Both terms are the permanent record at that rank (F263).** Selector 1 is "the base unit"
// (`Reference docs/Script source/CAS reference/Scripts.TXT:270`), so `GETSTAT(U,SMultiLabel,1)`
// reads the same record `BASEFANTASTIC(U)` does; `sapiens` is the record field standing for label
// 14, seeded by the `sapiens` control and written by `buffs:spiritLink:sapiens`. Until F263 the
// label had no record slot and travelled as a pre-sequence `sapiensLabelled` term instead.
// Six region-`b` steps ask: `b:bombsGrenades`, `b:outlanderBallisticsTraining`,
// `b:outlanderXenopsychology`, `b:outlanderRadio`, and — through `explosiveEligibleAt`
// (`stats.js`) — `b:upgradedExplosive:ranged` and `b:upgradedExplosive:fireBreath` (F262).
function outlanderSapiensAt(runCtx, reform) {
  const base = outlanderBaseRecord(runCtx);
  return !!reform.sapiensOwned && (!base.fantastic || !!base.sapiens);
}

// Battle Armor's own gate, at the rank of `b:battleArmor`:
// `UnitCalcPre.CAS!NOTSAPIENS!+2 "IF (BASEFANTASTIC(U)>0) THEN { GOTO"` closes the whole tail on
// `BASEFANTASTIC(U)>0`, read here off the permanent record the copy published (F262); the rest of
// the test is `battleArmorEligible`.
function outlanderBattleArmorAt(runCtx, reform) {
  return !!reform.battleArmorEligible && !outlanderBaseFantastic(runCtx);
}

// The `!COMBATOVERRIDE!` Outlander-soldier gate, at the rank of the step asking:
// `UnitCalc.CAS!COMBATOVERRIDE!+5..+7 "IF (GETENCHANTMENTFLAG(U,EncArmorClad,0)=0)" "NOTOUTLANDERSOLDIER"` evaluates left-to-right, so non-fantastic
// non-mechanical units, heroes, and Armorclad mechanical units pass; fantastic units do not.
// Three of its four terms are record reads — `GETENCHANTMENTFLAG(U,EncArmorClad,0)`,
// `GetStat(U,SCustomAttribute,1)` and `BASEFANTASTIC(U)` — and by region `d` the record carries
// all three: `training:armorclad` wrote the first, `buffs:rebuild` the second and `a:baseCopy`
// published the third, at the ranks their own blocks make them. Until F244.3e the first two were
// pre-sequence constants and until F262 the third was; each move positioned the read without
// moving the answer.
function outlanderCombatSoldierAt(u, runCtx, reform) {
  return !!reform.combatSoldierOwned
    && !outlanderBaseFantastic(runCtx)
    && (!u.mechanical || !!u.armorclad);
}

// Hierophany's calculated ability writes run with its Defense write and remove both movement
// flags consumed by FirewallEffect, in addition to the modeled combat immunities. Its Illusion and
// Magic Immunity clears are not here: C01.M.c moved them onto the record at the block's rank,
// `d:hierophany:immunities` (`stats_sequence.js`), and the published set reads both off it.
// STAT-FORMULA[hierophanyAbilityStrip]
// PROVENANCE[hierophanyAbilityStrip]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS@span:23:cffe3872cfdacaf6f0361e5a
function applyHierophanyAbilityStrip(combatAbilities, isWarlord) {
  if (!isWarlord || !combatAbilities.hierophany) return combatAbilities;
  return {
    ...combatAbilities,
    weaponImmunity: false,
    missileImmunity: false,
    deathImmunity: false,
    fireImmunity: false,
    coldImmunity: false,
    poisonImmunity: false,
    stoningImmunity: false,
    lightningResist: false,
    negateFirstStrike: false,
    merging: false,
    teleporting: false,
  };
}
// DOS unit-type table +0x0D, all three versioned executables; raw row joins are
// recorded in Reference docs/F279.3b.holy-weapon-pilot.md. The input vocabulary is
// preserved by parse_tweaker_unit_data.py. An unnamed/custom race has no byte.
const DOS_RACE_BYTES = Object.freeze({ Barbarian: 0, Beastmen: 1, 'Dark Elf': 2,
  Draconian: 3, Dwarven: 4, Gnoll: 5, Halfling: 6, 'High Elf': 7, 'High Men': 8,
  Klackon: 9, Lizardman: 10, Nomad: 11, Orc: 12, Troll: 13, Generic: 14,
  // `rt_Fantastic_No_Realm` is 0x15 in every DOS build (`unitcalc.c`, the race constants), and it
  // is a real value the calculated record carries: CoM 1's Mystic Surge block writes
  // `bu->race = rt_Fantastic_No_Realm` at com1:0x8F79E, which is `c:mysticSurge:race` above. It
  // was missing here, so every `dosRaceByte` reader answered `null` for a Mystic-Surged CoM 1
  // unit, leaving the two `>= 15` race gates — Survival Instinct and Nature Conjunction — silently
  // false. Adding the byte is what lets those gates compare the value the engine compares (G05.D).
  // The Holy Weapon and Flame Blade admission compares are *not* affected: on `com_6.08` they read
  // `persistent.type`, and their `dosRaceByte` arm is MoM-only, where nothing writes this race.
  Arcane: 15, Nature: 16, Sorcery: 17, Chaos: 18, Life: 19, Death: 20, 'No Heal': 21 });
function dosRaceByte(race) {
  return Object.prototype.hasOwnProperty.call(DOS_RACE_BYTES, race) ? DOS_RACE_BYTES[race] : null;
}

// The byte a DOS **race gate** compares, for the blocks that test `bu->race` against a threshold
// rather than reading a Fantastic flag (G05.D).
//
// Every such gate asks one question: is this race at or above `RACE_FIRST_FANTASTIC` (15)? The
// table above is what makes that answerable without a byte for every race, because it enumerates
// the DOS realms *exhaustively* — 15 Arcane through 21 No Heal are all the values a DOS build
// encodes at or above the threshold. So a race the table does not list cannot be a realm, and
// answering "below the threshold" for it is a derivation from that completeness rather than a
// default. Two records take that arm: an empty race, which is what a custom unit with no realm
// carries and which `legacyUnitTypeFromLiveRecord` already reads as the mundane `normal`/`hero`
// case; and a mundane race no DOS build ships but the shared custom-race control still offers,
// such as Warlord's Hawkmen and Rakhshasa. An earlier revision of this helper halted on the
// second group, which made an ordinary CoM 1 custom card throw — the A/B digest caught six such
// cases — and that halt was wrong on its own terms, since those races are mundane and the gate's
// answer for them is not in doubt.
//
// What remains genuinely out of range is a race that is not a name at all, and that still halts.
//
// The absent-byte answer is `-1`, not `0`: `0` is Barbarian's real byte, so returning it would
// make "no byte" indistinguishable from a Barbarian. That is harmless for the `>= 15` gates but
// not for `natureConjunctionCoM1At`, which also asks an *equality* question (`!== 20`). `-1`
// cannot collide with any race in the table and answers both shapes the same way.
function dosRaceByteForGate(race, site) {
  if (race === null || race === undefined) return -1;
  if (typeof race !== 'string') {
    throw new Error(`${site}: calculated race ${JSON.stringify(race)} is not a race name, and `
      + 'this block compares `bu->race` against a race threshold.');
  }
  const byte = dosRaceByte(race);
  return Number.isInteger(byte) ? byte : -1;
}
