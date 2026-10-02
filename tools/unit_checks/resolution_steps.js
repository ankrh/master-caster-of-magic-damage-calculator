// The MoM 1.31 attack calls the engine port publishes (`BU_ProcessAttack`,
// `Calculator/dos_attack.js`), and the refusal combat resolution reads off them.

'use strict';

const { assert, assertEqual, portClick131, portCard131, portGlobals131, evalInContext } = require('./assertions');

// MoM 1.31's attack calls, as the engine port publishes them (`dosCombatUnitViews`,
// `Calculator/dos_run.js`): the figures `BU_ProcessAttack` rolls with, from the ported routine.
function runResolutionStepChecks(ctx) {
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

  // Independently prepared records feed the same attack queries, including their native
  // value chains, without sharing a custom row or rebuilding either unit.
  const parameterCases = [
    [{ abilities: { eldritchWeapon: true } }, { abilities: { lucky: true, invisibility: true } }],
    [{ rtbType: 'missile', rtb: 4, abilities: { longRange: true, armorPiercing: true } },
      { abilities: { largeShield: true } }, { rangedCheck: true, rangedDist: '9' }],
    [{ rtbType: 'magic_c', rtb: 4 }, { abilities: { elementalArmor: true, bless: true } },
      { rangedCheck: true, rangedDist: '4' }],
    [{ rtbType: 'gaze_multiple', rtb: 3, abilities: { fear: true, firstStrike: true } },
      { abilities: { negateFirstStrike: true, resistMagic: true } }],
    [{ dosSpecial: { magnitude: 2, flags: { stoningTouch: true, deathTouch: true,
      lifeSteal: true, poison: true } } }, { abilities: { resistElements: true, bless: true } }],
    [{ abilities: { immolation: true, haste: true } }, { abilities: { magicImmunity: true } }],
    [{ rtbType: 'thrown', rtb: 4 }, { abilities: { blackSleep: true } }],
    [{ rtbType: 'missile', rtb: 4 }, { cityPosition: 'wall' },
      { cityWalls: 'damaged', rangedCheck: true, rangedDist: '3' }],
  ];
  for (const [af, bf, gf = {}] of parameterCases) {
    const a = portCard131(ctx, 'a', { atk: 2, hp: 10, ...af });
    const b = portCard131(ctx, 'b', { atk: 2, hp: 10, ...bf });
    const globals = portGlobals131(gf);
    const context = ctx.dosCreatePreparationContext(a, b, globals);
    const pa = ctx.dosPrepareUnit(a, 'a', context, { trace: true });
    const pb = ctx.dosPrepareUnit(b, 'b', context, { trace: true });
    const snapshot = JSON.stringify([pa, pb]);
    const match = ctx.dosMatchPreparedUnits(pa, pb, { trace: true });
    assert(match.supported, 'the prepared attack parameter case is supported');
    const combined = ctx.dosRunClick(ctx.dosTranslateClick(a, b, globals), { trace: true });
    assertEqual(JSON.stringify(match.parameters), JSON.stringify(combined.parameters),
      'independent preparation preserves exact native attack parameters and traces');
    assertEqual(JSON.stringify([pa, pb]), snapshot, 'attack parameters never mutate preparation');
    assert(Object.isFrozen(match.parameters) && Object.isFrozen(match.parameters.a.calls),
      'published attack parameters are immutable');
  }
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
    return ctx.portResolveCards(state.a, state.b, state.globals, { trace: true });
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

  // Water admission and the no-city statement must follow either roster's raw Sailing bit,
  // although the DOS page offers no editable Sailing control. Preserve the caller's globals
  // so another matchup in a matrix can still state a city.
  const navalState = ctx.presetToCardState('naval admission unit check', {
    version: 'mom_1.31', aUnitName: 'Galley', bUnitName: 'Trireme',
    a: { cityPosition: 'inner' }, b: { cityPosition: 'wall' },
    rangedCheck: true, rangedDist: 2, cityWalls: 'intact', wallOfFire: true,
    wallOfDarkness: true, heavenlyLight: true, cloudOfShadow: true,
    realmWard: 'life', spellWard: 'death',
  });
  const statedGlobals = JSON.stringify(navalState.globals);
  const naval = ctx.portResolveCards(navalState.a, navalState.b, navalState.globals, { trace: true });
  assert(naval.supported && naval.a.dos.calls.ranged && !naval.a.dos.refusal,
    'MoM 1.31: roster transport admits both naval sides and their shot');
  assert(naval.run.g.grid.square === 0 && naval.run.g.DGROUP.g_9284 === 0
    && naval.run.g.DGROUP.num_cities === 0 && naval.run.click.positions === null
    && naval.run.g.battlefield.wall_of_fire === 0 && naval.run.g.battlefield.wall_of_darkness === 0
    && naval.run.g.battlefield.city_enchantments.every(value => value === 0),
  'MoM 1.31: Sailing states Ocean and suppresses city records, positions and enchantments');
  assertEqual(JSON.stringify(navalState.globals), statedGlobals,
    'MoM 1.31: suppressing a water matchup\'s city leaves caller globals intact');
  let badWalls = null;
  try {
    ctx.portResolveCards(navalState.a, navalState.b,
      { ...navalState.globals, cityWalls: 'broken' });
  } catch (error) { badWalls = error; }
  assert(badWalls && /city walls/.test(badWalls.message),
    'MoM 1.31: water ignores valid city settings but still rejects malformed city walls');

  const walkingState = ctx.presetToCardState('water refusal unit check', {
    version: 'mom_1.31', aUnitName: 'Trireme', b: { atk: 10, hp: 10, dmg: 1 },
    trueLight: true,
  });
  const walking = ctx.portResolveCards(walkingState.a, walkingState.b, walkingState.globals,
    { trace: true });
  assert(walking.supported && walking.run.entryRefusal && walking.a.dos.refusal
    && walking.a.dos.refusal.test === 'Combat_Ended' && walking.run.attack === undefined
    && walking.run.g.BATTLE_UNIT[walking.run.click.units.b].status === 3
    && Object.keys(walking.a.dos.calls).length === 0 && Object.keys(walking.b.dos.calls).length === 0
    && walking.run.requests.length === 0 && walking.b.dmg === 0,
  'MoM 1.31: the water-excluded walker ends combat before casts, stated damage or attack calls');
  const zero = ctx.resolveCombat(walking.a, walking.b,
    { version: 'mom_1.31', isRanged: false, wallOfFire: false });
  assert(zero.refusal === walking.a.dos.refusal
    && zero.totalDmgToA.length === 1 && zero.totalDmgToA[0] === 1
    && zero.totalDmgToB.length === 1 && zero.totalDmgToB[0] === 1,
  'MoM 1.31: the already-ended matchup publishes certain zero damage on both sides');

  const shipDefender = portClick131(ctx, { atk: 1, hp: 4 },
    { identity: { templateId: 35, baseRace: 'Generic' }, atk: 6, def: 4, res: 4, hp: 10 });
  assert(shipDefender.run.g.grid.square === 0 && shipDefender.a.dos.refusal
    && shipDefender.run.g.BATTLE_UNIT[shipDefender.run.click.units.a].status === 3,
  'MoM 1.31: Sailing on card B also states water and excludes a walking card A');
  // The native builder supplies the path's buffers before the loader; redraw precedes fill.
  // These structural claims cannot be observed in a damage-only fixture.
  const filled = portClick131(ctx,
    { hp: 10, rtb: 1, rtbType: 'magic_c', cityPosition: 'inner', abilities: { ccFlight: true } },
    { hp: 10, cityPosition: 'wall' },
    { cityWalls: 'intact', rangedCheck: true, rangedDist: '2' });
  const gridState = filled.run.g;
  const gridWrites = filled.run.log.filter(row => row.family === 'combat_grid');
  assert(gridState.combat_grid.every(row => row.cell.every(Number.isInteger))
    && gridWrites.length >= gridState.combat_grid.flatMap(row => row.cell).length
    && gridWrites.every(row => row.stack.includes('FUN_6D3EE')
      && row.site.startsWith('FUN_6D3EE@mom131:')),
  'MoM 1.31: every click-grid cell comes from the native fill, with recorder provenance');
  const firstProducer = filled.run.log.findIndex(row => row.stack.includes('FUN_DB3C8'));
  const firstLoader = filled.run.log.findIndex(row => row.stack.includes('FUN_75D93'));
  const firstRedraw = filled.run.log.findIndex(row => row.stack.includes('FUN_774FB'));
  const firstFill = filled.run.log.findIndex(row => row.stack.includes('FUN_6D3EE'));
  assert(firstProducer >= 0 && firstLoader > firstProducer && firstRedraw > firstLoader
    && firstFill > firstRedraw,
  'MoM 1.31: native cost producer precedes loader, and redraw precedes grid fill');
  assert(gridState.move_cost_map.value !== gridState.path_cost.value
    && gridState.path_cost.value !== gridState.g_D144.value
    && filled.run.log.some(row => row.stack.includes('FUN_DC12F') && row.family === 'path_cost')
    && filled.run.log.some(row => row.stack.includes('FUN_DC12F') && row.family === 'g_D144'),
  'MoM 1.31: the click runs the native path routine on distinct cost and parent buffers');
}

module.exports = { runResolutionStepChecks };
