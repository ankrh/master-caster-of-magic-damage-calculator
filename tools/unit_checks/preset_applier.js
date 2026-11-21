'use strict';

// The pure preset applier's rules, exercised headlessly on probe fixtures.
//
// `presetToCardState` (`Calculator/card_state.js`, `data-scope="core"`) is the applier the page's
// `applyPreset` (`ui_state.js`) applies a preset through. The browser side of the comparison —
// that the controls the page renders hold the *same* card states and globals, field for field —
// is `tests/preset-equivalence-gate.spec.js`, which needs a page; what the corpus's own
// resolutions leave (both gating passes run, ranged mode standing where the fixture ticks it) is
// `tools/preset_checks.js`'s. What this family adds is the half no fixture reaches:
//
//  1. a stated Ranged attack tick stands whatever side a's record carries;
//  2. every halt the applier states is reachable, with the message it states;
//  3. the applier's rules no shipped fixture exercises.

const { assert, assertEqual } = require('./assertions');
const {
  evalInContext, loadCalculatorContext,
} = require('../calculator_sources');

// Run one expression in the preset context and report whether it threw, and with what.
function halts(context, expression) {
  try {
    evalInContext(context, expression);
    return null;
  } catch (err) {
    return String(err.message || err);
  }
}

function runPresetApplierChecks() {
  const context = loadCalculatorContext();
  evalInContext(context, `
    var __apply = (name, preset, extra) => presetToCardState(name, preset, extra || {});
  `);

  // DOS presets state the shared byte directly; retired ability-key spellings halt.
  const dosBlock = evalInContext(context, `(() => {
    const version = 'mom_1.31';
    const flags = Object.fromEntries(DOS_SPECIAL_CONSUMERS.map(key => [key, false]));
    flags.deathTouch = true;
    const block = { magnitude: 7, flags };
    const custom = __apply('dos-block', { version,
      a: { dosSpecial: block } });
    const unstated = __apply('dos-unstated', { version, a: {} });
    return {
      customMagnitude: custom.a.dosSpecial.magnitude,
      customDeathFlag: custom.a.dosSpecial.flags.deathTouch,
      customPoisonFlag: custom.a.dosSpecial.flags.poison,
      unstatedMagnitude: unstated.a.dosSpecial.magnitude,
      unstatedPoisonFlag: unstated.a.dosSpecial.flags.poison,
    };
  })()`);
  assertEqual(dosBlock.customMagnitude, 7, 'A custom preset keeps its stated DOS byte');
  assertEqual(dosBlock.customDeathFlag, true, 'A custom preset keeps its stated DOS flag');
  assertEqual(dosBlock.customPoisonFlag, false, 'A stated DOS flag overrides the ability row');
  assertEqual(dosBlock.unstatedMagnitude, 0, 'An unstated custom DOS byte is zero');
  assertEqual(dosBlock.unstatedPoisonFlag, false, 'An unstated custom DOS flag is off');
  for (const key of ['stoningTouch', 'deathTouch', 'lifeSteal', 'poison', 'holyBonus',
    'resistanceToAll', 'stoningGaze', 'deathGaze', 'doomGaze']) {
    const message = halts(context, `__apply('retired-dos-key', { version: 'mom_1.31',
      a: { abilities: { ${key}: 0 } } })`);
    assert(message && message.includes('must be stated through dosSpecial'),
      `A DOS fixture spelling ${key} as an ability key halts, even at zero: ${message}`);
  }
  assertEqual(halts(context, `__apply('modern-key', { version: 'com2_1.05.11',
    a: { abilities: { doomGaze: 2 } } })`), null,
    'Modern ability values retain their independent field');
  assert((halts(context, `__apply('dos-invalid', { version: 'mom_1.31',
    a: { dosSpecial: { magnitude: -1, flags: {} } } })`) || '').includes('unsigned byte'),
    'A stated DOS block rejects a signed magnitude');
  assert((halts(context, `__apply('dos-modern', { version: 'com2_1.05.11',
    a: { dosSpecial: { magnitude: 7, flags: {} } } })`) || '').includes('no DOS special block'),
    'A modern fixture cannot state the DOS-only block');

  // (1) The tick is the fixture's statement and the engine decides what the click makes of it:
  // side a of this MoM 1.31 probe has no ranged attack, and its tick stands.
  assertEqual(evalInContext(context, `__apply('probe', { version: 'mom_1.31', rangedCheck: true,
    rangedDist: 2 }).globals.rangedCheck`), true,
    'A tick stands on a supported click whose side a has no conventional ranged attack');

  // (2) Every other halt the applier states, each reached once.
  const reachable = [
    ['names no fixture', `presetToCardState('probe', null, {})`,
      'which is not a preset object'],
    ['names no preset name', `presetToCardState('', {}, {})`, 'which is not a name'],
    ['states no version', `presetToCardState('probe', {}, {})`,
      'which names none of'],
    ['states a foreign DOS field under a modern version',
      `__apply('probe', { version: 'com2_1.05.11', a: { rtb: 4, rtbType: 'missile' } })`,
      'carries the modern unit record'],
    ['states a foreign modern field under a DOS version',
      `__apply('probe', { version: 'mom_1.31', a: { hitChance: 30 } })`,
      'carries the DOS unit record'],
    ['names a roster unit no version carries',
      `__apply('probe', { version: 'mom_1.31', aUnitName: 'Nonesuch' })`,
      'is not in the mom_1.31 roster'],
    ['states a projectile the modern control does not offer',
      `__apply('probe', { version: 'com2_1.05.11',
        a: { modernAttacks: { ranged: { strength: 4, type: 'trebuchet' } } } })`,
      'names no type the control offers'],
    ['states a shared-slot type neither family has',
      `__apply('probe', { version: 'mom_1.31', a: { rtbType: 'trebuchet' } })`,
      'rtbType="trebuchet"'],
    ['names a side Eternal Night cannot be on',
      `__apply('probe', { version: 'mom_1.31', eternalNight: 'both' })`,
      'which is neither attacker nor defender'],
    ['states a base race that is not a string',
      `__apply('probe', { version: 'mom_1.31',
        a: { identity: { baseRace: { name: 'High Men' } } } })`,
      'which is not a string'],
    ['states a special unit this build does not define',
      `__apply('probe', { version: 'mom_1.31', a: { identity: { specialUnit: 'chimera' } } })`,
      'chimera'],
    ['states a key naming both an innate and a request control without the request\'s own key',
      `__apply('probe', { version: 'mom_1.31', a: { abilities: { fear: true } } })`,
      'offers both an innate control and a request control under fear'],
  ];
  for (const [what, expression, fragment] of reachable) {
    const message = halts(context, expression);
    assert(message !== null && message.includes(fragment),
      `A preset that ${what} halts naming it (got ${JSON.stringify(message)})`);
  }

  // (3) A branch of `applyPreset`'s globals tail no shipped fixture reaches, the `eternalNight` side
  // token, so the browser comparison spec cannot speak for it; it is exercised here instead.
  // Eternal Night's control sits on one side's panel, so the token picks a card, not a global.
  // CoM 1 is used because MoM 1.31 does not offer the control (the Darkness global states it).
  for (const [token, owner, other] of [['attacker', 'a', 'b'], ['defender', 'b', 'a']]) {
    const night = evalInContext(context,
      `__apply('probe', { version: 'com_6.08', eternalNight: ${JSON.stringify(token)} })`);
    assertEqual(night[owner].abilities.eternalNight, true,
      `eternalNight: '${token}' ticks side ${owner}`);
    assertEqual(night[other].abilities.eternalNight, false,
      `eternalNight: '${token}' leaves side ${other} alone`);
    // The projection reads the *enemy's* entry, so the globals record must agree with the card.
    assertEqual(night.globals.perSide[owner].eternalNight, true,
      `and the globals record carries it on side ${owner}`);
  }

  // A fixture naming a roster unit states none of the parts its record states
  // (`ROSTER_RECORD_PARTS`), even at the record's own value. No shipped fixture states one, so the
  // corpus cannot speak for the halt. Every part other than the ability rows is stated as a
  // top-level key, and so is each identity spelling, on a DOS and a modern version.
  const lockedParts = evalInContext(context, `(() => {
    const keys = [...ROSTER_RECORD_PARTS.filter(part => part !== 'abilities' && part !== 'identity'),
      ...PRESET_IDENTITY_KEYS];
    const results = [];
    for (const version of ['mom_1.31', 'com2_1.05.11']) {
      const unit = Object.values(VERSION_DATA[version])[0];
      const statement = rosterRecordStatement(unit, version);
      for (const key of keys) {
        const value = statement[key] === undefined ? 'x' : statement[key];
        let message = null;
        try {
          __apply('probe', { version, aUnitName: unit.name, a: { [key]: value } });
        } catch (err) {
          message = String(err.message || err);
        }
        results.push({ version, key, message });
      }
    }
    return results;
  })()`);
  assert(lockedParts.length > 0, 'The roster lock is tried on at least one record part');
  for (const { version, key, message } of lockedParts) {
    assert(message !== null && message.includes(`whose record states ${key};`),
      `A ${version} fixture stating ${key} beside a roster unit halts naming it `
      + `(got ${JSON.stringify(message)})`);
  }

  // The ability rows are the record's innate ones (`rosterRecordStatesAbility`), resolved per def:
  // a key a request control the version offers reads is the overlay's, and any other key naming
  // an innate row halts. A **shared** key is used for the overlay — one of `SHARED_ABILITY_KEYS`,
  // where an ability and an enchantment carry the same `key` and the enchantment's control is
  // `enchantment_<key>`. Where the version offers both controls, the request is stated under its
  // own `uiKey`, and the key beside it names the innate row (the key alone halts, (2)). Where it
  // offers only the enchantment, the key alone reaches the enchantment control through the def.
  // Where it offers only the innate control, the key names the innate row.
  const overlay = evalInContext(context, `(() => {
    const version = 'mom_1.31';
    const unit = Object.values(VERSION_DATA[version]).find(u => u.name === 'Hell Hounds');
    const stated = rosterRecordStatement(unit, version).abilities;
    const shared = [...SHARED_ABILITY_KEYS];
    const offeredIn = (source, key, v) => abilityUiDefs().find(def => def.source === source
      && def.key === key && !abilityVersionGated(def, v));
    const offered = (source, key) => offeredIn(source, key, version);
    const pick = innateOffered => shared.find(key => {
      const ench = offered('enchantment', key);
      return ench && controlType(ench, version) === 'bool' && !stated[key]
        && !!offered('ability', key) === innateOffered;
    });
    const both = pick(true);
    const only = pick(false);
    if (!both || !only) {
      throw new Error('preset_applier: no shared key with both controls (' + both
        + ') or with the enchantment control alone (' + only + ') to test the overlay with');
    }
    const innateOnly = Object.keys(VERSION_DATA).flatMap(v => shared
      .filter(key => offeredIn('ability', key, v) && !offeredIn('enchantment', key, v))
      .map(key => ({ version: v, key })))[0];
    const plain = abilityUiDefs().find(def => rosterRecordStatesAbility(def, version)
      && !abilityVersionGated(def, version) && !shared.includes(def.key)
      && !DOS_SPECIAL_ABILITY_KEYS.includes(def.key));
    if (!plain) throw new Error('preset_applier: no unshared innate control to test with');
    const halt = (v, name, abilities) => {
      try {
        __apply('probe', { version: v, aUnitName: name, a: { abilities } });
        return null;
      } catch (err) {
        return String(err.message || err);
      }
    };
    const ench = key => offered('enchantment', key);
    const innateUiKey = cardStateAbilityUiKey(offered('ability', both));
    const requestOnly = __apply('probe', { version, aUnitName: unit.name,
      a: { abilities: { [ench(both).uiKey]: true } } });
    const alone = __apply('probe', { version, aUnitName: unit.name,
      a: { abilities: { [only]: true } } });
    const otherUnit = innateOnly && Object.values(VERSION_DATA[innateOnly.version])[0];
    return {
      both, bothUiKey: ench(both).uiKey, only, onlyUiKey: ench(only).uiKey,
      plain: plain.key, innateOnly,
      innateHeld: requestOnly.a.abilities[innateUiKey],
      recordInnate: stated[innateUiKey],
      enchHeld: requestOnly.a.abilities[ench(both).uiKey],
      aloneHeld: alone.a.abilities[ench(only).uiKey],
      pairHalt: halt(version, unit.name, { [both]: true, [ench(both).uiKey]: true }),
      plainHalt: halt(version, unit.name, { [plain.key]: stated[cardStateAbilityUiKey(plain)] }),
      innateOnlyHalt: innateOnly ? halt(innateOnly.version, otherUnit.name,
        { [innateOnly.key]: true }) : null,
    };
  })()`);
  assert(overlay.bothUiKey !== overlay.both && overlay.onlyUiKey !== overlay.only,
    `The overlay is tested on shared keys, whose enchantment controls are separate ones `
    + `(got '${overlay.bothUiKey}' for '${overlay.both}', '${overlay.onlyUiKey}' for `
    + `'${overlay.only}')`);
  assertEqual(overlay.enchHeld, true,
    `A roster fixture stating '${overlay.bothUiKey}' lands that enchantment control`);
  assertEqual(overlay.innateHeld, overlay.recordInnate,
    `and leaves the innate '${overlay.both}' as the record states it`);
  assertEqual(overlay.aloneHeld, true,
    `A roster fixture naming '${overlay.only}' alone lands the enchantment control `
    + `'${overlay.onlyUiKey}', the one control the version offers under it`);
  for (const [what, message, key] of [
    [`'${overlay.both}' beside '${overlay.bothUiKey}'`, overlay.pairHalt, overlay.both],
    [`the innate '${overlay.plain}' at the record's own value`, overlay.plainHalt, overlay.plain],
    // A shared key whose innate control alone a version offers, where some version has one.
    ...(overlay.innateOnly ? [[`'${overlay.innateOnly.key}' on ${overlay.innateOnly.version}, `
      + 'which offers only its innate control', overlay.innateOnlyHalt, overlay.innateOnly.key]] : []),
  ]) {
    assert(message !== null && message.includes(`whose record states abilities.${key};`),
      `A roster fixture stating ${what} halts naming the innate row (got ${JSON.stringify(message)})`);
  }

  // Golem identity is separate from the card's requested enchantments.
  const golem = evalInContext(context,
    `__apply('probe', { version: 'com2_1.05.11', a: { identity: { specialUnit: 'golem' } } })`);
  assertEqual(golem.a.identity.specialUnit, 'golem', 'A modern fixture may name Golem');
  assertEqual(golem.a.abilities.resistElements, false,
    'Golem intrinsic protection does not preload a cast request');
  assertEqual(golem.b.abilities.resistElements, false,
    'while the side that did not name it keeps its own Resist Elements request');

  // A roster side's loadout is stated: `applyRosterUnit` states none, so Level starts from the
  // custom default rather than the base's, whatever the unit's identity, and the fixture's own
  // level is applied over it.
  const loadout = evalInContext(context, `(() => {
    const version = 'com2_warlord_1.5.12.9';
    const records = Object.values(VERSION_DATA[version]);
    const identity = u => createRosterUnitIdentity(version, u);
    const fantastic = records.find(u => identity(u).baseFantastic && !identity(u).isHero);
    const normal = records.find(u => !identity(u).baseFantastic && !identity(u).isHero);
    const base = () => ({
      a: Object.assign(presetDefaultCardState('a', version), { level: 'elite' }),
      b: presetDefaultCardState('b', version),
    });
    const run = (unit, a) => __apply('probe',
      { version, aUnitName: unit.name, a }, { base: base() }).a.level;
    return {
      fantastic: fantastic.name, normal: normal.name,
      fantasticLevel: run(fantastic, {}), normalLevel: run(normal, {}),
      fantasticStated: run(fantastic, { level: 'veteran' }),
    };
  })()`);
  assertEqual(loadout.fantasticLevel, 'normal',
    `A fantastic roster unit (${loadout.fantastic}) does not inherit the base's level`);
  assertEqual(loadout.normalLevel, 'normal',
    `nor does a normal one (${loadout.normal})`);
  assertEqual(loadout.fantasticStated, 'veteran',
    'and a fantastic roster unit keeps the level its fixture states');

  // The `chaosConjunction` globals field is asserted in
  // both directions, including the version gating a globals field only gets by being on the
  // required list.
  assertEqual(evalInContext(context,
    `__apply('probe', { version: 'com2_1.05.11', chaosConjunction: true })
      .globals.chaosConjunction`), true,
    'A modern fixture states Chaos Conjunction');
  assertEqual(evalInContext(context,
    `__apply('probe', { version: 'com2_1.05.11' }).globals.chaosConjunction`), false,
    'and a fixture that does not state it gets it off');
  assertEqual(evalInContext(context,
    `__apply('probe', { version: 'mom_1.31', chaosConjunction: true })
      .globals.chaosConjunction`), false,
    'while a MoM fixture has it cleared by the globals gating pass');

  // A fixture naming a version-disallowed special unit does **not** halt: it clamps to `none`, the
  // way the page's own selector leaves it. The two questions must keep their order.
  const clamped = evalInContext(context,
    `__apply('probe', { version: 'mom_1.31', a: { identity: { specialUnit: 'golem' } } })
      .a.identity.specialUnit`);
  assertEqual(clamped, 'none',
    'A fixture naming a special unit the version disallows clamps rather than halting');
  // CoM 1 custom cards offer no special unit; a custom card naming one states none
  // (`specialUnitCustomAllowed`, `card_state.js`, the retired option's migration).
  for (const key of ['golem', 'catapult', 'zombies']) {
    assertEqual(evalInContext(context,
      `__apply('probe', { version: 'com_6.08', a: { identity: { specialUnit: '${key}' } } })
        .a.identity.specialUnit`), 'none',
    `A CoM 1 custom card naming ${key} states no special unit`);
  }
}

module.exports = { run: runPresetApplierChecks };
