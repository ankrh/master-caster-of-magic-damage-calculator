// The MoM 1.31 click as the native card resolves it (`dosNativeCard`, `Calculator/dos_card.js`):
// the attack calls its click decode reads (`dosNativeCardClick`), the refusals the card states,
// and the engine module's deadline and sampling of an admitted plan; and the CoM2 click's deadline
// and sampling (`native_click_solve`, `native_click_sample`, native/caster/click.c and sampler.c).

'use strict';

const fs = require('fs');
const path = require('path');
const { assert, assertEqual, nativeClick131, portClick131, portCard131, portGlobals131,
} = require('./assertions');
const { evalInContext } = require('../calculator_sources');

// The engine module's sampling of an admitted plan (`native_plan_sample`, native/plan_sample.c), on
// which the matrix worker estimates a cell whose exact solve stopped.
function runNativeSampleChecks(ctx) {
  const wasm = ctx.nativeEngineInstance(ctx.nativeEngineModuleNow('mom_1.31'), 'mom_1.31');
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
  const { pair: PAIR, solve: SOLVE } = evalInContext(ctx, 'NATIVE_STATUS');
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
  assert(traps(() => wasm.native_plan_solve(-1)), 'solving without an admitted plan fails loudly');
}

// The card of the prepared units `a` and `b` (`dosNativeCard`), with the click's own views.
function nativeCard(ctx, a, b) {
  const card = ctx.dosNativeCard({ a, b });
  assert(card.supported, 'the prepared card is computed');
  return card;
}

// MoM 1.31's click as the native card resolves it: the figures `BU_ProcessAttack` rolls with,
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
  assert(!gateMatch.result.refusal && gateMatch.result.exchange,
    'abstract city geometry retains native gate admission');
  const impossibleMatch = makeMatch({ cityPosition: 'outside' }, { cityPosition: 'inner' },
    { heavenlyLight: true });
  assert(!impossibleMatch.result.refusal && impossibleMatch.result.invalid.length === 1
    && impossibleMatch.result.invalid[0].test === 'city positions'
    && !impossibleMatch.result.exchange,
  'independently stated city retains impossible category-distance invalid matchup');
  const ignoredPositions = makeMatch({ cityPosition: 'outside' }, { cityPosition: 'inner' });
  assert(!ignoredPositions.result.refusal && ignoredPositions.result.exchange,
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
    const [invalid] = card.result.invalid;
    assert(!card.result.refusal && invalid && (city ? invalid.test === 'Sailing with a stated city'
      : invalid.test === 'FUN_9E979'), 'city and water participation name their actual invalid matchup');
    assertEqual(card.a.atk, pa.battle.melee, 'refused matchups retain the prepared stats');
    assert(card.a.modifierTraces === pa.modifierTraces,
      'refused matchups retain the prepared modifier chain');
  }
  const island = rosterState('Floating Island', 'a');
  const fixedIsland = ctx.dosCreatePreparationContext(island, land, portGlobals131());
  const islandCard = nativeCard(ctx, ctx.dosPrepareUnit(island, 'a', fixedIsland),
    ctx.dosPrepareUnit(land, 'b', fixedIsland));
  assert(islandCard.result.invalid.length && islandCard.result.invalid[0].test === 'FUN_75D93',
    'the loader special transport exclusion survives standalone preparation');

  const source = portCard131(ctx, 'a', { atk: 2, hp: 10, abilities: { fear: true } });
  const target = portCard131(ctx, 'b', { hp: 10 });
  const context = ctx.dosCreatePreparationContext(source, target, portGlobals131());
  const preparedSource = ctx.dosPrepareUnit(source, 'a', context, { trace: true });
  const preparedTarget = ctx.dosPrepareUnit(target, 'b', context, { trace: true });
  const first = nativeCard(ctx, preparedSource, preparedTarget);
  const firstClick = nativeClick131(ctx, first);
  const originalClick = JSON.stringify([first.result, firstClick]);
  const protectedTarget = ctx.dosPrepareUnit(portCard131(ctx, 'b',
    { hp: 10, abilities: { deathImmunity: true } }), 'b', context, { trace: true });
  const second = nativeCard(ctx, preparedSource, protectedTarget);
  assert(firstClick.a.fear.roll && !nativeClick131(ctx, second).a.fear.roll,
    'fear eligibility is queried per opponent from the same prepared source');
  assertEqual(JSON.stringify([first.result, firstClick]), originalClick,
    'a later card leaves an earlier card\'s result, click and chains unchanged');

  const healMatch = makeMatch({ figs: 1, hp: 4, atk: 1,
    dosSpecial: { magnitude: 1, flags: { lifeSteal: true } } }, { atk: 0, res: 5 });
  const healClick = nativeClick131(ctx, healMatch);
  assertEqual(JSON.stringify(healClick.a.healingSource), JSON.stringify({ Max_Figures: 1 }),
    'the healing side carries the heal\'s one input the cell record lacks, its figure count');
  assert(healClick.b.healingSource === null,
    'a side that does not heal carries no healing context');

  const ranged = (aFields, bFields) => nativeClick131(ctx, portClick131(ctx,
    { atk: 1, hp: 4, rtbType: 'missile', rtb: 4, ...aFields }, { hp: 4, ...bFields },
    { rangedCheck: true, rangedDist: '2' })).a.calls.ranged;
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
  const thrown = nativeClick131(ctx, portClick131(ctx, { atk: 1, hp: 4, rtbType: 'thrown', rtb: 4 },
    { hp: 4, def: 4, abilities: { weaponImmunity: true } })).a.calls.shared;
  assertEqual(thrown.defense_special, 4, 'MoM 1.31: Thrown does not reach Weapon Immunity');
  // The melee To Hit takes the defender's To Block (131:0x99C21..0x99C41) and Invisibility's
  // -1 (131:0x99CC4); the counterattack is the defender's own call.
  const melee = nativeClick131(ctx, portClick131(ctx, { atk: 1, hp: 4 },
    { hp: 4, abilities: { lucky: true, invisibility: true } }));
  assertEqual(melee.a.calls.melee.to_hit, -2,
    'MoM 1.31: the defender\'s Lucky To Block and Invisibility each cost the melee To Hit 1');
  assertEqual(melee.b.calls.melee.counterattack_flag, 1,
    'MoM 1.31: the defender\'s melee call is its counterattack');

  // A refused click publishes its refusal and certain zero damage to both sides.
  const zeroDamage = result => Object.values(result.sides)
    .every(({ damage }) => damage.length === 1 && damage[0] === 1);
  // `Battle_Unit_Attack` refuses a shot `Check_Attack_Ranged` does not report visible
  // (131:0x9ADD0) before any attack call, and the refusal names the test: here Wall of Darkness
  // hides a defender inside the city from an attacker outside it (131:0x877EA..0x87809).
  const unseenCard = portClick131(ctx, { atk: 1, hp: 4, rtbType: 'missile', rtb: 4 },
    { hp: 4, cityPosition: 'wall' },
    { rangedCheck: true, rangedDist: '3', wallOfDarkness: true });
  const unseen = unseenCard.result;
  assert(!nativeClick131(ctx, unseenCard).a.calls.ranged && unseen.refusal
    && unseen.refusal.test === 'Battle_Unit_Attack'
    && /Check_Attack_Ranged/.test(unseen.refusal.detail),
  'MoM 1.31: a shot Wall of Darkness hides is refused on Check_Attack_Ranged, with no call');
  assert(zeroDamage(unseen),
    'MoM 1.31: the refused click publishes its refusal and no damage to either side');
  assert(!unseen.invalid.length && unseen.refusal.message.startsWith('Attack refused: '),
  'MoM 1.31: a refusal once both units stand on the battlefield is a refused attack');
  // A saved/offered distance remains stated even when native squares cannot realize it.
  // Numeric fixtures cannot see whether the refusal carries its geometry sources.
  const impossible = portClick131(ctx, { hp: 10, rtbType: 'magic_c', rtb: 1 }, { hp: 10 },
    { rangedCheck: true, rangedDist: '99' }).result;
  const [beyond] = impossible.invalid;
  assert(!impossible.refusal && impossible.invalid.length === 1
    && /^Invalid matchup: .*distance 99/.test(ctx.dosInvalidMatchupMessage(impossible.invalid))
    && /Range_To_Battle_Unit.*0x9B53F.*0x9B585/.test(beyond.detail)
    && /grid bounds.*0xDB876.*0xDB890/.test(beyond.detail)
    && zeroDamage(impossible),
  'MoM 1.31: impossible offered distance remains stated and publishes a sourced zero-damage invalid matchup');
  // An invisible defender two squares off, with no Illusion Immunity on the other side, is
  // hidden from the click's grid by the redraw (131:0x7BF54, 0x6D61B): its square keeps the
  // fill's 0xFE (131:0x6D56C), and the click handler stops before `Battle_Unit_Attack`.
  const hiddenCard = portClick131(ctx, { atk: 1, hp: 4, rtbType: 'missile', rtb: 4 },
    { hp: 4, abilities: { invisibility: true } }, { rangedCheck: true, rangedDist: '2' });
  const hidden = hiddenCard.result;
  assert(!nativeClick131(ctx, hiddenCard).a.calls.ranged && hidden.refusal
    && hidden.refusal.site === 'Combat_Click_Grid_Square@mom131:0x6D3C1'
    && /Image_Effect 5/.test(hidden.refusal.detail),
  'MoM 1.31: a click on a defender the redraw hides is refused at the grid, with no call');
  // CoM 1's grid fill makes the defender's square (1,0) a move target for a Teleporting or
  // Merging attacker (com1:0x6D695), so a refused click names the test of the pair below it: a
  // Merging Great Wyrm cannot reach a flying Sky Drake in melee (com1:0x6D30F).
  const wyrmState = ctx.presetToCardState('merging melee on a flier unit check', {
    version: 'com_6.08', aUnitName: 'Great Wyrm', bUnitName: 'Sky Drake' });
  const wyrm = ctx.dosNativeCard(ctx.portPrepareCards(wyrmState.a, wyrmState.b,
    wyrmState.globals, { trace: true }));
  assert(wyrm.supported && wyrm.result.refusal
    && wyrm.result.refusal.site === 'Combat_Click_Grid_Square@com1:0x6D30F'
    && zeroDamage(wyrm.result),
  'CoM 1: a Merging attacker\'s melee click on a flier is refused for the flier, not the move target');
  // The attacker's Illusion Immunity reveals the defender to the grid (131:0x7BEF2, 0x7BF1A)
  // and lets the shot through `Check_Attack_Ranged` (131:0x877AC).
  const seeing = portClick131(ctx,
    { atk: 1, hp: 4, rtbType: 'missile', rtb: 4, abilities: { illusionImmunity: true } },
    { hp: 4, abilities: { invisibility: true } }, { rangedCheck: true, rangedDist: '2' });
  assert(nativeClick131(ctx, seeing).a.calls.ranged && !seeing.result.refusal,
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
    const admission = ctx.dosNativeCellResultReader(ctx.nativeEngineRoutines(state.globals.version)).admission();
    return { card, imageEffects: admission.click.imageEffects };
  };
  const wall = wallClick({});
  const wallClickView = nativeClick131(ctx, wall.card);
  assert(wall.card.supported && wall.card.result.refusal.wall
    && /targets the wall, not the hidden unit/.test(wall.card.result.refusal.message)
    && !wall.card.result.exchange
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
  // At adjacency the engine chooses the exchange. A click it makes the other kind of attack than
  // the Ranged attack control states is refused, naming the statement that chose it (CLAUDE.md,
  // *Rulings*); one it makes the stated kind is admitted, and the view names that statement.
  const weakShooter = { atk: 6, hp: 4, rtbType: 'missile', rtb: 2 };
  const adjacentRanged = portClick131(ctx, weakShooter, { hp: 4 },
    { rangedCheck: true, rangedDist: '1' });
  const converted = adjacentRanged.result.refusal;
  assert(converted && !adjacentRanged.result.exchange
    && converted.site === 'Battle_Unit_Attack@mom131:0x9AE55'
    && /would make this ranged attack a melee attack/.test(converted.message)
    && adjacentRanged.result.phases.length === 0,
  'MoM 1.31: a ranged click Battle_Unit_Attack makes a melee exchange is refused');
  const adjacentMelee = portClick131(ctx, weakShooter, { hp: 4 });
  const { exchange } = adjacentMelee.result;
  assert(!adjacentMelee.result.refusal && !exchange.ranged
    && nativeClick131(ctx, adjacentMelee).a.calls.melee
    && exchange.site === 'Battle_Unit_Attack@mom131:0x9AE55',
  'MoM 1.31: a melee click at adjacency is the melee exchange Battle_Unit_Attack chooses');
  const strongShooter = portClick131(ctx, { atk: 2, hp: 4, rtbType: 'missile', rtb: 6 },
    { hp: 4 });
  // A melee click is made with the attacker's shots spent (CLAUDE.md, *Rulings*), so a shooter
  // that would shoot with shots left melees.
  assert(!strongShooter.result.refusal && !strongShooter.result.exchange.ranged
    && nativeClick131(ctx, strongShooter).a.calls.melee
    && strongShooter.result.exchange.site === 'Battle_Unit_Attack@mom131:0x9AE55',
  'MoM 1.31: a melee click by a shooter is made with its shots spent, so it melees');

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
  const navalContext = ctx.dosCreatePreparationContext(navalState.a, navalState.b,
    navalState.globals);
  assert(naval.supported && naval.result.invalid[0].test === 'Sailing with a stated city'
    && ['a', 'b'].every(side => {
      const { DGROUP } = ctx.dosNativePreparation(navalState[side], side, navalContext,
        { engineState: true }).state;
      return DGROUP.g_9284 === 1 && DGROUP.num_cities === 1;
    }),
  'Sailing with supported city settings refuses the matchup and preserves the prepared city');
  const wards = ctx.dosNativeCard(ctx.portPrepareCards(navalState.a, navalState.b,
    { ...navalState.globals, flyingFortress: true }));
  assert(!wards.supported && wards.unsupported.some(r => /^Flying Fortress is not available/.test(r)),
  'Sailing never hides an unsupported global behind a supported zero result');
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
  assert(walking.supported && walking.result.invalid.length
    && walking.result.invalid[0].test === 'FUN_9E979'
    && Object.values(nativeClick131(ctx, walking)).every(half => !Object.keys(half.calls).length)
    && ctx.dosPreparedRequestOutcomes(walkingPrepared.a, walkingPrepared.b)
      .some(r => r.key === 'trueLight' && r.stored) && walking.b.dmg === 1,
  'MoM 1.31: the water-excluded walker retains prepared casts and stated damage without attack calls');
  assert(zeroDamage(walking.result),
    'MoM 1.31: the already-ended matchup publishes certain zero damage on both sides');

  const shipDefender = portClick131(ctx, { atk: 1, hp: 4 },
    { identity: { templateId: 35, baseRace: 'Generic' }, atk: 6, def: 4, res: 4, hp: 10 }).result;
  assert(shipDefender.invalid.length && shipDefender.invalid[0].test === 'FUN_9E979',
    'MoM 1.31: Sailing on card B also states water and excludes a walking card A');

  // A summon that neither flies nor is Non-Corporeal, on either card, in a water battle.
  for (const [aUnitName, bUnitName, side] of [['Earth Elemental', 'Trireme', 'Attacker'],
    ['Trireme', 'Earth Elemental', 'Defender']]) {
    const summonState = ctx.presetToCardState('water summon unit check',
      { version: 'mom_1.31', aUnitName, bUnitName });
    const summon = ctx.dosNativeCard(ctx.portPrepareCards(summonState.a, summonState.b,
      summonState.globals)).result;
    assert(!summon.refusal && summon.invalid.length === 1
      && summon.invalid[0].test === 'combat spellbook'
      && summon.invalid[0].reason.startsWith(`the ${side} is summoned`) && zeroDamage(summon),
    `MoM 1.31: a walking combat summon as the ${side} is an invalid matchup in a water battle`);
  }
}

// --- The sites at which a request is refused or left unstored (DOS_REQUEST_REFUSALS,
// Calculator/dos_sites.js) ---
//
// A static enumeration of every address the native preparation can store as the site of a request
// it did not apply. `run_request` and `run_overland_request` (native/prepare.c) store only the
// target screen's and the overland cast's `refused` and the combat resolver's `site`, and
// `undead_marker` its Ruling's `refusal`, a RULING_REFUSAL_<name> named `ruling:<name>`, and CoM 1's
// `animated_earlier` the address of the Animate Dead test its admission returns. The scan
// follows each value a `refused` takes in native/combat_casts.c's `Combat_Spell_Target_Screen`
// and in native/overland.c, through the `CLEAR` and `FAIL` macros, the overland screen's test
// tables and `Apply_Chaos_Channels`' returns (native/unitcalc.c); and each `Resolution` that
// native/combat_casts.c builds, whose initializer states its site. A value it cannot follow halts,
// so a new kind of refusal or unstored cast cannot pass unseen. Each build's sites are scanned on
// the sources as that build compiles them, its `#if BUILD` arms kept and the others' dropped, and
// named by its annotation token (`<build>:0x<ADDRESS>`, dosNativeOutcomes).
const NATIVE_DIR = path.join(__dirname, '..', '..', 'native');
// The builds whose request sites the table explains, by the module's BUILD token, with each
// one's annotation token.
const REQUEST_SITE_BUILDS = Object.freeze({ MOM131: '131', CP160: '160', COM1: 'com1' });
// `text` as the build `build` (a BUILD token) compiles it: each `#if`/`#elif` on `BUILD == <token>`
// conditions joined by `||` keeps its arm where it holds; any other condition halts.
function buildArms(text, build) {
  const holds = condition => condition.split('||').map(term => {
    const m = /^\s*BUILD\s*==\s*([A-Z0-9_]+)\s*$/.exec(term);
    if (!m) throw new Error(`resolution_steps: the condition '${condition}' is not one the scan reads.`);
    return m[1] === build;
  }).some(Boolean);
  const stack = [];
  const out = [];
  for (const line of text.split('\n')) {
    const directive = /^\s*#\s*(if|elif|else|endif)\b(.*)$/.exec(line);
    if (!directive) {
      out.push(stack.every(frame => frame.active) ? line : '');
      continue;
    }
    const [, kind, rest] = directive;
    if (kind === 'if') {
      const active = holds(rest);
      stack.push({ active, taken: active });
    } else if (kind === 'elif' || kind === 'else') {
      const frame = stack[stack.length - 1];
      if (!frame) throw new Error(`resolution_steps: #${kind} without #if.`);
      frame.active = !frame.taken && (kind === 'else' || holds(rest));
      frame.taken = frame.taken || frame.active;
    } else if (!stack.pop()) throw new Error('resolution_steps: #endif without #if.');
    out.push('');
  }
  if (stack.length) throw new Error('resolution_steps: an #if is not closed.');
  return out.join('\n');
}
const nativeText = (file, build) => buildArms(fs.readFileSync(path.join(NATIVE_DIR, file), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''), build);
// The body of the C function `name` in `text`, braces included.
function cFunctionBody(text, name) {
  const head = new RegExp(`\\bstatic[^;{}]*\\b${name}\\s*\\([^)]*\\)\\s*\\{`).exec(text);
  assert(head, `the native function ${name} is found`);
  const start = head.index + head[0].length - 1;
  for (let i = start, depth = 0; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return text.slice(start, i + 1);
  }
  throw new Error(`resolution_steps: ${name}'s body does not close.`);
}
// The address literal `literal` as the outcome of the build whose annotation token is `annotation`
// names it (dosNativeOutcomes, dos_prepare.js).
const siteIn = annotation => literal =>
  `${annotation}:0x${parseInt(literal, 16).toString(16).toUpperCase()}`;
// The last address of each entry of the C table initializer `name` in `text`, as `siteOf` names it.
function cTableSites(text, name, siteOf) {
  const table = new RegExp(`\\b${name}\\[\\]\\s*=\\s*\\{([\\s\\S]*?)\\};`).exec(text);
  assert(table, `the native table ${name} is found`);
  return [...table[1].matchAll(/\{[^{}]*?(0x[0-9A-Fa-f]+)\s*\}/g)].map(m => siteOf(m[1]));
}
// The values `refused` is assigned in `text`, each as the sites it can carry; `follow` maps an
// assigned expression that is not an address literal to its sites, or [] for no site.
function refusedAssignments(text, follow, where, siteOf) {
  const sites = [];
  for (const [, value] of text.matchAll(/\brefused\s*=(?!=)\s*([A-Za-z_]\w*\s*\(|[^;,}]+)/g)) {
    const expression = value.replace(/\s+/g, '');
    if (/^0x[0-9A-Fa-f]+$/.test(expression)) sites.push(siteOf(expression));
    else if (expression in follow) sites.push(...follow[expression]);
    else throw new Error(`resolution_steps: ${where} assigns refused=${expression}, which the `
      + 'refusal-site scan cannot follow.');
  }
  return sites;
}
// The arguments of each use of the macro `name` in `text`, its `#define` excepted.
const macroArguments = (text, name) => [...text.replace(/^\s*#define.*$/gm, '')
  .matchAll(new RegExp(`\\b${name}\\(([^)]*)\\)`, 'g'))].map(m => m[1].trim());
// The site of each `Resolution` native/combat_casts.c builds that is not stored. Every one is a
// designated initializer, `{.stored=1,.site=0}` or `{.stored=0,.site=<address>}`, and no member
// is assigned elsewhere.
function nativeUnstoredSites(casts, siteOf) {
  const initializer = /(?:\(Resolution\)|\bResolution\s+\w+\s*=)\s*\{([^}]*)\}/g;
  const sites = [];
  const inits = [...casts.matchAll(initializer)].map(m => m[1].replace(/\s+/g, ''));
  assert(inits.length > 0, 'native/combat_casts.c builds a Resolution');
  for (const init of inits) {
    const stored = /^\.stored=1,\.site=0$/.test(init);
    const unstored = /^\.stored=0,\.site=(0x[0-9A-Fa-f]+)$/.exec(init);
    if (!stored && !unstored) {
      throw new Error(`resolution_steps: a Resolution is built as {${init}}, which the site scan `
        + 'cannot follow.');
    }
    if (unstored) sites.push(siteOf(unstored[1]));
  }
  assert(!/\.(?:stored|site)\s*=(?!=)/.test(casts.replace(initializer, '')),
    'no Resolution member is assigned outside an initializer');
  return sites;
}

function nativeRequestSites(build) {
  const siteOf = siteIn(REQUEST_SITE_BUILDS[build]);
  const prepare = nativeText('prepare.c', build);
  const stores = [...prepare.matchAll(/outcome_site\[[^\]]*\]\s*=([^;]*);/g)]
    .map(m => m[1].replace(/\s+/g, ''));
  // Every build names its Ruling's refusal on a unit summoned during the combat
  // (`run_summoned_request`). CoM 1's combat stage also restores a return's own site after
  // taking its stores back (`site`), and names its Ruling's refusal after a return
  // (`run_recast_after_return`); its Animated earlier names the test its admission returns
  // (`animated_earlier`, `refused`).
  const returnStores = ['RULING_REFUSAL_SUMMONED_OVERLAND_ONLY', ...(build === 'COM1'
    ? ['(uint32_t)refused', 'RULING_REFUSAL_RETURN_CLEARED', 'site'] : [])];
  assertEqual(JSON.stringify(stores.sort()), JSON.stringify(['(uint32_t)cast.refused',
    '(uint32_t)refusal', '(uint32_t)resolved.site', '(uint32_t)screen.refused', '0',
    ...returnStores].sort()),
  'a request\'s site is the screen\'s, the overland cast\'s, the resolver\'s, the Undead '
    + 'marker\'s, the summoned unit\'s Ruling\'s, a CoM 1 return\'s or Animated earlier\'s '
    + 'refusal, and a stored overland '
    + 'request\'s none');
  const returnRulings = ['ruling:SUMMONED_OVERLAND_ONLY',
    ...(build === 'COM1' ? ['ruling:RETURN_CLEARED'] : [])];
  // CoM 1's Animated earlier: each address its admission returns, which `animated_earlier`
  // stores as its `refused`.
  const animatedSites = [];
  if (build === 'COM1') {
    const stage = cFunctionBody(prepare, 'animated_earlier');
    const assignedRefusal = [...stage.matchAll(/\brefused\s*=(?!=)\s*([^;]+);/g)]
      .map(m => m[1].replace(/\s+/g, ''));
    assertEqual(JSON.stringify(assignedRefusal), JSON.stringify(['animated_earlier_refusal(g,in)']),
      'Animated earlier\'s refusal is its admission\'s');
    const animatedAdmission = cFunctionBody(prepare, 'animated_earlier_refusal');
    for (const [, value] of animatedAdmission.matchAll(/\breturn\s+([^;]+);/g)) {
      if (value.trim() === '0') continue;
      if (!/^0x[0-9A-Fa-f]+$/.test(value.trim())) {
        throw new Error(`resolution_steps: animated_earlier_refusal returns ${value}, which the `
          + 'refusal-site scan cannot follow.');
      }
      animatedSites.push(siteOf(value.trim()));
    }
  }
  // The Undead marker's refusals: each RULING_REFUSAL_<name> its admission returns, which
  // `undead_marker` stores as its `refusal` and dosNativeOutcomes names `ruling:<name>`.
  const marker = cFunctionBody(prepare, 'undead_marker');
  const assigned = [...marker.matchAll(/\brefusal\s*=(?!=)\s*([^;]+);/g)]
    .map(m => m[1].replace(/\s+/g, ''));
  assertEqual(JSON.stringify(assigned), JSON.stringify(['undead_marker_refusal(g,in)']),
    'the Undead marker\'s refusal is its admission\'s');
  const admission = cFunctionBody(prepare, 'undead_marker_refusal');
  const rulingSites = [...admission.matchAll(/\breturn\s+([^;]+);/g)].flatMap(m => {
    const value = m[1].trim();
    if (value === '0') return [];
    const ruling = /^RULING_REFUSAL_([A-Z_]+)$/.exec(value);
    if (!ruling) {
      throw new Error(`resolution_steps: undead_marker_refusal returns ${value}, which the `
        + 'refusal-site scan cannot follow.');
    }
    return [`ruling:${ruling[1]}`];
  });
  assert(/screen=[^;]*Combat_Spell_Target_Screen\(/.test(prepare.replace(/\s+/g, ''))
    && /cast=OverlandCast_B29D4\(/.test(prepare.replace(/\s+/g, ''))
    && /Resolutionresolved=Spell_Resolve\(/.test(prepare.replace(/\s+/g, '')),
  'the screen, the cast and the resolution are Combat_Spell_Target_Screen\'s, '
    + 'OverlandCast_B29D4\'s and Spell_Resolve\'s');

  const casts = nativeText('combat_casts.c', build);
  const screen = cFunctionBody(casts, 'Combat_Spell_Target_Screen');
  const clears = macroArguments(screen, 'CLEAR');
  assert(clears.every(arg => /^0x[0-9A-Fa-f]+$/.test(arg)), 'every CLEAR names an address');
  const screenSites = refusedAssignments(screen,
    { '(site)': clears.map(siteOf), refused: [], 0: [] }, 'Combat_Spell_Target_Screen', siteOf);
  // CoM 1's no-unit arm, which the screen returns for a clicked square that holds no unit.
  if (build === 'COM1') {
    screenSites.push(...refusedAssignments(cFunctionBody(casts, 'F457_4_target_screen_no_unit_arm'),
      { refused: [], 0: [] }, 'F457_4_target_screen_no_unit_arm', siteOf));
  }

  const overland = nativeText('overland.c', build);
  const fails = macroArguments(overland, 'FAIL');
  const tables = { 'F404_SCREEN_TESTS[i].site': cTableSites(overland, 'F404_SCREEN_TESTS', siteOf),
    'F404_SCREEN_TYPE_TESTS[i].site': cTableSites(overland, 'F404_SCREEN_TYPE_TESTS', siteOf) };
  const failSites = fails.flatMap(arg => {
    if (/^0x[0-9A-Fa-f]+$/.test(arg)) return [siteOf(arg)];
    if (arg in tables) return tables[arg];
    throw new Error(`resolution_steps: FAIL(${arg}) names no address the scan can follow.`);
  });
  const chaos = cFunctionBody(nativeText('unitcalc.c', build), 'Apply_Chaos_Channels');
  const chaosSites = [...chaos.matchAll(/\breturn\s+([^;]+);/g)].map(m => m[1].trim())
    .filter(value => value !== '0').map(value => {
      if (!/^0x[0-9A-Fa-f]+$/.test(value)) {
        throw new Error(`resolution_steps: Apply_Chaos_Channels returns ${value}.`);
      }
      return siteOf(value);
    });
  const overlandSites = refusedAssignments(overland, { failed: failSites, 'pick.refused': [],
    'cast.refused': [], refused: [], 0: [], 'Apply_Chaos_Channels(': chaosSites }, 'overland.c',
    siteOf);
  return new Set([...screenSites, ...overlandSites, ...nativeUnstoredSites(casts, siteOf),
    ...rulingSites, ...returnRulings, ...animatedSites]);
}

function runRequestSiteChecks(ctx) {
  const native = [...new Set(Object.keys(REQUEST_SITE_BUILDS)
    .flatMap(build => [...nativeRequestSites(build)]))].sort();
  const table = Object.keys(evalInContext(ctx, 'DOS_REQUEST_REFUSALS')).sort();
  assertEqual(JSON.stringify(table), JSON.stringify(native),
    'the request site table explains exactly the sites the native preparation can name');
  // Every entry with a fixed reason explains it in plain words (noEffectExplanation halts on text
  // that reads as code).
  const plain = evalInContext(ctx, `Object.values(DOS_REQUEST_REFUSALS)
    .filter(reason => typeof reason === 'string')
    .every(reason => noEffectExplanation(reason).message)`);
  assert(plain, 'every request site with a fixed reason is explained without code');
  // A probe's outcome that was refused or left unstored names its site as the table keys it:
  // card b's unit, with the fields `fields`, prepared beside a default card a.
  const explain = evalInContext(ctx, 'dosRequestExplanation');
  const unapplied = fields => {
    const card = portCard131(ctx, 'b', fields);
    const fixed = ctx.dosCreatePreparationContext(portCard131(ctx, 'a'), card, portGlobals131());
    return ctx.dosPrepareUnit(card, 'b', fixed).requests.filter(outcome => !outcome.stored);
  };
  const named = (fields, key, kind, site) => {
    const outcomes = unapplied(fields);
    return outcomes.length === 1 && outcomes[0].key === key && outcomes[0][kind] === site
      && explain(outcomes[0]).message.startsWith('No effect: ');
  };
  assert(named({ abilities: { ironSkin: true, stoneSkin: true } }, 'stoneSkin', 'refused',
    '131:0xB311D'), 'MoM 1.31: Stone Skin beside Iron Skin is refused at the explained site 0xB311D');
  // The curse Ruling's die passes a resistance of 9 and no higher (curse_roll); Warp Creature's
  // modifier is -1 (DOS_SPELL_ADJUSTMENTS_131).
  assert(named({ res: 10, abilities: { vertigo: true } }, 'vertigo', 'unstored', '131:0x822AD')
    && unapplied({ res: 9, abilities: { vertigo: true } }).length === 0,
  'MoM 1.31: Vertigo on resistance 10 is left unstored at the explained site 0x822AD, and lands '
    + 'on 9');
  assert(named({ res: 11, abilities: { warpAttack: true } }, 'warpAttack', 'unstored',
    '131:0x82DA0') && unapplied({ res: 10, abilities: { warpAttack: true } }).length === 0,
  'MoM 1.31: Warp Creature on resistance 11 is left unstored at the explained site 0x82DA0, and '
    + 'lands on 10');
  assert(named({ abilities: { enchantment_magicImmunity: true, mindStorm: true } }, 'mindStorm',
    'unstored', '131:0x8246B'),
  'MoM 1.31: Mind Storm beside Magic Immunity is left unstored at the explained site 0x8246B');
  // A Ruling's refusal is named `ruling:<name>`, and its message gives the Ruling's reason.
  const deathMarked = unapplied({ identity: { baseFantastic: true, baseRace: 'Death' },
    abilities: { undead: true } });
  assert(deathMarked.length === 1 && deathMarked[0].key === 'undead'
    && deathMarked[0].refused === 'ruling:UNDEAD_DEATH_RACE'
    && /no game path makes this unit undead/.test(explain(deathMarked[0]).message),
  'MoM 1.31: the Undead marker on a Fantastic Death unit is refused by its Ruling, explained');
}

// --- The hold-back before an implicit conversion (run_overland_stage, native/prepare.c) ---
//
// No MoM 1.31 request can make an implicit conversion's admission fail: the in-place
// conversions' tests read only what the conversions themselves write. In CP 1.60 one can: Magic
// Immunity, whose enchantment the battle record would carry, refuses Zombie Mastery's immunity
// test (160:0x9C3C9; cpMagicImmunityHoldBackProbe). The mechanism is checked in 1.31
// on a probe input: a Chaos Channels outcome packed as an ordinary first-stage request, whose
// mutation makes Lycanthropy's test (131:0xAD939) and Zombie Mastery's race test (0x9C3D0)
// refuse. Traced, on the roster card `name` of side a: the request's outcome, the unit and the
// trace's routine entries.
function holdBackProbe(ctx, name) {
  const run = evalInContext(ctx, `name => {
    const state = applyVersionGating(applyRosterUnit(presetDefaultCardState('a', 'mom_1.31'),
      rosterRecordsForVersion('mom_1.31').find(r => r.name === name), 'mom_1.31'), 'mom_1.31');
    state.abilities = { ...state.abilities, ccDefense: true };
    const context = dosCreatePreparationContext(state, presetDefaultCardState('b', 'mom_1.31'),
      ${JSON.stringify(portGlobals131())});
    const input = dosPreparationInput(state, 'a', context);
    const i = input.requests.findIndex(request => request.key === 'ccDefense');
    input.requests[i] = { ...input.requests[i], conversion: false };
    input.source.requests[i] = { ...input.source.requests[i], conversion: false };
    const wasm = nativeEngineRoutines('mom_1.31');
    const bytes = dosNativePreparationBytes(input.source);
    new Uint8Array(wasm.memory.buffer, wasm.native_prep_input(), bytes.length).set(bytes);
    nativeCall(wasm, 'native_prepare_unit', [1]);
    const engine = dosNativeEngineState(wasm, DOS_NATIVE_PREPARED_PARTS);
    return { outcome: DOS_NATIVE_REQUEST_OUTCOMES[engine.outcome[i]],
      site: engine.outcome_site[i], stage: engine.outcome_stage[i],
      unit: engine._UNITS[engine.BATTLE_UNIT[0].unit_idx],
      entered: nativeTrace(wasm).filter(e => e.kind === 'ENTER').map(e => e.routine) };
  }`);
  return run(name);
}

// CP 1.60's roster card `name` of side a marked with Magic Immunity, prepared traced: the
// request's outcome, the unit and the trace's routine entries.
function cpMagicImmunityHoldBackProbe(ctx, name) {
  const run = evalInContext(ctx, `name => {
    const version = 'mom_cp_1.60.00';
    const state = applyVersionGating(applyRosterUnit(presetDefaultCardState('a', version),
      rosterRecordsForVersion(version).find(r => r.name === name), version), version);
    state.abilities = { ...state.abilities, enchantment_magicImmunity: true };
    const context = dosCreatePreparationContext(state, presetDefaultCardState('b', version),
      ${JSON.stringify(portGlobals131({ version: 'mom_cp_1.60.00' }))});
    const input = dosPreparationInput(state, 'a', context);
    const i = input.requests.findIndex(request => request.key === 'magicImmunity');
    const wasm = nativeEngineRoutines(version);
    const bytes = dosNativePreparationBytes(input.source);
    new Uint8Array(wasm.memory.buffer, wasm.native_prep_input(), bytes.length).set(bytes);
    nativeCall(wasm, 'native_prepare_unit', [1]);
    const engine = dosNativeEngineState(wasm, DOS_NATIVE_PREPARED_PARTS);
    return { outcome: DOS_NATIVE_REQUEST_OUTCOMES[engine.outcome[i]],
      stage: engine.outcome_stage[i],
      unit: engine._UNITS[engine.BATTLE_UNIT[0].unit_idx],
      entered: nativeTrace(wasm).filter(e => e.kind === 'ENTER').map(e => e.routine) };
  }`);
  return run(name);
}

function runConversionHoldBackChecks(ctx) {
  const zombies = cpMagicImmunityHoldBackProbe(ctx, 'Zombies');
  assert(zombies.outcome === 'STORED' && zombies.stage === 1 && zombies.unit.type === 0xAE
    && (zombies.unit.enchantments & 0x00080000) !== 0,
  'CP 1.60: Magic Immunity on a roster Zombies card is held back past Zombie Mastery, whose '
    + 'immunity test (160:0x9C3C9) it would refuse, and stored after it');
  assertEqual(zombies.entered.filter(r => r === 'Post_Combat_Zombie_Mastery_Branch').length, 1,
    'CP 1.60: the trials of Post_Combat_Zombie_Mastery_Branch leave no trace');
  const spearmen = cpMagicImmunityHoldBackProbe(ctx, 'High Men Spearmen');
  assert(spearmen.outcome === 'STORED' && spearmen.stage === 0,
    'CP 1.60: on High Men Spearmen, with no implicit conversion, Magic Immunity is stored in the '
      + 'first stage');

  const count = (list, routine) => list.filter(name => name === routine).length;
  const plain = holdBackProbe(ctx, 'High Men Spearmen');
  assert(plain.outcome === 'STORED' && plain.stage === 0 && (plain.unit.mutations & 0x04),
    'MoM 1.31 probe: on High Men Spearmen, with no implicit conversion, the outcome is stored in '
      + 'the first stage');
  for (const [name, routine, row] of [['Werewolves', 'Cast_Lycanthropy', 0xA8],
    ['Zombies', 'Post_Combat_Zombie_Mastery_Branch', 0xAE]]) {
    const held = holdBackProbe(ctx, name);
    assert(held.outcome === 'REFUSED' && held.site === 0xA4F82 && held.stage === 1,
      `MoM 1.31 probe: on ${name}, the outcome is held back past the in-place conversion and `
        + 'refused after it, the unit now Fantastic (131:0xA4F82)');
    assert(held.unit.type === row && !(held.unit.mutations & 0x3C),
      `MoM 1.31 probe: ${name}' conversion runs on the unit the held-back request left unchanged`);
    assertEqual(count(held.entered, routine), 1,
      `MoM 1.31 probe: the trials of ${routine} leave no trace; only the conversion is listed`);
    assertEqual(count(held.entered, 'Apply_Chaos_Channels'), 0,
      `MoM 1.31 probe: the held-back request's first-stage stores leave no trace on ${name}`);
  }
}

// --- The no-effect marks (dosNoEffectMarks, Calculator/dos_prepare.js) ---
//
// The marks of two cards with the fields `aFields` and `bFields` under the globals `globals`,
// prepared traced as the page prepares them, each `side:control`, and the marks themselves.
function noEffectMarks(ctx, aFields, bFields, globals = {}) {
  const a = portCard131(ctx, 'a', { hp: 10, ...aFields });
  const b = portCard131(ctx, 'b', { hp: 10, ...bFields });
  const fixed = portGlobals131(globals);
  const prepared = ctx.portPrepareCards(a, b, fixed, { trace: true });
  const marks = ctx.dosNoEffectMarks(a, b, fixed, prepared);
  return { keys: marks.map(mark => `${mark.side}:${mark.control}`).sort().join(' '), marks };
}

function runNoEffectMarkChecks(ctx) {
  const fantastic = { identity: { baseFantastic: true, baseRace: 'Chaos' } };
  // A refused request is explained by its site's reason; an admitted one that changes nothing the
  // click reads, by the attack's results being the same without it.
  const refused = noEffectMarks(ctx, { abilities: { ironSkin: true, stoneSkin: true } }, {});
  assert(refused.keys === 'a:stoneSkin' && refused.marks[0].message
    === 'No effect: Stone Skin cannot be cast on a unit that has Iron Skin.',
  'MoM 1.31: Stone Skin beside Iron Skin is marked once, with the reason it was refused');
  const guarded = noEffectMarks(ctx, { abilities: { missileImmunity: true, guardianWind: true } },
    {});
  assert(guarded.keys === 'a:guardianWind' && guarded.marks[0].message
    === 'No effect on this attack: its results are the same without Guardian Wind.',
  'MoM 1.31: Guardian Wind on a Missile Immune unit has no effect, though it is applied');
  const arms = noEffectMarks(ctx, { ...fantastic, abilities: { holyArms: true } }, {});
  assert(arms.keys === 'a:holyArms'
    && arms.marks[0].message
      === 'No effect on this attack: its results are the same without Holy Arms.',
    'MoM 1.31: Holy Arms on a Fantastic unit changes nothing');
  assertEqual(noEffectMarks(ctx, { abilities: { holyArms: true, lionheart: true } },
    { abilities: { crusade: true } }).keys, '',
  'MoM 1.31: Holy Arms and Lionheart on a normal unit and Crusade on another have an effect');
  // A global is judged on both cards; one the preparation does not read is the click's own.
  assertEqual(noEffectMarks(ctx, {}, {}, { trueLight: true, rangedCheck: true }).keys,
    'null:trueLight', 'MoM 1.31: True Light on two normal units has no effect; the Ranged '
      + 'attack control is not one preparation reads');
  assertEqual(noEffectMarks(ctx, {}, { identity: { baseFantastic: true, baseRace: 'Life' } },
    { trueLight: true }).keys, '', 'MoM 1.31: True Light on a Life unit has an effect');
  // The Weapon and Armor are judged at Normal: a Fantastic-type unit is stated with no weapon
  // quality, and CoM 1 refuses Orihalcon on a unit with none (native/translate.c).
  const weapon = noEffectMarks(ctx, { ...fantastic, weapon: 'magic' }, { weapon: 'magic' });
  assert(weapon.keys === 'a:weapon' && weapon.marks[0].message
    === 'No effect on this attack: its results are the same with Weapon at Normal.',
  'MoM 1.31: Magic weapons have no effect on a Fantastic unit, and have one on a normal unit');
  const com1Marks = (aUnitName, a) => {
    const states = ctx.presetToCardState('weapon and armor marks check', {
      version: 'com_6.08', aUnitName, bUnitName: 'High Men Spearmen', a });
    const prepared = ctx.portPrepareCards(states.a, states.b, states.globals, { trace: true });
    return ctx.dosNoEffectMarks(states.a, states.b, states.globals, prepared)
      .map(mark => `${mark.side}:${mark.control}`).sort().join(' ');
  };
  assertEqual(JSON.stringify([com1Marks('High Men Swordsmen', { armor: 'orihalcon' }),
    com1Marks('High Men Swordsmen', { weapon: 'mithril', armor: 'orihalcon' }),
    com1Marks('War Bears', { weapon: 'mithril', armor: 'orihalcon' })]),
  JSON.stringify(['a:armor', '', 'a:armor a:weapon']),
  'CoM 1: Orihalcon beside Normal weapons, and the Weapon and Orihalcon of a Fantastic unit, '
    + 'have no effect');
  // The Level is judged at Recruit: a Fantastic-type or combat-summoned unit is stated at level 0
  // and XP 0 (native/translate.c).
  const level = noEffectMarks(ctx, { ...fantastic, level: 'veteran' }, { level: 'veteran' });
  assert(level.keys === 'a:level' && level.marks[0].message
    === 'No effect on this attack: its results are the same with Level at Recruit.',
  'MoM 1.31: a Fantastic unit\'s Level has no effect, and a normal unit\'s has one');
  assertEqual(JSON.stringify([com1Marks('War Bears', { level: 'elite' }),
    com1Marks('Phantom Warriors', { level: 'elite', abilities: { combatSummoned: true } }),
    com1Marks('High Men Swordsmen', { level: 'regular' })]),
  JSON.stringify(['a:level', 'a:level', '']),
  "CoM 1: a Fantastic or combat-summoned unit's Level has no effect, and a normal unit's has one");
}

// --- The no-effect marks of this attack (dosMatchupNoEffectJudgements, Calculator/dos_card.js) ---
//
// The judgements and marks of two cards, each a roster unit's where it names `roster`, with the
// fields `aFields` and `bFields` under the globals `globals`, the Ranged attack distance at its off
// value unless stated, computed as the page computes them, each `side:control`, and the marks.
function matchupMarks(ctx, aFields, bFields, globals = {}) {
  const side = (prefix, { roster, ...fields }) => {
    if (!roster) return portCard131(ctx, prefix, { hp: 10, atk: 5, def: 3, ...fields });
    const state = evalInContext(ctx, `(name, side) => applyVersionGating(applyRosterUnit(
      presetDefaultCardState(side, 'mom_1.31'), rosterRecordsForVersion('mom_1.31')
        .find(r => r.name === name), 'mom_1.31'), 'mom_1.31')`)(roster, prefix);
    return { ...state, abilities: { ...state.abilities, ...(fields.abilities || {}) } };
  };
  const a = side('a', aFields);
  const b = side('b', bFields);
  const fixed = portGlobals131({ rangedDist: '2', cloudOfShadow: false, ...globals });
  const prepared = ctx.portPrepareCards(a, b, fixed, { trace: true });
  const card = ctx.dosNativeCard(prepared);
  const prepMarks = ctx.dosNoEffectMarks(a, b, fixed, prepared);
  const judgements = ctx.dosMatchupNoEffectJudgements(a, b, fixed, card, prepMarks);
  const marks = judgements.map(({ judge }) => judge()).filter(mark => mark !== null);
  const keys = list => list.map(mark => `${mark.side}:${mark.control}`).sort().join(' ');
  return { judged: keys(judgements), keys: keys(marks), marks };
}

function runMatchupNoEffectMarkChecks(ctx) {
  const ranged = { rtbType: 'missile', rtb: 4 };
  // The click's own settings: walls, Wall of Fire and Wall of Darkness that no square of the
  // click crosses, and the distance of a melee click. The Ranged attack control is not judged.
  const walls = matchupMarks(ctx, {}, {}, { cityWalls: 'intact', wallOfFire: true,
    wallOfDarkness: true, rangedDist: '5' });
  assertEqual(walls.keys, 'null:cityWalls null:rangedDist null:wallOfDarkness null:wallOfFire',
    'MoM 1.31: walls, Wall of Fire and Wall of Darkness outside the city, and the distance of a '
      + 'melee click, have no effect on it');
  const wallMark = walls.marks.find(mark => mark.control === 'cityWalls');
  assert(wallMark.message === 'No effect on this attack: its results are the same with City '
    + 'walls at None.',
  'MoM 1.31: a select global is judged at its off value, and the mark says so');
  assertEqual(matchupMarks(ctx, {}, { cityPosition: 'wall' }, { cityWalls: 'intact' }).keys, '',
    'MoM 1.31: city walls under the defender have an effect');
  const shot = matchupMarks(ctx, { ...ranged, abilities: { longRange: true } }, {},
    { rangedCheck: true, rangedDist: '6' });
  assertEqual(shot.judged, 'a:longRange null:rangedDist', 'MoM 1.31: the Ranged attack control '
    + 'is not judged');
  assertEqual(shot.keys, '', 'MoM 1.31: distance and Long Range have an effect on a long shot');
  assertEqual(matchupMarks(ctx, { abilities: { longRange: true } }, {}).keys, 'a:longRange',
    'MoM 1.31: Long Range has no effect on a melee click');
  // An ability against an opponent that never tests it; a redundant pair is marked both ways.
  assertEqual(matchupMarks(ctx, {}, { abilities: { largeShield: true, fireImmunity: true } }).keys,
    'b:fireImmunity b:largeShield', 'MoM 1.31: Large Shield and Fire Immunity have no effect '
      + 'against a melee-only attacker');
  assertEqual(matchupMarks(ctx, { ...ranged, rtbType: 'fire' },
    { abilities: { largeShield: true, fireImmunity: true } }).keys, '',
  'MoM 1.31: Large Shield and Fire Immunity have an effect against Fire Breath');
  assertEqual(matchupMarks(ctx, ranged, { abilities: { largeShield: true } },
    { rangedCheck: true }).keys, '', 'MoM 1.31: Large Shield has an effect against a missile');
  assertEqual(matchupMarks(ctx, { abilities: { flying: true, enchantment_flying: true } }, {}).keys,
    'a:enchantment_flying a:flying', 'MoM 1.31: Flight on a flier and Flying beside Flight are '
      + 'each marked');
  // The card's Level, Weapon and Armor are judged at their off values: a defender's weapon
  // quality changes its record but no attack of a ranged click it does not answer, and changes
  // its counterattack on a melee click.
  const quality = matchupMarks(ctx, ranged, { weapon: 'magic' }, { rangedCheck: true });
  assert(quality.judged === 'b:weapon' && quality.keys === 'b:weapon'
    && quality.marks[0].message
      === 'No effect on this attack: its results are the same with Weapon at Normal.',
  "MoM 1.31: the defender's Magic weapons have no effect on a ranged click");
  assertEqual(matchupMarks(ctx, {}, { weapon: 'magic', level: 'veteran' }).keys, '',
    "MoM 1.31: the defender's Magic weapons and Level have an effect on a melee click");
  // A control a mark of preparation's already carries is not judged; nor, on a roster card, are
  // the rows its record states.
  assertEqual(matchupMarks(ctx, { identity: { baseFantastic: true, baseRace: 'Chaos' },
    abilities: { holyArms: true }, weapon: 'magic' }, {}).judged, '', 'MoM 1.31: Holy Arms and '
      + 'Magic weapons on a Fantastic unit, marked by preparation, are not judged again');
  assertEqual(matchupMarks(ctx, { roster: 'High Men Swordsmen' },
    { roster: 'High Men Swordsmen', abilities: { haste: true } }).judged, 'b:haste',
  'MoM 1.31: the Large Shield row of a roster card\'s record is not judged');
}

// --- A judgement whose run without the control halts on an unestablished source ---
//
// `run()` with the calculator binding `name` replaced by `stub` (dosUnlessUnestablished,
// Calculator/dos_module.js). A run that halts on an unestablished source leaves the control
// unmarked; any other halt propagates.
function withBinding(ctx, name, stub, run) {
  const kept = ctx[name];
  ctx[name] = stub;
  try {
    return run();
  } finally {
    ctx[name] = kept;
  }
}

function runUnestablishedNoEffectChecks(ctx) {
  const unestablished = () => {
    throw Object.assign(new Error('record_put: unestablished'), { unestablishedSource: true });
  };
  const fault = () => { throw new Error('record_put: fault'); };
  const prepMarks = (aFields, globals, stub) => {
    const a = portCard131(ctx, 'a', { hp: 10, ...aFields });
    const b = portCard131(ctx, 'b', { hp: 10 });
    const fixed = portGlobals131(globals);
    const prepared = ctx.portPrepareCards(a, b, fixed, { trace: true });
    const marks = withBinding(ctx, 'dosPrepareUnit', stub,
      () => ctx.dosNoEffectMarks(a, b, fixed, prepared));
    return marks.map(mark => `${mark.side}:${mark.control}`).join(' ');
  };
  const fantastic = { identity: { baseFantastic: true, baseRace: 'Chaos' },
    abilities: { holyArms: true } };
  assertEqual(prepMarks(fantastic, {}, ctx.dosPrepareUnit), 'a:holyArms',
    'MoM 1.31: Holy Arms on a Fantastic unit is marked where its run without it completes');
  assertEqual(prepMarks(fantastic, {}, unestablished), '', 'MoM 1.31: a control whose card, '
    + 'prepared again without it, halts on an unestablished source is not marked');
  assertEqual(prepMarks({}, { trueLight: true }, unestablished), '', 'MoM 1.31: nor is a global');
  let thrown = null;
  try { prepMarks(fantastic, {}, fault); } catch (error) { thrown = error.message; }
  assertEqual(thrown, 'record_put: fault', 'MoM 1.31: any other halt of a run without a control '
    + 'propagates from the no-effect marks of preparation');
  const a = portCard131(ctx, 'a', { hp: 10, atk: 5, def: 3, abilities: { longRange: true } });
  const b = portCard131(ctx, 'b', { hp: 10, atk: 5, def: 3 });
  const fixed = portGlobals131({ rangedDist: '2', cloudOfShadow: false });
  const prepared = ctx.portPrepareCards(a, b, fixed, { trace: true });
  const card = ctx.dosNativeCard(prepared);
  const judgements = ctx.dosMatchupNoEffectJudgements(a, b, fixed, card,
    ctx.dosNoEffectMarks(a, b, fixed, prepared));
  const longRange = judgements.find(({ control }) => control === 'longRange');
  assert(longRange.judge() !== null, 'MoM 1.31: Long Range has no effect on a melee click');
  assertEqual(withBinding(ctx, 'portPrepareCards', unestablished, longRange.judge), null,
    'MoM 1.31: a control whose attack, computed again without it, halts on an unestablished '
      + 'source is not marked');
  thrown = null;
  try {
    withBinding(ctx, 'portPrepareCards', fault, longRange.judge);
  } catch (error) { thrown = error.message; }
  assertEqual(thrown, 'record_put: fault', 'MoM 1.31: any other halt of an attack computed '
    + 'without a control propagates from its judgement');
}

// The CoM2 click's deadline and its sampler (`native_click_sample`, native/caster/sampler.c), which
// leaves the frontier's current bank holding the sampled final records as the exact solve
// (`native_click_solve`) leaves the exact ones: on roster matchups that solve exactly, each side's
// `Totaldamage` has the exact mean within sampling error, a seed samples the same bank again, and
// a refused click's bank is its seed.
function runCasterSampleChecks(ctx) {
  const version = 'com2_1.05.11';
  const read = expression => evalInContext(ctx, expression);
  const wasm = read('nativeEngineRoutines')(version);
  const { solve: SOLVE } = evalInContext(ctx, 'NATIVE_STATUS');
  const CLICK = { REFUSED: 1, ADMITTED: 2 };
  // Each matchup's cards prepared and kept, then its click planned (native/caster/click.c).
  const plan = (aUnitName, bUnitName, a = {}, ranged = 0) => {
    const states = read('presetToCardState')('casterSampler', { version, aUnitName, bUnitName, a });
    const context = read('casterCreatePreparationContext')(states.a, states.b, states.globals);
    ['a', 'b'].forEach((side, i) => {
      assert(read('casterPrepareUnit')(states[side], side, context).supported,
        `the sampled matchup's ${side} card is prepared`);
      wasm.native_click_keep(i);
    });
    return wasm.native_click_plan(ranged, ranged ? 3 : 1, 0);
  };
  const bank = () => Array.from({ length: wasm.native_click_row_count() }, (_, row) => ({
    words: [0, 1].map(side => wasm.native_click_row_word(row, side, 0)),
    mass: wasm.native_click_row_mass(row) }));
  const samples = 100000;
  const seed = 0x9e3779b9;
  // Each a held exchange, a held exchange after First Strike, a hasted volley gated on ammunition,
  // and hasted gazes, Fear and Doom.
  for (const [a, b, enchantments, ranged] of [['Hell Hounds', 'Vampire', {}, 0],
    ['Barbarian Cavalry', 'Wraiths', {}, 0], ['Slingers', 'High Men Spearmen', { haste: true }, 1],
    ['Chaos Spawn', 'Jackal Riders', { haste: true }, 0]]) {
    const name = `CoM2 ${a} on ${b}`;
    assertEqual(plan(a, b, { abilities: enchantments }, ranged), CLICK.ADMITTED, `${name}: admitted`);
    assertEqual(wasm.native_click_solve(0), SOLVE.DEADLINE, `${name}: a passed deadline stops the solve`);
    assertEqual(wasm.native_click_solve(-1), SOLVE.OK, `${name}: solves exactly after a stopped solve`);
    const exact = bank();
    assertEqual(wasm.native_click_sample(samples, seed), SOLVE.OK, `${name}: samples`);
    const sampled = bank();
    assert(sampled.every(row => Math.abs(row.mass * samples - Math.round(row.mass * samples)) < 1e-6),
      `${name}: each sampled row's mass is its share of the samples`);
    for (const side of [0, 1]) {
      const mean = rows => rows.reduce((sum, row) => sum + row.mass * row.words[side], 0);
      const m = mean(exact);
      const sd = Math.sqrt(exact.reduce((sum, row) => sum + row.mass * (row.words[side] - m) ** 2, 0));
      assert(Math.abs(mean(sampled) - m) <= 5 * sd / Math.sqrt(samples) + 1e-9,
        `${name}: side ${side}'s sampled Totaldamage estimates the exact mean`);
    }
    assertEqual(wasm.native_click_sample(samples, seed), SOLVE.OK, `${name}: samples again`);
    assertEqual(JSON.stringify(bank()), JSON.stringify(sampled), `${name}: a seed samples one bank`);
  }
  assertEqual(plan('Paladins', 'Death Knights'), CLICK.REFUSED, 'CoM2 Paladins on Death Knights: refused');
  const seedBank = (wasm.native_click_solve(-1), JSON.stringify(bank()));
  assertEqual(wasm.native_click_sample(samples, seed), SOLVE.OK, 'a refused click samples');
  assertEqual(JSON.stringify(bank()), seedBank, "a refused click's sampled bank is its seed");
}

module.exports = { run: ctx => { runResolutionStepChecks(ctx); runCasterSampleChecks(ctx); runRequestSiteChecks(ctx);
  runConversionHoldBackChecks(ctx); runNoEffectMarkChecks(ctx);
  runMatchupNoEffectMarkChecks(ctx); runUnestablishedNoEffectChecks(ctx); } };
