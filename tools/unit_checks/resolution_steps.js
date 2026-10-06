// The MoM 1.31 attack calls the engine port publishes (`BU_ProcessAttack`,
// `Calculator/dos_attack.js`), the refusal combat resolution reads off them, and the matrix
// module's sampling of an admitted plan.

'use strict';

const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');
const { assert, assertEqual, portClick131, portCard131, portGlobals131, evalInContext } = require('./assertions');

// The matrix module's sampling of an admitted plan (`native_plan_sample`, native/plan_sample.c), on
// which the matrix worker estimates a cell whose exact solve stopped.
function runNativeSampleChecks(ctx) {
  const bytes = fs.readFileSync(path.join(__dirname, '..', '..', 'Calculator', 'combat_wasm_frontier.wasm'));
  const wasm = new WebAssembly.Instance(new WebAssembly.Module(bytes),
    { env: { frontier_clock_now: () => performance.now() } }).exports;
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
  const traps = call => {
    try { call(); } catch (error) { return error instanceof WebAssembly.RuntimeError; }
    return false;
  };
  assert(traps(() => wasm.native_plan_sample(0)), 'sampling no samples fails loudly');
  assertEqual(wasm.native_plan_pair(0, transport.unitPointers.b[0], transport.contextPointer),
    PAIR.INVALID_INPUT, 'a pointer naming no packed unit is invalid input');
  assert(traps(() => wasm.native_plan_sample(samples)), 'sampling without an admitted plan fails loudly');
}

// MoM 1.31's attack calls, as the engine port publishes them (`dosCombatUnitViews`,
// `Calculator/dos_run.js`): the figures `BU_ProcessAttack` rolls with, from the ported routine.
function runResolutionStepChecks(ctx) {
  const budgetClick = portClick131(ctx, {figs:4, atk:5}, {figs:6, def:3});
  const budgetOptions = {version:'mom_1.31', outputMode:'means'};
  const beforeCancellation = JSON.stringify(budgetClick);
  const expectedExact = ctx.resolveCombat(budgetClick.a, budgetClick.b, budgetOptions);
  let clockCalls = 0, cancelled = false;
  try {
    ctx.resolveCombat(budgetClick.a, budgetClick.b, {...budgetOptions,
      exactTimeoutMs:2, clock:() => clockCalls++});
  } catch (error) { cancelled = error.name === 'CombatDeadlineExceeded'; }
  assert(cancelled && clockCalls >= 3, 'exact deadline cooperatively interrupts resolution');
  assertEqual(JSON.stringify(budgetClick), beforeCancellation, 'cancelled resolution preserves the prepared input');
  assertEqual(JSON.stringify(ctx.resolveCombat(budgetClick.a, budgetClick.b, budgetOptions)),
    JSON.stringify(expectedExact), 'a cancelled cell cannot contaminate the next exact result');
  assertEqual(evalInContext(ctx, 'combatWorkBudget'), null, 'cancellation restores the scoped budget');
  let failed = false;
  try { ctx.resolveCombat(budgetClick.a, budgetClick.b, {...budgetOptions, exactTimeoutMs:-1}); }
  catch (_) { failed = true; }
  assert(failed, 'invalid timeout fails loudly');
  runNativeSampleChecks(ctx);
  const makeMatch = (af, bf, gf = {}) => {
    const a = portCard131(ctx, 'a', { hp: 10, ...af });
    const b = portCard131(ctx, 'b', { hp: 10, ...bf });
    const fixed = ctx.dosCreatePreparationContext(a, b, portGlobals131(gf));
    const pa = ctx.dosPrepareUnit(a, 'a', fixed, { trace: true });
    const pb = ctx.dosPrepareUnit(b, 'b', fixed, { trace: true });
    const before = JSON.stringify([pa, pb]);
    const run = ctx.dosMatchPreparedUnits(pa, pb, { trace: true });
    assertEqual(JSON.stringify([pa, pb]), before, 'matchup queries never mutate preparation');
    assert(run.supported, 'prepared matchup query is supported');
    assert(run.log.every(e => !e.stack.includes('BU_Construct') && !e.stack.includes('FUN_6C5C7')),
      'targeting queries never rerun the stat chain');
    return run;
  };
  const gateMatch = makeMatch({ cityPosition: 'outside' }, { cityPosition: 'wall' },
    { cityWalls: 'intact' });
  assert(gateMatch.attack.attack && !gateMatch.attack.attack.refused,
    'abstract city geometry retains native gate admission');
  const impossibleMatch = makeMatch({ cityPosition: 'outside' }, { cityPosition: 'inner' },
    { heavenlyLight: true });
  assert(impossibleMatch.click.positionRefusal && !impossibleMatch.attack,
    'independently stated city retains impossible category-distance refusal');
  const ignoredPositions = makeMatch({ cityPosition: 'outside' }, { cityPosition: 'inner' });
  assert(!ignoredPositions.click.positions && ignoredPositions.attack.attack,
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
    const run = ctx.dosMatchPreparedUnits(pa, pb, { trace: true });
    assert(run.entryRefusal && (city ? run.entryRefusal.test === 'Sailing with a stated city'
      : run.entryRefusal.test === 'FUN_9E979'), 'city and water participation name their actual refusal');
    const views = ctx.dosCombatUnitViews(run);
    assertEqual(views.a.atk, pa.battle.melee, 'refused matchups retain the prepared stats');
    assert(views.a.modifierTraces === pa.modifierTraces,
      'refused matchups retain the prepared modifier chain');
  }
  const island = rosterState('Floating Island', 'a');
  const fixedIsland = ctx.dosCreatePreparationContext(island, land, portGlobals131());
  const islandMatch = ctx.dosMatchPreparedUnits(ctx.dosPrepareUnit(island, 'a', fixedIsland),
    ctx.dosPrepareUnit(land, 'b', fixedIsland));
  assert(islandMatch.entryRefusal && islandMatch.entryRefusal.test === 'FUN_75D93',
    'the loader special transport exclusion survives standalone preparation');

  const source = portCard131(ctx, 'a', { atk: 2, hp: 10, abilities: { fear: true } });
  const target = portCard131(ctx, 'b', { hp: 10 });
  const context = ctx.dosCreatePreparationContext(source, target, portGlobals131());
  const preparedSource = ctx.dosPrepareUnit(source, 'a', context, { trace: true });
  const preparedTarget = ctx.dosPrepareUnit(target, 'b', context, { trace: true });
  const first = ctx.dosMatchPreparedUnits(preparedSource, preparedTarget, { trace: true });
  const originalParameters = JSON.stringify(first.parameters);
  const protectedTarget = ctx.dosPrepareUnit(portCard131(ctx, 'b',
    { hp: 10, abilities: { deathImmunity: true } }), 'b', context, { trace: true });
  const second = ctx.dosMatchPreparedUnits(preparedSource, protectedTarget, { trace: true });
  assert(first.parameters.a.fear.roll && !second.parameters.a.fear.roll,
    'fear eligibility is queried per opponent from the same prepared source');
  assertEqual(JSON.stringify(first.parameters), originalParameters,
    'later preparation and matchup tracing leave earlier parameter chains unchanged');
  const firstViews = ctx.dosCombatUnitViews(first);
  const repeatedViews = ctx.dosCombatUnitViews(first);
  assert(firstViews.a.dos.calls === first.parameters.a.calls
    && repeatedViews.a.dos.calls === first.parameters.a.calls,
  'repeated publication reuses the materialized attack queries');

  const healMatch = makeMatch({ figs: 1, hp: 4, atk: 1,
    dosSpecial: { magnitude: 1, flags: { lifeSteal: true } } }, { atk: 0, res: 5 });
  const healPrepared = healMatch.preparedUnits;
  const healSnapshot = JSON.stringify(healPrepared);
  const healViews = ctx.dosCombatUnitViews(healMatch);
  const healSource = healViews.a.dos.healingSource;
  const rematch = ctx.dosMatchPreparedUnits(healPrepared.a, healPrepared.b);
  assert(healSource === ctx.dosCombatUnitViews(rematch).a.dos.healingSource,
    'matchups share the immutable own-source healing descriptor');
  assert(!('next' in healSource) && !('battlefield' in healSource) && !('log' in healSource),
    'the transported healing source contains no transition table, battlefield or trace log');
  const initialRecord = healViews.a.dos.record;
  const cleanHeal = ctx.mom131CellLifeStealHeal(ctx.mom131CellState(initialRecord, [0, 0, 0], healSource), 2);
  const pendingHeal = ctx.mom131CellLifeStealHeal(ctx.mom131CellState(initialRecord, [5, 0, 0], healSource), 2);
  assert(cleanHeal.state.record === pendingHeal.state.record,
    'the same native transition is reused across pending-damage states');
  assert(cleanHeal.healedDamage !== pendingHeal.healedDamage,
    'reported healing gain is computed from each cell pending damage after transition reuse');
  const clonedSource = structuredClone(healSource);
  assertEqual(JSON.stringify(ctx.dosLifeStealTransition(clonedSource, initialRecord, 2)),
    JSON.stringify(cleanHeal.state.record), 'structured cloning preserves the native healing context');
  assertEqual(JSON.stringify(healPrepared), healSnapshot,
    'native healing and descriptor publication do not mutate either prepared unit');
  const heroCard = rosterState('Dwarf', 'a');
  const heroContext = ctx.dosCreatePreparationContext(heroCard, target, portGlobals131());
  const heroPrepared = ctx.dosPrepareUnit(heroCard, 'a', heroContext);
  assert(heroPrepared.supported, 'the fixed-talent hero prepares for healing serialization');
  const heroHealing = ctx.dosCreateHealingSource(heroPrepared.g, heroPrepared.battle);
  assertEqual(JSON.stringify(ctx.dosLifeStealTransition(structuredClone(heroHealing), heroPrepared.record, 2)),
    JSON.stringify(ctx.dosLifeStealTransition(heroHealing, heroPrepared.record, 2)),
    'structured cloning restores hero template and owned-slot layouts for native healing');

  const ranged = (aFields, bFields) => portClick131(ctx,
    { atk: 1, hp: 4, rtbType: 'missile', rtb: 4, ...aFields }, { hp: 4, ...bFields },
    { rangedCheck: true, rangedDist: '2' }).a.dos.calls.ranged;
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
    { hp: 4, def: 4, abilities: { weaponImmunity: true } }).a.dos.calls.shared;
  assertEqual(thrown.defense_special, 4, 'MoM 1.31: Thrown does not reach Weapon Immunity');
  // The melee To Hit takes the defender's To Block (131:0x99C21..0x99C41) and Invisibility's
  // -1 (131:0x99CC4); the counterattack is the defender's own call.
  const melee = portClick131(ctx, { atk: 1, hp: 4 },
    { hp: 4, abilities: { lucky: true, invisibility: true } });
  assertEqual(melee.a.dos.calls.melee.to_hit, -2,
    'MoM 1.31: the defender\'s Lucky To Block and Invisibility each cost the melee To Hit 1');
  assertEqual(melee.b.dos.calls.melee.counterattack_flag, 1,
    'MoM 1.31: the defender\'s melee call is its counterattack');

  // `Battle_Unit_Attack` refuses a shot `Check_Attack_Ranged` does not report visible
  // (131:0x9ADD0) before any attack call, and the refusal names the test: here Wall of Darkness
  // hides a defender inside the city from an attacker outside it (131:0x877EA..0x87809).
  const unseen = portClick131(ctx, { atk: 1, hp: 4, rtbType: 'missile', rtb: 4 },
    { hp: 4, cityPosition: 'wall' },
    { rangedCheck: true, rangedDist: '3', wallOfDarkness: true });
  assert(!unseen.a.dos.calls.ranged && unseen.a.dos.refusal
    && unseen.a.dos.refusal.test === 'Battle_Unit_Attack'
    && /Check_Attack_Ranged/.test(unseen.a.dos.refusal.message),
  'MoM 1.31: a shot Wall of Darkness hides is refused on Check_Attack_Ranged, with no call');
  const refused = ctx.resolveCombat(unseen.a, unseen.b,
    { version: 'mom_1.31', isRanged: true, wallOfFire: false });
  assert(refused.refusal === unseen.a.dos.refusal
    && refused.totalDmgToA.length === 1 && refused.totalDmgToB.length === 1,
  'MoM 1.31: the refused click publishes its refusal and no damage to either side');
  // A saved/offered distance remains stated even when native squares cannot realize it.
  // Numeric fixtures cannot see whether the refusal carries its geometry sources.
  const impossible = portClick131(ctx, { hp: 10, rtbType: 'magic_c', rtb: 1 }, { hp: 10 },
    { rangedCheck: true, rangedDist: '99' });
  const impossibleResult = ctx.resolveCombat(impossible.a, impossible.b,
    { version: 'mom_1.31', isRanged: true, wallOfFire: false });
  assert(impossible.run.click.distance === 99 && impossible.a.dos.refusal
    && /distance 99/.test(impossible.a.dos.refusal.message)
    && /Range_To_Battle_Unit.*0x9B53F.*0x9B585/.test(impossible.a.dos.refusal.message)
    && /grid bounds.*0xDB876.*0xDB890/.test(impossible.a.dos.refusal.message)
    && impossibleResult.refusal === impossible.a.dos.refusal
    && impossibleResult.totalDmgToA.length === 1 && impossibleResult.totalDmgToA[0] === 1
    && impossibleResult.totalDmgToB.length === 1 && impossibleResult.totalDmgToB[0] === 1,
  'MoM 1.31: impossible offered distance remains stated and publishes a sourced zero-damage refusal');
  // An invisible defender two squares off, with no Illusion Immunity on the other side, is
  // hidden from the click's grid by the redraw (131:0x7BF54, 0x6D61B): its square keeps the
  // fill's 0xFE (131:0x6D56C), and the click handler stops before `Battle_Unit_Attack`.
  const hidden = portClick131(ctx, { atk: 1, hp: 4, rtbType: 'missile', rtb: 4 },
    { hp: 4, abilities: { invisibility: true } }, { rangedCheck: true, rangedDist: '2' });
  assert(!hidden.a.dos.calls.ranged && hidden.a.dos.refusal
    && hidden.a.dos.refusal.site === 'Combat_Click_Grid_Square@mom131:0x6D3C1'
    && /Image_Effect 5/.test(hidden.a.dos.refusal.message),
  'MoM 1.31: a click on a defender the redraw hides is refused at the grid, with no call');
  // The attacker's Illusion Immunity reveals the defender to the grid (131:0x7BEF2, 0x7BF1A)
  // and lets the shot through `Check_Attack_Ranged` (131:0x877AC).
  const seeing = portClick131(ctx,
    { atk: 1, hp: 4, rtbType: 'missile', rtb: 4, abilities: { illusionImmunity: true } },
    { hp: 4, abilities: { invisibility: true } }, { rangedCheck: true, rangedDist: '2' });
  assert(seeing.a.dos.calls.ranged && !seeing.a.dos.refusal,
    'MoM 1.31: Illusion Immunity lets the attacker shoot an invisible defender');
  const wallClick = overrides => {
    const state = ctx.presetToCardState('wall dispatch unit check', {
      version: 'mom_1.31', aUnitName: 'Catapult', bUnitName: 'Nightblades',
      b: { cityPosition: 'wall' }, cityWalls: 'intact',
      rangedCheck: true, rangedDist: 2, ...overrides,
    });
    return ctx.portResolvePrepared(ctx.portPrepareCards(state.a, state.b, state.globals, { trace: true }));
  };
  const wall = wallClick({});
  assert(wall.supported && wall.run.attack.attack.wall && wall.run.attack.attack.admitted
    && wall.a.dos.refusal.wall && !wall.a.dos.exchange
    && Object.keys(wall.a.dos.calls).length === 0 && Object.keys(wall.b.dos.calls).length === 0
    && wall.run.g.BATTLE_UNIT[wall.run.click.units.b].Image_Effect === 5,
  'MoM 1.31: hidden wall defender yields an admitted wall click with no unit exchange');
  const nearWall = wallClick({ rangedDist: 1 });
  assert(nearWall.supported && !nearWall.run.attack.attack.wall
    && nearWall.run.g.BATTLE_UNIT[nearWall.run.click.units.b].Image_Effect === 4,
  'MoM 1.31: adjacent invisible defender is revealed and targets the unit, bypassing stale wall payload');
  const damagedWall = wallClick({ cityWalls: 'damaged' });
  assert(damagedWall.supported && damagedWall.a.dos.refusal
    && !damagedWall.a.dos.refusal.wall,
  'MoM 1.31: damaged wall cannot substitute a wall target for the hidden unit');
  // At adjacency the engine chooses the exchange, and the view names the statement that did.
  const adjacent = portClick131(ctx, { atk: 6, hp: 4, rtbType: 'missile', rtb: 2 }, { hp: 4 },
    { rangedCheck: true, rangedDist: '1' });
  assert(!adjacent.a.dos.exchange.ranged && adjacent.a.dos.calls.melee
    && adjacent.a.dos.exchange.site === 'Battle_Unit_Attack@mom131:0x9AE55',
  'MoM 1.31: a ranged click at adjacency is the melee exchange Battle_Unit_Attack chooses');

  const navalState = ctx.presetToCardState('naval admission unit check', {
    version: 'mom_1.31', aUnitName: 'Galley', bUnitName: 'Trireme',
    a: { cityPosition: 'inner' }, b: { cityPosition: 'wall' },
    rangedCheck: true, rangedDist: 2, cityWalls: 'intact', wallOfFire: true,
    wallOfDarkness: true, heavenlyLight: true, cloudOfShadow: true,
  });
  const statedGlobals = JSON.stringify(navalState.globals);
  const naval = ctx.portResolvePrepared(ctx.portPrepareCards(navalState.a, navalState.b,
    navalState.globals, { trace: true }));
  assert(naval.supported && naval.a.dos.refusal.test === 'Sailing with a stated city'
    && naval.run.g.DGROUP.g_9284 === 1 && naval.run.g.DGROUP.num_cities === 1,
  'Sailing with supported city settings refuses the matchup and preserves the prepared city');
  const wards = ctx.portResolvePrepared(ctx.portPrepareCards(navalState.a, navalState.b,
    { ...navalState.globals, realmWard: 'life', spellWard: 'death' }));
  assert(!wards.supported && wards.unsupported.some(r => /realmWard/.test(r))
    && wards.unsupported.some(r => /spellWard/.test(r)),
  'Sailing never hides unsupported wards behind a supported zero result');
  assertEqual(JSON.stringify(navalState.globals), statedGlobals, 'matchups preserve fixed globals');
  let badWalls = null;
  try {
    ctx.portResolvePrepared(ctx.portPrepareCards(navalState.a, navalState.b,
      { ...navalState.globals, cityWalls: 'broken' }));
  } catch (error) { badWalls = error; }
  assert(badWalls && /city walls/.test(badWalls.message),
    'MoM 1.31: preparation rejects malformed city walls');

  const walkingState = ctx.presetToCardState('water refusal unit check', {
    version: 'mom_1.31', aUnitName: 'Trireme', b: { atk: 10, hp: 10, dmg: 1 },
    trueLight: true,
  });
  const walking = ctx.portResolvePrepared(ctx.portPrepareCards(walkingState.a, walkingState.b, walkingState.globals,
    { trace: true }));
  assert(walking.supported && walking.run.entryRefusal && walking.a.dos.refusal
    && walking.a.dos.refusal.test === 'FUN_9E979' && walking.run.attack === undefined
    && Object.keys(walking.a.dos.calls).length === 0 && Object.keys(walking.b.dos.calls).length === 0
    && walking.run.requests.some(r => r.key === 'trueLight' && r.stored) && walking.b.dmg === 1,
  'MoM 1.31: the water-excluded walker retains prepared casts and stated damage without attack calls');
  const zero = ctx.resolveCombat(walking.a, walking.b,
    { version: 'mom_1.31', isRanged: false, wallOfFire: false });
  assert(zero.refusal === walking.a.dos.refusal
    && zero.totalDmgToA.length === 1 && zero.totalDmgToA[0] === 1
    && zero.totalDmgToB.length === 1 && zero.totalDmgToB[0] === 1,
  'MoM 1.31: the already-ended matchup publishes certain zero damage on both sides');
  const zeroMeans = ctx.resolveCombat(walking.a, walking.b,
    { version: 'mom_1.31', outputMode: 'means' });
  assert(zeroMeans.refusal === zero.refusal && zeroMeans.meanDmgToA === 0
    && zeroMeans.meanDmgToB === 0 && zeroMeans.aRemHP === zero.aRemHP
    && zeroMeans.bRemHP === zero.bRemHP && !('totalDmgToA' in zeroMeans),
  'matrix means retain refusal identity and initial HP without publishing distributions');


  const shipDefender = portClick131(ctx, { atk: 1, hp: 4 },
    { identity: { templateId: 35, baseRace: 'Generic' }, atk: 6, def: 4, res: 4, hp: 10 });
  assert(shipDefender.run.g.grid.square === 0 && shipDefender.a.dos.refusal
    && shipDefender.a.dos.refusal.test === 'FUN_9E979',
  'MoM 1.31: Sailing on card B also states water and excludes a walking card A');
  // The direct click consumes one cell; the full redraw and fill remain its oracle.
  const filled = portClick131(ctx,
    { hp: 10, rtb: 1, rtbType: 'magic_c', cityPosition: 'inner', abilities: { ccFlight: true } },
    { hp: 10, cityPosition: 'wall' },
    { cityWalls: 'intact', rangedCheck: true, rangedDist: '2' });
  const oracle = ctx.dosMatchPreparedUnits(filled.run.preparedUnits.a,
    filled.run.preparedUnits.b, { trace: true, clickOracle: true });
  assertEqual(JSON.stringify(filled.run.attack), JSON.stringify(oracle.attack),
    'MoM 1.31: direct click preserves the native attack decision');
  assertEqual(JSON.stringify(filled.run.parameters), JSON.stringify(oracle.parameters),
    'MoM 1.31: direct click preserves the native attack parameters');
  assert(filled.run.log.every(row => !row.stack.includes('FUN_774FB')
    && !row.stack.includes('FUN_6D3EE') && !row.stack.includes('FUN_DC12F')),
  'MoM 1.31: production click avoids redraw, grid fill and movement path');
  const gridState = oracle.g;
  const gridWrites = oracle.log.filter(row => row.family === 'combat_grid');
  assert(gridState.combat_grid.every(row => row.cell.every(Number.isInteger))
    && gridWrites.length >= gridState.combat_grid.flatMap(row => row.cell).length
    && gridWrites.every(row => row.stack.includes('FUN_6D3EE')
      && row.site.startsWith('FUN_6D3EE@mom131:')),
  'MoM 1.31: oracle click-grid cells retain native fill provenance');
  const preparationLog = filled.run.preparedUnits.a.log;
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
