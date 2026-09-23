// Unit-identity derivation: roster identities, ordered identity conversions, and the
// live unit-type projection.

'use strict';

const fs = require('fs');
const path = require('path');
const { calculatorFiles } = require('../provenance_audit');
const { repoRoot } = require('../calculator_sources');
const { evalInContext, assert, assertEqual, assertClose, assertDeepEqual, baseUnitInput } = require('./assertions');

function calculatorSource(file) {
  return fs.readFileSync(path.join(repoRoot, ...file.split('/')), 'utf8').replace(/\r\n/g, '\n');
}

// The `fantastic_<realm>` / `normal_<realm>` / `hero` grammar, transcribed from the token's own
// consumers rather than from the projection that builds it, so this decodes the token
// independently of the function under test.
const TOKEN_REALM_RACES = Object.freeze({
  life: 'Life', death: 'Death', chaos: 'Chaos', nature: 'Nature',
  sorcery: 'Sorcery', arcane: 'Arcane', unaligned: 'No Heal',
});
const TOKEN_RACES = Object.freeze(Object.values(TOKEN_REALM_RACES));

// The phases that write the **permanent** record, i.e. the ones `a:baseCopy` stands behind.
// `STEP_PHASES` (`Calculator/steps.js`) is the ordered list; this is the prefix of it before the
// recalculation regions, and it is the split `a:baseCopy` exists to mark.
const PERMANENT_RECORD_PHASES = new Set([
  'template', 'training', 'immunities', 'buffs', 'debuffs',
]);

// The live identity a derivation left, assembled from what the result publishes. The derivation
// publishes no identity object at all since F267.6 — the sequence record is the only thing that
// carries `race`/`fantastic`, and `liveRace`/`liveFantastic` are the pair it publishes for combat
// resolution (F267.5).
function livePublishedIdentity(result) {
  return { isHero: !!result.isHero,
    race: result.abilities.liveRace, fantastic: result.abilities.liveFantastic };
}

function unitTypeTokenAgreesWithIdentity(token, identity) {
  if (token === 'hero') return !!identity.isHero && !identity.fantastic;
  if (token.startsWith('fantastic_')) {
    if (!identity.fantastic) return false;
    const realm = token.slice('fantastic_'.length);
    if (TOKEN_REALM_RACES[realm] === identity.race) return true;
    // `fantastic_arcane` is also the token for a fantastic unit whose race names no realm.
    return realm === 'arcane' && !TOKEN_RACES.includes(identity.race);
  }
  if (token.startsWith('normal_')) {
    return !identity.fantastic
      && TOKEN_REALM_RACES[token.slice('normal_'.length)] === identity.race;
  }
  return token === 'normal' && !identity.fantastic && !TOKEN_RACES.includes(identity.race);
}

// M7: the identity conversions write the live `race`/`fantastic` fields, and the compact
// `unitType` token is projected from those fields wherever it is needed.
//
// F163 adds a second bound to the same list, and it is load-bearing rather than stylistic: every
// conversion writes *only* those two fields, so the conversion list is the complete inventory of
// what can move `race` or `fantastic` — which is what lets a reader name the record it wants by
// naming a position (F246). These are the structural
// bounds that stop an effect rule from drifting back onto the compatibility projection — a
// conversion that read or wrote the token would fuse realm and Fantastic again, which is what
// forced Sanctify's realm-less `hero` special case before the split.
function runIdentityProjectionChecks(ctx) {
  const identitySource = calculatorSource('Calculator/stats_identity.js');
  const conversionsStart = identitySource.indexOf('function identityConversionSteps(');
  assert(conversionsStart >= 0, 'The identity conversions are found in stats_identity.js');
  // The function's own closing brace, at column 0. Bounding on the next `function` declaration
  // made the scanned region depend on what happened to follow the conversions in the file, and
  // F246's deletion of `targetingIdentity` silently widened it over two `const` tables.
  const conversionsEnd = identitySource.indexOf('\n}\n', conversionsStart);
  assert(conversionsEnd >= 0, 'identityConversionSteps has a closing brace at column 0');
  const conversions = identitySource.slice(conversionsStart, conversionsEnd);
  assert(!/unitType/.test(conversions),
    'No identity conversion reads or writes the compact unitType token');
  const declaredWrites = [...conversions.matchAll(/writes:\s*\[([^\]]*)\]/g)]
    .map(match => match[1].split(',').map(value => value.trim().replace(/^'|'$/g, ''))
      .filter(Boolean));
  assert(declaredWrites.length >= 11,
    'The identity conversions are individually declared steps, not one merged write');
  for (const writes of declaredWrites) {
    assertEqual(writes.filter(field => field !== 'race' && field !== 'fantastic').join(','), '',
      'Every identity conversion writes only the live race and Fantastic fields');
  }

  const phasesSource = calculatorSource('Calculator/combat_phases.js');
  const normalizeStart = phasesSource.indexOf('function normalizeCombatUnit(');
  assert(normalizeStart >= 0, 'normalizeCombatUnit is found in combat_phases.js');
  const normalize = phasesSource.slice(normalizeStart,
    phasesSource.indexOf('\nfunction ', normalizeStart + 1));
  assert(!/unitType\s*:/.test(normalize),
    'Combat normalization no longer rewrites the unit type a derivation already projected');

  for (const file of calculatorFiles) {
    const text = calculatorSource(file);
    for (const match of text.matchAll(/writes:\s*\[([^\]]*)\]/g)) {
      assert(!/'unitType'/.test(match[1]),
        `${file} declares no step that writes the compact unitType token`);
    }
  }

  // The projection itself, decoded by the grammar above rather than re-run: no derivation may
  // report a token whose realm or Fantastic value its live identity does not carry.
  const conversionControls = ['ccFireBreath', 'fieryFury', 'sanctify', 'destiny',
    'ccFlight', 'ccDefense', 'bloodLust', 'blackChannels', 'undead', 'animated', 'mysticSurge',
    'raiseDead'];
  const identityProbes = [['none', {}], ['clergy', { innateAbilities: { clergy: true } }],
    ...conversionControls.map(control => [control, { markedAbilities: { [control]: true } }])];
  // C04.D. A probe is run only where the version actually offers the control. Stating a hidden
  // enchantment is not an input any card can produce - `applyVersionGating` (`card_state.js`)
  // resets a control the version hides to its own off value - so the probe was asserting the
  // identity projection over a record state the contract does not define.
  // `markedControlVisibleInVersion` (`stats_identity.js`) is what asks, so this filter and the
  // card's own gating cannot drift.
  //
  // What the filter retires, measured rather than argued. It drops 18 (version, control)
  // combinations over the four shapes below: 72 probes, 144 assertions.
  //  - The 12 `blackChannels` probes (the three builds that hide it) **cannot run at all**.
  //    `seedNonStatRecordFields` halts on a stated key with no origin row in the version
  //    (F253.1), which is what a MoM-only enchantment has in CoM 1 and the modern builds. With
  //    the filter absent the suite dies on that halt, so the filter is forced, not chosen.
  //  - The other 60 returned a derived record **byte-identical to the unmarked `none` baseline**
  //    on every one of the four shapes - zero differed. They were duplicate assertions on an
  //    object the surviving `none` probe already asserts, so measured coverage loss is zero.
  // Retired claim and its carrier: "a version-hidden enchantment cannot move the identity
  // projection" is now carried by `tools/unit_checks/hidden_control_gating.js`, which sweeps the
  // same hidden (source, calcKey, version) pairs - all 18 of these, verified - and asserts whole
  // derived-record equality against the unmarked baseline with an empty `KNOWN_DERIVED_LEAKS`
  // worklist. It also handles the seed-refusal case that kills the probe here (`SEED_REFUSAL`).
  const controlOfferedIn = evalInContext(ctx, 'markedControlVisibleInVersion');
  const identityShapes = [
    { isHero: false, baseRace: 'High Men', baseFantastic: false },
    { isHero: true, baseRace: 'High Men', baseFantastic: false },
    { isHero: false, baseRace: 'Chaos', baseFantastic: true },
    { isHero: false, baseFantastic: false },
  ];
  // Floor guard for the filter above: the `continue` has no natural lower bound, so if
  // `markedControlVisibleInVersion` ever answered `false` broadly the loop would shrink
  // toward nothing and this check would still pass green. `hidden_control_gating.js`
  // carries the same guard for the same reason.
  let probesRun = 0;
  for (const version of evalInContext(ctx, 'ENGINE_VERSIONS')) {
    for (const shape of identityShapes) {
      for (const [control, sourceInput] of identityProbes) {
        if (control !== 'none' && control !== 'clergy' && !controlOfferedIn(control, version)) continue;
        probesRun += 1;
        const result = ctx.deriveUnitStats(baseUnitInput({
          version,
          identity: ctx.createCustomUnitIdentity(version, shape),
          ...sourceInput,
        }));
        assert(unitTypeTokenAgreesWithIdentity(result.unitType, livePublishedIdentity(result)),
          `${version}/${control}: the projected unit type agrees with the live identity `
          + `(${result.unitType} vs race ${JSON.stringify(result.abilities.liveRace)}, `
          + `fantastic ${result.abilities.liveFantastic})`);
        // Asked of **every** control, not only of the unconverted unit. The live pair lives on
        // the sequence record and nowhere else, so there is no second copy for a conversion to
        // leave stale (F267.5). Restricting this to `control === 'none'` was the gap the GPT
        // review found: a write-back conditioned on the pair having *changed* — the exact shape
        // F267.5 deleted — reinstates the copy on a converted unit alone, passed every other
        // assertion, and is invisible to both numeric comparisons, which discard those two
        // properties by construction. F267.6 widens the same assertion from the two properties to
        // the whole object: there is no `result.identity` to hold a stale copy in, and a
        // reinstated one would again move no number.
        assert(!Object.prototype.hasOwnProperty.call(result, 'identity'),
          `${version}/${control}: the derivation publishes no identity object — the record is `
          + 'what carries race/fantastic/unittype/herotype/ishero (F267.6)');
      }
    }
  }
  assert(probesRun > 0, 'the identity projection check ran at least one probe after the version-visibility filter');
}

// F267.1: `u.fantastic` at `template` rank is the **permanent** flag, in all five versions.
//
// This is the invariant F267 is built on — it is what lets `identity.baseFantastic` be replaced by
// the record — and until F267.1 it was false in exactly one build. CoM 1's Construct Catapult and
// combat-summon conversions sat in the `template` phase while writing the *calculated* record:
// `BU_UnitLoadToBattle` writes `bu->race` (com1:0x75D56/0x75D65) and
// `bu->Abilities |= UA_FANTASTIC` (com1:0x75D6C) on the battle unit, after `Load_Battle_Unit`
// (com1:0x75C8A) has imported the persistent record. Neither reaches `_UNITS[]`.
//
// Three assertions, and the third is the one a phase label alone cannot make:
//
//  1. **Source.** `identityConversionSteps` declares no `template`-phase step. A conversion is by
//     definition a write of the calculated `race`/`fantastic` pair, so a `template` one is the
//     defect this closed.
//  2. **Execution, per version.** No entry of the `race` or `fantastic` modifier trace carries
//     phase `template`, and the trace's seed value is the permanent one the identity states. The
//     trace records applied steps only, so this observes the writes that actually happened.
//  3. **The copy boundary, which is what the phase label stands for.** Every write of `race` or
//     `fantastic` sits on the side of `a:baseCopy` its phase requires: a permanent-record phase
//     (`template`, `training`, `immunities`, `buffs`, `debuffs`) ahead of the copy, every
//     calculated region behind it. Without this the whole check passes with both conversions
//     ranked *before* `a:baseCopy` — their values would then enter `ctx.base` and the split would
//     be defeated while every phase label still read correctly. The reviewer demonstrated exactly
//     that, in memory, against the first draft (F267.1 review, finding 2).
//
// The conversions' *survival* and their outputs are not asserted here: `runIdentityChecks` below
// already derives a CoM 1 Construct Catapult, Centaurs and Paladins and pins each one's realm,
// Fantastic flag and — for the Catapult — the Magic Weapons its persistent construction patch
// gives it. Deleting either conversion fails those, so restating them here would be duplication
// (F267.1 review, finding 3).
function runTemplateRankPermanentIdentityChecks(ctx) {
  const identitySource = calculatorSource('Calculator/stats_identity.js');
  const conversionsStart = identitySource.indexOf('function identityConversionSteps(');
  const conversions = identitySource.slice(conversionsStart,
    identitySource.indexOf('\n}\n', conversionsStart));
  assert(!/phase:\s*'template'/.test(conversions),
    'No identity conversion is declared in the template phase: a conversion writes the '
    + 'calculated record, and the template phase is the permanent one (F267.1)');

  const shapes = [
    ['plain', { isHero: false, baseRace: 'High Men', baseFantastic: false }],
    ['baseFantastic', { isHero: false, baseRace: 'Chaos', baseFantastic: true }],
    ['tpl37', { isHero: false, baseRace: 'Special', baseFantastic: false, templateId: 37 }],
    ['tpl54', { isHero: false, baseRace: 'Nature', baseFantastic: false, templateId: 54 }],
    ['tpl113', { isHero: false, baseRace: 'High Men', baseFantastic: false, templateId: 113 }],
    ['catapult', { isHero: false, baseRace: 'Special', baseFantastic: false,
      specialUnit: 'catapult' }],
  ];
  for (const version of evalInContext(ctx, 'ENGINE_VERSIONS')) {
    for (const [shapeName, shape] of shapes) {
      for (const combatSummoned of [false, true]) {
        const result = ctx.deriveUnitStats(baseUnitInput({
          version,
          identity: ctx.createUnitIdentity({ version, ...shape }),
          markedAbilities: { combatSummoned },
        }));
        const label = `${version}/${shapeName}/combatSummoned=${combatSummoned}`;
        if (result.castExecution.mode === 'cast') {
          const execution = result.castExecution;
          if (version.startsWith('com2')) {
            assert(execution.invocations.some(call => call.routine === 'modern.recalculate.firstLoop'),
              `${label}: migrated identity has an explicit modern recalculation boundary`);
          } else {
            const load = execution.invocations.find(call => call.routine === 'dos.load.typeImportAndClears');
            const caller = execution.invocations.find(call => call.routine === 'dos.initial.externalContext');
            assert(!!load && !!caller, `${label}: migrated identity has explicit load and caller boundaries`);
          }
          for (const field of ['race', 'fantastic']) {
            // A modern combat summon is the one exception, and it is the engine's:
            // `CombatSummonUnit` writes the permanent Fantastic flag at $005CBFF2 before it calls
            // `RecalculateUnits`, so the permanent record really is Fantastic by the time template
            // rank exists (F281). The race half is unchanged here — its permanent write ($005CC050)
            // is still modelled on the calculated record alone.
            const summonedPermanentFantastic = field === 'fantastic'
              && combatSummoned && version.startsWith('com2');
            assertEqual(result.abilities[field === 'race' ? 'baseRace' : 'baseFantastic'],
              summonedPermanentFantastic
                ? true : shape[field === 'race' ? 'baseRace' : 'baseFantastic'],
              `${label}: permanent ${field} retains template identity`);
          }
          continue;
        }
        for (const field of ['race', 'fantastic']) {
          const trace = result.modifierTraces[field];
          assertEqual(trace.entries.filter(entry => entry.phase === 'template').length, 0,
            `${label}: no template-phase write of the calculated ${field} (F267.1)`);
        }
        // The permanent flag at template rank includes `CombatSummonUnit`'s own $005CBFF2 write,
        // which precedes the `RecalculateUnits` call and so precedes template rank (F281). The
        // claim is unchanged — template rank is the permanent record — but the permanent record
        // of a modern combat summon is Fantastic.
        assertEqual(result.modifierTraces.fantastic.base,
          !!shape.baseFantastic || (combatSummoned && version.startsWith('com2')),
          `${label}: the record's Fantastic flag at template rank is the permanent one`);
        assertEqual(result.modifierTraces.race.base, shape.baseRace,
          `${label}: the record's race at template rank is the permanent one`);

        // 3. The copy boundary. `a:baseCopy` is the sequence's one boundary step and publishes
        // `ctx.base`; a phase label means nothing unless the step actually stands on the side of
        // the copy that label claims.
        for (const field of ['race', 'fantastic']) {
          const entries = result.modifierTraces[field].entries;
          const copy = entries.find(entry => entry.boundary && entry.id === 'baseCopy');
          assert(!!copy, `${label}: the ${field} trace crosses a:baseCopy`);
          for (const entry of entries) {
            if (entry === copy) continue;
            const permanent = PERMANENT_RECORD_PHASES.has(entry.phase);
            assert(permanent ? entry.order < copy.order : entry.order > copy.order,
              `${label}: ${entry.phase}:${entry.id} writes ${field} on the wrong side of `
              + `a:baseCopy — a ${entry.phase}-phase write must stand `
              + `${permanent ? 'ahead of' : 'behind'} the copy (F267.1)`);
          }
        }
      }
    }
  }
}

// F267.2: `unittype`, `herotype` and `ishero` are fields of the sequence record, seeded at
// `template` rank from the identity the input states.
//
// `Typedec.pas` keeps one flat `UnitT` and all three are ordinary members of it — `ishero` :203,
// `unittype` :246, `herotype` :247 — and `BaseUnits[]` and `Units[]` are both arrays of that
// record. So the calculator's counterpart is a record field on both sides of `a:baseCopy`, not a
// scalar closed over at the input boundary.
//
// Nothing reads them yet: `specialUnit` still answers the type question (F267.3) and
// `identity.isHero` the hero one (F267.5). That is precisely why this check exists — a seed with
// no reader is invisible to every fixture and to `derivation_equivalence.js` alike, so the only
// thing that can hold it in place until its readers arrive is a check that opens the record.
//
// It opens it by wrapping `runStatSteps` in the loaded context, which is the one seam that sees
// the record object itself: the seed as `deriveUnitStats` hands it over, the permanent record
// `a:baseCopy` publishes on `runCtx.base`, and the record the run leaves. Three positions, one
// call.
//
// The list-hygiene family is a **classification** check, and it is worth being exact about what it
// does and does not claim. The four ability-key lists (`POSITIONED_GRANT_FIELDS`,
// `POSITIONED_GRANT_WRITES`, `POSITIONED_GRANT_VALUE_WRITES`, `MAGIC_IMMUNITY_GATED_CURSES`) are
// the mechanism for keys that live in the *abilities* map, and `SEEDED_NON_STAT_KEYS` is their
// union. These three are not ability keys: they are seeded verbatim in the record literal beside
// `race`, `fantastic` and the loadout fields.
//
// Since F267.4 the three are seeded at the **input boundary**, ahead of the pre-sequence
// transforms, and `seedNonStatRecordFields` lands on the same object afterwards through
// `Object.assign`. That reverses which side would win: under F267.2's single literal the explicit
// properties stood after the spread and overwrote it, and now the spread stands last and would
// overwrite the boundary seed. So the value is at risk as well as the classification, and this
// family is what stands between. The classification damage is the same either way: the key would
// acquire an `ABILITY_KEY_ORIGINS` row it has no business owning, join a list whose entries every
// origin check and every F244-family rule reasons over as ability keys, and be seeded twice from
// two different sources — which is exactly the drift F263 paid for in the opposite direction,
// where a `template` origin row was mistaken for a record field.
//
// F267.3 gives `unittype` its readers and its value its final shape: the record carries the
// *resolved* id (`baseUnittypeId`, `stats_identity.js`) — the roster template id, or the id the
// stated `Special unit` key names in the selected version — because a unit stated by its controls
// has no template and the selector is how it states a type. So the expectation below is that
// resolution, not `identity.templateId`, and the shapes include the five keys.
const RECORD_TYPE_FIELDS = Object.freeze([
  ['unittype', (identity, version, ctx) => ctx.baseUnittypeId(version, identity)],
  ['herotype', identity => identity.heroTypeId],
  ['ishero', identity => identity.isHero],
]);

// The five identity members of the boundary record, and the one place each is spelled. Since
// F267.6 that place is `unitIdentityRecordSeed` (`Calculator/stats_identity.js`), which folds the
// stated input shape into the record fragment `deriveUnitStats` spreads: the constructors still
// declare what a caller states, but nothing keeps their result alive beside the record.
const IDENTITY_SEED_SPELLINGS = Object.freeze([
  ['race', 'race: stated.baseRace,'],
  ['fantastic', 'fantastic: stated.baseFantastic,'],
  ['unittype', 'unittype: baseUnittypeId(input.version, stated),'],
  ['herotype', 'herotype: stated.heroTypeId,'],
  ['ishero', 'ishero: stated.isHero,'],
]);

function runSeededRecordTypeFieldChecks(ctx) {
  // 1. Source: the five fields are seeded from the stated identity, in the one seed function, and
  // the boundary record spreads that function's result (F267.6). Line endings are normalised
  // first, because `core.autocrlf` decides them per checkout and the anchors are newline-sensitive.
  const identitySource = calculatorSource('Calculator/stats_identity.js')
    .split('\r\n').join('\n');
  const seedAt = identitySource.indexOf('function unitIdentityRecordSeed(input) {\n');
  assert(seedAt >= 0,
    'stats_identity.js declares unitIdentityRecordSeed, the identity half of the boundary record '
    + "seed - the retired initializeUnitIdentity's replacement (F267.6)");
  const seedEnd = identitySource.indexOf('\n}\n', seedAt);
  assert(seedEnd > seedAt, 'unitIdentityRecordSeed has a closing brace at column 0');
  const seedBody = identitySource.slice(seedAt, seedEnd);
  for (const [field, spelling] of IDENTITY_SEED_SPELLINGS) {
    assert(seedBody.includes(spelling),
      `The record's ${field} is seeded from the stated identity, in unitIdentityRecordSeed: `
      + `'${spelling}' (F267.2, F267.3, F267.6)`);
  }
  const statsSource = calculatorSource('Calculator/stats.js');
  assert(/\n\s*\.\.\.unitIdentityRecordSeed\(input\),/.test(statsSource),
    'The stats.js boundary record spreads the identity seed rather than holding a live identity '
    + 'object beside it (F267.6)');
  // Comment lines are stripped: both files name the retired function in prose, which is where a
  // reader looks for what replaced it.
  const codeOnly = (statsSource + identitySource).replace(/^\s*\/\/.*$/gm, '');
  assert(!/\binitializeUnitIdentity\b/.test(codeOnly),
    'initializeUnitIdentity is retired: nothing constructs a derivation-lifetime identity object '
    + 'that outlives the seed (F267.6)');

  // 2. The four ability-key lists do not claim them — nor any other boundary field. Since F267.4
  // the `seedNonStatRecordFields` spread stands *last*, so a misfiled key overwrites the boundary
  // seed rather than being overwritten by it; the question therefore has to be asked of `race`,
  // `fantastic` and the loadout fields too, and not only of the three type members (GPT review of
  // F267.4).
  const seededAbilityKeys = new Set(evalInContext(ctx, 'SEEDED_NON_STAT_KEYS'));
  const boundaryFields = [...RECORD_TYPE_FIELDS.map(([field]) => field),
    'race', 'fantastic', 'weaponMaterial', 'armorMaterial', 'level',
    'res', 'def', 'atk', 'hp', 'gaze', 'doomGaze',
    'toHit', 'toHitMelee', 'toBlk', 'energyCannonToHit'];
  for (const field of boundaryFields) {
    assert(!seededAbilityKeys.has(field),
      `${field} is seeded in the stats.js boundary record, which the ability seed's spread now `
      + 'stands after: an ability key of the same name would overwrite it. It must not appear on '
      + 'SEEDED_NON_STAT_KEYS or on any of the four lists that union into it (F267.4)');
  }
  for (const [field] of RECORD_TYPE_FIELDS) {
    assert(!seededAbilityKeys.has(field),
      `${field} is a record field seeded verbatim at the stats.js input boundary, not an ability `
      + 'key: it must not appear on SEEDED_NON_STAT_KEYS or on any of the four lists that union '
      + 'into it, which would give it an ABILITY_KEY_ORIGINS row and a second seeding source — '
      + 'and since F267.4 that source is the later write, so it would overwrite the seed too');
  }

  // 3. Execution, at the three positions the record passes through.
  const realRunStatSteps = ctx.runStatSteps;
  const shapes = [
    ['custom', { isHero: false, baseRace: 'High Men', baseFantastic: false }],
    ['customHero', { isHero: true, baseRace: 'Life', baseFantastic: false }],
    ['tpl37', { isHero: false, baseRace: 'Special', baseFantastic: false, templateId: 37 }],
    ['tpl81', { isHero: false, baseRace: 'Special', baseFantastic: false, templateId: 81 }],
    ['heroTpl', { isHero: true, baseRace: 'Life', baseFantastic: false,
      templateId: 113, heroTypeId: 7 }],
    ['fantastic', { isHero: false, baseRace: 'Chaos', baseFantastic: true, templateId: 356 }],
    // The five special-unit keys, each on a unit with no roster template: this is the half of
    // `unittype` a template id cannot state, and the half every version of the id table has to
    // answer — an id where the version has that unit, `null` where it does not (F267.3).
    ...['golem', 'chosen', 'zombies', 'catapult', 'nightGoblins'].map(key => [`special:${key}`,
      { isHero: false, baseRace: 'High Men', baseFantastic: false, specialUnit: key }]),
  ];
  try {
    for (const version of evalInContext(ctx, 'ENGINE_VERSIONS')) {
      for (const [shapeName, shape] of shapes) {
        const label = `${version}/${shapeName}`;
        const identity = ctx.createUnitIdentity({ version, ...shape });
        const seen = [];
        ctx.runStatSteps = (steps, unit, runCtx) => {
          // The stat record is the one carrying the identity fields; the figure and chance
          // records are separate two-field runs.
          const isStatRecord = Object.prototype.hasOwnProperty.call(unit, 'race');
          const seed = isStatRecord ? { ...unit } : null;
          const finished = realRunStatSteps(steps, unit, runCtx);
          if (isStatRecord) seen.push({ seed, base: runCtx.base, finished });
          return finished;
        };
        // This checks the preparation seed and its single flat-copy boundary. Native
        // programs intentionally copy that seed into distinct records and invoke many
        // routines; derivation_stages owns those record/call claims. F279.5 removes
        // this flat-path probe with the temporary executor it inspects.
        ctx.prepareUnitStatCalculation(baseUnitInput({ version, identity })).runFlat();
        assertEqual(seen.length, 1, `${label}: exactly one stat-record run to read`);
        const { seed, base, finished } = seen[0];
        assert(!!base, `${label}: a:baseCopy published the permanent record`);
        for (const [field, expectedOf] of RECORD_TYPE_FIELDS) {
          const expected = expectedOf(identity, version, ctx);
          assertEqual(seed[field], expected,
            `${label}: the record seeds ${field} at template rank from the stated identity`);
          assertEqual(base[field], expected,
            `${label}: the permanent record a:baseCopy publishes carries ${field} — `
            + 'BaseUnits[] is an array of the same UnitT (F267.2)');
          assertEqual(finished[field], expected,
            `${label}: no step writes ${field}; the finished record still carries the seed`);
        }
      }
    }
  } finally {
    ctx.runStatSteps = realRunStatSteps;
  }
}

// F267.4: the sequence record is constructed at the **input boundary**, and the eager
// base-identity scalars read it.
//
// The engine builds `B` from the roster template and every gate afterwards reads `B` or `U`; it
// keeps no side object holding the unit's identity. `deriveUnitStats` used to build ~2,500 lines
// of predicates first and seed the record only below them, so `identity.baseRace`,
// `identity.baseFantastic` and `identity.isHero` served as a shadow permanent record for the
// handful of *eager* readers among those predicates - `baseUnitType`, `isHero`,
// `isFantasticBase`, `baseUnitRace`, `unittype` and their dependents. The closures over `u` /
// `runCtx` never needed it and are untouched.
//
// **Why a check and not a fixture.** Nothing moves: the values are identical either way, which is
// the subtask's own claim. A construction-order change is invisible to every fixture, to the card
// path and to `derivation_equivalence.js` alike, and the failure mode it opens - a scalar quietly
// reading the identity object again while the record sits beside it - is invisible for the same
// reason. Only a check that watches the construction can see it.
//
// Four families, and the two runtime ones are what make the source ones more than spelling:
//
//  1. **Source.** The seed stands ahead of every eager scalar, each scalar is assigned off it,
//     and - the mechanical half - `Calculator/stats.js` reads `identity.baseRace`,
//     `identity.baseFantastic`, `identity.isHero` and `identity.heroTypeId` **only** inside that
//     seed. This is a spelling guard and is claimed as no more: it scans direct property access,
//     so an alias, a helper-mediated read or bracket notation escapes it (GPT review of F267.4).
//     What it does catch is the cheap and likely regression - one `identity.<field>` read put back
//     where the record was meant to answer - which is worth catching precisely because reverting
//     to an equal-valued read moves no number.
//  2. **Object identity, and the seed's stability.** `legacyUnitTypeFromRecord` is handed the very
//     object `runStatSteps` later runs over (`===`, not equality). That is the "no shadow record"
//     claim as an assertion: reverting the eager unit type to `legacyUnitTypeFromIdentity(identity)`
//     stops the call happening at all, and computing it from a scratch copy of the record fails the
//     identity compare. The family also snapshots the five identity members at that call and
//     compares them to the record entering the sequence, because one object is not enough on its
//     own: the GPT review of F267.4 showed that `Object.assign(statRecord, { fantastic: false, … })`
//     — the ability half overwriting a member the eager scalar has already taken — passed all four
//     families as first written. It is caught elsewhere in `runIdentityChecks` (as "Non-Corporeal
//     derives Breakthrough attack"), so nothing new was added for it; the snapshot is one
//     comparison inside a family that already had the record in hand.
//  3. The boundary precedes the Marionette preparation call.
//  4. That call receives the same record, with the caller's stated race/type/hero fields.
const BOUNDARY_RECORD_SHAPES = Object.freeze([
  ['custom', { isHero: false, baseRace: 'High Men', baseFantastic: false }],
  ['customHero', { isHero: true, baseRace: 'Life', baseFantastic: false }],
  ['fantasticLife', { isHero: false, baseRace: 'Life', baseFantastic: true }],
  ['fantasticNoRealm', { isHero: false, baseRace: 'Dwarf', baseFantastic: true }],
  ['heroFantastic', { isHero: true, baseRace: 'Chaos', baseFantastic: true }],
  ['tpl81', { isHero: false, baseRace: 'Special', baseFantastic: false, templateId: 81 }],
  ['heroTpl', { isHero: true, baseRace: 'Life', baseFantastic: false,
    templateId: 113, heroTypeId: 7 }],
  ['gnollRace', { isHero: false, baseRace: 'Gnoll', baseFantastic: false }],
]);

function runInputBoundaryRecordChecks(ctx) {
  // 1. Source. Line endings are normalised first: `core.autocrlf` gives a Windows checkout CRLF
  // working files, and the anchors below are newline-sensitive, so a scan written against the
  // bare newline alone would pass on one machine and fail on another for no reason of the code's.
  const statsSource = calculatorSource('Calculator/stats.js')
    .split('\r\n').join('\n');
  const seedAt = statsSource.indexOf('  const statRecord = {\n');
  assert(seedAt > 0,
    'deriveUnitStats constructs the sequence record `statRecord` at the input boundary (F267.4)');
  const eagerScalars = [
    ['baseUnitType', 'const baseUnitType = legacyUnitTypeFromRecord(statRecord);'],
    ['isHero', 'const isHero = statRecord.ishero;'],
    ['isFantasticBase', 'const isFantasticBase = statRecord.fantastic;'],
    ['unittype', 'const unittype = statRecord.unittype;'],
    ['baseUnitRace', 'const baseUnitRace = statRecord.race;'],
  ];
  for (const [name, line] of eagerScalars) {
    const at = statsSource.indexOf(line);
    assert(at > 0,
      `The eager scalar ${name} is read off the boundary record: '${line}' (F267.4)`);
    assert(at > seedAt, `The eager scalar ${name} stands behind the record it reads (F267.4)`);
  }
  // The mechanical half: the base identity triple and the hero-type id are read off the identity
  // object exactly where the seed takes them, and nowhere else in the file.
  const seedEnd = statsSource.indexOf('\n  };\n', seedAt);
  assert(seedEnd > seedAt, 'The boundary record seed is a closed object literal');
  const outsideSeed = (statsSource.slice(0, seedAt) + statsSource.slice(seedEnd))
    .replace(/^\s*\/\/.*$/gm, '');
  for (const field of ['baseRace', 'baseFantastic', 'isHero', 'heroTypeId']) {
    assert(!new RegExp(`identity\\.${field}\\b`).test(outsideSeed),
      `Calculator/stats.js reads identity.${field} only in the boundary record seed - every `
      + 'other reader takes it off the record, so a reordering cannot silently resurrect the '
      + 'shadow permanent record (F267.4)');
  }

  // 2-4. Runtime.
  const realRunStatSteps = ctx.runStatSteps;
  const realFromRecord = ctx.legacyUnitTypeFromRecord;
  const realMarionette = ctx.deriveMarionettePackage;
  try {
    for (const version of evalInContext(ctx, 'ENGINE_VERSIONS')) {
      for (const [shapeName, shape] of BOUNDARY_RECORD_SHAPES) {
        const label = `${version}/${shapeName}`;
        const identity = ctx.createUnitIdentity({ version, ...shape });
        const events = [];
        const typeReads = [];
        const marionetteCalls = [];
        const statRecords = [];
        const seedSnapshots = [];
        ctx.legacyUnitTypeFromRecord = (u) => {
          events.push('record');
          typeReads.push(u);
          seedSnapshots.push({ race: u.race, fantastic: u.fantastic, unittype: u.unittype,
            herotype: u.herotype, ishero: u.ishero });
          return realFromRecord(u);
        };
        ctx.deriveMarionettePackage = (record, abilities, ver) => {
          events.push('transform');
          marionetteCalls.push({ record, race: record.race, ishero: record.ishero,
            unittype: record.unittype });
          return realMarionette(record, abilities, ver);
        };
        ctx.runStatSteps = (steps, unit, runCtx) => {
          if (Object.prototype.hasOwnProperty.call(unit, 'race')) statRecords.push(unit);
          return realRunStatSteps(steps, unit, runCtx);
        };
        // This checks the preparation seed and its single flat-copy boundary. Native
        // programs intentionally copy that seed into distinct records and invoke many
        // routines; derivation_stages owns those record/call claims. F279.5 removes
        // this flat-path probe with the temporary executor it inspects.
        ctx.prepareUnitStatCalculation(baseUnitInput({ version, identity })).runFlat();

        assertEqual(statRecords.length, 1, `${label}: exactly one stat record is run`);
        assert(typeReads.length >= 1,
          `${label}: the eager unit type is read off a record, not off the identity object`);
        assert(typeReads[0] === statRecords[0],
          `${label}: the object the eager unit-type read is taken from IS the record the `
          + 'sequence runs over - there is no shadow permanent record beside it (F267.4)');
        for (const [field, seeded] of Object.entries(seedSnapshots[0])) {
          assertEqual(statRecords[0][field], seeded,
            `${label}: the record entering the sequence still carries the ${field} the eager `
            + 'scalars read off it - the ability half of the seed is written onto the same object '
            + 'and must not overwrite a boundary member (F267.4)');
        }
        assertEqual(events.indexOf('record'), 0,
          `${label}: the record is constructed before anything reads a base-identity scalar`);
        assert(events.indexOf('transform') > 0,
          `${label}: the record stands ahead of the pre-sequence ability transforms, which are `
          + 'the reason the rest of the seed cannot join it there (F267.4)');
        assertEqual(marionetteCalls.length, 1, `${label}: one pre-sequence Marionette preparation`);
        assert(marionetteCalls[0].record === statRecords[0], `${label}: preparation receives the same record`);
        assertEqual(marionetteCalls[0].race, identity.baseRace, `${label}: preparation receives the record race`);
        assertEqual(marionetteCalls[0].ishero, identity.isHero, `${label}: preparation receives the record hero flag`);
        assertEqual(marionetteCalls[0].unittype, seedSnapshots[0].unittype,
          `${label}: preparation receives the boundary unit type`);
      }
    }
  } finally {
    ctx.runStatSteps = realRunStatSteps;
    ctx.legacyUnitTypeFromRecord = realFromRecord;
    ctx.deriveMarionettePackage = realMarionette;
  }
}

// F260.5: the card state carries one `identity` field, and every producer of one has to state
// the same unit the control path states.
//
// Three properties, each of which a wrong implementation would break silently:
//
//  1. The roster producer round-trips. `cardStateIdentity` over `rosterCardIdentity(unit,
//     version)` must equal `createRosterUnitIdentity(version, unit)` — the identity the page
//     derived before the field existed. That is also what makes the special-unit clamp
//     `rosterCardIdentity` applies *provably* inert on the roster rather than assumed inert: a
//     future `specialUnitForRoster` answer wider than that key's own `versions` entry fails here.
//  2. The control producer keeps the clamp's two answers in their order. `specialUnitAllowed`
//     asks `specialUnitDef` first, so a key this build does not define halts, and only a defined
//     key the selected version disallows clamps to `none`. A preset naming `golem` under MoM has
//     to resolve to `none`, because that is what the `Special unit` selector leaves the card
//     holding.
//  3. `presetIdentity` translates the historical `unitType` token exactly as
//     `setIdentityControlsFromLegacy` does, and never lets that token overwrite an explicit R8
//     `identity` block.
function runCardStateIdentityChecks(ctx) {
  const rosterSets = [
    ['mom_1.31', 'MOM_UNITS_DATA'],
    ['mom_cp_1.60.00', 'MOM_UNITS_DATA'],
    ['com_6.08', 'COM_UNITS_DATA'],
    ['com2_1.05.11', 'COM2_UNITS_DATA'],
    ['com2_warlord_1.5.12.9', 'WARLORD_UNITS_DATA'],
  ];
  for (const [version, dataName] of rosterSets) {
    for (const unit of Object.values(evalInContext(ctx, dataName))) {
      const label = `${version} template ${unit.templateId} (${unit.name})`;
      const card = ctx.rosterCardIdentity(unit, version);
      const stored = ctx.rosterStoredIdentity(unit, version);
      assertEqual(card.specialUnit, stored.specialUnit,
        `${label}: the card identity's special-unit clamp is inert on the roster`);
      assert(!Object.prototype.hasOwnProperty.call(card, 'version'),
        `${label}: the card identity bakes in no version`);
      assertEqual(JSON.stringify(ctx.cardStateIdentity({ prefix: 'a', identity: card }, version)),
        JSON.stringify(ctx.createRosterUnitIdentity(version, unit)),
        `${label}: the card state's single identity field derives the record's own identity`);
      assertEqual(card.name, unit.name, `${label}: the card identity carries the record's name`);
    }
  }

  // The control producer, and the clamp's two questions in order.
  const custom = ctx.customCardIdentity(
    { isHero: true, baseRace: 'Life', baseFantastic: false, specialUnit: 'none' },
    'com2_1.05.11', 'unit check');
  assertEqual(custom.templateId, null, 'A control-stated card identity has no source template');
  assertEqual(custom.heroTypeId, null, 'A control-stated card identity has no hero-type id');
  assertEqual(custom.isHero, true, 'A control-stated card identity keeps Hero');
  assertEqual(ctx.customCardIdentity({ specialUnit: 'golem' }, 'com2_1.05.11', 'x').specialUnit,
    'golem', 'A special-unit key the version allows survives onto the card state');
  assertEqual(ctx.customCardIdentity({ specialUnit: 'golem' }, 'mom_1.31', 'x').specialUnit,
    'none', 'A defined special-unit key the version disallows clamps to none, as the selector does');
  assertEqual(ctx.customCardIdentity({ specialUnit: 'chosen' }, 'com_6.08', 'x').specialUnit,
    'none', 'Version scope is asked per key, not per version family');
  let threw = null;
  try {
    ctx.customCardIdentity({ specialUnit: 'juggernautF260' }, 'com2_1.05.11', 'unit check');
  } catch (err) { threw = err; }
  assert(threw && /juggernautF260/.test(threw.message),
    'A special-unit key this build does not define halts rather than clamping to none');

  // `presetIdentity`: the R8 block wins, and the historical token translates one way.
  const r8 = ctx.presetIdentity(
    { identity: { isHero: false, baseFantastic: true, baseRace: 'Death', specialUnit: 'none' },
      unitType: 'hero', race: 'Life' }, 'com2_1.05.11', 'unit check');
  assertEqual(r8.baseRace, 'Death', 'An explicit R8 identity is not overwritten by unitType');
  assertEqual(r8.isHero, false, 'An explicit R8 identity is not overwritten by unitType (Hero)');
  assertEqual(r8.baseFantastic, true, 'An explicit R8 identity keeps its Fantastic bit');
  const legacyHero = ctx.presetIdentity({ unitType: 'hero' }, 'com2_1.05.11', 'unit check');
  assertEqual(legacyHero.isHero, true, 'The legacy hero token translates to isHero');
  assertEqual(legacyHero.baseFantastic, false, 'The legacy hero token is not Fantastic');
  const legacyRealm = ctx.presetIdentity({ unitType: 'fantastic_sorcery' }, 'com2_1.05.11', 'x');
  assertEqual(legacyRealm.baseFantastic, true, 'A legacy realm token translates to Fantastic');
  assertEqual(legacyRealm.baseRace, 'Sorcery', 'A legacy realm token names its realm as base race');
  const legacyRace = ctx.presetIdentity({ unitType: 'fantastic_chaos', race: 'Troll' },
    'com2_1.05.11', 'unit check');
  assertEqual(legacyRace.baseRace, 'Troll', 'An explicit race outranks the token realm');
  const bare = ctx.presetIdentity({}, 'com2_1.05.11', 'unit check');
  assertEqual(bare.isHero, false, 'A fixture stating no identity is UNIT_DEFAULTS.unitType');
  assertEqual(bare.baseFantastic, false, 'A fixture stating no identity is not Fantastic');
  assertEqual(bare.specialUnit, 'none', 'A fixture stating no identity names no special unit');
  assertEqual(ctx.presetIdentity({ specialUnit: 'golem' }, 'mom_1.31', 'x').specialUnit, 'none',
    'A preset naming a special unit its version disallows resolves as the control path does');

  // A preset's special unit, both ways round. Without these, `presetIdentity` emitting a constant
  // `'none'` passes every other assertion here — the GPT review of F260.5 named that exact wrong
  // implementation, and F267 later dissolves `specialUnit` into `u.unittype` comparisons, so the
  // allowed case has to be pinned before that move.
  assertEqual(ctx.presetIdentity({ specialUnit: 'golem' }, 'com2_1.05.11', 'x').specialUnit,
    'golem', 'A preset naming a special unit its version allows keeps it');
  assertEqual(ctx.presetIdentity({ identity: { specialUnit: 'chosen' } }, 'com2_1.05.11', 'x')
    .specialUnit, 'chosen', 'An R8 preset identity keeps a special unit its version allows');
  let presetUndefined = null;
  try {
    ctx.presetIdentity({ specialUnit: 'juggernautF260' }, 'com2_1.05.11', 'Preset probe');
  } catch (err) { presetUndefined = err; }
  assert(presetUndefined && /juggernautF260/.test(presetUndefined.message),
    'A preset naming a special-unit key this build does not define halts');

  // The fixture's display name travels with the identity, so F260.6 needs no second merge.
  assertEqual(ctx.presetIdentity({ name: 'Synthetic Chosen', unitType: 'normal' },
    'com2_1.05.11', 'x').name, 'Synthetic Chosen',
  'A preset fixture name reaches the card identity through the legacy branch');
  assertEqual(ctx.presetIdentity({ name: 'Synthetic Chosen', identity: { baseRace: 'Life' } },
    'com2_1.05.11', 'x').name, 'Synthetic Chosen',
  'A preset fixture name reaches the card identity through the R8 branch');
  assertEqual(ctx.presetIdentity({ unitType: 'normal' }, 'com2_1.05.11', 'x').name, undefined,
    'A fixture with no name states none rather than an empty one');

  // A base race that is present and not a string is a broken fixture. The DOM path coerced it
  // through the `<select>` and derived a race no version has.
  let badRace = null;
  try {
    ctx.presetIdentity({ unitType: 'normal', race: { malformed: true } }, 'com2_1.05.11',
      'Preset probe');
  } catch (err) { badRace = err; }
  assert(badRace && /not a string/.test(badRace.message),
    'A non-string base race halts naming the fixture rather than reaching the derivation');
  // F308 retired `None / unaligned` from the `Base race / realm` select and with it the value
  // `''`. The two halves of what replaced it: an *absent* race is an unfilled field and takes
  // `DEFAULT_BASE_RACE`, while an explicit `''` is a caller spelling the retired value out and
  // halts. Without the second half the retirement would be a UI option list only, and a fixture
  // or a restored identity record could still state a race the build no longer has.
  const defaultBaseRace = evalInContext(ctx, 'DEFAULT_BASE_RACE');
  assertEqual(ctx.customCardIdentity({ baseRace: null }, 'com2_1.05.11', 'x').baseRace,
    defaultBaseRace,
    'An absent base race is the default race, not the retired empty one');
  assertEqual(ctx.customCardIdentity({}, 'com2_1.05.11', 'x').baseRace, defaultBaseRace,
    'and so is a base race the caller does not mention at all');
  assertEqual(ctx.presetIdentity({ unitType: 'normal' }, 'com2_1.05.11', 'x').baseRace,
    defaultBaseRace,
    'and so is a legacy fixture whose token names no realm and which states no race');
  let retiredRace = null;
  try {
    ctx.customCardIdentity({ baseRace: '' }, 'com2_1.05.11', 'Identity probe');
  } catch (err) { retiredRace = err; }
  assert(retiredRace && /retired 'None \/ unaligned' value/.test(retiredRace.message),
    'An explicitly empty base race halts as the retired value rather than reaching the derivation');

  // The projection halts on a state that does not state a plain-object identity rather than
  // deriving a default unit from the spread of something else. `Date` and `RegExp` spread to
  // nothing, so every field would silently take its default (GPT review of F260.5).
  for (const [label, value] of [
    ['absent', undefined], ['null', null], ['a scalar', 7], ['an array', []],
    ['a Date', new Date(0)], ['a RegExp', /x/],
  ]) {
    let missing = null;
    try { ctx.cardStateIdentity({ prefix: 'a', identity: value }, 'com2_1.05.11'); }
    catch (err) { missing = err; }
    assert(missing && /states no identity/.test(missing.message) && /side 'a'/.test(missing.message),
      `A card state whose identity is ${label} halts naming the side`);
  }
}

// F267.3: the version-scoped unit-type id table, and the two questions it answers.
//
// `specialUnit` was a five-valued token; the engines have no such field. What they have is one
// integer per unit, `unittype` (`Typedec.pas:246`), and every exception is a compare against it
// — `BaseUnits[i].unittype = inferred_UnitGolem` (`Units.RecalculateUnits.pas:768`),
// `B.unittype = ChosenUnitID` (:1611), `unitcalc.c`'s three literals, and Warlord's
// `GetStat(U,STypeID,1)<>356`. `UNITTYPE_IDS` (`stats_identity.js`) is now the one place an id is
// named, so a typo in it is a silent behaviour change: an id nothing matches makes the exception
// simply not apply, which is the shape `CLAUDE.md` *Architecture* forbids.
//
// The table is transcribed from the sources above: a wrong ID suppresses or moves
// an identity-specific effect. The fixtures and direct derivation checks exercise it.
const EXPECTED_UNITTYPE_IDS = Object.freeze({
  'mom_1.31': {},
  'mom_cp_1.60.00': {},
  'com_6.08': { golem: 81, zombies: 174, catapult: 37 },
  'com2_1.05.11': { golem: 81, chosen: 34, catapult: 37 },
  'com2_warlord_1.5.12.9': { golem: 81, chosen: 34, catapult: 37, nightGoblins: 356 },
});

// Which template id the `Special unit` selector names, per version. This is the *other* question
// and it is deliberately not the id table: base CoM2 has unit type 37 and offers no `catapult`
// option, so `specialUnitForRoster` filters the reverse lookup by `SPECIAL_UNIT_DEFS`' scope.
const EXPECTED_ROSTER_KEYS = Object.freeze({
  'mom_1.31': {},
  'mom_cp_1.60.00': {},
  'com_6.08': { 81: 'golem', 174: 'zombies', 37: 'catapult', 34: 'none', 356: 'none' },
  'com2_1.05.11': { 81: 'golem', 34: 'chosen', 37: 'none', 174: 'none', 356: 'none' },
  'com2_warlord_1.5.12.9': { 81: 'golem', 34: 'chosen', 356: 'nightGoblins', 37: 'none',
    174: 'none' },
});

function runUnittypeIdTableChecks(ctx) {
  const keys = evalInContext(ctx, 'SPECIAL_UNIT_DEFS.map(def => def.key)');
  for (const version of evalInContext(ctx, 'ENGINE_VERSIONS')) {
    const expected = EXPECTED_UNITTYPE_IDS[version];
    assert(!!expected, `${version} has a transcribed unit-type id row`);
    for (const key of keys) {
      const stated = Object.prototype.hasOwnProperty.call(expected, key) ? expected[key] : null;
      assertEqual(ctx.unittypeIdFor(version, key), stated,
        `${version}: unittype id for '${key}'`);
      // The compare itself. A version with no such unit must not match a record that names no
      // template — `null === null` would make every custom unit every special unit at once.
      assertEqual(ctx.unittypeIs(version, null, key), false,
        `${version}: a record naming no unittype is not '${key}'`);
      assertEqual(ctx.unittypeIs(version, stated, key), stated !== null,
        `${version}: the '${key}' compare matches its own id and nothing else`);
    }
    for (const [templateId, key] of Object.entries(EXPECTED_ROSTER_KEYS[version])) {
      assertEqual(ctx.specialUnitForRoster(version, { templateId: Number(templateId) }), key,
        `${version}: roster template ${templateId} selects special-unit key '${key}'`);
    }
    // A malformed template id is a broken caller, not an absent unit: it would otherwise become
    // `null` and make every id compare quietly false (F267.2 close, question 1).
    // `NaN` and the infinities are in the list because `JSON.stringify` renders all three as the
    // literal `null` — the halt would then name the one value it tells the caller to supply — and
    // a BigInt because `JSON.stringify` throws on it outright (GPT review of F267.3).
    for (const [label, bad] of [['a string', '81'], ['a fraction', 81.5], ['an object', {}],
      ['a boolean', true], ['NaN', NaN], ['Infinity', Infinity], ['a BigInt', BigInt(81)]]) {
      let halted = null;
      try { ctx.createUnitIdentity({ version, templateId: bad }); }
      catch (err) { halted = String((err && err.message) || err); }
      assert(halted && /is not an integer/.test(halted),
        `${version}: a templateId that is ${label} halts rather than becoming absent`);
      assert(halted && !/templateId null,/.test(halted),
        `${version}: the halt for ${label} names the value, not the absence it is not`);
    }
  }

  // The claim no fixture reaches: Golem's Resist Elements is a compiled unit-type rule
  // (`Units.RecalculateUnits.pas:768`; `unitcalc.c` com1:0x8EE40), granted on the id alone and with
  // no `UNITS.INI` ability behind it, so a caller with no card — the Matrix, and every
  // `deriveUnitStats` call in these checks — has only this grant. `golemResistElementsByUnitTypeCoM2`
  // pins the id; this pins the grant.
  for (const [version, granted] of [['mom_1.31', false], ['mom_cp_1.60.00', false],
    ['com_6.08', true], ['com2_1.05.11', true], ['com2_warlord_1.5.12.9', true]]) {
    for (const shape of [{ specialUnit: 'golem' }, { templateId: 81 }]) {
      const result = ctx.deriveUnitStats(baseUnitInput({
        version,
        identity: ctx.createUnitIdentity({ version, isHero: false, baseRace: 'High Men',
          baseFantastic: false, ...shape }),
      }));
      assertEqual(!!result.abilities.resistElements, granted,
        `${version}/${JSON.stringify(shape)}: Golem's compiled Resist Elements is granted on the `
        + 'unittype id, with no card and no ability input');
    }
  }
}

// N02/N03/N04/N05: native UnitT/BATTLE_UNIT fields are carried through preparation, copied into
// the calculated record, and projected back to the public ability set.  The Death probes also pin
// the reconstructed DOS race-immunity difference between MoM/CP and CoM1.
function runNativeAbilityRecordChecks(ctx) {
  const modernInput = baseUnitInput({ version: 'com2_1.05.11', innateAbilities: {
    holyBonus: 2, resistanceToAll: 3, caster: true, longRange: true,
    armorPiercing: true, lightningResist: true, negateFirstStrike: true, doom: true,
    firstStrike: true, illusion: true, supernatural: true, largeShield: true,
    fear: true, lucky: true, nonCorporeal: true, immolation: true,
    invisibility: true,
    magicImmunity: true, coldImmunity: true, missileImmunity: true, deathImmunity: true,
    fireImmunity: true, poisonImmunity: true, stoningImmunity: true,
    illusionImmunity: true, weaponImmunity: true,
  } });
  const modernProgram = ctx.buildUnitCastProgram(modernInput.version);
  const modernRecords = modernProgram.prepare(modernInput);
  const modernState = ctx.createCastState(modernInput.version, modernRecords);
  modernProgram.initialize(modernState);
  const modernExpected = {
    HolyBonus: 2, ResistToAll: 3, Spellability: 1, longrange: true,
    lightningresist: true, negatefirststrike: true, firststrike: true, LargeShield: true,
    fear: true, Lucky: true, noncorporeal: true, immolation: true,
    invisible: true, magicimmunity: true, coldimmunity: true, missileImmunity: true,
    deathimmunity: true, Fireimmunity: true, poisonimmunity: true, stoningimmunity: true,
    illusionimmunity: true, weaponimmunity: true,
  };
  for (const [field, value] of Object.entries(modernExpected)) {
    assertEqual(modernState.persistent.units[0][field], value,
      `modern persistent native record carries ${field}`);
    assertEqual(modernState.calculated.units[0][field], value,
      `modern calculated native record carries ${field}`);
  }
  for (const flag of ['armorpiercing', 'doom', 'illusion', 'supernatural']) {
    assertEqual(modernState.persistent.units[0].attackflags[flag], true,
      `modern persistent attackflags carries ${flag}`);
    assertEqual(modernState.calculated.units[0].attackflags[flag], true,
      `modern calculated attackflags carries ${flag}`);
  }
  const modernPublished = modernProgram.publish(modernState);
  for (const [key, value] of Object.entries({
    holyBonus: 2, resistanceToAll: 3, caster: true, longRange: true,
    armorPiercing: true, lightningResist: true, negateFirstStrike: true, doom: true,
    firstStrike: true, illusion: true, supernatural: true, largeShield: true,
    fear: true, lucky: true, nonCorporeal: true, immolation: true,
    invisibility: true, magicImmunity: true, coldImmunity: true, missileImmunity: true,
    deathImmunity: true, fireImmunity: true, poisonImmunity: true, stoningImmunity: true,
    illusionImmunity: true, weaponImmunity: true,
  })) {
    assertEqual(modernPublished.abilities[key], value, `modern publication reads native ${key}`);
  }
  assertEqual(ctx.selectUnitCastExecution(modernInput).mode, 'cast',
    'an active modern native ability selects cast execution');

  const dosInput = baseUnitInput({ version: 'mom_cp_1.60.00',
    identity: ctx.createCustomUnitIdentity('mom_cp_1.60.00',
      { isHero: false, baseRace: 'High Men', baseFantastic: false }), innateAbilities: {
    holyBonus: 3, resistanceToAll: 3, caster: true, longRange: true,
    armorPiercing: true, negateFirstStrike: true, doom: true, firstStrike: true,
    illusion: true, supernatural: true, largeShield: true, fear: true, lucky: true,
    nonCorporeal: true, immolation: true, invisibility: true, magicImmunity: true, coldImmunity: true,
    missileImmunity: true, deathImmunity: true, fireImmunity: true, poisonImmunity: true,
    stoningImmunity: true, illusionImmunity: true, weaponImmunity: true,
  } });
  dosInput.version = 'mom_cp_1.60.00';
  const dosProgram = ctx.buildUnitCastProgram(dosInput.version);
  const dosState = ctx.createCastState(dosInput.version, dosProgram.prepare(dosInput));
  dosProgram.initialize(dosState);
  const dosExpected = {
    Attribs_1: 0x0001 | 0x0002 | 0x0004 | 0x0008 | 0x0010 | 0x0020 | 0x0040
      | 0x0080 | 0x0100 | 0x0400 | 0x6000,
    Attribs_2: 0x0008 | 0x0020 | 0x0040 | 0x0080,
    Abilities: 0x0002 | 0x0040 | 0x0100 | 0x0800 | 0x8000,
  };
  for (const [field, value] of Object.entries(dosExpected)) {
    assertEqual(dosState.persistent[field], value, `DOS persistent native record carries ${field}`);
    assertEqual(dosState.calculated[field], value, `DOS calculated native record carries ${field}`);
  }
  const dosPublished = dosProgram.publish(dosState);
  for (const [key, value] of Object.entries({
    holyBonus: 3, resistanceToAll: 3, caster: true, longRange: true,
    armorPiercing: true, negateFirstStrike: true, doom: true, firstStrike: true,
    illusion: true, supernatural: true, largeShield: true, fear: true, lucky: true,
    nonCorporeal: true, immolation: true, invisibility: true, magicImmunity: true, coldImmunity: true,
    missileImmunity: true, deathImmunity: true, fireImmunity: true, poisonImmunity: true,
    stoningImmunity: true, illusionImmunity: true, weaponImmunity: true,
  })) {
    assertEqual(dosPublished.abilities[key], value, `DOS publication reads native ${key}`);
  }
  assertEqual(ctx.selectUnitCastExecution(dosInput).mode, 'cast',
    'an active DOS native ability selects cast execution');

  // Marked Magic Immunity remains on the explicit flat path. On the DOS builds its request is not
  // constructed at all (C01.D); on the modern ones C01.M.c built the request and handler but left
  // the cell unresolved on the unreconstructed [69] arm. Either way the selector must preserve the
  // marked ability through the flat path instead of treating the domain match as a qualified cast.
  for (const version of ['mom_cp_1.60.00', 'com2_1.05.11']) {
    const markedInput = baseUnitInput({ version, markedAbilities: { magicImmunity: true } });
    const markedSelection = ctx.selectUnitCastExecution(markedInput);
    const markedQualification = markedSelection.qualification();
    assertEqual(markedSelection.mode, 'flat', `${version}: marked Magic Immunity keeps flat execution`);
    if (version === 'com2_1.05.11') {
      assert(markedQualification.cells.some(cell => cell.key === 'markedAbilities:magicImmunity'
        && cell.status === 'unresolved'),
        `${version}: marked Magic Immunity exposes its unresolved admission cell`);
    } else {
      assert(markedQualification.missing.includes('request-construction:markedAbilities:magicImmunity'),
        `${version}: marked Magic Immunity exposes its unresolved request construction`);
    }
    assert(ctx.deriveUnitStats(markedInput).abilities.magicImmunity,
      `${version}: flat execution preserves marked Magic Immunity`);
  }

  for (const [version, expectedBits, expectedPoison] of [
    ['mom_1.31', 0x0040, false], ['mom_cp_1.60.00', 0x00D8, true],
    ['com_6.08', 0x0000, false],
  ]) {
    const input = baseUnitInput({ version,
      identity: ctx.createCustomUnitIdentity(version,
    { isHero: false, baseRace: 'Death', baseFantastic: true }) });
    input.version = version;
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(input));
    program.initialize(state);
    assertEqual(state.persistent.Attribs_1 & 0x00F8, expectedBits,
      `${version}: Death race supplies native elemental/immunity bits`);
    const published = program.publish(state);
    const expectedNative = { deathImmunity: 0x0040, coldImmunity: 0x0010,
      illusionImmunity: 0x0008 };
    for (const [key, bit] of Object.entries(expectedNative)) {
      assertEqual(!!published.abilities[key], !!(expectedBits & bit),
        `${version}: Death race publishes ${key} from its native bit`);
    }
    assertEqual(published.abilities.poisonImmunity, expectedPoison,
      `${version}: Death race poison immunity follows source data`);
  }
  const modernDeath = baseUnitInput({ version: 'com2_1.05.11',
    identity: ctx.createCustomUnitIdentity('com2_1.05.11',
      { isHero: false, baseRace: 'Death', baseFantastic: true }) });
  const modernDeathProgram = ctx.buildUnitCastProgram(modernDeath.version);
  const modernDeathState = ctx.createCastState(modernDeath.version,
    modernDeathProgram.prepare(modernDeath));
  modernDeathProgram.initialize(modernDeathState);
  const modernDeathPublished = modernDeathProgram.publish(modernDeathState);
  for (const key of ['deathImmunity', 'coldImmunity', 'illusionImmunity', 'poisonImmunity']) {
    assertEqual(!!modernDeathPublished.abilities[key], false,
      `modern Death race does not synthesize ${key}`);
  }

  const missing = modernProgram.prepare(modernInput);
  delete missing.persistent.units[0].magicimmunity;
  let message = '';
  try {
    modernProgram.initialize(ctx.createCastState(modernInput.version, missing));
  } catch (error) {
    message = error.message;
  }
  assert(message.includes('persistent modern native ability record.magicimmunity'),
    'missing native modern ability field fails before recalculation');

  const validDosIdentity = {
    mom_1_31: ctx.createCustomUnitIdentity('mom_1.31',
      { isHero: false, baseRace: 'High Men', baseFantastic: false }),
    mom_cp_1_60_00: ctx.createCustomUnitIdentity('mom_cp_1.60.00',
      { isHero: false, baseRace: 'High Men', baseFantastic: false }),
    com_6_08: ctx.createUnitIdentity({ version: 'com_6.08', templateId: 1,
      baseRace: 'Generic', baseFantastic: false, isHero: false }),
  };
  // F272.2c: direct True Sight casts use the native carrier in every engine, while Warlord's
  // Eye of Heaven remains a distinct early calculated grant on that same native record.
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08',
    'com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const identity = validDosIdentity[version.replaceAll('.', '_')];
    const input = baseUnitInput({ version, ...(identity ? { identity } : {}),
      markedAbilities: { trueSight: true } });
    const result = ctx.deriveUnitStats(input);
    assertEqual(result.castExecution.mode, 'cast', `${version}: True Sight selects native cast execution`);
    assert(result.abilities.trueSight && result.abilities.illusionImmunity,
      `${version}: True Sight reaches its native reader and Illusion Immunity`);
    assert(result.statTrace.some(event => event.id === 'trueSight'),
      `${version}: True Sight reader is present in the invocation trace`);
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(input));
    ctx.executeCastRequests(state, program, ctx.unitCastRequests(input));
    const current = version.startsWith('com2') ? state.calculated.units[0] : state.calculated;
    if (version.startsWith('com2')) {
      assert(state.persistent.units[0].CombatEnchantmentFlags.EncTrueSight
        && current.EnchantmentFlags.EncTrueSight,
      `${version}: direct cast stores and aggregates native True Sight`);
    } else {
      assert((current.enchantments & 0x00400000) !== 0,
        `${version}: direct cast stores DOS native True Sight`);
    }
  }
  const eyeInput = baseUnitInput({ version: 'com2_warlord_1.5.12.9',
    markedAbilities: { eyeOfHeaven: true } });
  const eyeResult = ctx.deriveUnitStats(eyeInput);
  assertEqual(eyeResult.castExecution.mode, 'cast', 'Warlord Eye of Heaven selects native execution');
  assert(eyeResult.abilities.eyeOfHeaven && eyeResult.abilities.trueSight
    && eyeResult.abilities.illusionImmunity,
  'Warlord Eye of Heaven grants calculated True Sight before its Illusion reader');
  assert(eyeResult.statTrace.some(event => event.id === 'eyeOfHeaven')
    && eyeResult.statTrace.some(event => event.id === 'trueSight'),
  'Warlord Eye of Heaven trace keeps its grant and reader distinct');
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08',
    'com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const identity = validDosIdentity[version.replaceAll('.', '_')];
    const input = baseUnitInput({ version, ...(identity ? { identity } : {}),
      markedAbilities: { undead: true } });
    const result = ctx.deriveUnitStats(input);
    assertEqual(result.castExecution.mode, 'cast', `${version}: Undead selects native cast execution`);
    assert(result.abilities.undead && result.abilities.liveRace === 'Death'
      && result.abilities.liveFantastic,
      `${version}: Undead native carrier reaches the identity conversion`);
    assert(result.statExecutionTrace.some(event => event.id === 'undead:cast')
      && result.statTrace.some(event => event.id === 'undead'),
    `${version}: Undead cast and reader remain distinct in the trace`);
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(input));
    ctx.executeCastRequests(state, program, ctx.unitCastRequests(input));
    if (version.startsWith('com2')) {
      assert(state.persistent.units[0].EnchantmentFlags.EncUndead
        && state.calculated.units[0].EnchantmentFlags.EncUndead,
      `${version}: direct cast stores native EncUndead`);
    } else {
      assert((state.persistent.mutations & 0x20) !== 0,
        `${version}: direct cast stores DOS UM_UNDEAD`);
    }
    const innateAndMarked = { ...input, innateAbilities: { undead: true } };
    const refusalProgram = ctx.buildUnitCastProgram(version);
    const refusalState = ctx.createCastState(version, refusalProgram.prepare(innateAndMarked));
    const refusalRequest = ctx.unitCastRequests(innateAndMarked)[0];
    ctx.executeCastRequests(refusalState, refusalProgram, [refusalRequest]);
    assert(!refusalState.events.find(event => event.kind === 'admission').admitted,
      `${version}: an existing native Undead carrier refuses a repeat cast`);
  }
  const planewalkingInput = baseUnitInput({ version: 'com2_warlord_1.5.12.9',
    markedAbilities: { teleporting: true } });
  const planewalkingResult = ctx.deriveUnitStats(planewalkingInput);
  assertEqual(planewalkingResult.castExecution.mode, 'cast',
    'Warlord Planewalking selects native cast execution');
  assert(planewalkingResult.abilities.teleporting
    && planewalkingResult.statExecutionTrace.some(event => event.id === 'teleporting:cast'),
  'Warlord Planewalking stores and publishes native Teleporting');
  for (const testCase of [
    { version: 'com2_1.05.11', key: 'mislead', flag: 'EncMisfortune' },
    { version: 'com2_warlord_1.5.12.9', key: 'hierophany', flag: 'EncHierophany' },
    { version: 'com2_warlord_1.5.12.9', key: 'soulFlay', flag: 'EncSoulFlay' },
  ]) {
    const input = baseUnitInput({ version: testCase.version,
      markedAbilities: { [testCase.key]: true } });
    const result = ctx.deriveUnitStats(input);
    assertEqual(result.castExecution.mode, 'cast',
      `${testCase.version}/${testCase.key}: native curse selects cast execution`);
    assert(result.abilities[testCase.key]
      && result.statExecutionTrace.some(event => event.id === `${testCase.key}:combatSource`),
    `${testCase.version}/${testCase.key}: native carrier reaches the reader`);
    assert(result.statExecutionTrace.some(event => event.id === testCase.key
      && event.status === 'applied'),
    `${testCase.version}/${testCase.key}: the stat reader consumes the landed native carrier`);
    const program = ctx.buildUnitCastProgram(testCase.version);
    const state = ctx.createCastState(testCase.version, program.prepare(input));
    const request = ctx.unitCastRequests(input)[0];
    ctx.executeCastRequests(state, program, [request, { ...request, id: `${request.id}:repeat` }]);
    const admissions = state.events.filter(event => event.kind === 'admission');
    assert(admissions[0].admitted && !admissions[1].admitted,
      `${testCase.version}/${testCase.key}: native carrier refuses a repeat cast`);
    assert(state.persistent.units[0].CombatEnchantmentFlags[testCase.flag]
      && state.calculated.units[0].EnchantmentFlags[testCase.flag],
    `${testCase.version}/${testCase.key}: native combat flag is copied to the aggregate record`);
    if (['mislead', 'soulFlay'].includes(testCase.key)) {
      const fantasticInput = { ...input, identity: { templateId: 50,
        baseRace: 'High Men', baseFantastic: true } };
      const refused = ctx.deriveUnitStats(fantasticInput);
      assert(!refused.castExecution.admissions.find(event => event.kind === 'admission').admitted
        && !refused.statExecutionTrace.some(event => event.id === testCase.key
          && event.status === 'applied'),
      `${testCase.version}/${testCase.key}: Fantastic target refusal leaves the reader inactive`);
    }
  }
  // N06.a: Warlord custom attributes and labels are template record fields. Their presence must
  // select native preparation, survive the BaseUnits seed, and remain distinct from a cast mark.
  for (const key of ['clergy', 'mechanical', 'sapiens']) {
    const input = baseUnitInput({ version: 'com2_warlord_1.5.12.9',
      innateAbilities: { [key]: true } });
    const result = ctx.deriveUnitStats(input);
    assertEqual(result.castExecution.mode, 'cast',
      `Warlord ${key}: custom attribute/label selects native preparation`);
    assert(result.abilities[key],
      `Warlord ${key}: custom attribute/label survives native publication`);
    const prepared = ctx.buildUnitCastProgram(input.version).prepare(input);
    assert(prepared.persistent.units[0][key] === true,
      `Warlord ${key}: native persistent record carries the template field`);
  }
  const conflictingCustom19 = baseUnitInput({ version: 'com2_warlord_1.5.12.9',
    innateAbilities: { mechanical: true, clergy: true } });
  const conflictResult = ctx.deriveUnitStats(conflictingCustom19);
  assertEqual(conflictResult.castExecution.mode, 'flat',
    'Warlord Mechanical and Clergy conflict stays outside native qualification');
  assert(conflictResult.castExecution.qualification.cells.some(cell => cell.reason.includes('Custom19')),
    'Warlord Mechanical and Clergy conflict is reported as a native scalar collision');
  // N06.b: modern movement/combat template fields must use native preparation and survive the
  // persistent/calculated record copy. Merging is the CoM2 and Warlord field; the other four are Warlord-only.
  for (const testCase of [
    { version: 'com2_1.05.11', key: 'merging' },
    { version: 'com2_warlord_1.5.12.9', key: 'amplifier' },
    { version: 'com2_warlord_1.5.12.9', key: 'bloodSucker' },
    { version: 'com2_warlord_1.5.12.9', key: 'flying' },
    { version: 'com2_warlord_1.5.12.9', key: 'merging' },
    { version: 'com2_warlord_1.5.12.9', key: 'sailing' },
  ]) {
    const input = baseUnitInput({ version: testCase.version,
      innateAbilities: { [testCase.key]: true } });
    const result = ctx.deriveUnitStats(input);
    assertEqual(result.castExecution.mode, 'cast',
      `${testCase.version}/${testCase.key}: movement/combat field selects native preparation`);
    assert(result.abilities[testCase.key],
      `${testCase.version}/${testCase.key}: movement/combat field survives native publication`);
    const prepared = ctx.buildUnitCastProgram(testCase.version).prepare(input);
    assert(prepared.persistent.units[0][testCase.key] === true,
      `${testCase.version}/${testCase.key}: native persistent record carries the template field`);
    const absentInput = baseUnitInput({ version: testCase.version });
    const absent = ctx.buildUnitCastProgram(testCase.version).prepare(absentInput);
    assert(absent.persistent.units[0][testCase.key] === false,
      `${testCase.version}/${testCase.key}: native persistent record initializes the field when absent`);
  }
  // N06.c: NORAGE reads permanent Rage, while resolution supplies the current alive count. The
  // values pin the retained model with one pre-combat casualty and one additional combat casualty;
  // they do not claim to settle the census's open engine recalculation-timing predicate.
  const rageInput = baseUnitInput({ version: 'com2_warlord_1.5.12.9', figs: 3, dmg: 4, hp: 4,
    atk: 2, innateAbilities: { rage: true } });
  const rageResult = ctx.deriveUnitStats(rageInput);
  assertEqual(rageResult.castExecution.mode, 'cast',
    'Warlord Rage selects native preparation');
  assert(rageResult.abilities.rage,
    'Warlord Rage survives native publication');
  const ragePrepared = ctx.buildUnitCastProgram(rageInput.version).prepare(rageInput);
  assert(ragePrepared.persistent.units[0].rage === true,
    'Warlord Rage is carried by the native persistent record');
  const rageAbsent = baseUnitInput({ version: 'com2_warlord_1.5.12.9' });
  const rageAbsentPrepared = ctx.buildUnitCastProgram(rageAbsent.version).prepare(rageAbsent);
  assert(rageAbsentPrepared.persistent.units[0].rage === false,
    'Warlord Rage initializes false when the native control is absent');
  let outOfScopeRageError = null;
  try {
    ctx.deriveUnitStats(baseUnitInput({ version: 'com2_1.05.11',
      innateAbilities: { rage: true } }));
  } catch (error) {
    outOfScopeRageError = error;
  }
  assert(outOfScopeRageError && outOfScopeRageError.message.includes("'rage' is stated")
    && outOfScopeRageError.message.includes('com2_1.05.11'),
  'Rage outside Warlord is rejected explicitly at the input boundary');
  const rageUnit = ctx.normalizeCombatUnit(rageResult, rageInput.version);
  assertEqual(ctx.applyRage(2, rageUnit, 2), 3,
    'Warlord Rage adds the pre-combat casualty to melee attack');
  assertEqual(ctx.applyRage(2, rageUnit, 1), 4,
    'Warlord Rage adds the later combat casualty at resolution time');
}

function runIdentityChecks(ctx) {
  runIdentityProjectionChecks(ctx);
  runTemplateRankPermanentIdentityChecks(ctx);
  runSeededRecordTypeFieldChecks(ctx);
  runDosCastIdentityRecordChecks(ctx);
  runDosCastBaseRecordChecks(ctx);
  runDosCastSharedAttackRecordChecks(ctx);
  runDosCastBlockRecordChecks(ctx);
  runDosCastGazeRecordChecks(ctx);
  runDosCastRiderRecordChecks(ctx);
  runModernCastIdentityRecordChecks(ctx);
  runModernCastBaseRecordChecks(ctx);
  runModernCastAttackRecordChecks(ctx);
  runModernCastGazeRecordChecks(ctx);
  runModernCastRiderRecordChecks(ctx);
  runNativeAbilityRecordChecks(ctx);
  runInputBoundaryRecordChecks(ctx);
  runUnittypeIdTableChecks(ctx);
  runCardStateIdentityChecks(ctx);
  const rosterSets = [
    ['mom_1.31', evalInContext(ctx, 'MOM_UNITS_DATA')],
    ['com_6.08', evalInContext(ctx, 'COM_UNITS_DATA')],
    ['com2_1.05.11', evalInContext(ctx, 'COM2_UNITS_DATA')],
    ['com2_warlord_1.5.12.9', evalInContext(ctx, 'WARLORD_UNITS_DATA')],
  ];
  for (const [version, data] of rosterSets) {
    for (const unit of Object.values(data)) {
      const label = `${version} template ${unit.templateId} (${unit.name})`;
      assert(Number.isInteger(unit.templateId), `${label}: generator preserves integer templateId`);
      assertEqual(unit.isHero, unit.category === 'Heroes', `${label}: isHero is source-independent of race/fantastic`);
      assertEqual(unit.heroTypeId === null, !unit.isHero, `${label}: only heroes carry heroTypeId`);
      assertEqual(unit.baseRace, unit.race, `${label}: baseRace faithfully carries source race`);
      const fantasticToken = (unit.abilities || []).some(a => a === 'Fantastic' || a === 'Fantastic=1');
      assertEqual(unit.baseFantastic, fantasticToken, `${label}: baseFantastic faithfully carries source bit`);
      assert(!Object.prototype.hasOwnProperty.call(unit, 'chosen'), `${label}: chosen is not persisted`);
      assert(!Object.prototype.hasOwnProperty.call(unit, 'golem'), `${label}: golem is not persisted`);

      const rosterIdentity = ctx.createRosterUnitIdentity(version, unit);
      // The identity carries no `version` (F267.6). It is the input shape a caller states, and
      // the version is what the *resolution* is scoped by, not what the statement carries: the
      // one thing that was version-dependent, the `unittype` an identity resolves to, is
      // `baseUnittypeId(version, identity)` at the derivation's boundary, where `input.version`
      // is the only version the run has. A `version` member is a second place to answer that.
      assert(!Object.prototype.hasOwnProperty.call(rosterIdentity, 'version'),
        `${label}: the stated identity carries no version — the id resolution is what the `
        + 'version scopes (F267.6)');
      assertEqual(rosterIdentity.templateId, unit.templateId, `${label}: identity keeps templateId`);
      assertEqual(rosterIdentity.heroTypeId, unit.heroTypeId, `${label}: identity keeps heroTypeId`);
    }
  }

  const momData = evalInContext(ctx, 'MOM_UNITS_DATA');
  const momDwarf = Object.values(momData).find(unit => unit.templateId === 0);
  const momIdentity = ctx.createRosterUnitIdentity('mom_1.31', momDwarf);
  const cpIdentity = ctx.createRosterUnitIdentity('mom_cp_1.60.00', momDwarf);
  assertEqual(momIdentity.templateId, cpIdentity.templateId,
    'The shared MoM roster preserves the same source template ID');
  // The two are now the *same* stated shape, and the version scoping has moved to where it is
  // applied: the same identity resolves its `unittype` per version (F267.6). Asserting that here
  // is what keeps the claim the deleted `version` member used to carry — 1.31 and CP 1.60 are
  // independently scoped — rather than losing it with the field.
  assertEqual(JSON.stringify(momIdentity), JSON.stringify(cpIdentity),
    'The shared MoM source template states one identity: the version is not part of the statement');
  assertEqual(ctx.baseUnittypeId('mom_1.31', momIdentity), momDwarf.templateId,
    'The stated identity resolves its unittype under 1.31');
  assertEqual(ctx.baseUnittypeId('mom_cp_1.60.00', cpIdentity), momDwarf.templateId,
    'The stated identity resolves its unittype under CP 1.60');
  assertEqual(ctx.unittypeIdFor('com2_1.05.11', 'chosen'), 34,
    'The version-scoped half of the resolution is the id table, which answers per version');
  assertEqual(ctx.unittypeIdFor('mom_1.31', 'chosen'), null,
    'A version whose engine makes no such exception resolves the key to no id');

  const comData = evalInContext(ctx, 'COM_UNITS_DATA');
  const comSupernaturalUnits = Object.values(comData)
    .filter(unit => (unit.abilities || []).includes('Supernatural'))
    .map(unit => unit.name);
  assertEqual(JSON.stringify(comSupernaturalUnits), JSON.stringify([
    'Hydra', 'Great Drake', 'Death Knights', 'Demon Lord', 'Arch Angel',
    'Colossus', 'Gorgons', 'Behemoth', 'Great Wyrm', 'Djinn', 'Sky Drake',
  ]), 'CoM roster imports every executable $2000 Supernatural carrier');

  const customBaseIdentity = ctx.createCustomUnitIdentity('com2_1.05.11', {
    isHero: true,
    baseRace: 'Life',
    baseFantastic: false,
  });
  assertEqual(customBaseIdentity.templateId, null, 'Custom identity has null templateId');
  assertEqual(customBaseIdentity.heroTypeId, null, 'Custom identity has null heroTypeId even for a hero');
  assertEqual(customBaseIdentity.isHero, true, 'Custom identity stores Hero independently');
  assertEqual(customBaseIdentity.baseRace, 'Life', 'Custom identity stores base race independently');
  assertEqual(customBaseIdentity.baseFantastic, false, 'Custom identity stores base Fantastic independently');

  const customInput = baseUnitInput({
    version: 'com2_1.05.11',
    unitType: 'hero',
    identity: customBaseIdentity,
  });
  const first = ctx.deriveUnitStats(customInput);
  assertEqual(first.abilities.liveRace, 'Life', 'Derivation initializes live race from baseRace');
  assertEqual(first.abilities.liveFantastic, false, 'Derivation initializes live Fantastic from baseFantastic');
  assertEqual(first.isHero, true, 'Derivation retains independent Hero identity');
  assert(!Object.prototype.hasOwnProperty.call(customBaseIdentity, 'race'),
    'Base identity is not mutated with calculated race');
  assert(!Object.prototype.hasOwnProperty.call(customBaseIdentity, 'fantastic'),
    'Base identity is not mutated with calculated Fantastic');
  assert(!Object.prototype.hasOwnProperty.call(customBaseIdentity, 'chosen')
    && !Object.prototype.hasOwnProperty.call(customBaseIdentity, 'golem'),
  'The stated identity persists no special-unit boolean');

  // The derivation publishes no identity object at all (F267.6). It used to publish the stated
  // input shape - once with a mutable `race`/`fantastic` copy the run wrote back into (F267.5),
  // and after that with the base fields alone. Every consumer of those base fields reads what the
  // record publishes instead: `abilities.baseRace`/`baseFantastic` for the permanent pair and
  // `isHero` for the hero flag. The assertion is what stops the object being reinstated as an
  // equal-valued convenience, which would move no number.
  assert(!Object.prototype.hasOwnProperty.call(first, 'identity'),
    'The derivation publishes no identity object: the record carries race/fantastic/unittype/'
    + 'herotype/ishero and the result publishes the permanent pair (F267.6)');
  assertEqual(first.abilities.baseRace, 'Life',
    'The permanent race is published off the boundary record');
  assertEqual(first.abilities.baseFantastic, false,
    'The permanent Fantastic flag is published off the boundary record');

  const raised = ctx.deriveUnitStats(baseUnitInput({
    version: 'com2_1.05.11',
    identity: ctx.createCustomUnitIdentity('com2_1.05.11', {
      baseRace: 'Death', baseFantastic: false,
    }),
    markedAbilities: { raiseDead: true },
  }));
  assertEqual(raised.abilities.liveRace, 'No Heal',
    'Raise Dead leaves the modern live race at No Heal');
  assertEqual(raised.raceNoHeal, true,
    'Raise Dead publishes the No Heal race producer used by natural healing');
  assertEqual(ctx.combatHealStateFromUnit(ctx.normalizeCombatUnit(raised, 'com2_1.05.11')).raceNoHeal, true,
    'Combat healing receives the derived No Heal race producer');
  const ordinary = ctx.deriveUnitStats(baseUnitInput({
    version: 'com2_1.05.11',
    identity: ctx.createCustomUnitIdentity('com2_1.05.11', {
      baseRace: 'Death', baseFantastic: false,
    }),
  }));
  assertEqual(ordinary.raceNoHeal, false,
    'An ordinary Death unit does not publish the No Heal race producer');

  first.abilities.liveRace = 'Chaos';
  first.abilities.liveFantastic = true;
  const second = ctx.deriveUnitStats(customInput);
  assert(first.abilities !== second.abilities,
    'Every deriveUnitStats invocation owns a separate published ability record');
  assertEqual(second.abilities.liveRace, 'Life', 'A later derivation resets live race from baseRace');
  assertEqual(second.abilities.liveFantastic, false, 'A later derivation resets live Fantastic from baseFantastic');

  const chosen = ctx.deriveUnitStats(baseUnitInput({
    version: 'com2_1.05.11',
    identity: ctx.createUnitIdentity({ version: 'com2_1.05.11', templateId: 34,
      isHero: true, baseRace: 'Dwarf', baseFantastic: false, specialUnit: 'chosen' }),
  }));
  assertEqual(chosen.abilities.liveRace, 'Life', 'Chosen writes live Life');
  assertEqual(chosen.abilities.liveFantastic, true, 'Chosen writes live Fantastic');
  assertEqual(chosen.identityTrace.map(t => t.id).join(','), 'chosen',
    'Identity writes are exposed on the calculated output trace');
  assert(chosen.statTrace.some(t => t.id === 'chosen'),
    'Identity writes are included with affected calculated-stat output trace');

  const orderedRealmInputs = [
    {},
    { markedAbilities: { ccDefense: true } },
    { markedAbilities: { ccDefense: true, undead: true } },
    { markedAbilities: { ccDefense: true, undead: true, mysticSurge: true } },
    { innateAbilities: { clergy: true },
      markedAbilities: { ccDefense: true, undead: true, mysticSurge: true, sanctify: true } },
  ];
  const orderedRealmExpected = [
    ['Life', 'fantastic_life'],
    ['Chaos', 'fantastic_chaos'],
    ['Death', 'fantastic_death'],
    ['No Heal', 'fantastic_unaligned'],
    ['Life', 'fantastic_life'],
  ];
  orderedRealmInputs.forEach((sourceInput, index) => {
    const unit = ctx.deriveUnitStats(baseUnitInput({
      version: 'com2_warlord_1.5.12.9',
      identity: ctx.createCustomUnitIdentity('com2_warlord_1.5.12.9', {
        baseRace: 'Dwarf', baseFantastic: false, specialUnit: 'chosen',
      }),
      ...sourceInput,
    }));
    assertEqual(unit.abilities.liveRace, orderedRealmExpected[index][0],
      `Ordered identity override ${index} writes the expected live race`);
    assertEqual(unit.unitType, orderedRealmExpected[index][1],
      `Ordered identity override ${index} projects the expected compatibility type`);
  });

  const summoned = ctx.deriveUnitStats(baseUnitInput({
    version: 'com2_1.05.11', markedAbilities: { combatSummoned: true },
  }));
  assertEqual(summoned.abilities.liveFantastic, true, 'Combat Summoned writes live Fantastic');

  const construct = ctx.deriveUnitStats(baseUnitInput({
    version: 'com2_1.05.11', markedAbilities: { combatSummoned: true },
    identity: ctx.createUnitIdentity({ version: 'com2_1.05.11', templateId: 37,
      baseRace: 'Special', baseFantastic: false }),
  }));
  assertEqual(construct.abilities.liveRace, 'Nature', 'Construct Catapult writes live Nature');
  assertEqual(construct.abilities.liveFantastic, true, 'Construct Catapult writes live Fantastic');

  const callToArms = ctx.deriveUnitStats(baseUnitInput({
    version: 'com2_1.05.11', markedAbilities: { combatSummoned: true },
    identity: ctx.createUnitIdentity({ version: 'com2_1.05.11', templateId: 113,
      baseRace: 'High Men', baseFantastic: false }),
  }));
  assertEqual(callToArms.abilities.liveRace, 'Life', 'Call to Arms Paladins writes live Life');
  assertEqual(callToArms.abilities.liveFantastic, true, 'Call to Arms Paladins writes live Fantastic');

  const invalidCallToArms = ctx.deriveUnitStats(baseUnitInput({
    version: 'com2_1.05.11', name: 'Paladins', markedAbilities: { combatSummoned: true },
    identity: ctx.createCustomUnitIdentity('com2_1.05.11', { baseRace: 'High Men' }),
  }));
  assertEqual(invalidCallToArms.abilities.liveRace, 'High Men', 'Call to Arms ignores display names');
  assert(!invalidCallToArms.identityTrace.some(t => t.id === 'combatSummoned:realm'),
    'Custom Paladins display name does not infer Call to Arms');

  const com1SummonedOther = ctx.deriveUnitStats(baseUnitInput({
    version: 'com_6.08', markedAbilities: { combatSummoned: true },
    identity: ctx.createUnitIdentity({ version: 'com_6.08', templateId: 150,
      baseRace: 'Troll', baseFantastic: false }),
  }));
  assertEqual(com1SummonedOther.abilities.liveRace, 'Troll',
    'CoM1 generic combat summons retain their loaded race');
  assertEqual(com1SummonedOther.abilities.liveFantastic, true,
    'CoM1 generic combat summons become live Fantastic');

  const com1ConstructCatapult = ctx.deriveUnitStats(baseUnitInput({
    version: 'com_6.08', markedAbilities: { combatSummoned: true }, rtb: 9, rtbType: 'boulder',
    identity: ctx.createUnitIdentity({ version: 'com_6.08', templateId: 37,
      baseRace: 'Special', baseFantastic: false, specialUnit: 'none' }),
  }));
  assertEqual(com1ConstructCatapult.abilities.liveRace, 'Nature',
    'CoM1 Construct Catapult recognizes source type 37 without a duplicated special-unit token');
  assertEqual(com1ConstructCatapult.abilities.liveFantastic, true,
    'CoM1 Construct Catapult becomes live Fantastic');
  assertEqual(com1ConstructCatapult.weapon, 'magic',
    'CoM1 Construct Catapult source type 37 receives Magic Weapons');

  const com1SummonedCentaurs = ctx.deriveUnitStats(baseUnitInput({
    version: 'com_6.08', markedAbilities: { combatSummoned: true },
    identity: ctx.createUnitIdentity({ version: 'com_6.08', templateId: 54,
      baseRace: 'Beastmen', baseFantastic: false }),
  }));
  assertEqual(com1SummonedCentaurs.abilities.liveRace, 'Nature',
    'CoM1 combat-summoned Centaurs become live Nature');
  assertEqual(com1SummonedCentaurs.abilities.liveFantastic, true,
    'CoM1 combat-summoned Centaurs become live Fantastic');

  const com1SummonedPaladins = ctx.deriveUnitStats(baseUnitInput({
    version: 'com_6.08', markedAbilities: { combatSummoned: true },
    identity: ctx.createUnitIdentity({ version: 'com_6.08', templateId: 113,
      baseRace: 'High Men', baseFantastic: false }),
  }));
  assertEqual(com1SummonedPaladins.abilities.liveRace, 'Life',
    'CoM1 combat-summoned Paladins become live Life');
  assertEqual(com1SummonedPaladins.abilities.liveFantastic, true,
    'CoM1 combat-summoned Paladins become live Fantastic');

  const zombies = ctx.deriveUnitStats(baseUnitInput({
    version: 'com_6.08',
    identity: ctx.createCustomUnitIdentity('com_6.08', { specialUnit: 'zombies' }),
  }));
  assertClose(zombies.toBlock, 0.2, 'CoM1 Zombies convert toblock=-1 to 20% To Block');
  assertEqual(zombies.statTrace.find(t => t.id === 'zombies:toBlock').changes.toBlk.delta, -10,
    'CoM1 Zombies trace the ten-percentage-point engine step');

  const breakthroughNormal = ctx.deriveUnitStats(baseUnitInput({
    version: 'com2_1.05.11', markedAbilities: { breakthrough: 'meleeDef' }, atk: 2, def: 2,
  }));
  assertEqual(breakthroughNormal.atk, 3, 'Normal Breakthrough derives the melee package');
  assertEqual(breakthroughNormal.def, 2,
    'Exceptional Breakthrough labels cannot override the normal package\'s zero Defense bonus');
  const breakthroughChosen = ctx.deriveUnitStats(baseUnitInput({
    version: 'com2_1.05.11', markedAbilities: { breakthrough: 'meleeDef' }, atk: 2, def: 2,
    identity: ctx.createUnitIdentity({ version: 'com2_1.05.11', templateId: 34,
      isHero: true, baseRace: 'Dwarf', baseFantastic: false, specialUnit: 'chosen' }),
  }));
  // The block at $005A376D..$005A3DDE admits the normal package on `(not U.combatsummoned) and
  // (not B.Fantastic)`, so the Fantastic term is the **permanent** record. The Chosen are live
  // Fantastic over a non-Fantastic base and therefore still take the package (F179).
  assertEqual(breakthroughChosen.abilities.liveFantastic, true,
    'Chosen convert to live Fantastic over a non-Fantastic base');
  assert(breakthroughChosen.statTrace.some(t => t.id === 'breakthrough:normal'),
    'Live-Fantastic Chosen still receive the normal Breakthrough package, which tests the permanent record');
  const breakthroughSummoned = ctx.deriveUnitStats(baseUnitInput({
    version: 'com2_1.05.11', markedAbilities: { breakthrough: 'melee', combatSummoned: true }, atk: 2, def: 2,
  }));
  assertEqual(breakthroughSummoned.atk, 3, 'Combat Summoned derives Breakthrough attack');
  assertEqual(breakthroughSummoned.def, 3, 'Combat Summoned derives Breakthrough defense');
  const breakthroughNoncorporeal = ctx.deriveUnitStats(baseUnitInput({
    version: 'com2_1.05.11', innateAbilities: { nonCorporeal: true }, markedAbilities: { breakthrough: 'melee' }, atk: 2, def: 2,
    identity: ctx.createCustomUnitIdentity('com2_1.05.11', {
      baseRace: 'Sorcery', baseFantastic: true,
    }),
  }));
  assertEqual(breakthroughNoncorporeal.atk, 3, 'Non-Corporeal derives Breakthrough attack');
  assertEqual(breakthroughNoncorporeal.def, 3, 'Non-Corporeal derives Breakthrough defense');
}

// B01.M: modern cast preparation carries the stated nonhero identity through BaseUnits[] and
// Units[]. The first recalculation copy is the native record boundary; it must preserve all five
// fields for roster, custom and Fantastic records without inventing a side identity object.
function runModernCastIdentityRecordChecks(ctx) {
  const versions = ['com2_1.05.11', 'com2_warlord_1.5.12.9'];
  const fields = ['race', 'fantastic', 'unittype', 'herotype', 'ishero'];
  const rosterFor = version => evalInContext(ctx, version === 'com2_1.05.11'
    ? 'COM2_UNITS_DATA' : 'WARLORD_UNITS_DATA');
  for (const version of versions) {
    const roster = Object.values(rosterFor(version));
    for (const unit of roster.filter(candidate => !candidate.isHero)) {
      const identity = ctx.createRosterUnitIdentity(version, unit);
      const input = baseUnitInput({ version, identity, markedAbilities: { holyWeapon: true } });
      input.version = version;
      const program = ctx.buildUnitCastProgram(version);
      const records = program.prepare(input);
      const expected = {
        race: unit.baseRace, fantastic: !!unit.baseFantastic,
        unittype: unit.templateId, herotype: unit.heroTypeId, ishero: false,
      };
      for (const field of fields) {
        assertEqual(records.persistent.units[0][field], expected[field],
          `${version}/${unit.name}: persistent BaseUnits identity carries ${field}`);
      }
      const state = ctx.createCastState(version, records);
      program.initialize(state);
      for (const field of fields) {
        assertEqual(state.calculated.units[0][field], expected[field],
          `${version}/${unit.name}: modern initialize carries ${field} to Units`);
      }
    }
  }

  for (const version of versions) {
    for (const shape of [
      { baseRace: 'High Men', baseFantastic: false },
      { baseRace: 'Dwarf', baseFantastic: true },
    ]) {
      const identity = ctx.createCustomUnitIdentity(version, shape);
      const input = baseUnitInput({ version, identity, markedAbilities: { holyWeapon: true } });
      input.version = version;
      const program = ctx.buildUnitCastProgram(version);
      const records = program.prepare(input);
      const state = ctx.createCastState(version, records);
      const expected = {
        race: identity.baseRace, fantastic: identity.baseFantastic,
        unittype: identity.templateId, herotype: identity.heroTypeId, ishero: identity.isHero,
      };
      for (const field of fields) {
        assertEqual(records.persistent.units[0][field], expected[field],
          `${version}/custom: persistent BaseUnits identity carries ${field}`);
      }
      program.initialize(state);
      for (const field of fields) {
        assertEqual(state.calculated.units[0][field], expected[field],
          `${version}/custom: modern initialize carries ${field} to Units`);
      }
    }
  }

  const version = 'com2_1.05.11';
  const missingProgram = ctx.buildUnitCastProgram(version);
  const missing = missingProgram.prepare(baseUnitInput({ version,
    identity: ctx.createCustomUnitIdentity(version, { baseRace: 'High Men' }),
    markedAbilities: { holyWeapon: true } }));
  delete missing.persistent.units[0].herotype;
  let message = '';
  try {
    const state = ctx.createCastState(version, missing);
    missingProgram.initialize(state);
  } catch (error) {
    message = error.message;
  }
  assert(message.includes('persistent modern identity record.herotype'),
    'modern preparation fails loudly when a required identity field is absent');
}

// B01.D: DOS cast preparation carries the stated roster/custom identity through both native record
// sides. This is a structural boundary check; the DOS load projection owns the copy and the later
// sequence owns numeric/stat writes.
function runDosCastIdentityRecordChecks(ctx) {
  const versions = ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08'];
  const rosterFor = version => version === 'com_6.08'
    ? evalInContext(ctx, 'COM_UNITS_DATA') : evalInContext(ctx, 'MOM_UNITS_DATA');
  for (const version of versions) {
    const roster = Object.values(rosterFor(version));
    for (const unit of roster.filter(candidate => !candidate.isHero)) {
      const identity = ctx.createRosterUnitIdentity(version, unit);
      const input = baseUnitInput({ version, identity, markedAbilities: { holyWeapon: true } });
      input.version = version;
      const program = ctx.buildUnitCastProgram(version);
      const records = program.prepare(input);
      const expected = {
        race: unit.baseRace, fantastic: !!unit.baseFantastic,
        unittype: unit.templateId, herotype: unit.heroTypeId, ishero: false,
      };
      for (const field of ['race', 'fantastic', 'unittype', 'herotype', 'ishero']) {
        assertEqual(records.persistent[field], expected[field],
          `${version}/${unit.name}: persistent ${field} carries the roster record`);
      }
      const state = ctx.createCastState(version, records);
      program.initialize(state);
      for (const field of ['race', 'fantastic', 'unittype', 'herotype', 'ishero']) {
        assertEqual(state.calculated[field], expected[field],
          `${version}/${unit.name}: DOS load copies ${field} to the calculated record`);
      }
    }
  }

  for (const version of versions) {
    const identity = ctx.createCustomUnitIdentity(version, {
      baseRace: 'Generic', baseFantastic: true, isHero: false,
    });
    const input = baseUnitInput({ version, identity, markedAbilities: { holyWeapon: true } });
    input.version = version;
    const program = ctx.buildUnitCastProgram(version);
    const records = program.prepare(input);
    const state = ctx.createCastState(version, records);
    const expected = {
      race: identity.baseRace, fantastic: identity.baseFantastic, unittype: identity.templateId,
      herotype: identity.heroTypeId, ishero: identity.isHero,
    };
    for (const field of ['race', 'fantastic', 'unittype', 'herotype', 'ishero']) {
      assertEqual(records.persistent[field], expected[field],
        `${version}/custom: persistent ${field} carries the custom record`);
    }
    program.initialize(state);
    for (const field of ['race', 'fantastic', 'unittype', 'herotype', 'ishero']) {
      assertEqual(state.calculated[field], expected[field],
        `${version}/custom: DOS load copies ${field} to the calculated record`);
    }
  }
}

// B02.M: modern cast preparation carries base statistics, maximum figures and damage caches
// through BaseUnits[] and the recalculation copy into Units[]. A second recalculation must reset
// calculated mutations from the persistent record rather than accumulating stale combat state.
function runModernCastBaseRecordChecks(ctx) {
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const input = baseUnitInput({ version, figs: 3, dmg: 7, atk: 11, def: 12, res: 13, hp: 14,
      markedAbilities: { holyWeapon: true } });
    input.version = version;
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(input));
    program.initialize(state);
    const persistent = state.persistent.units[0];
    const calculated = state.calculated.units[0];
    const published = program.publish(state);
    assertEqual(published.figs, 3,
      `${version}: cast publication reads native modern figures`);
    assertEqual(published.noHealing, false,
      `${version}: modern base-record initialization keeps no-healing false`);
    for (const [recordName, record] of [['persistent', persistent], ['calculated', calculated]]) {
      for (const field of ['atk', 'def', 'res', 'hp']) {
        assertEqual(record[field], input[field],
          `${version}: ${recordName} modern record carries ${field}`);
      }
      assertEqual(record.figures, 3,
        `${version}: ${recordName} modern record carries native figures`);
      assertEqual(record.Totaldamage, 7,
        `${version}: ${recordName} modern record carries Totaldamage`);
      assertEqual(record.Irrecoverabledamage, 0,
        `${version}: ${recordName} modern record initializes Irrecoverabledamage`);
      assertEqual(record.Undeaddamage, 0,
        `${version}: ${recordName} modern record initializes Undeaddamage`);
      assertEqual(record.Overdamage, 0,
        `${version}: ${recordName} modern record initializes Overdamage`);
      assertEqual(record.bonushp, 0,
        `${version}: ${recordName} modern record initializes bonushp`);
    }

    calculated.atk = 99;
    calculated.Totaldamage = 99;
    ctx.runModernRecalculation(state, program.routines,
      { com: true, tap: -1, tax: -1, tay: -1 });
    assertEqual(calculated.atk, input.atk,
      `${version}: modern recalculation resets calculated attack from BaseUnits`);
    assertEqual(calculated.Totaldamage, 7,
      `${version}: modern recalculation resets calculated damage from BaseUnits`);

    persistent.Totaldamage = 13;
    ctx.runModernRecalculation(state, program.routines,
      { com: true, tap: -1, tax: -1, tay: -1 });
    assertEqual(calculated.Totaldamage, 13,
      `${version}: modern recalculation retains persistent damage state`);

    const missingProgram = ctx.buildUnitCastProgram(version);
    const missingRecords = missingProgram.prepare(input);
    delete missingRecords.persistent.units[0].figures;
    let missingMessage = '';
    try {
      missingProgram.initialize(ctx.createCastState(version, missingRecords));
    } catch (error) {
      missingMessage = error.message;
    }
    assert(missingMessage.includes('persistent modern base record.figures'),
      `${version}: missing native figure field fails before modern preparation`);

    const wide = { ...input, atk: 128 };
    assert(ctx.unitCastDomain(wide).reasons.some(reason => reason.includes('native numeric domain:atk')),
      `${version}: signed-byte overflow remains an explicit refused native domain`);
    const exhausted = { ...input, dmg: 42 };
    assert(ctx.unitCastDomain(exhausted).reasons.includes('dead or exhausted unit'),
      `${version}: exhausted units remain an explicit refused native domain`);
  }
}

// B04.M: modern UnitT carries the independent attack fields, per-channel hit modifiers and
// To-Defend threshold. The native record must survive the BaseUnits[]/Units[] copy, while an
// absent channel remains distinct from a present zero-strength typed Ranged field.
function runModernCastAttackRecordChecks(ctx) {
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const input = baseUnitInput({ version, modernAttacks: {
      ranged: { strength: 5, type: 'missile' },
      thrown: { strength: 4, type: 'thrown' },
      fireBreath: { strength: 3, type: 'fire' },
      lightningBreath: { strength: 2, type: 'lightning' },
    }, hitChance: 7, hitMelee: 8, hitRanged: 9, hitThrown: 10, hitBreath: 11,
    toBlkMod: 12 });
    input.version = version;
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(input));
    program.initialize(state);
    const persistent = state.persistent.units[0];
    const calculated = state.calculated.units[0];
    const expected = {
      ranged: 5, rangedtype: 'missile', thrown: 4, firebreath: 3, lightningbreath: 2,
      hitchance: 7, hitchancemelee: 8, hitchanceranged: 9, hitchancethrown: 10,
      hitchancebreath: 11, defendchance: 42,
    };
    for (const [field, value] of Object.entries(expected)) {
      assertEqual(persistent[field], value,
        `${version}: persistent modern attack record carries ${field}`);
      assertEqual(calculated[field], value,
        `${version}: calculated modern attack record carries ${field}`);
    }
    const published = program.publish(state);
    assertEqual(published.modernAttacks.ranged.strength, 5,
      `${version}: publication reads the native Ranged channel`);
    assertEqual(published.modernAttacks.thrown.strength, 4,
      `${version}: publication reads the native Thrown channel`);
    assertEqual(published.modernAttacks.fireBreath.strength, 3,
      `${version}: publication reads the native Fire Breath channel`);
    assertEqual(published.modernAttacks.lightningBreath.strength, 2,
      `${version}: publication reads the native Lightning Breath channel`);
    assertEqual(published.toBlock, 0.42,
      `${version}: publication reads the native To-Defend threshold`);
    assert(ctx.unitCastDomain(input).reasons.every(reason => !reason.startsWith('input:')),
      `${version}: modern attack and threshold inputs are admitted native fields`);

    const absent = baseUnitInput({ version, modernAttacks: {}, toBlkMod: 0 });
    absent.version = version;
    const absentRecords = program.prepare(absent);
    const absentState = ctx.createCastState(version, absentRecords);
    program.initialize(absentState);
    assertEqual(absentState.persistent.units[0].ranged, 0,
      `${version}: absent Ranged channel seeds native zero strength`);
    assertEqual(absentState.persistent.units[0].rangedtype, 'none',
      `${version}: absent Ranged channel seeds native none type`);
    assertEqual(Object.keys(program.publish(absentState).modernAttacks).length, 0,
      `${version}: absent channels remain absent in publication`);

    const typedZero = baseUnitInput({ version,
      modernAttacks: { ranged: { strength: 0, type: 'missile' } }, toBlkMod: 0 });
    typedZero.version = version;
    const typedZeroState = ctx.createCastState(version, program.prepare(typedZero));
    program.initialize(typedZeroState);
    assertEqual(typedZeroState.persistent.units[0].ranged, 0,
      `${version}: typed zero Ranged channel keeps zero native strength`);
    assertEqual(typedZeroState.persistent.units[0].rangedtype, 'missile',
      `${version}: typed zero Ranged channel keeps native type`);
    assertEqual(Object.keys(program.publish(typedZeroState).modernAttacks).length, 0,
      `${version}: typed zero channel is not invented as a positive attack`);

    const missing = program.prepare(input);
    delete missing.persistent.units[0].hitchanceranged;
    let message = '';
    try {
      program.initialize(ctx.createCastState(version, missing));
    } catch (error) {
      message = error.message;
    }
    assert(message.includes('persistent modern attack record.hitchanceranged'),
      `${version}: missing native modern hit field fails before recalculation`);
  }
}

// N01.a.M: modern UnitT carries Death Gaze, Stoning Gaze and Doom Gaze as independent native
// fields. The native values survive the persistent/calculated copy and are the publication source.
function runModernCastGazeRecordChecks(ctx) {
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const input = baseUnitInput({ version,
      innateAbilities: { stoningGaze: 3, deathGaze: 4, doomGaze: 5 } });
    input.version = version;
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(input));
    program.initialize(state);
    const expected = { stoninggaze: 3, deathgaze: 4, doomgaze: 5 };
    for (const [field, value] of Object.entries(expected)) {
      assertEqual(state.persistent.units[0][field], value,
        `${version}: persistent modern gaze record carries ${field}`);
      assertEqual(state.calculated.units[0][field], value,
        `${version}: calculated modern gaze record carries ${field}`);
    }
    const published = program.publish(state);
    assertEqual(published.abilities.stoningGaze, 3,
      `${version}: publication reads native Stoning Gaze`);
    assertEqual(published.abilities.deathGaze, 4,
      `${version}: publication reads native Death Gaze`);
    assertEqual(published.abilities.doomGaze, 5,
      `${version}: publication reads native Doom Gaze`);
    assert(ctx.unitCastDomain(input).reasons.every(reason => !reason.startsWith('innateAbilities:')),
      `${version}: modern gaze inputs are admitted native fields`);
    // Qualification refuses on two independent halves, and this suite asserted only the reason
    // list. `castInputCells` raises a cell per stated control and `qualifyCastProgram` marks any
    // cell with no `program.coverage` entry unresolved, which drops the run to the flat path
    // whatever the reasons say. That is how `doomGaze` stayed refused for as long as its reason
    // clause existed: the clause exempted it and the coverage half closed the door behind it, so
    // the exemption never once took effect. Asserting the selected mode is what sees both halves.
    // The card has to be one that otherwise qualifies, or every cell is refused for the other
    // reason and the assertion says nothing: a stated race, the modern record's own attack shape,
    // and a migrated cast to select at all.
    for (const key of ['stoningGaze', 'deathGaze', 'doomGaze']) {
      const solo = baseUnitInput({ version, race: 'Barbarian', atk: 0, hp: 10, figs: 2,
        modernAttacks: {}, markedAbilities: { haste: true },
        innateAbilities: { [key]: key === 'doomGaze' ? 4 : -3 } });
      solo.version = version;
      const selected = ctx.selectUnitCastExecution(solo);
      const unresolved = selected.qualification().cells.filter(cell => cell.status === 'unresolved');
      assertEqual(unresolved.map(cell => cell.key).join(','), '',
        `${version}: a stated ${key} leaves no unresolved qualification cell`);
      assertEqual(selected.mode, 'cast',
        `${version}: a card stating ${key} reaches modern cast execution`);
    }

    const missing = program.prepare(input);
    delete missing.persistent.units[0].doomgaze;
    let message = '';
    try {
      program.initialize(ctx.createCastState(version, missing));
    } catch (error) {
      message = error.message;
    }
    assert(message.includes('persistent modern gaze record.doomgaze'),
      `${version}: missing native modern gaze field fails before recalculation`);

    // F310. The two cases the suite could not reach while the seeding clamped at zero, and the
    // ones the ordinary card is: a **negative** save modifier, and **absence**. `100 = absent`
    // for both kill-gaze fields (`Combat.AttackAndWallHelpers.pas`), and the value is the `save`
    // argument `ResistanceRoll` adds to the target's resistance, so a negative is the usual shape
    // and 0 is a stated gaze at no modifier rather than no gaze. Doom Gaze keeps `0 = absent`
    // and is asserted beside them so the difference between the two encodings stays stated.
    const ordinary = baseUnitInput({ version,
      innateAbilities: { stoningGaze: -3, deathGaze: -1, doomGaze: 0 } });
    ordinary.version = version;
    const ordinaryState = ctx.createCastState(version, program.prepare(ordinary));
    program.initialize(ordinaryState);
    assertEqual(ordinaryState.calculated.units[0].stoninggaze, -3,
      `${version}: an ordinary negative Stoning Gaze reaches the native field intact`);
    assertEqual(ordinaryState.calculated.units[0].deathgaze, -1,
      `${version}: an ordinary negative Death Gaze reaches the native field intact`);
    assertEqual(ordinaryState.calculated.units[0].doomgaze, 0,
      `${version}: Doom Gaze keeps its own 0-is-absent encoding`);
    const ordinaryPublished = program.publish(ordinaryState);
    assertEqual(ordinaryPublished.abilities.stoningGaze, -3,
      `${version}: the negative modifier is published back, not deleted`);
    assertEqual(ordinaryPublished.abilities.deathGaze, -1,
      `${version}: the negative Death Gaze modifier is published back`);
    assert(ctx.unitCastDomain(ordinary).reasons.every(reason => !reason.startsWith('innateAbilities:')),
      `${version}: an ordinary kill-gaze card is admitted, not refused at qualification`);

    const absent = baseUnitInput({ version, innateAbilities: {} });
    absent.version = version;
    const absentState = ctx.createCastState(version, program.prepare(absent));
    program.initialize(absentState);
    assertEqual(absentState.calculated.units[0].stoninggaze, 100,
      `${version}: an unstated Stoning Gaze is the engine's 100 sentinel, not 0`);
    assertEqual(absentState.calculated.units[0].deathgaze, 100,
      `${version}: an unstated Death Gaze is the engine's 100 sentinel, not 0`);
    assertEqual(absentState.calculated.units[0].doomgaze, 0,
      `${version}: an unstated Doom Gaze is 0, which is its own absence`);
    const absentPublished = program.publish(absentState);
    assertEqual(absentPublished.abilities.stoningGaze, undefined,
      `${version}: the sentinel publishes no Stoning Gaze at all`);
    assertEqual(absentPublished.abilities.deathGaze, undefined,
      `${version}: the sentinel publishes no Death Gaze at all`);
  }
}

// N01.b.M: modern UnitT carries the six modern touch/rider values in AttackFlagsT's native
// global record, with empty melee/ranged records preserved as independent storage.
function runModernCastRiderRecordChecks(ctx) {
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const input = baseUnitInput({ version, innateAbilities: {
      stoningTouch: -1, deathTouch: -3, lifeSteal: -2, poison: 4, destruction: 0, exorcise: -3,
    } });
    input.version = version;
    const program = ctx.buildUnitCastProgram(version);
    const records = program.prepare(input);
    const state = ctx.createCastState(version, records);
    program.initialize(state);
    const expected = {
      lifesteal: true, poison: true, destruction: true, stoningtouch: true,
      deathtouch: true, exorcise: true,
      lifestealvalue: -2, poisonvalue: 4, destructionvalue: 0,
      stoningtouchvalue: -1, deathtouchvalue: -3, exorcisevalue: -3,
    };
    for (const field of ['attackflags', 'meleeflags', 'rangedflags']) {
      const record = state.persistent.units[0][field];
      assert(record && typeof record === 'object',
        `${version}: persistent modern rider record carries ${field}`);
      if (field === 'attackflags') {
        for (const [key, value] of Object.entries(expected)) {
          assertEqual(record[key], value,
            `${version}: persistent modern AttackFlagsT carries ${key}`);
        }
      }
      assertDeepEqual(state.calculated.units[0][field], record,
        `${version}: calculated modern rider record copies ${field}`);
    }
    const published = program.publish(state);
    for (const [key, value] of Object.entries({
      stoningTouch: -1, deathTouch: -3, lifeSteal: -2, poison: 4, destruction: 0, exorcise: -3,
    })) {
      assertEqual(published.abilities[key], value,
        `${version}: publication reads native modern ${key}`);
    }
    assert(ctx.unitCastDomain(input).reasons.every(reason => !reason.startsWith('innateAbilities:')),
      `${version}: modern rider inputs are admitted native fields`);

    const missing = program.prepare(input);
    delete missing.persistent.units[0].attackflags;
    let message = '';
    try {
      program.initialize(ctx.createCastState(version, missing));
    } catch (error) {
      message = error.message;
    }
    assert(message.includes('persistent modern rider record.attackflags'),
      `${version}: missing native modern rider field fails before recalculation`);
  }
}

// B02.D: DOS preparation carries base statistics and native figure/damage storage through the
// persistent record, then the load sequence imports regular damage into the calculated record.
function runDosCastBaseRecordChecks(ctx) {
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const input = baseUnitInput({ version, figs: 3, dmg: 7, atk: 11, def: 12, res: 13, hp: 14,
      markedAbilities: { holyWeapon: true } });
    input.version = version;
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(input));
    program.initialize(state);
    for (const field of ['atk', 'def', 'res', 'hp']) {
      assertEqual(state.persistent[field], input[field],
        `${version}: persistent ${field} carries the DOS base statistic`);
      assertEqual(state.calculated[field], input[field],
        `${version}: calculated ${field} carries the DOS base statistic`);
    }
    assertEqual(state.persistent.Max_Figures, 3,
      `${version}: persistent Max_Figures carries the DOS figure count`);
    assertEqual(state.persistent.Damage, 7,
      `${version}: persistent Damage carries regular damage`);
    assertEqual(state.calculated.damage[0], 7,
      `${version}: DOS load imports regular damage after construction`);

    const gazeInput = baseUnitInput({ version, rtbType: 'gaze_stoning', rtb: 5,
      markedAbilities: { holyWeapon: true } });
    gazeInput.version = version;
    const gazeRecords = program.prepare(gazeInput);
    const gazeState = ctx.createCastState(version, gazeRecords);
    program.initialize(gazeState);
    assertEqual(gazeState.persistent.gaze, 5,
      `${version}: persistent gaze carries the native shared attack value`);
    assertEqual(gazeState.calculated.gaze, 5,
      `${version}: calculated gaze carries the native shared attack value`);

    const doomInput = baseUnitInput({ version, rtbType: 'gaze_multiple', rtb: 6,
      markedAbilities: { holyWeapon: true } });
    doomInput.version = version;
    const doomRecords = program.prepare(doomInput);
    const doomState = ctx.createCastState(version, doomRecords);
    program.initialize(doomState);
    assertEqual(doomState.persistent.doomGaze, 6,
      `${version}: persistent Doom Gaze carries the native shared attack value`);
    assertEqual(doomState.calculated.doomGaze, 6,
      `${version}: calculated Doom Gaze carries the native shared attack value`);

    const missingRecords = program.prepare(input);
    delete missingRecords.persistent.doomGaze;
    let missingMessage = '';
    try {
      ctx.initializeDosCastState(ctx.createCastState(version, missingRecords), {});
    } catch (error) {
      missingMessage = error.message;
    }
    assert(missingMessage.includes('persistent DOS base record.doomGaze'),
      `${version}: missing DOS base record field fails loudly before load`);
  }
}

// B03.D: DOS keeps one shared attack magnitude/type record and one template To-Hit byte. The
// constructor reset consumes the byte before the shared attack is used.
function runDosCastSharedAttackRecordChecks(ctx) {
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const input = baseUnitInput({ version, rtb: 9, rtbType: 'missile', toHitMod: 10,
      toHitRtbMod: 10, markedAbilities: { holyWeapon: true } });
    input.version = version;
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(input));
    program.initialize(state);
    assertEqual(state.persistent.rtb, 9,
      `${version}: persistent DOS shared attack carries its magnitude`);
    assertEqual(state.persistent.rangedType, 'missile',
      `${version}: persistent DOS shared attack carries its ranged type`);
    assertEqual(state.persistent.thrownType, 'none',
      `${version}: persistent DOS shared attack carries its empty thrown type`);
    assertEqual(state.calculated.rtb, 9,
      `${version}: constructor carries the DOS shared attack magnitude`);
    assertEqual(state.calculated.rangedType, 'missile',
      `${version}: constructor carries the DOS ranged type`);
    assertEqual(state.calculated.thrownType, 'none',
      `${version}: constructor carries the DOS thrown type`);
    assertEqual(state.calculated.toHit, 40,
      `${version}: constructor consumes the one DOS template To-Hit byte`);

    const missingShared = program.prepare(input);
    delete missingShared.persistent.thrownType;
    let sharedMessage = '';
    try {
      ctx.initializeDosCastState(ctx.createCastState(version, missingShared), {});
    } catch (error) {
      sharedMessage = error.message;
    }
    assert(sharedMessage.includes('persistent DOS shared attack record.thrownType'),
      `${version}: missing DOS shared attack field fails loudly before load`);

    const missingHit = program.prepare(input);
    delete missingHit.template.toHit;
    let hitMessage = '';
    try {
      ctx.initializeDosCastState(ctx.createCastState(version, missingHit), {});
    } catch (error) {
      hitMessage = error.message;
    }
    assert(hitMessage.includes('template DOS To-Hit byte.toHit'),
      `${version}: missing DOS template To-Hit fails loudly before load`);
  }
}

// B04.D: DOS has one To-Block threshold. The source record carries its modifier and the
// constructor reset establishes the calculated combat starting threshold.
function runDosCastBlockRecordChecks(ctx) {
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const input = baseUnitInput({ version, toBlkMod: 10,
      markedAbilities: { holyWeapon: true } });
    input.version = version;
    const program = ctx.buildUnitCastProgram(version);
    const state = ctx.createCastState(version, program.prepare(input));
    program.initialize(state);
    assertEqual(state.persistent.toBlk, 40,
      `${version}: persistent DOS block record carries its threshold modifier`);
    assertEqual(state.calculated.toBlk, 30,
      `${version}: DOS constructor establishes the calculated block threshold`);

    const missing = program.prepare(input);
    delete missing.persistent.toBlk;
    let message = '';
    try {
      ctx.initializeDosCastState(ctx.createCastState(version, missing), {});
    } catch (error) {
      message = error.message;
    }
    assert(message.includes('persistent DOS block record.toBlk'),
      `${version}: missing DOS block field fails loudly before load`);
  }
}

// N01.a.D: DOS gaze selectors and their shared record fields qualify together. The selector
// output remains derived from the native ranged-type byte; it is not treated as a second attack.
function runDosCastGazeRecordChecks(ctx) {
  const cases = [
    { key: 'stoningGaze', type: 'gaze_stoning', rtb: 5, published: -5,
      expected: { gaze: 5, doomGaze: 0 } },
    { key: 'deathGaze', type: 'gaze_death', rtb: 6, published: -6,
      expected: { gaze: 6, doomGaze: 0 } },
    { key: 'doomGaze', type: 'gaze_multiple', rtb: 7, published: 7,
      abilities: { stoningGaze: -7, deathGaze: -7, doomGaze: 7 },
      expected: { gaze: 0, doomGaze: 7 } },
  ];
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    for (const test of cases) {
      const identity = version === 'com_6.08'
        ? ctx.createUnitIdentity({ version, templateId: 1, baseRace: 'Generic',
          baseFantastic: false, isHero: false })
        : ctx.createCustomUnitIdentity(version, {
          baseRace: 'Generic', baseFantastic: false, isHero: false,
        });
      const input = baseUnitInput({ version, identity, rtb: test.rtb, rtbType: test.type,
        innateAbilities: test.abilities || { [test.key]: -test.rtb }, markedAbilities: { holyWeapon: true } });
      input.version = version;
      const selection = ctx.selectUnitCastExecution(input);
      const qualification = selection.qualification();
      assertEqual(qualification.mode, 'cast',
        `${version}/${test.key}: DOS gaze selector enters the qualified cast path`);
      const result = ctx.executeQualifiedUnitCasts(input, selection);
      assertEqual(result.castExecution.mode, 'cast',
        `${version}/${test.key}: DOS gaze selector executes through the native path`);
      assertEqual(result.effectiveGazeRanged, test.expected.gaze,
        `${version}/${test.key}: DOS gaze selector preserves the shared gaze field`);
      assertEqual(result.effectiveDoomGaze, test.expected.doomGaze,
        `${version}/${test.key}: DOS gaze selector preserves the Doom Gaze field`);
      assertEqual(result.abilities[test.key] == null ? null : result.abilities[test.key], test.published,
        `${version}/${test.key}: DOS gaze selector is published from the native source`);
      if (test.key === 'doomGaze') {
        assertEqual(result.abilities.stoningGaze, -test.rtb,
          `${version}/doomGaze: multi-gaze publishes the stoning selector`);
        assertEqual(result.abilities.deathGaze, -test.rtb,
          `${version}/doomGaze: multi-gaze publishes the death selector`);
      }
    }

    const mismatch = baseUnitInput({ version,
      identity: version === 'com_6.08'
        ? ctx.createUnitIdentity({ version, templateId: 1, baseRace: 'Generic', isHero: false })
        : ctx.createCustomUnitIdentity(version, { baseRace: 'Generic', isHero: false }),
      rtb: 5, rtbType: 'missile', innateAbilities: { stoningGaze: -5 },
      markedAbilities: { holyWeapon: true } });
    mismatch.version = version;
    const mismatchSelection = ctx.selectUnitCastExecution(mismatch);
    const mismatchQualification = mismatchSelection.qualification();
    assertEqual(mismatchQualification.mode, 'flat',
      `${version}: mismatched DOS gaze selector stays outside cast admission`);
    assert(mismatchQualification.cells.some(cell => cell.key === 'initialization'
      && cell.status === 'unresolved'),
    `${version}: mismatched DOS gaze selector reports its domain refusal`);
  }
}

// N01.b.D: DOS touch/rider ability values are carried by the native attack-attribute word and
// shared magnitude, with poison's load-derived repeat count kept on its own native field.
function runDosCastRiderRecordChecks(ctx) {
  for (const version of ['mom_1.31', 'mom_cp_1.60.00', 'com_6.08']) {
    const input = baseUnitInput({ version, innateAbilities: {
      stoningTouch: -3, deathTouch: -3, lifeSteal: -3, poison: 3,
      destruction: -1, dispelEvil: true,
    } });
    input.version = version;
    const program = ctx.buildUnitCastProgram(version);
    const records = program.prepare(input);
    const state = ctx.createCastState(version, records);
    program.initialize(state);
    const expectedFlags = 0x0004 | 0x0008 | 0x0020 | 0x0080 | 0x0200 | 0x0800;
    assertEqual(state.persistent.attack_attributes, expectedFlags,
      `${version}: persistent DOS rider record carries native attack flags`);
    assertEqual(state.persistent.Spec_Att_Attrib, 3,
      `${version}: persistent DOS rider record carries the shared magnitude`);
    assertEqual(state.persistent.Poison_Strength, 0,
      `${version}: persistent DOS rider record starts poison strength at zero`);
    assertEqual(state.calculated.attack_attributes, expectedFlags,
      `${version}: calculated DOS rider record carries native attack flags`);
    assertEqual(state.calculated.Spec_Att_Attrib, 3,
      `${version}: calculated DOS rider record carries the shared magnitude`);
    assertEqual(state.calculated.Poison_Strength, 3,
      `${version}: DOS load derives poison strength from the native fields`);
    const published = program.publish(state);
    assertEqual(published.dosRiderRecord.attack_attributes, expectedFlags,
      `${version}: publication exposes the native DOS rider flags`);
    assertEqual(published.dosRiderRecord.Spec_Att_Attrib, 3,
      `${version}: publication exposes the native DOS shared magnitude`);
    assertEqual(published.abilities.stoningTouch, -3,
      `${version}: publication reads native Stoning Touch`);
    assertEqual(published.abilities.deathTouch, -3,
      `${version}: publication reads native Death Touch`);
    assertEqual(published.abilities.lifeSteal, -3,
      `${version}: publication reads native Life Steal`);
    assertEqual(published.abilities.poison, 3,
      `${version}: publication reads native Poison strength`);
    assertEqual(published.abilities.dispelEvil, true,
      `${version}: publication reads native Dispel Evil`);
    assert(ctx.unitCastDomain(input).reasons.every(reason => !reason.startsWith('innateAbilities:')),
      `${version}: DOS rider inputs are admitted native fields`);

    const missing = program.prepare(input);
    delete missing.persistent.attack_attributes;
    let message = '';
    try {
      program.initialize(ctx.createCastState(version, missing));
    } catch (error) {
      message = error.message;
    }
    assert(message.includes('persistent DOS rider record.attack_attributes'),
      `${version}: missing native DOS rider field fails before load`);
  }
}

module.exports = { runIdentityChecks };
