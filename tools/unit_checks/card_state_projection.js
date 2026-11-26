'use strict';

// The translation of card state into engine state, and the support table, exercised in the
// headless core context: `portPrepareCards`, the native preparation and the native card
// (`Calculator/dos_translate.js`, `dos_prepare.js`, `dos_card.js`, `data-scope="core"`) run on
// hand-built card states with no DOM and no page collector.

const { assert, assertEqual } = require('./assertions');
const { evalInContext } = require('../calculator_sources');

// One state serving all five versions, which is only possible because the state carries no
// version and both engine families' fields are present. The projection selects.
function handBuiltCardState(prefix) {
  return {
    prefix,
    abilities: { enchantment_holyBonus: 0, enchantment_resistanceToAll: 0, guidingBeaconAura: 0,
      divineBarrierAura: 0, soulLinkerAura: 0 },
    dosSpecial: { magnitude: 0, flags: {
      stoningTouch: false, deathTouch: false, lifeSteal: false,
      poison: false, holyBonus: false, resistanceToAll: false,
    } },
    level: 'normal', weapon: 'normal', armor: 'normal',
    figs: 6, atk: 6, rtb: 0, def: 4, res: 6, hp: 4, dmg: 0,
    toBlkMod: 0, cityPosition: 'outside', rtbType: 'none',
    modernAttacks: {
      ranged: 0, rangedType: 'none', thrown: 0, fireBreath: 0, lightningBreath: 0,
    },
    toHitMod: 0,
    hitChance: 30, hitMelee: 0, hitRanged: 0, hitThrown: 0, hitBreath: 0,
    identity: {
      templateId: null, heroTypeId: null,
      isHero: false, baseRace: 'High Men', baseFantastic: false, specialUnit: 'none',
    },
  };
}

function handBuiltGlobals(version) {
  return {
    version,
    nodeAura: 'none', wallOfFire: false, trueLight: false, darkness: false, chaosSurge: '0',
    chaosSurgeHeld: false, eternalNightHeld: false, rangedCheck: false, rangedDist: '1', warpReality: false,
    chaosConjunction: false,
    hurricaneHolders: '0', poxHost: false, blazingEyes: '0', cityWalls: 'none', wallOfDarkness: false,
    strategicDefender: 'b', heavenlyLight: false, cloudOfShadow: false,
    flyingFortress: false, eternalNightOthers: '0', badMoon: false, natureConjunction: false, spellWardNature: false, spellWardSorcery: false, spellWardChaos: false, spellWardLife: false, spellWardDeath: false,
    goodMoon: false, defenderBlur: false, rulerOfUnderworldOther: false,
    uphillBattle: false, disheartenProphecy: false, hillfort: false,
    fortification: false, baray: false, hiveNetwork: false, gospelOfEvangelism: false, pestilence: false,
    cityRace: '0', cityUnrest: '0', combatTerrain: '4', combatCorrupted: false, combatMineral: '0',
    climate: '1', seaMap: false,
    perSide: {
      a: { eternalNight: false, eyeOfHeaven: false, rulerOfUnderworld: false },
      b: { eternalNight: false, eyeOfHeaven: false, rulerOfUnderworld: false },
    },
  };
}

// The engine state the module's preparation of `state` on `side` leaves (dosNativePreparation,
// Calculator/dos_prepare.js), read in the context `context`, as `g` with its `unit_types` rows
// decoded, and the card's Damage Taken as the preparation input packs it (`damage`); or the
// reasons the card is unsupported. The translation's statements are read off the records the
// module states from that input.
function nativeTranslation(context, state, side, preparationContext) {
  const read = expression => evalInContext(context, expression);
  const prepared = read('dosNativePreparation')(state, side, preparationContext,
    { engineState: true });
  if (!prepared.state) return prepared;
  const stride = read('DOS_LAYOUTS.unit_types.stride');
  const bytes = prepared.state.unit_types_bytes;
  const decode = read('dosDecodeUnitTypeRow');
  const unit_types = Array.from({ length: bytes.length / stride - 1 },
    (_, type) => decode(bytes.subarray(type * stride, (type + 1) * stride),
      preparationContext.globals.version));
  const input = read('dosPreparationInput')(state, side, preparationContext);
  return { supported: prepared.supported, g: { ...prepared.state, unit_types },
    damage: input.source.damage };
}

// Whether `run` halts with a message matching `pattern`.
function haltsWith(run, pattern) {
  try {
    run();
  } catch (error) {
    return pattern.test(String((error && error.message) || error));
  }
  return false;
}

// A matrix reuses preparations across opponents, and no cell changes them; each request outcome
// is published once.
function runPreparedMatrixChecks(ctx) {
  const read = expression => evalInContext(ctx, expression);
  const makeStates = read(`(side) => {
    const version = 'mom_1.31';
    const roster = rosterRecordsForVersion(version);
    return ['High Men Spearmen', 'War Bears', 'Galley', 'Sprites', 'Skeletons',
      'Ghouls', 'High Men Magicians', 'Hydra', 'Wraiths'].map(name => {
      const state = applyVersionGating(applyRosterUnit(presetDefaultCardState(side, version),
        roster.find(row => row.name === name), version), version);
      state.abilities[side === 'a' ? 'prayer' : 'blackPrayer'] = true;
      return state;
    });
  }`);
  for (const changes of [{}, { heavenlyLight: true },
    { cityWalls: 'damaged', wallOfFire: true, rangedCheck: true, rangedDist: '3' }]) {
    const globals = { ...handBuiltGlobals('mom_1.31'), ...changes };
    const attackers = makeStates('a'), defenders = makeStates('b');
    attackers[0].abilities.enchantment_holyBonus = 2;
    defenders[0].abilities.enchantment_resistanceToAll = 3;
    attackers[0].abilities.wraithForm = true;
    defenders[3].abilities.bless = true;
    const context = read('dosCreatePreparationContext')(attackers[0], defenders[0], globals);
    const preparedA = attackers.map(state => read('dosPrepareUnit')(state, 'a', context));
    const preparedB = defenders.map(state => read('dosPrepareUnit')(state, 'b', context));
    const snapshot = JSON.stringify([preparedA, preparedB]);
    const card = read('dosNativeCard');
    const outcomes = read('dosPreparedRequestOutcomes');
    // A distribution's offset is a property of its array, which JSON would drop.
    const distributions = (key, value) => Array.isArray(value) && value.offset !== undefined
      ? { offset: value.offset, bins: [...value] } : value;
    const signature = result => JSON.stringify({ a: result.a, b: result.b, result: result.result,
      supported: result.supported, unsupported: result.unsupported, invalid: result.invalid },
    distributions);
    for (const a of preparedA) for (const b of preparedB) {
      const first = card({ a, b });
      assertEqual(signature(card({ a, b })), signature(first),
        'reusing prepared units preserves the stat views and the resolved click');
      if (a.supported && b.supported) {
        const requests = outcomes(a, b);
        const keys = requests.map(r => `${r.side}:${r.key}`);
        assertEqual(new Set(keys).size, keys.length, 'a matchup publishes each request once');
        assertEqual(requests.filter(r => r.key === 'prayer').length, 1,
          'a cross-side combat enchantment has one canonical outcome');
      }
    }
    // A card not prepared publishes none of its requests, and card b's preparation then
    // publishes the marked globals'.
    const unprepared = { supported: false, unsupported: ['probe'], invalid: [] };
    const onlyB = outcomes(unprepared, preparedB[0]);
    assertEqual(JSON.stringify(onlyB), JSON.stringify(preparedB[0].requests),
      'with card a unprepared, card b publishes its own and the globals\' requests');
    assertEqual(outcomes(preparedA[0], unprepared).every(r => r.side !== 'b'), true,
      'with card b unprepared, it publishes no request');
    assertEqual(outcomes(unprepared, unprepared).length, 0, 'two unprepared cards publish none');
    assertEqual(JSON.stringify([preparedA, preparedB]), snapshot,
      'all matrix cells leave both prepared axes unchanged');
  }
}

function runStandalonePreparationChecks(ctx) {
  const read = expression => evalInContext(ctx, expression);
  const prepare = read('dosPrepareUnit');
  // The engine state the module's preparation leaves, beside the records the unit keeps.
  const native = (state, side, fixed, options = {}) => read('dosNativePreparation')(state, side,
    fixed, { ...options, engineState: true });
  const context = read('dosCreatePreparationContext');
  const make = read(`(name, side) => applyVersionGating(applyRosterUnit(
    presetDefaultCardState(side, 'mom_1.31'),
    rosterRecordsForVersion('mom_1.31').find(r => r.name === name), 'mom_1.31'), 'mom_1.31')`);
  {
    const globals = handBuiltGlobals('mom_1.31');
    const a = make('War Bears', 'a');
    a.dmg = 1;
    a.abilities.bless = true;
    a.abilities.prayer = true;
    const b = make('High Men Spearmen', 'b');
    b.abilities.blackPrayer = true;
    const fixed = context(a, b, globals);
    for (const side of ['a', 'b']) {
      const own = side === 'a' ? a : b;
      const prepared = prepare(own, side, fixed, { trace: true });
      const engine = native(own, side, fixed).state;
      assert(prepared.supported, 'a standalone native preparation is supported');
      assertEqual(engine.DGROUP._combat_total_unit_count, 1,
        'standalone preparation constructs exactly one actual battle unit');
      // Card b's side is the strategic defender (CLAUDE.md, *Rulings*).
      const D = engine.DGROUP;
      assertEqual(`${D._combat_attacker_player}/${D._combat_defender_player}`, '0/1',
        "card a's player is the strategic attacker and card b's the strategic defender");
      const kept = JSON.stringify(prepared);
      read('dosPreparedStatView')(prepared);
      assertEqual(JSON.stringify(prepared), kept, 'reading a prepared unit leaves it unchanged');
      assert(!('state' in prepared) && !('g' in prepared) && !('unit_types_bytes' in prepared),
        'a prepared unit keeps no engine state beyond its own records, and not its private '
          + 'type table');
      const other = make('Galley', side === 'a' ? 'b' : 'a');
      // Each of the opposing card's combat enchantments and wizard conditions differs from the
      // card the preparation above was made beside.
      other.abilities = { ...other.abilities, prayer: side === 'a', highPrayer: true,
        metalFires: true, blur: true, blackPrayer: side === 'b', holyArms: true,
        charmOfLife: true, crusade: true, mindStorm: true };
      const changed = side === 'a' ? context(a, other, globals) : context(other, b, globals);
      assertEqual(JSON.stringify([prepare(own, side, changed, { trace: true }),
        native(own, side, changed).state]), JSON.stringify([prepared, engine]),
      'changing the opposing card\'s identity, requests, combat enchantments and wizard '
        + 'conditions preserves all preparation');
      const trace = prepared.log.filter(e => e.record === prepared.battleKey);
      assert(trace.some(e => e.stack.includes('Load_Battle_Unit')),
        'standalone preparation preserves the native loader trace');
      assert(trace.some(e => e.stack.includes('FUN_6C5C7')),
        'standalone preparation preserves the native repeated stat passes');
    }
  }
  const a = make('Galley', 'a'), b = make('War Bears', 'b');
  a.abilities.prayer = true;
  const globals = { ...handBuiltGlobals('mom_1.31'), heavenlyLight: true };
  const prepared = native(a, 'a', context(a, b, globals), { trace: true });
  assert(prepared.supported && prepared.requests.some(r => r.key === 'prayer' && r.stored),
    'Sailing in a stated city still executes preparation and combat requests');
  assertEqual(prepared.state.DGROUP.g_9284, 1,
    'Sailing never suppresses the fixed preparation city');
  assert(prepared.state.entry_stated && prepared.state.entry_battle.Combat_Effects === 0
    && prepared.requests.length > 0,
  'the participation snapshot precedes the combat requests');
  const ordinary = make('War Bears', 'a');
  ordinary.abilities.blackSleep = true;
  const sleeping = native(ordinary, 'a', context(ordinary, b, handBuiltGlobals('mom_1.31')));
  assert(sleeping.state.entry_battle.Combat_Effects !== sleeping.battle.Combat_Effects,
    'participation reads the loaded record rather than a later landed combat curse');
  for (const [side, fantastic] of [['a', false], ['b', false], ['a', true], ['b', true]]) {
    const own = read('presetDefaultCardState')(side, 'mom_1.31');
    own.identity = { ...own.identity, baseFantastic: fantastic,
      baseRace: fantastic ? 'Death' : 'High Men' };
    const fixed = context(own, own, handBuiltGlobals('mom_1.31'));
    const custom = prepare(own, side, fixed, { trace: true });
    for (const name of ['Skeletons', 'Ghouls']) {
      const other = make(name, side === 'a' ? 'b' : 'a');
      const changed = side === 'a'
        ? context(own, other, handBuiltGlobals('mom_1.31'))
        : context(other, own, handBuiltGlobals('mom_1.31'));
      assertEqual(JSON.stringify(prepare(own, side, changed, { trace: true })), JSON.stringify(custom),
        'custom identity and private type bytes remain stable beside either candidate roster row');
    }
  }
}

// CoM2's translation into the Caster module's engine state (`Calculator/caster_translate.js`,
// `caster_prepare.js`) and its support table, on roster cards: what the translation states, what
// it refuses, and the records the module's preparation leaves: `NewUnit` and its recalculation
// outside combat.
function runCasterTranslationChecks(ctx) {
  const read = expression => evalInContext(ctx, expression);
  const version = 'com2_1.05.11';
  const states = (b = {}) => read('presetToCardState')('casterTranslation',
    { version, aUnitName: 'Berserkers', bUnitName: 'Berserkers', b });
  const translate = (state, side) => read('casterTranslateCard')(state, version, side);
  const veteran = translate(states({ level: 'veteran' }).b, 'b');
  assertEqual(veteran.supported, true, 'a CoM2 roster card that is no hero is translated');
  assertEqual(veteran.source.card, 1, "card b's unit is player 1's");
  assertEqual(veteran.source.type, 45, "a roster card's unit is its template's");
  assertEqual(veteran.source.experience, read("COM2_VARS['@Vars@ExpToLevel'][2]"),
    "Veteran states level 3's least experience, @Vars@ExpToLevel[3]");
  assertEqual(veteran.source.city, false, 'a unit with no grant is stated as no city built it');
  const normal = translate(states({ armor: 'orihalcon' }).b, 'b');
  assertEqual(JSON.stringify([normal.supported, normal.source.city,
    normal.refusals.map(({ key }) => key)]), '[true,false,["armor"]]',
  'Armor Orihalcon with Weapon Normal is refused and the unit stated as no city built it');
  assert(haltsWith(() => translate(states({ level: 'champion' }).b, 'b'),
    /level "champion", which com2_1\.05\.11 does not offer/),
  'Champion, which no experience states, is a level CoM2 does not offer');
  // A card whose Weapon is a city's grant: its unit is built by the stated Philosopher's Stone city
  // off the combat square, with the ore of its Weapon and Armor in range, and has moved to the
  // combat square.
  const built = translate(states({ weapon: 'adamantium', armor: 'orihalcon' }).b, 'b');
  assertEqual(JSON.stringify([built.supported, built.source.city, built.source.city_owner,
    built.source.enchantment_count, built.source.tile_count]), '[true,true,1,1,2]',
  "Weapon Adamantium and Armor Orihalcon state the city with Philosopher's Stone and both ores");
  const grants = read('casterNativeRun')(built.source, version).state.BaseUnits[1];
  assertEqual(JSON.stringify([grants.EnchantmentFlags.slice(0, 4), grants.plane, grants.overlandx,
    grants.overlandy]), '[[1,0,1,1],1,10,10]',
  "CreateUnit.CAS grants magic weapons, Adamantium and Orihalcon, and the unit stands on the "
    + 'combat square');
  const ignored = (aUnitName, abilities = {}) => translate(read('presetToCardState')(
    'casterTranslation', { version, aUnitName, bUnitName: 'Berserkers',
      a: { weapon: 'magic', armor: 'orihalcon', abilities } }).a, 'a');
  const bears = ignored('War Bears');
  assertEqual(JSON.stringify([bears.supported, bears.source.city,
    bears.refusals.map(({ key }) => key)]), '[true,false,["weapon","armor"]]',
  "a Fantastic row's unit is created with none of the city's grants, and its Weapon and Armor "
    + 'are refused');
  // Paladins, a row no Fantastic flag marks, which a combat summon creates.
  assertEqual(JSON.stringify(['Werewolves', 'Paladins'].map((name, k) => {
    const card = ignored(name, k ? { combatSummoned: true } : {});
    return [card.supported, card.source.city, card.refusals.map(({ key, reason }) =>
      [key, reason.split(',')[0]])];
  })), JSON.stringify([[true, false, [['weapon', 'Werewolves are made from a converted unit'],
    ['armor', 'Werewolves are made from a converted unit']]],
  [true, false, [['weapon', "the summon creates the unit with none of a city's grants"],
    ['armor', "the summon creates the unit with none of a city's grants"]]]]),
  "a Werewolves card's and a Combat Summoned card's Weapon and Armor are refused");
  const prepared = read('engineRoutines')(version).prepareCards(states().a, states().b,
    states().globals);
  assert(['a', 'b'].every(side => prepared[side].supported), "CoM2's table prepares both units");
  const shown = read('engineRoutines')(version).card(prepared);
  assertEqual(JSON.stringify([shown.supported, shown.unsupported]), JSON.stringify([true, undefined]),
    'the CoM2 card of two prepared units is resolved by the module');
  // The module's preparation runs NewUnit and its recalculation, then the combat start before
  // card A's side's click: card b's unit is the defender's, placed on its first square, and three
  // CombatEndTurns have started card A's side's earlier half-turn, card B's side's and the
  // click's, card A's side's of round 2, each with its phases run.
  const prepare = source => read('casterNativeRun')(source, version).state;
  const left = prepare(veteran.source);
  const unit = left.BaseUnits[1];
  assertEqual(left.GD.Maxunits, 2, "card b's unit is unit 2");
  assertEqual(left.GD.Maxwizards, 1, "the players are the cards' sides");
  assertEqual(JSON.stringify([unit.owner, unit.unittype, unit.plane, unit.overlandx]),
    '[1,45,1,10]', 'NewUnit stores the owner, type and square');
  assertEqual(JSON.stringify([left.Vars.CombatPlane, left.Vars.Attacker, left.Vars.Defender,
    unit.incombat, unit.cox, unit.coy]), '[1,0,1,1,9,12]',
  "the combat is on the unit's square, card b's side defends, and its unit takes part on the "
    + "defender's first square");
  assertEqual(JSON.stringify([left.CD.Turn, left.CD.attackerturn, left.CD.CombatEndPhase]),
    '[2,1,0]', "the click is in card A's side's half-turn of round 2, after the end-of-turn phases");
  assertEqual(JSON.stringify([unit.attack, unit.thrown, unit.figures, unit.hitchance]),
    JSON.stringify(['attack', 'thrown', 'figures', 'hitchance'].map(field =>
      read(`COM2_UNIT_TYPES[45].fields.${field}`))), 'NewUnit copies the template');
  assertEqual(left.BaseUnits[0].attack, 0, "card a's slot holds no record in card b's state");
  // Region a: the calculated record is the persistent one, the aggregate flags merged from every
  // source, and the Pandora's Box budget refilled outside combat.
  const calc = left.Units[1];
  for (const field of ['figures', 'unittype', 'owner', 'experience']) {
    assertEqual(calc[field], unit[field], `region a copies BaseUnits.${field} into Units`);
  }
  assertEqual(left.Units[0].unittype, 0, 'a unit off the recalculated square is not copied');
  assertEqual(unit.PandoraBoxBudget, 0, "region a refills the Pandora's Box budget out of combat");
  // A Golem's calculated record gains Resist Elements (EncResistElements, 16) in its item layer.
  const golemCard = translate(read('presetToCardState')('casterTranslation',
    { version, aUnitName: 'Golem', bUnitName: 'Golem' }).a, 'a');
  assertEqual(golemCard.supported, true, 'a Golem card is translated');
  const golem = prepare(golemCard.source);
  assertEqual(golem.Units[0].ItemEnchantmentFlags[15], 1, "a Golem's calculated record gains "
    + 'Resist Elements');
  assertEqual(golem.BaseUnits[0].ItemEnchantmentFlags[15], 0, "a Golem's persistent record does "
    + 'not');
  // The wizards the cards and the globals state: a card's own global enchantments and retorts on
  // its side's player, a per-side row on its card's side's player in both preparations, the
  // holder counts on players 0 and 2 upward, an event, and a received contribution as an aura
  // entry of the card's side.
  const wizardStates = read('presetToCardState')('casterWizards', { version,
    aUnitName: 'Berserkers', bUnitName: 'Berserkers', chaosSurge: 3, eternalNightOthers: 2,
    rulerOfUnderworldOther: true, goodMoon: true,
    a: { abilities: { crusade: true, warlordRetort: true, enchantment_holyBonus: 2 } },
    b: { abilities: { eternalNight: true } } });
  const wizards = read('engineRoutines')(version).prepareCards(wizardStates.a, wizardStates.b,
    wizardStates.globals);
  const [wa, wb] = [wizards.a.state, wizards.b.state];
  assertEqual(JSON.stringify([wa.GD.Maxwizards, wa.Wizards[0].GlobalEnchantments[17],
    wa.Wizards[0].Retorts[3], wb.Wizards[0].GlobalEnchantments[17],
    wa.Wizards[1].GlobalEnchantments[0], wb.Wizards[1].GlobalEnchantments[0],
    wa.Wizards[2].GlobalEnchantments[10], wa.Wizards[3].GlobalEnchantments[10],
    wa.Wizards[3].GlobalEnchantments[0], wa.Wizards[4].GlobalEnchantments[0],
    wa.Wizards[2].GlobalEnchantments[29], wa.GD.Events_4_startturn]),
  '[3,1,1,0,1,1,1,0,1,0,1,1]', "the translation states each card's wizard, the per-side rows, the "
    + 'holders and the event the cards and the globals state');
  assertEqual(JSON.stringify([wa.Units[0].level,
    wa.Aura.slice(0, wa.Vars.AuraCount).map(entry => [entry.kind, entry.owner, entry.value])]),
  '[3,[[1,0,2]]]', 'Crusade and the Warlord retort raise the level, and the received holy bonus '
    + "enters the aura table for card a's side");
  runCasterCombatRequestChecks(read, version);
  runCasterCurseChecks(read, version);
  runCasterCustomCardChecks(read, version);
  runCasterCombatSummonChecks(read, version);
  runCasterCombatReturnChecks(read, version);
  runCasterWarlordChecks(read);
}

// The Combat Summoned card (native/caster/requests.c, `combat_summon`): the unit
// `CombatSummonUnit` creates, as Caster.exe's own run of the summon leaves it
// (tools/caster_oracle.py, the summon called on the square the port picks), on both cards; the
// Lesser Demon control's Demon Lord stores; the summoned unit's requests run as combat casts and
// an overland-only one ruled out; the placement test's refusal of a summon on water, an invalid
// matchup; and the translation's refusals.
// Warlord's preparation, which the page does not publish: a bare roster card is prepared headlessly
// by Warlord's own module build from Warlord's own templates, through `RecalculateUnits`' script
// hooks, which Warlord's `MODDING.INI` enables; the page serves the version as one that executes
// nothing. The defender's wizard holds Tactician, so that `EnterCombat.CAS`'s sneak attack does
// not read the other card's wizard in its preparation (EnterCombat_CAS,
// native/caster/scripts_warlord.c).
function runCasterWarlordChecks(read) {
  const version = 'com2_warlord_1.5.12.9';
  const states = read('presetToCardState')('casterWarlordBare',
    { version, aUnitName: 'Berserkers', bUnitName: 'Berserkers',
      b: { abilities: { tactician: true } } });
  const prepared = read('casterPrepareCards')(states.a, states.b, states.globals);
  assertEqual(JSON.stringify([prepared.a.supported, prepared.b.supported]), '[true,true]',
    'a bare Warlord roster card is prepared headlessly');
  const fields = record => [record.unittype, record.attack];
  assertEqual(JSON.stringify([fields(prepared.a.state.BaseUnits[0]),
    read('WARLORD_UNIT_TYPES[45].fields.attack'), read('COM2_UNIT_TYPES[45].fields.attack')]),
  '[[45,6],6,7]', "the Berserkers card's unit is NewUnit of Warlord's own template 45");
  assertEqual(JSON.stringify([read(`nativeEngineBuild('${version}').build`),
    read("WARLORD_VARS['@Vars@UnitRecalculateScriptEnabled']")]), '["WARLORD",1]',
  "Warlord's module is its own build, and its recalculation runs the script hooks");
  const page = read('engineRoutines')(version).prepareCards(states.a, states.b, states.globals);
  assertEqual(JSON.stringify(page.a.unsupported), `["${version} is not ported yet"]`,
    'the page serves Warlord as a version that executes nothing');
  // A Warlord custom card: its controls on `CustomN` keys and the terrain flags in its section,
  // which the loader reads into the row (`custom[]`, `forester`, `mountaineer`), and a channel To
  // hit modifier, which no section states, unsupported.
  const customStates = (a = {}) => read('presetToCardState')('casterWarlordCustom', { version,
    a: { figs: 2, atk: 3, hp: 5, identity: { baseRace: 'Goblin' }, ...a },
    b: { abilities: { tactician: true } } });
  const custom = a => customStates(a).a;
  const keyed = customStates({ abilities: { rage: true, sapiens: true, lordOfStorm: true,
    mariner: 'echoOfAbyss', customAttribute: 'clergy', forester: true, mountaineer: true } });
  const card = read('casterTranslateCard')(keyed.a, version, 'a');
  const section = card.source.units_ini;
  assertEqual(JSON.stringify([card.supported, section.Race, section.Custom.slice(0, 2),
    section.Custom[12], section.Custom[16], section.Custom[18], section.Forester,
    section.Mountainwalk]), '[true,25,[2,1],14,1,2,true,true]',
  "a Warlord custom card's section states its race and its Custom1, 2, 13, 17 and 19 and terrain "
    + 'keys');
  const row = read('casterPrepareCards')(keyed.a, keyed.b, keyed.globals).a.state.Unittable;
  assertEqual(JSON.stringify([row.unittype, row.race, row.custom.slice(0, 2), row.custom[16],
    row.forester, row.mountaineer]), JSON.stringify([read('WARLORD_UNIT_TYPES.length'), 25,
    [2, 1], 1, 1, 1]), "Warlord's LoadUnitsINI builds the custom row from those keys");
  assertEqual(JSON.stringify(read('casterTranslateCard')(custom({ hitRanged: 10 }), version, 'a')
    .unsupported), JSON.stringify(["Attacker: HitRanged 10: a custom unit's UNITS.INI section has "
    + 'no key for it, since the loader writes it 0']),
  "a Warlord custom card's channel To hit modifier, which the loader writes 0, is unsupported");
}

function runCasterCombatSummonChecks(read, version) {
  const prepare = (name, aUnitName, bUnitName, a, b) => {
    const states = read('presetToCardState')(name, { version, aUnitName, bUnitName, a, b });
    const prepared = read('engineRoutines')(version).prepareCards(states.a, states.b,
      states.globals);
    return { prepared, marks: read('casterNoEffectMarks')(states.a, states.b, states.globals,
      prepared) };
  };
  const fields = record => ['unittype', 'owner', 'race', 'Fantastic', 'combatsummoned', 'cox',
    'coy', 'incombat', 'mp', 'maxmp', 'combatmovesleft', 'AIstayBehindWalls',
    'attackflags_lifesteal', 'attackflags_lifestealvalue', 'level'].map(field => record[field]);
  const summoned = prepare('casterCombatSummon', 'Fire Elemental', 'Demon',
    { abilities: { combatSummoned: true } },
    { abilities: { combatSummoned: true, lesserDemon: true } });
  const sa = summoned.prepared.a.state, sb = summoned.prepared.b.state;
  assertEqual(JSON.stringify([fields(sa.Units[0]), fields(sb.Units[1])]),
    '[[153,0,18,1,1,13,4,1,0,0,4,0,0,-99,1],[169,1,20,1,1,2,11,1,0,0,4,0,1,-2,1]]',
  "the Fire Elemental card a's side summons and the Demon card b's side's Demon Lord summons are "
    + 'the units Caster.exe creates, the Demon a Lesser Demon');
  const lesser = prepare('casterLesserDemonAlone', 'Fire Elemental', 'Demon',
    { abilities: { combatSummoned: true } }, { abilities: { lesserDemon: true } });
  assertEqual(JSON.stringify([fields(lesser.prepared.b.state.Units[1]), lesser.marks.length]),
    JSON.stringify([fields(sb.Units[1]), 0]),
  "a Demon marked Lesser Demon alone is the Demon Lord's summon, as if Combat Summoned were "
    + 'marked');
  const warriors = prepare('casterSummonRequests', 'Berserkers', 'Phantom Warrior', {},
    { abilities: { combatSummoned: true, undead: true, haste: true, ironSkin: true,
      endurance: true } });
  const pw = warriors.prepared.b;
  assertEqual(JSON.stringify([pw.requests.map(outcome => [outcome.key, outcome.stored,
    !!outcome.ruledOut]), pw.state.BaseUnits[1].combatmovesleft, pw.state.Units[1].combatmaxmoves,
  pw.state.Units[1].defense, warriors.marks.map(mark => mark.control)]),
  '[[["undead",false,true],["haste",true,false],["ironSkin",true,false],'
    + '["endurance",false,true]],8,8,5,["undead","endurance"]]',
  "a summoned unit's Haste and Iron Skin are combat casts, as Caster.exe's leave them, and the "
    + 'Undead marker and Endurance, which cannot be cast in combat, are ruled out');
  const water = prepare('casterSummonWater', 'Earth Elemental', 'Trireme',
    { abilities: { combatSummoned: true } }, {});
  assertEqual(JSON.stringify([water.prepared.a.supported, water.prepared.a.state.summon_site,
    water.prepared.a.invalid.length]), `[false,${0x0053CAB6},1]`,
  "on water the placement test refuses the Earth Elemental's summon on every square, an invalid "
    + 'matchup');
  const refused = prepare('casterSummonRefused', 'War Bears', 'Fire Elemental',
    { abilities: { combatSummoned: true } }, { abilities: { lesserDemon: true } });
  const plain = prepare('casterSummonPlain', 'War Bears', 'Fire Elemental', {}, {});
  assertEqual(JSON.stringify([refused.prepared.a.supported, refused.prepared.a.source.summon,
    refused.marks.map(mark => [mark.side, mark.control]),
    JSON.stringify(refused.prepared.a.state.Units[0]) === JSON.stringify(
      plain.prepared.a.state.Units[0])]), '[true,0,[["a","combatSummoned"],["b","lesserDemon"]],true]',
  'Combat Summoned has no effect on a unit no combat summon creates, which prepares as an '
    + 'ordinary unit, and Lesser Demon on a unit that is not a Demon is refused (user, 2026-10-28)');
  const custom = prepare('casterSummonCustom', null, 'Fire Elemental',
    { abilities: { combatSummoned: true } }, {});
  assertEqual(JSON.stringify([custom.prepared.a.supported, custom.prepared.a.source.summon,
    custom.marks.map(mark => [mark.side, mark.control])]), '[true,0,[["a","combatSummoned"]]]',
  'Combat Summoned has no effect on a custom card (user, 2026-10-28)');
  const elite = prepare('casterSummonElite', 'Fire Elemental', 'Berserkers',
    { level: 'elite', abilities: { combatSummoned: true } }, {});
  assertEqual(JSON.stringify([elite.prepared.a.supported, fields(elite.prepared.a.state.Units[0]),
    elite.prepared.a.state.BaseUnits[0].experience, elite.marks.map(mark =>
      [mark.side, mark.control])]),
  JSON.stringify([true, fields(sa.Units[0]), sa.BaseUnits[0].experience, [['a', 'level']]]),
  "the Level has no effect on a summoned unit, which keeps CombatSummonUnit's experience "
    + '(user, 2026-10-28)');
}

// The combat stage's returns (native/caster/requests.c, `combat_return`): the card's unit killed
// and returned by `InitializeCombatSpellcasting`'s Raise Dead and Animate Dead cases, then given the
// card's Damage Taken, as Caster.exe's own kill and cases leave it (tools/caster_oracle.py's
// machine); the overland request the return cleared and that cannot be cast in combat ruled out,
// one it cleared and that can recast in combat; and `GetReviveTargets`' Magic Immunity refusal.
function runCasterCombatReturnChecks(read, version) {
  const prepare = (aUnitName, bUnitName, a, b) => {
    const states = read('presetToCardState')('casterReturns', { version, aUnitName, bUnitName,
      a, b });
    const prepared = read('engineRoutines')(version).prepareCards(states.a, states.b,
      states.globals);
    return { prepared, marks: read('casterNoEffectMarks')(states.a, states.b, states.globals,
      prepared) };
  };
  const set = flags => [...flags].flatMap((f, i) => (f ? [i + 1] : []));
  const fields = (state, i) => {
    const b = state.BaseUnits[i], c = state.Units[i];
    return [b.Totaldamage, b.dead, c.race, c.Fantastic, c.attack, c.defense, c.hitchance,
      set(b.OverlandEnchantmentFlags), set(b.CombatEnchantmentFlags), b.cox, b.coy];
  };
  const returned = prepare('Longbowmen', 'Berserkers',
    { dmg: 2, abilities: { raiseDead: true, flameBlade: true, endurance: true } },
    { dmg: 4, abilities: { animated: true } });
  assertEqual(JSON.stringify([fields(returned.prepared.a.state, 0),
    fields(returned.prepared.b.state, 1), returned.prepared.a.requests.map(outcome =>
      [outcome.key, outcome.stored, !!outcome.ruledOut]),
    returned.marks.map(mark => [mark.side, mark.control])]),
  '[[2,0,21,1,4,2,40,[],[31,62],13,4],[4,0,20,1,8,4,50,[5,50],[],2,11],'
    + '[["raiseDead",true,false],["flameBlade",true,false],["endurance",false,true]],'
    + '[["a","endurance"]]]',
  "Raise Dead returns card a's Longbowmen, healed to its Damage Taken, its Flame Blade recast in "
    + "combat and its Endurance ruled out, and Animate Dead card b's Berserkers undead");
  const refused = prepare('War Trolls', 'Sky Drake', { dmg: 30, abilities: { raiseDead: true } },
    { abilities: { animated: true } });
  assertEqual(JSON.stringify([fields(refused.prepared.a.state, 0)[0],
    refused.prepared.b.requests.map(outcome => [outcome.key, outcome.refused]),
    refused.marks.map(mark => [mark.side, mark.control])]),
  `[30,[["animated",${0x005BF3B0}]],[["b","animated"]]]`,
  "damage above what Raise Dead leaves is taken after the return, and Animate Dead returns no "
    + "Magic Immune unit of player 1");
}

// The curses (native/caster/combat_spells.c): `CombatSpellEffect`'s curse stores on the persistent
// record's combat layer and Warp Creature's stated outcomes, as Caster.exe's own run of the same
// casts leaves them (tools/caster_oracle.py), on both cards; the target screen's immunity
// refusal; and the resistance roll that no die can pass, refused as the Rulings state.
function runCasterCurseChecks(read, version) {
  const curses = { mindStorm: true, warpResist: true, warpAttack: true, warpDefense: true,
    vertigo: true, weakness: true, blackSleep: true, shatter: true, mislead: true };
  const states = read('presetToCardState')('casterCurses', { version, aUnitName: 'Berserkers',
    bUnitName: 'Golem', a: { abilities: curses },
    b: { abilities: { warpAttack: true, vertigo: true, weakness: true, blackSleep: true } } });
  const prepared = read('engineRoutines')(version).prepareCards(states.a, states.b,
    states.globals);
  const flags = record => [...record.CombatEnchantmentFlags].flatMap((f, i) => (f ? [i + 1] : []));
  const pa = prepared.a.state, pb = prepared.b.state;
  const u = pa.Units[0];
  assertEqual(JSON.stringify([[...pa.outcome].slice(0, 9), [...pa.outcome_caster].slice(0, 9),
    flags(pa.BaseUnits[0]), u.attack, u.defense, u.resistance, u.hitchance, u.defendchance]),
  JSON.stringify([Array(9).fill(1), Array(9).fill(1), [6, 7, 8, 11, 13, 14, 25, 46, 58],
    -1, -1, -1, 15, 23]),
  "every curse card b's side casts lands on card a's Berserkers, and their stat blocks apply");
  assertEqual(JSON.stringify([[...pb.outcome].slice(0, 4),
    [...pb.outcome_site].slice(0, 4), flags(pb.BaseUnits[1])]),
  JSON.stringify([[2, 2, 1, 2], [0x005CA0EC, 0x005CA0EC, 0, 0x0053E875], [13]]),
  "on card b's Golem, resistance 15, no die lands Warp Creature or Vertigo, Weakness lands, and "
    + 'Death Immunity refuses Black Sleep');
}

// The combat requests (native/caster/combat_spells.c): `CombatSpellEffect`'s group 1 and 15 store
// on the persistent record and Mystic Surge's script tail, as Caster.exe's own run of the same
// casts leaves them (tools/caster_oracle.py), on both cards; SpellInvalidConditions' test of a
// normal unit of the caster's side refusing Discipline on a Fantastic unit; and Discipline cast
// overland, whose layer differs.
function runCasterCombatRequestChecks(read, version) {
  const marked = { haste: true, mysticSurge: true, discipline: 'combat' };
  const states = read('presetToCardState')('casterCombatRequests', { version,
    aUnitName: 'Paladins', bUnitName: 'Hell Hounds', a: { level: 'elite', abilities: marked },
    b: { abilities: marked } });
  const prepared = read('engineRoutines')(version).prepareCards(states.a, states.b,
    states.globals);
  const flags = record => [15, 32, 56, 62].map(e => record.CombatEnchantmentFlags[e - 1]);
  const pa = prepared.a.state, pb = prepared.b.state;
  assertEqual(JSON.stringify([[...pa.outcome].slice(0, 3), flags(pa.BaseUnits[0]),
    pa.Units[0].combatmaxmoves, pa.Units[0].negatefirststrike, pa.Units[0].defense]),
  '[[1,1,1],[1,1,1,1],28,1,12]', "Haste, Mystic Surge and Discipline cast in combat store their "
    + "combat enchantments and Mystic Surge's No Heal on card a's elite Paladins");
  assertEqual(JSON.stringify([[...pb.outcome].slice(0, 3), pb.outcome_site[2], flags(pb.BaseUnits[1]),
    pb.Units[1].combatmaxmoves]), `[[1,1,2],${0x006594CC},[1,1,0,1],24]`,
  "card b's Hell Hounds take Haste and Mystic Surge, and SpellInvalidConditions refuses "
    + 'Discipline, a group 15 spell, for want of a normal unit of its side');
  const overland = read('presetToCardState')('casterDisciplineOverland', { version,
    aUnitName: 'Paladins', bUnitName: 'Paladins',
    a: { level: 'elite', abilities: { discipline: 'overland' } } });
  const po = read('engineRoutines')(version).prepareCards(overland.a, overland.b,
    overland.globals).a.state;
  assertEqual(JSON.stringify([po.outcome_overland[0], po.BaseUnits[0].OverlandEnchantmentFlags[55],
    po.BaseUnits[0].CombatEnchantmentFlags[55], po.Units[0].negatefirststrike]), '[1,1,0,0]',
  'Discipline cast overland stores the overland layer, whose level 4 tier is not Negate First '
    + 'Strike');
}

// A custom CoM2 card: the section the translation states, the row `@Init@LoadUnitsINI` builds
// from it and `NewUnit`'s copy of that row; the port's loader against the game's own run of it
// on every shipped `UNITS.INI` section (COM2_UNIT_TYPES); and the Werewolves card, the unit the
// Lycanthropy cast `SpellEffect` makes of High Men Spearmen, and its refusals.
function runCasterCustomCardChecks(read, version) {
  const custom = (a, b = {}) => read('presetToCardState')('casterCustom', { version, a, b });
  const translate = (state, side) => read('casterTranslateCard')(state, version, side);
  const card = translate(custom({ atk: 5, def: 3, res: 0, hp: 7, figs: 4, toBlkMod: 10,
    modernAttacks: { ranged: { strength: 3, type: 'missile' } },
    identity: { baseRace: 'Dwarf', baseFantastic: true, specialUnit: 'golem' },
    abilities: { poison: 2, flying: true, enchantment_flying: false } }).a, 'a');
  assertEqual(card.supported, true, 'a CoM2 custom card is translated');
  const section = card.source.units_ini;
  assertEqual(card.source.section, true, "a custom card's row is its own UNITS.INI section");
  assertEqual(card.source.type, 81, "a custom Golem's section is the Golem's type id's row");
  assertEqual(JSON.stringify([section.Race, section.RangedType, section.Ammo, section.Moves,
    section.ToDefend, section.Fantastic, section.Flying, section.Poison]),
  JSON.stringify([read("COM2_UNIT_TYPES[0].fields.race"), 20, 4, 1, 40, true, true, 2]),
  "the section states the card's race, ranged type, 4 ammunition, Moves 1 and its abilities");
  assertEqual(section.Thrown_stated && !section.StoningGaze_stated, true,
    "the section states every stat key and an ability's key only where the card marks it");
  assertEqual(translate(custom({}).a, 'a').source.type, read('COM2_UNIT_TYPES.length'),
    "a custom card that is no special unit is the first row the shipped UNITS.INI lacks");
  // The custom card's preparation runs the loader, NewUnit and its recalculation.
  const left = read('casterNativeRun')(card.source, version).state;
  const row = left.Unittable;
  assertEqual(JSON.stringify([row.head.instance, row.unittype, row.attack, row.resistance,
    row.maxammo, row.ammo, row.defendchance, row.combatmaxmoves, row.stoninggaze, row.expvalue,
    row.attackflags_poison, row.owner]),
  JSON.stringify([81, 81, 5, 0, 4, 4, 40, 1, 100, 1, 1, -1]),
  "LoadUnitsINI builds the row from the section's keys and its defaults");
  const fields = read('CASTER_NATIVE_RECORD_FIELDS').filter(field => field.family === 'BaseUnits');
  const unit = left.BaseUnits[0];
  assertEqual(fields.filter(field => JSON.stringify(unit[field.name])
    !== JSON.stringify(row[field.name])).map(field => field.name).join(' '),
  'overlandx overlandy cox owner incombat AIstayBehindWalls', 'NewUnit copies the stated row, '
    + 'then stores the owner and square, and the combat start the unit\'s part in it and its '
    + "attacker's square, the row's own moves, ammunition and mana restored");
  let channelHalt = '';
  try { custom({ hitMelee: 10 }); } catch (error) { channelHalt = error.message; }
  assert(/offers no control for hitMelee/.test(channelHalt),
    'CoM2 offers no channel To hit modifier, whose field the loader writes 0');
  const keyed = translate(custom({ abilities: { caster: true, transport: true, sailing: true,
    bloodSucker: true, noHealing: true } }).a, 'a').source.units_ini;
  assertEqual(JSON.stringify([keyed.Caster, keyed.Transport, keyed.Sailing, keyed.Bloodsucker,
    keyed.NoHealing]), '[20,1,true,true,true]',
  "a checkbox on an integer key states its named value, and a boolean key's checkbox Yes");
  const werewolves = read('presetToCardState')('casterWerewolves',
    { version, aUnitName: 'Werewolves', bUnitName: 'Berserkers' });
  const ww = translate(werewolves.a, 'a');
  assertEqual(JSON.stringify([ww.supported, ww.source.werewolf, ww.source.type]),
    JSON.stringify([true, true, read("casterWerewolfSource('com2_1.05.11')")]),
    "a Werewolves card on side a is the cast on the High Men Spearmen NewUnit makes");
  const wolf = read('casterNativeRun')(ww.source, version).state;
  assertEqual(JSON.stringify([wolf.BaseUnits[0].unittype, wolf.BaseUnits[0].Fantastic,
    wolf.Vars.SpellTargetUnit, wolf.Vars.SpellHadEffect, wolf.Wizards[0].CurrentCasting]),
  '[168,1,1,1,0]', "SpellEffect's Lycanthropy arm makes the unit Unittable[168]'s, flags the cast "
    + "and restores the caster's CurrentCasting");
  // The conversion is a stage of the overland requests (user, 2026-10-28): Holy Weapon is stored
  // on the High Men Spearmen before it, `WereWolfEffect`'s `RemoveNormalUniteffects` clears it,
  // and the stage after it refuses it on the Fantastic Werewolves, as Caster.exe's own run of the
  // casts in that order leaves them (tools/caster_oracle.py); the card's experience follows.
  const staged = read('presetToCardState')('casterWerewolvesStaged', { version,
    aUnitName: 'Werewolves', bUnitName: 'Berserkers',
    a: { level: 'elite', abilities: { holyWeapon: true, bless: true } } });
  const stagedRun = read('casterPrepareUnit')(staged.a, 'a',
    read('casterCreatePreparationContext')(staged.a, staged.b, staged.globals), { trace: true });
  const at = test => stagedRun.log.findIndex(test);
  const order = [at(e => e.cause === 'holyWeapon' && e.field === 'OverlandEnchantmentFlags'),
    at(e => e.cause === 'lycanthropy'), at(e => e.cause === 'card' && e.field === 'experience')];
  assertEqual(JSON.stringify([stagedRun.requests.map(o => [o.key, o.stored, o.refused || 0]),
    order.every((position, i) => position >= 0 && (!i || position > order[i - 1])),
    stagedRun.state.BaseUnits[0].experience]),
  JSON.stringify([[['holyWeapon', false, 0x0053DCCF], ['bless', true, 0]], true,
    read("casterLevelExperience('com2_1.05.11', casterSupportTable('com2_1.05.11').level.elite)")]),
  "a Werewolves card's first stage runs before its conversion, and its experience is stated "
    + 'after it');
  const wwB = translate(read('presetToCardState')('casterWerewolves',
    { version, aUnitName: 'Berserkers', bUnitName: 'Werewolves' }).b, 'b');
  assert(wwB.supported, `a Werewolves card on side b translates: ${wwB.unsupported}`);
  const wolfB = read('casterNativeRun')(wwB.source, version).state;
  assertEqual(JSON.stringify([wolfB.BaseUnits[0].dead, wolfB.BaseUnits[1].unittype,
    wolfB.Vars.SpellTargetUnit, wolfB.Vars.SpellHadEffect]), '[1,168,2,1]',
  "in card b's preparation card a's slot is dead, so Checkfordrowning's recalculation skips it "
    + "and the Lycanthropy arm makes card b's unit Unittable[168]'s");
  // The port's loader on each shipped section, which the INI object reads as Caster.exe's does:
  // a key matched without regard to case, its first occurrence, an integer read of a decimal
  // and a boolean of exactly `Yes`.
  const fs = require('fs');
  const path = require('path');
  const text = fs.readFileSync(path.join(__dirname, '..', '..', 'Unit rosters', 'CoM2 unit data',
    'UNITS.INI'), 'latin1');
  const sections = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const head = /^\[(\d+)\]$/.exec(line);
    if (head) sections.push({ index: Number(head[1]), entries: [] });
    else if (sections.length && line.includes('=') && !line.startsWith(';')) {
      const at = line.indexOf('=');
      sections[sections.length - 1].entries.push([line.slice(0, at).trim().toLowerCase(),
        line.slice(at + 1).trim()]);
    }
  }
  const keys = read('CASTER_UNITS_INI_KEYS').flatMap(({ key, kind, count }) => (count
    ? Array.from({ length: count }, (_, k) => [`${key}${k + 1}`, kind]) : [[key, kind]]));
  const templates = read('COM2_UNIT_TYPES');
  assertEqual(sections.length, templates.length, 'every shipped section is a template row');
  const mismatches = [];
  for (const { index, entries } of sections) {
    const stated = {};
    for (const [key, kind] of keys) {
      const entry = entries.find(([name]) => name === key.toLowerCase());
      if (!entry) continue;
      if (kind === 'boolean') { if (entry[1] === 'Yes') stated[key] = true; }
      else if (/^[+-]?\d+$/.test(entry[1])) stated[key] = Number(entry[1]);
    }
    let loaded = null;
    try {
      loaded = read('casterNativeRun')({ ...card.source, type: index,
        units_ini: read('casterUnitsIniSection')(stated) }, version,
      { onHalt: state => { loaded = state; } }).state;
    } catch (error) {
      if (!loaded) throw error;
    }
    const want = templates[index].fields;
    for (const field of fields) {
      const got = loaded.Unittable[field.name];
      const expected = field.count ? Array.from({ length: field.count },
        (_, k) => (want[field.path] || {})[k + 1] || 0) : want[field.path] || 0;
      if (JSON.stringify(field.count ? Array.from(got) : got) !== JSON.stringify(expected)) {
        mismatches.push(`[${index}] ${field.path}`);
      }
    }
  }
  assertEqual(mismatches.slice(0, 10).join(', '), '',
    "the ported LoadUnitsINI builds every shipped section's row as Caster.exe's own run does");
}

function runCardStateProjectionChecks(ctx) {
  // `const` declarations in a vm script live in the context's lexical scope, not on the context
  // object, so every symbol below is read by evaluating its name.
  const read = expression => evalInContext(ctx, expression);
  const portPrepareCards = read('portPrepareCards');
  const dosNativeCard = read('dosNativeCard');
  // The card the page computes from two card states and the globals.
  const cardOf = (a, b, globals, options) => dosNativeCard(portPrepareCards(a, b, globals, options));
  const translate = (state, side, globals) => nativeTranslation(ctx, state, side,
    read('dosCreatePreparationContext')(state, state, globals));

  // The symbols the translation reads, named individually so a partial regression says which.
  for (const symbol of ['abilityUiDefs', 'abilityVersionGated',
    'globalEnchantmentAllowedForVersion', 'versionGatedClearedValue',
    'portPrepareCards', 'dosNativeCard', 'dosNativePreparation']) {
    assertEqual(read(`typeof ${symbol}`), 'function',
      `${symbol} is callable in the core context (data-scope="core")`);
  }
  const cardState = (prefix, overrides = {}) => ({
    ...handBuiltCardState(prefix), ...overrides,
  });

  // Every version either executes the click or names why not; MoM 1.31, CP 1.60 and CoM 1
  // execute this one. A version with a support table whose click the module does not resolve
  // prepares both cards and names the click.
  for (const version of read('ENGINE_VERSIONS')) {
    const click = cardOf(cardState('a'), cardState('b'), handBuiltGlobals(version));
    const table = read('dosSupportTable')(version);
    if (['mom_1.31', 'mom_cp_1.60.00', 'com_6.08'].includes(version)) {
      assertEqual(click.supported, true, `a plain custom click is inside the ${version} support table`);
      assertEqual(click.a.hp, 4, `${version}'s published attacker carries the card's hit points`);
      assertEqual(click.b.def, 4, `${version}'s side b translates and publishes as well as side a`);
    } else if (table && table.click) {
      throw new Error(`${version}'s support table resolves its click, which this check does not name.`);
    } else if (table) {
      assertEqual(click.supported, false, `${version}'s click is not ported`);
      assertEqual(JSON.stringify(click.unsupported), JSON.stringify([read('ENGINE_CLICK_NOT_PORTED')]),
        `${version}'s click names itself as the unsupported input`);
      assertEqual(click.stats.a.hp, 4, `${version} publishes the prepared attacker's hit points`);
      assertEqual(click.stats.b.def, 4, `${version} publishes the prepared defender's defense`);
    } else {
      assertEqual(click.supported, false, `${version} has no support table yet`);
      assertEqual(JSON.stringify(click.unsupported), JSON.stringify([`${version} is not ported yet`]),
        `${version}'s click names the version as the unsupported input`);
    }
  }

  // The modern rosters' Magic projectiles are shared-slot inputs no port executes: named
  // unsupported in a version with a support table and beside the version in one without.
  for (const version of read('ENGINE_VERSIONS')) {
    for (const rtbType of read('MODERN_SLOT_RANGED_TYPES')) {
      const click = cardOf(cardState('a', { rtbType, rtb: '3' }), cardState('b'),
        handBuiltGlobals(version));
      const expected = [...(read('dosSupportTable')(version) ? [] : [`${version} is not ported yet`]),
        `Attacker: Ranged/special ${read('ATTACK_TYPE_LABELS')[rtbType]} is not available in this `
          + 'version'];
      assertEqual(JSON.stringify(click.unsupported), JSON.stringify(expected),
        `${version} names the shared slot's ${rtbType} projectile as unsupported`);
    }
  }

  // Content, not just shape: each stated value lands in the engine field the translation names.
  const stated = cardState('a', {
    atk: '5', def: '3', res: '7', hp: '9', figs: '4', rtbType: 'missile', rtb: '2',
    toHitMod: '30', level: 'veteran', weapon: 'mithril', dmg: '3',
    identity: { templateId: null, heroTypeId: null, isHero: false, baseRace: 'Nature',
      baseFantastic: true, specialUnit: 'none' },
  });
  const translation = translate(stated, 'a', handBuiltGlobals('mom_1.31'));
  assertEqual(translation.supported, true, 'the stated card is inside the MoM 1.31 support table');
  const unit = translation.g._UNITS[0];
  const row = translation.g.unit_types[unit.type];
  assertEqual(unit.type, 165, "side a's Fantastic custom card is on the Skeletons row");
  const beside = portPrepareCards(cardState('a'), cardState('b'), handBuiltGlobals('mom_1.31'));
  assertEqual(`${beside.a.unit.type}/${beside.b.unit.type}`, '44/87',
    'two non-Fantastic cards retain their Settlers row identities');
  const fantastic = prefix => cardState(prefix, {
    identity: { ...cardState(prefix).identity, baseRace: 'Death', baseFantastic: true },
  });
  const skeletons = read("presetToCardState('p', { version: 'mom_1.31', aUnitName: 'Skeletons' }, {})");
  const taken = portPrepareCards(skeletons.a, fantastic('b'), handBuiltGlobals('mom_1.31'));
  assertEqual(`${taken.a.unit.type}/${taken.b.unit.type}`, '165/166',
    'each prepared card retains its native type identity');
  const swapped = portPrepareCards(fantastic('a'), { ...skeletons.a }, handBuiltGlobals('mom_1.31'));
  assertEqual(`${swapped.a.unit.type}/${swapped.b.unit.type}`, '165/165',
    'a custom row identity never changes with the opposing roster identity');
  assertEqual(JSON.stringify(swapped.b.row),
    JSON.stringify(read('dosDecodeUnitTypeRow')(read('MOM131_UNIT_TYPES')[165].bytes, 'mom_1.31')),
    'the roster preparation keeps its own type row');
  for (const [field, expected] of [['Melee', 5], ['Defense', 3], ['Resist', 7], ['Hits', 9],
    ['Figures', 4], ['Ranged', 2], ['ranged_type', 20], ['To_Hit', 3], ['race', 16],
    ['Abilities', 0x0001]]) {
    assertEqual(row[field], expected, `the stated card's unit_types.${field}`);
  }
  // A Fantastic-type unit is stated as the game creates it, whatever the card's Level and Weapon
  // (`Calculator/dos_translate.js`, conventions).
  assertEqual(unit.Level, 0, "a Fantastic-type card's Veteran states _UNITS.Level 0");
  assertEqual(unit.XP, 0, "a Fantastic-type card's Veteran states _UNITS.XP 0");
  assertEqual(unit.mutations, 0, "a Fantastic-type card's Mithril states no weapon quality");
  const normal = translate(cardState('a', {
    level: 'veteran', weapon: 'mithril',
    identity: { ...stated.identity, baseRace: 'High Men', baseFantastic: false },
  }), 'a', handBuiltGlobals('mom_1.31')).g._UNITS[0];
  assertEqual(normal.Level, 2, 'Veteran states _UNITS.Level 2');
  assertEqual(normal.XP, 60, "Veteran states _UNITS.XP 60, its band's least (TBL_Experience[2])");
  assertEqual(normal.mutations, 2, 'Mithril states weapon quality 2 in _UNITS.mutations');
  assertEqual(unit.Damage, 0, 'the unit enters the combat undamaged');
  assertEqual(translation.damage, 3, 'Damage Taken is the damage at the click');
  assertEqual(unit.owner_idx, 0, "card a is player 0's unit");
  assertEqual(translation.g._UNITS[1].owner_idx, 1, "card b is player 1's unit");

  // The support table: an input outside it is listed, not thrown.
  const refused = (overrides, globals, pattern, what) => {
    const click = cardOf(cardState('a', overrides), cardState('b'),
      { ...handBuiltGlobals('mom_1.31'), ...globals });
    assert(!click.supported && click.unsupported.some(reason => pattern.test(reason)),
      `${what} is unsupported and named (${JSON.stringify(click.unsupported)})`);
  };
  // Player 0 is card a's side; 1.31 reads its Chaos Surge byte for both sides' units.
  const surge = translate(cardState('a'), 'a',
    { ...handBuiltGlobals('mom_1.31'), chaosSurgeHeld: true });
  assertEqual(`${surge.g.players[0].Globals[0x0A]}/${surge.g.players[1].Globals[0x0A]}`, '1/0',
    "Player 0 holds Chaos Surge states player 0's Globals[OE_CHAOS_SURGE] alone");
  // No version offers heroes yet (`dosHeroesOffered`, `dos_translate.js`); MoM 1.31's hero port
  // is kept, and its own refusal of a custom hero is read with the switch stated on.
  const customHero = { identity: { ...cardState('a').identity, isHero: true } };
  refused(customHero, {}, /^Attacker: Heroes are not supported for this version yet$/,
    'a hero while heroes are not offered');
  const heroesOffered = read('dosHeroesOffered');
  evalInContext(ctx, "dosHeroesOffered = version => version === 'mom_1.31'");
  try {
    refused(customHero, {}, /Hero: only the game's own heroes can be calculated/,
      'a custom hero without a native template');
  } finally {
    ctx.dosHeroesOffered = heroesOffered;
  }
  refused({}, { hurricaneHolders: '1' }, /^Hurricane holders is not available in this version$/,
    'a global the port does not execute');
  refused({}, { strategicDefender: 'a' }, /^Overland defender is not available in this version$/,
    "card a's side as the strategic defender, which MoM 1.31 does not offer");
  // A globals-frame combat enchantment is cast by player 0, card a's wizard (CLAUDE.md,
  // *Rulings*), the strategic attacker: the store takes the even byte (131:0x827D2..0x827DB).
  const lit = read('dosCreatePreparationContext')(cardState('a'), cardState('b'),
    { ...handBuiltGlobals('mom_1.31'), trueLight: true });
  for (const side of ['a', 'b']) {
    const CE = nativeTranslation(ctx, cardState(side), side, lit).g.combat_enchantments.CE;
    assertEqual(`${CE[0]}/${CE[1]}`, '1/0',
      `True Light fills player 0's byte in card ${side}'s preparation`);
  }
  refused({ hp: '200' }, {}, /Hits 200 does not fit/, 'a value the engine byte cannot hold');
  // Damage Taken is the damage at the click (CLAUDE.md, *Rulings*): the unit loads undamaged, the
  // preparation passes' Regeneration heal (`Battle_Unit_Heal`, 131:0x6CB4D) finds nothing to
  // heal, and `BU_ApplyDamage` then applies the card's damage.
  const hydra = read("presetToCardState('p', { version: 'mom_1.31', aUnitName: 'Hydra' }, {})");
  const hydraPrepared = portPrepareCards({ ...hydra.a, dmg: '89' }, cardState('b'),
    handBuiltGlobals('mom_1.31'), { trace: true });
  const hydraClick = dosNativeCard(hydraPrepared);
  assertEqual(hydraClick.supported, true, 'a regenerating unit at maximum HP - 1 is executed');
  assertEqual(hydraPrepared.a.unit.Damage, 0, 'the unit enters the combat undamaged');
  const hydraBu = hydraPrepared.a.battle;
  assertEqual(`${hydraBu.Cur_Figures}/${hydraBu.front_figure_damage}/${hydraClick.a.dmg}`, '1/9/89',
    "the record holds the card's Damage Taken at the click: one figure with 1 hit point");
  assertEqual(hydraPrepared.a.log.filter(entry => entry.record === hydraPrepared.a.battleKey
    && entry.field === 'damage'
    && entry.index === 0 && entry.before !== entry.after)
    .map(entry => `${entry.site} ${entry.before}>${entry.after}`).join(),
  'BU_ApplyDamage@mom131:0x8743F 0>89', 'the one damage write is the ported BU_ApplyDamage');
  // Damage Taken of the whole unit is an invalid matchup the preparation states, not an input the
  // port does not execute: zero damage both ways, no phase, and no stat view of the unit.
  const dead = cardOf(cardState('a', { figs: '2', hp: '5', dmg: '10' }), cardState('b'),
    handBuiltGlobals('mom_1.31'));
  assertEqual(JSON.stringify([dead.supported, dead.a, !!dead.b, dead.result.refusal,
    dead.result.invalid.map(s => s.reason), dead.result.phases, dead.result.sides.a.damage,
    dead.result.sides.b.damage]),
  JSON.stringify([true, null, true, null, ['the Attacker has no hit points left: Damage Taken 10 '
    + 'destroys every figure'], [], [1], [1]]),
  'Damage Taken of the whole unit is an invalid matchup with zero damage both ways');
  assert(haltsWith(() => cardOf(cardState('a', { figs: '9', hp: '30', dmg: '201' }), cardState('b'),
    handBuiltGlobals('mom_1.31')), /Damage Taken 201, which no DOS card offers/),
  "Damage Taken beyond the 200 a DOS card's control offers halts");
  // The innate controls state the row's bits; a roster card's controls must agree with its row.
  const innate = translate(cardState('a', { abilities: { ...cardState('a').abilities,
    firstStrike: true, magicImmunity: true, largeShield: true, undead: true } }), 'a',
  handBuiltGlobals('mom_1.31'));
  assertEqual(innate.supported, true, 'innate ability controls are inside the support table');
  const innateRow = innate.g.unit_types[innate.g._UNITS[0].type];
  assertEqual(innateRow.attack_attributes, 0x0002, 'First Strike states attack_attributes 0x0002');
  assertEqual(innateRow.Attribs_1, 0x0020, 'Magic Immunity states Attribs_1 0x0020');
  assertEqual(innateRow.Abilities, 0x0002, 'Large Shield states Abilities 0x0002');
  assertEqual(innate.g._UNITS[0].mutations, 0x20, 'Undead states _UNITS.mutations 0x20');
  const paladins = read("presetToCardState('p', { version: 'mom_1.31', aUnitName: 'Paladins' }, {})");
  const unmarked = cardOf({ ...paladins.a, abilities: { ...paladins.a.abilities,
    firstStrike: false } }, cardState('b'), handBuiltGlobals('mom_1.31'));
  assert(!unmarked.supported && unmarked.unsupported.some(r => /differs from the Paladins row's/.test(r)),
    'a roster card whose innate controls differ from its row is unsupported and named');
  const bears = read("presetToCardState('p', { version: 'mom_1.31', aUnitName: 'War Bears' }, {})");
  assertEqual(cardOf(bears.a, cardState('b'), handBuiltGlobals('mom_1.31')).supported,
    true, 'a roster row inside the support table is executed');
  const edited = cardOf({ ...bears.a, atk: '9' }, cardState('b'), handBuiltGlobals('mom_1.31'));
  assert(!edited.supported && edited.unsupported.some(r => /Melee 9 differs/.test(r)),
    'a roster card whose numbers differ from its row is unsupported and named');

  // Fail-loud: a value outside what its control offers halts rather than reading as unsupported.
  assert(haltsWith(() => cardOf(cardState('a', { toBlkMod: '70' }), cardState('b'),
    handBuiltGlobals('mom_1.31')), /To block 70, which no DOS card offers/),
  'a DOS To block other than the 0 the gating pass states halts');
  assert(haltsWith(() => cardOf(cardState('a', { level: 'legendary' }), cardState('b'),
    handBuiltGlobals('mom_1.31')), /level "legendary"/), 'an unknown level halts');
  // A DOS version offers exactly the races the translation encodes: its roster's, each with a race
  // byte, or a custom card stating it halts there, and race 21, which no roster unit has.
  const raceBytes = read('DOS_RACE_BYTES');
  for (const version of read('Object.keys(VERSION_DATA).filter(v => !isModernVersion(v))')) {
    assertEqual(JSON.stringify(read(`versionBaseRaces(${JSON.stringify(version)})`).slice().sort()),
      JSON.stringify(Object.keys(raceBytes).sort()), `${version} offers every DOS race byte's race`);
  }
  const noRealmCard = race => cardState('a', { identity: { ...cardState('a').identity,
    baseRace: race, baseFantastic: true } });
  const noRealm = translate(noRealmCard('Fantastic, no realm'), 'a', handBuiltGlobals('mom_1.31'));
  assertEqual(noRealm.g.unit_types[noRealm.g._UNITS[0].type].race, 21,
    "a custom card stating 'Fantastic, no realm' states race byte 21");
  assert(haltsWith(() => translate(noRealmCard('Undead'), 'a', handBuiltGlobals('mom_1.31')),
    /"Undead"/), 'a card stating the retired race name Undead halts');
  // A version switch carries a race into the other family's spelling, and each alias is offered
  // by some version, so a renamed race cannot leave the table stale.
  assertEqual(read("[carriedBaseRace('Dwarven', 'com2_1.05.11'), carriedBaseRace('Special', "
    + "'mom_1.31'), carriedBaseRace('Goblin', 'mom_1.31')].join()"), 'Dwarf,Generic,Barbarian',
  'a version switch carries Dwarven and Special across the families and drops Goblin');
  const unoffered = read(`Object.keys(BASE_RACE_ALIASES).filter(race =>
    !Object.keys(VERSION_DATA).some(v => versionBaseRaces(v).includes(race)))`);
  assertEqual(unoffered.join(', '), '', 'every base race alias is a race some version offers');
  const broken = handBuiltGlobals('mom_1.31');
  delete broken.version;
  assert(haltsWith(() => cardOf(cardState('a'), cardState('b'), broken), /no version/),
    'globals stating no version halt');

  runPreparedMatrixChecks(ctx);
  runStandalonePreparationChecks(ctx);
  runCasterTranslationChecks(ctx);
}

module.exports = {
  run: runCardStateProjectionChecks,
  // The hand-built globals and the translation reader, shared with `matrix_readers.js`.
  handBuiltGlobals, haltsWith, nativeTranslation,
};
