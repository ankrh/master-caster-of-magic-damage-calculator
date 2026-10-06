// The MoM 1.31 click as the native card publishes it (`dosNativeCard`, `Calculator/dos_native.js`):
// the attack calls it makes, the refusals it states, its admission against the full-redraw click
// the JavaScript port keeps as its oracle, and the engine module's deadline and sampling of an
// admitted plan.

'use strict';

const { assert, assertEqual, portClick131, portCard131, portGlobals131, evalInContext } = require('./assertions');

// The engine module's sampling of an admitted plan (`native_plan_sample`, native/plan_sample.c), on
// which the matrix worker estimates a cell whose exact solve stopped.
function runNativeSampleChecks(ctx) {
  const wasm = ctx.dosEngineInstance(ctx.dosEngineModuleNow());
  const prepare = (aFields, bFields) => {
    const a = portCard131(ctx, 'a', aFields);
    const b = portCard131(ctx, 'b', bFields);
    const fixed = ctx.dosCreatePreparationContext(a, b, portGlobals131());
    return [ctx.dosPrepareUnit(a, 'a', fixed), ctx.dosPrepareUnit(b, 'b', fixed)];
  };
  const [a0, b0] = prepare({ figs: 4, atk: 5, hp: 3 }, { figs: 6, def: 3, atk: 2, hp: 2 });
  const [a1, b1] = prepare({ figs: 2, atk: 9, hp: 8 }, { figs: 1, def: 1, atk: 4, hp: 20 });
  const transport = ctx.dosNativeTransport([a0, a1], [b0, b1], a0.context, wasm);
  const cell = ctx.dosNativeCellResultReader(wasm);
  const { pair: PAIR, solve: SOLVE } = evalInContext(ctx, 'DOS_NATIVE_STATUS');
  const plan = row => assertEqual(wasm.native_plan_pair(transport.unitPointers.a[row],
    transport.unitPointers.b[row], transport.contextPointer), PAIR.ADMITTED, 'the sampled pair is admitted');
  const samples = 100000;
  plan(0);
  assertEqual(wasm.native_plan_solve(-1), SOLVE.OK, 'the sampled pair solves exactly');
  const exact = cell.means();
  // A deadline the clock has passed stops the solve (native/plan.c, plan_run), and the stopped
  // solve leaves nothing the next exact solve of the plan reads.
  plan(0);
  assertEqual(wasm.native_plan_solve(0), SOLVE.DEADLINE, 'a passed deadline stops the exact solve');
  plan(0);
  assertEqual(wasm.native_plan_solve(-1), SOLVE.OK, 'the plan solves exactly after a stopped solve');
  assertEqual(JSON.stringify(cell.means()), JSON.stringify(exact),
    'a stopped solve cannot contaminate the next exact result');
  plan(0);
  wasm.native_plan_sample(samples);
  const first = { seed: cell.sampleSeed(), means: cell.means() };
  plan(1);
  wasm.native_plan_sample(samples);
  plan(0);
  wasm.native_plan_sample(samples);
  assertEqual(cell.sampleSeed(), first.seed, 'a plan samples from its own seed');
  for (const side of [0, 1]) {
    assertEqual(cell.means()[side], first.means[side], 'another plan sampled in between leaves the sampled means unchanged');
    // Damage lies in [0, cap], so its standard deviation is at most cap / 2.
    assert(Math.abs(first.means[side] - exact[side]) <= 5 * cell.caps()[side] / 2 / Math.sqrt(samples),
      'the sampled means estimate the exact means');
  }
  // The module is instantiated in the calculator's context, whose WebAssembly it traps with.
  const RuntimeError = evalInContext(ctx, 'WebAssembly.RuntimeError');
  const traps = call => {
    try { call(); } catch (error) { return error instanceof RuntimeError; }
    return false;
  };
  assert(traps(() => wasm.native_plan_sample(0)), 'sampling no samples fails loudly');
  assertEqual(wasm.native_plan_pair(0, transport.unitPointers.b[0], transport.contextPointer),
    PAIR.INVALID_INPUT, 'a pointer naming no packed unit is invalid input');
  assert(traps(() => wasm.native_plan_sample(samples)), 'sampling without an admitted plan fails loudly');
}

// The card of the prepared units `a` and `b` (`dosNativeCard`), with the click's own views.
function nativeCard(ctx, a, b) {
  const card = ctx.dosNativeCard({ a, b });
  assert(card.supported, 'the prepared card is computed');
  return card;
}

// MoM 1.31's click as the native card publishes it: the figures `BU_ProcessAttack` rolls with,
// the refusals, and the admission.
function runResolutionStepChecks(ctx) {
  runNativeSampleChecks(ctx);
  // The card of two cards, each prepared beside the other in the fixed settings; resolving it
  // never mutates either preparation.
  const makeMatch = (af, bf, gf = {}) => {
    const a = portCard131(ctx, 'a', { hp: 10, ...af });
    const b = portCard131(ctx, 'b', { hp: 10, ...bf });
    const fixed = ctx.dosCreatePreparationContext(a, b, portGlobals131(gf));
    const pa = ctx.dosPrepareUnit(a, 'a', fixed, { trace: true });
    const pb = ctx.dosPrepareUnit(b, 'b', fixed, { trace: true });
    const before = JSON.stringify([pa, pb]);
    const card = nativeCard(ctx, pa, pb);
    assertEqual(JSON.stringify([pa, pb]), before, 'the card never mutates preparation');
    return card;
  };
  const gateMatch = makeMatch({ cityPosition: 'outside' }, { cityPosition: 'wall' },
    { cityWalls: 'intact' });
  assert(!gateMatch.result.refusal && gateMatch.result.click.a.exchange,
    'abstract city geometry retains native gate admission');
  const impossibleMatch = makeMatch({ cityPosition: 'outside' }, { cityPosition: 'inner' },
    { heavenlyLight: true });
  assert(impossibleMatch.result.refusal && impossibleMatch.result.refusal.test === 'city positions'
    && !impossibleMatch.result.click.a.exchange,
  'independently stated city retains impossible category-distance refusal');
  const ignoredPositions = makeMatch({ cityPosition: 'outside' }, { cityPosition: 'inner' });
  assert(!ignoredPositions.result.refusal && ignoredPositions.result.click.a.exchange,
    'positions alone do not establish a city');

  const rosterState = (name, side) => evalInContext(ctx, `(name, side) =>
    applyVersionGating(applyRosterUnit(presetDefaultCardState(side, 'mom_1.31'),
      rosterRecordsForVersion('mom_1.31').find(r => r.name === name), 'mom_1.31'), 'mom_1.31')`)(name, side);
  const ship = rosterState('Galley', 'a');
  const land = rosterState('High Men Spearmen', 'b');
  for (const city of [false, true]) {
    const fixed = ctx.dosCreatePreparationContext(ship, land,
      portGlobals131({ heavenlyLight: city }));
    const pa = ctx.dosPrepareUnit(ship, 'a', fixed, { trace: true });
    const pb = ctx.dosPrepareUnit(land, 'b', fixed, { trace: true });
    const card = nativeCard(ctx, pa, pb);
    const { refusal } = card.result;
    assert(refusal && (city ? refusal.test === 'Sailing with a stated city'
      : refusal.test === 'FUN_9E979'), 'city and water participation name their actual refusal');
    assertEqual(card.a.atk, pa.battle.melee, 'refused matchups retain the prepared stats');
    assert(card.a.modifierTraces === pa.modifierTraces,
      'refused matchups retain the prepared modifier chain');
  }
  const island = rosterState('Floating Island', 'a');
  const fixedIsland = ctx.dosCreatePreparationContext(island, land, portGlobals131());
  const islandCard = nativeCard(ctx, ctx.dosPrepareUnit(island, 'a', fixedIsland),
    ctx.dosPrepareUnit(land, 'b', fixedIsland));
  assert(islandCard.result.refusal && islandCard.result.refusal.test === 'FUN_75D93',
    'the loader special transport exclusion survives standalone preparation');

  const source = portCard131(ctx, 'a', { atk: 2, hp: 10, abilities: { fear: true } });
  const target = portCard131(ctx, 'b', { hp: 10 });
  const context = ctx.dosCreatePreparationContext(source, target, portGlobals131());
  const preparedSource = ctx.dosPrepareUnit(source, 'a', context, { trace: true });
  const preparedTarget = ctx.dosPrepareUnit(target, 'b', context, { trace: true });
  const first = nativeCard(ctx, preparedSource, preparedTarget);
  const originalClick = JSON.stringify(first.result.click);
  const protectedTarget = ctx.dosPrepareUnit(portCard131(ctx, 'b',
    { hp: 10, abilities: { deathImmunity: true } }), 'b', context, { trace: true });
  const second = nativeCard(ctx, preparedSource, protectedTarget);
  assert(first.result.click.a.fear.roll && !second.result.click.a.fear.roll,
    'fear eligibility is queried per opponent from the same prepared source');
  assertEqual(JSON.stringify(first.result.click), originalClick,
    'a later card leaves an earlier card\'s click and its chains unchanged');

  const healMatch = makeMatch({ figs: 1, hp: 4, atk: 1,
    dosSpecial: { magnitude: 1, flags: { lifeSteal: true } } }, { atk: 0, res: 5 });
  assertEqual(JSON.stringify(healMatch.result.click.a.healingSource), JSON.stringify({ Max_Figures: 1 }),
    'the healing side carries the heal\'s one input the cell record lacks, its figure count');
  assert(healMatch.result.click.b.healingSource === null,
    'a side that does not heal carries no healing context');

  const ranged = (aFields, bFields) => portClick131(ctx,
    { atk: 1, hp: 4, rtbType: 'missile', rtb: 4, ...aFields }, { hp: 4, ...bFields },
    { rangedCheck: true, rangedDist: '2' }).result.click.a.calls.ranged;
  // 1.31 writes the blanket marker first (131:0x9A66E) and the Weapon Immunity one after it
  // (0x9A68C), so Weapon Immunity overwrites Missile Immunity and its floor of 10 stands.
  assertEqual(ranged({}, { def: 4, abilities: { missileImmunity: true, weaponImmunity: true } })
    .defense_special, 10, 'MoM 1.31: Weapon Immunity overwrites Missile Immunity');
  assertEqual(ranged({}, { def: 4, abilities: { missileImmunity: true } }).defense_special, 50,
    'MoM 1.31: Missile Immunity alone reaches the defense-special value');
  // Large Shield adds 2 before Armor Piercing halves, truncating (131:0x9A64F, 0x9A770).
  assertEqual(ranged({ abilities: { armorPiercing: true } },
    { def: 4, abilities: { largeShield: true } }).defense_special, 3,
  'MoM 1.31: Armor Piercing halves the Large Shield bonus with the base: trunc((4 + 2) / 2)');
  // The mask's second `/ 10` comparison is unsatisfiable, so Thrown never sets the Weapon bit
  // (131:0x99235).
  const thrown = portClick131(ctx, { atk: 1, hp: 4, rtbType: 'thrown', rtb: 4 },
    { hp: 4, def: 4, abilities: { weaponImmunity: true } }).result.click.a.calls.shared;
  assertEqual(thrown.defense_special, 4, 'MoM 1.31: Thrown does not reach Weapon Immunity');
  // The melee To Hit takes the defender's To Block (131:0x99C21..0x99C41) and Invisibility's
  // -1 (131:0x99CC4); the counterattack is the defender's own call.
  const melee = portClick131(ctx, { atk: 1, hp: 4 },
    { hp: 4, abilities: { lucky: true, invisibility: true } }).result.click;
  assertEqual(melee.a.calls.melee.to_hit, -2,
    'MoM 1.31: the defender\'s Lucky To Block and Invisibility each cost the melee To Hit 1');
  assertEqual(melee.b.calls.melee.counterattack_flag, 1,
    'MoM 1.31: the defender\'s melee call is its counterattack');

  // A refused click publishes its refusal and certain zero damage to both sides.
  const zeroDamage = result => result.totalDmgToA.length === 1 && result.totalDmgToA[0] === 1
    && result.totalDmgToB.length === 1 && result.totalDmgToB[0] === 1;
  // `Battle_Unit_Attack` refuses a shot `Check_Attack_Ranged` does not report visible
  // (131:0x9ADD0) before any attack call, and the refusal names the test: here Wall of Darkness
  // hides a defender inside the city from an attacker outside it (131:0x877EA..0x87809).
  const unseen = portClick131(ctx, { atk: 1, hp: 4, rtbType: 'missile', rtb: 4 },
    { hp: 4, cityPosition: 'wall' },
    { rangedCheck: true, rangedDist: '3', wallOfDarkness: true }).result;
  assert(!unseen.click.a.calls.ranged && unseen.refusal
    && unseen.refusal.test === 'Battle_Unit_Attack'
    && /Check_Attack_Ranged/.test(unseen.refusal.message),
  'MoM 1.31: a shot Wall of Darkness hides is refused on Check_Attack_Ranged, with no call');
  assert(unseen.click.a.refusal === unseen.refusal && zeroDamage(unseen),
    'MoM 1.31: the refused click publishes its refusal and no damage to either side');
  // A saved/offered distance remains stated even when native squares cannot realize it.
  // Numeric fixtures cannot see whether the refusal carries its geometry sources.
  const impossible = portClick131(ctx, { hp: 10, rtbType: 'magic_c', rtb: 1 }, { hp: 10 },
    { rangedCheck: true, rangedDist: '99' }).result;
  assert(impossible.refusal
    && /distance 99/.test(impossible.refusal.message)
    && /Range_To_Battle_Unit.*0x9B53F.*0x9B585/.test(impossible.refusal.message)
    && /grid bounds.*0xDB876.*0xDB890/.test(impossible.refusal.message)
    && zeroDamage(impossible),
  'MoM 1.31: impossible offered distance remains stated and publishes a sourced zero-damage refusal');
  // An invisible defender two squares off, with no Illusion Immunity on the other side, is
  // hidden from the click's grid by the redraw (131:0x7BF54, 0x6D61B): its square keeps the
  // fill's 0xFE (131:0x6D56C), and the click handler stops before `Battle_Unit_Attack`.
  const hidden = portClick131(ctx, { atk: 1, hp: 4, rtbType: 'missile', rtb: 4 },
    { hp: 4, abilities: { invisibility: true } }, { rangedCheck: true, rangedDist: '2' }).result;
  assert(!hidden.click.a.calls.ranged && hidden.refusal
    && hidden.refusal.site === 'Combat_Click_Grid_Square@mom131:0x6D3C1'
    && /Image_Effect 5/.test(hidden.refusal.message),
  'MoM 1.31: a click on a defender the redraw hides is refused at the grid, with no call');
  // The attacker's Illusion Immunity reveals the defender to the grid (131:0x7BEF2, 0x7BF1A)
  // and lets the shot through `Check_Attack_Ranged` (131:0x877AC).
  const seeing = portClick131(ctx,
    { atk: 1, hp: 4, rtbType: 'missile', rtb: 4, abilities: { illusionImmunity: true } },
    { hp: 4, abilities: { invisibility: true } }, { rangedCheck: true, rangedDist: '2' }).result;
  assert(seeing.click.a.calls.ranged && !seeing.refusal,
    'MoM 1.31: Illusion Immunity lets the attacker shoot an invisible defender');
  // The wall clicks, with the image effects the click's admission computed for each unit
  // (`dosNativeAdmissionResult`), read after the card resolves.
  const wallClick = overrides => {
    const state = ctx.presetToCardState('wall dispatch unit check', {
      version: 'mom_1.31', aUnitName: 'Catapult', bUnitName: 'Nightblades',
      b: { cityPosition: 'wall' }, cityWalls: 'intact',
      rangedCheck: true, rangedDist: 2, ...overrides,
    });
    const card = ctx.dosNativeCard(ctx.portPrepareCards(state.a, state.b, state.globals,
      { trace: true }));
    const admission = ctx.dosNativeCellResultReader(ctx.dosEngineRoutines()).admission();
    return { card, imageEffects: admission.click.imageEffects };
  };
  const wall = wallClick({});
  const wallClickView = wall.card.result.click;
  assert(wall.card.supported && wall.card.result.refusal.wall
    && /targets the wall, not the hidden unit/.test(wall.card.result.refusal.message)
    && !wallClickView.a.exchange
    && Object.keys(wallClickView.a.calls).length === 0 && Object.keys(wallClickView.b.calls).length === 0
    && wall.imageEffects[1] === 5,
  'MoM 1.31: hidden wall defender yields an admitted wall click with no unit exchange');
  const nearWall = wallClick({ rangedDist: 1 });
  assert(nearWall.card.supported && !(nearWall.card.result.refusal && nearWall.card.result.refusal.wall)
    && nearWall.imageEffects[1] === 4,
  'MoM 1.31: adjacent invisible defender is revealed and targets the unit, bypassing stale wall payload');
  const damagedWall = wallClick({ cityWalls: 'damaged' });
  assert(damagedWall.card.supported && damagedWall.card.result.refusal
    && !damagedWall.card.result.refusal.wall,
  'MoM 1.31: damaged wall cannot substitute a wall target for the hidden unit');
  // At adjacency the engine chooses the exchange, and the view names the statement that did.
  const adjacent = portClick131(ctx, { atk: 6, hp: 4, rtbType: 'missile', rtb: 2 }, { hp: 4 },
    { rangedCheck: true, rangedDist: '1' }).result.click;
  assert(!adjacent.a.exchange.ranged && adjacent.a.calls.melee
    && adjacent.a.exchange.site === 'Battle_Unit_Attack@mom131:0x9AE55',
  'MoM 1.31: a ranged click at adjacency is the melee exchange Battle_Unit_Attack chooses');

  const navalState = ctx.presetToCardState('naval admission unit check', {
    version: 'mom_1.31', aUnitName: 'Galley', bUnitName: 'Trireme',
    a: { cityPosition: 'inner' }, b: { cityPosition: 'wall' },
    rangedCheck: true, rangedDist: 2, cityWalls: 'intact', wallOfFire: true,
    wallOfDarkness: true, heavenlyLight: true, cloudOfShadow: true,
  });
  const statedGlobals = JSON.stringify(navalState.globals);
  const navalPrepared = ctx.portPrepareCards(navalState.a, navalState.b, navalState.globals,
    { trace: true });
  const naval = ctx.dosNativeCard(navalPrepared);
  assert(naval.supported && naval.result.refusal.test === 'Sailing with a stated city'
    && ['a', 'b'].every(side => navalPrepared[side].g.DGROUP.g_9284 === 1
      && navalPrepared[side].g.DGROUP.num_cities === 1),
  'Sailing with supported city settings refuses the matchup and preserves the prepared city');
  const wards = ctx.dosNativeCard(ctx.portPrepareCards(navalState.a, navalState.b,
    { ...navalState.globals, realmWard: 'life', spellWard: 'death' }));
  assert(!wards.supported && wards.unsupported.some(r => /realmWard/.test(r))
    && wards.unsupported.some(r => /spellWard/.test(r)),
  'Sailing never hides unsupported wards behind a supported zero result');
  assertEqual(JSON.stringify(navalState.globals), statedGlobals, 'matchups preserve fixed globals');
  let badWalls = null;
  try {
    ctx.portPrepareCards(navalState.a, navalState.b,
      { ...navalState.globals, cityWalls: 'broken' });
  } catch (error) { badWalls = error; }
  assert(badWalls && /city walls/.test(badWalls.message),
    'MoM 1.31: preparation rejects malformed city walls');

  const walkingState = ctx.presetToCardState('water refusal unit check', {
    version: 'mom_1.31', aUnitName: 'Trireme', b: { atk: 10, hp: 10, dmg: 1 },
    trueLight: true,
  });
  const walkingPrepared = ctx.portPrepareCards(walkingState.a, walkingState.b,
    walkingState.globals, { trace: true });
  const walking = ctx.dosNativeCard(walkingPrepared);
  assert(walking.supported && walking.result.refusal
    && walking.result.refusal.test === 'FUN_9E979'
    && Object.keys(walking.result.click.a.calls).length === 0
    && Object.keys(walking.result.click.b.calls).length === 0
    && ctx.dosPreparedRequestOutcomes(walkingPrepared.a, walkingPrepared.b)
      .some(r => r.key === 'trueLight' && r.stored) && walking.b.dmg === 1,
  'MoM 1.31: the water-excluded walker retains prepared casts and stated damage without attack calls');
  assert(zeroDamage(walking.result),
    'MoM 1.31: the already-ended matchup publishes certain zero damage on both sides');

  const shipDefender = portClick131(ctx, { atk: 1, hp: 4 },
    { identity: { templateId: 35, baseRace: 'Generic' }, atk: 6, def: 4, res: 4, hp: 10 }).result;
  assert(shipDefender.refusal && shipDefender.refusal.test === 'FUN_9E979',
    'MoM 1.31: Sailing on card B also states water and excludes a walking card A');
  // The native admission reads the clicked cell directly; the JavaScript port's full click,
  // which runs the redraw and the grid fill before the click handler, is its oracle.
  const filled = portClick131(ctx,
    { hp: 10, rtb: 1, rtbType: 'magic_c', cityPosition: 'inner', abilities: { ccFlight: true } },
    { hp: 10, cityPosition: 'wall' },
    { cityWalls: 'intact', rangedCheck: true, rangedDist: '2' });
  const oracle = ctx.dosMatchPreparedUnits(filled.prepared.a, filled.prepared.b,
    { trace: true, clickOracle: true });
  const oracleViews = ctx.dosCombatUnitViews(oracle);
  for (const side of ['a', 'b']) {
    for (const field of ['refusal', 'exchange', 'calls']) {
      assertEqual(JSON.stringify(filled.result.click[side][field]),
        JSON.stringify(oracleViews[side].dos[field]),
        `MoM 1.31: the native admission preserves the full click's ${side} ${field}`);
    }
  }
  const gridState = oracle.g;
  const gridWrites = oracle.log.filter(row => row.family === 'combat_grid');
  assert(gridState.combat_grid.every(row => row.cell.every(Number.isInteger))
    && gridWrites.length >= gridState.combat_grid.flatMap(row => row.cell).length
    && gridWrites.every(row => row.stack.includes('FUN_6D3EE')
      && row.site.startsWith('FUN_6D3EE@mom131:')),
  'MoM 1.31: oracle click-grid cells retain native fill provenance');
  const preparationLog = filled.prepared.a.log;
  const firstProducer = preparationLog.findIndex(row => row.stack.includes('FUN_DB3C8'));
  const firstLoader = preparationLog.findIndex(row => row.stack.includes('FUN_75D93'));
  const firstRedraw = oracle.log.findIndex(row => row.stack.includes('FUN_774FB'));
  const firstFill = oracle.log.findIndex(row => row.stack.includes('FUN_6D3EE'));
  assert(firstProducer >= 0 && firstLoader > firstProducer && firstRedraw >= 0
    && firstFill > firstRedraw,
  'MoM 1.31: native cost producer precedes loader, and redraw precedes grid fill');
  assert(gridState.move_cost_map.value !== gridState.path_cost.value
    && gridState.path_cost.value !== gridState.g_D144.value
    && oracle.log.some(row => row.stack.includes('FUN_DC12F') && row.family === 'path_cost')
    && oracle.log.some(row => row.stack.includes('FUN_DC12F') && row.family === 'g_D144'),
  'MoM 1.31: the oracle path runs on distinct cost and parent buffers');
}

module.exports = { runResolutionStepChecks };
