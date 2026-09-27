// Combat phase builders in isolation: the distributions each phase returns and the
// invariants they must keep. A modern, CP 1.60 or CoM 1 unit here is a published unit object
// (`publishedUnit`) stating the fields the combat readers read; a MoM 1.31 unit is a card run
// through the engine port (`portResolve131`), because its readers read the port's attack calls.

'use strict';

const {
  evalInContext, assert, assertEqual, assertClose, assertDistSumsToOne, assertSameKeyList,
  assertCloseToPrecision, assertGreaterThan, assertIs, assertStrictArrayEqual, portClick131,
  portResolve131, publishedUnit,
} = require('./assertions');

// A modern attack channel as the published record carries it: its live and base strength, its
// attack type, and the To Hit chance it rolls at.
function attackChannel(type, strength, toHit) {
  return { strength, baseStrength: strength, type, toHit };
}

// A published unit for `version`. Every CoM2/Warlord unit carries the modern channel map, empty
// where it states no secondary attack.
function unitFor(version, fields) {
  return publishedUnit({ ...(version.startsWith('com2') ? { modernAttacks: {} } : {}), ...fields });
}

function runPhaseChecks(ctx) {
  // F22: Caster.exe doubles only the selected melee/Thrown scratch strength, and CoM 1
  // retains melee-only behavior. A CoM2 Blood Lust unit publishes as a Death-realm Fantastic
  // unit with Cold Immunity and No Healing; the Warlord one keeps its realm.
  const bloodLustTarget = unitFor('com2_1.05.11', { hp: 40 });
  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const com2 = version === 'com2_1.05.11';
    const attacker = publishedUnit({
      hp: 10, toHitRtb: 1, baseRtb: 0, noHealing: true,
      effectiveDoomGaze: 4, baseDoomGaze: 4,
      ...(com2 ? { unitType: 'fantastic_death' } : {}),
      abilities: { bloodLust: true, ...(com2 ? { coldImmunity: true } : {}) },
      modernAttacks: {
        thrown: attackChannel('thrown', 3, 1),
        fireBreath: attackChannel('fire', 3, 1),
        lightningBreath: attackChannel('lightning', 3, 1),
      },
    });
    const result = ctx.resolveCombat(attacker, bloodLustTarget,
      { version, isRanged: false, wallOfFire: false, distance: 1 });
    assertEqual(result.totalDmgToB[16], 1,
      `${version}: Blood Lust doubles only Thrown while both Breaths and Doom Gaze stay undoubled`);
    assertEqual(attacker.modernAttacks.thrown.strength, 3,
      `${version}: resolveCombat does not write the doubled Thrown strength back into the unit`);
    assertEqual(attacker.modernAttacks.fireBreath.strength, 3,
      `${version}: the resolution scratch does not leak into a later channel`);
  }

  const fantasticTarget = unitFor('com2_1.05.11', { hp: 20, unitType: 'fantastic_nature' });
  const fantasticAttacker = publishedUnit({
    atk: 1, toHitMelee: 1, toHitRtb: 1, hp: 10, baseRtb: 0, noHealing: true,
    unitType: 'fantastic_death', abilities: { bloodLust: true, coldImmunity: true },
    modernAttacks: { thrown: attackChannel('thrown', 3, 1) },
  });
  const fantasticResult = ctx.resolveCombat(fantasticAttacker, fantasticTarget,
    { version: 'com2_1.05.11', isRanged: false, wallOfFire: false, distance: 1 });
  assertEqual(fantasticResult.totalDmgToB[4], 1,
    'Modern Blood Lust does not double melee or Thrown against a Fantastic defender');

  const com1Attacker = publishedUnit({
    atk: 1, rtb: 3, baseRtb: 3, thrownType: 'thrown', toHitMelee: 1, toHitRtb: 1, hp: 10,
    unitType: 'fantastic_death', weapon: 'magic', abilities: { bloodLust: true },
  });
  const com1Target = publishedUnit({ hp: 20 });
  const com1Result = ctx.resolveCombat(com1Attacker, com1Target,
    { version: 'com_6.08', isRanged: false, wallOfFire: false, distance: 1 });
  assertEqual(com1Result.totalDmgToB[5], 1,
    'CoM 1 Blood Lust doubles melee but leaves Thrown undoubled');

  for (const type of ['missile', 'magic']) {
    const rangedAttacker = publishedUnit({
      hp: 10, toHitRtb: 1, baseRtb: 0, noHealing: true, unitType: 'fantastic_death',
      abilities: { bloodLust: true },
      modernAttacks: { ranged: attackChannel(type, 3, 1) },
    });
    const rangedResult = ctx.resolveCombat(rangedAttacker, bloodLustTarget,
      { version: 'com2_1.05.11', isRanged: true, wallOfFire: false, distance: 1 });
    assertEqual(rangedResult.totalDmgToB[3], 1,
      `Modern Blood Lust does not double ${type === 'missile' ? 'physical' : 'magical'} conventional ranged`);
  }

  // R3.3: Caster.exe's independent attack fields each resolve, rather than one shared RTB
  // slot. Three deterministic coexisting channels produce three separate attacks.
  const modernChannels = publishedUnit({
    atk: 1, toHitRtb: 1, hp: 10, baseRtb: 0,
    modernAttacks: {
      thrown: attackChannel('thrown', 1, 1),
      fireBreath: attackChannel('fire', 1, 1),
      lightningBreath: attackChannel('lightning', 1, 1),
    },
  });
  const channelTarget = unitFor('com2_1.05.11', { atk: 1, res: 1, hp: 10 });
  const channelCombat = ctx.resolveCombat(modernChannels, channelTarget,
    { version: 'com2_1.05.11', isRanged: false, wallOfFire: false });
  assertClose(channelCombat.totalDmgToB[3], 0.7,
    'Modern Thrown, Fire Breath, and Lightning Breath coexist instead of using the RTB projection');
  assertEqual(channelCombat.phases.filter(p => /Breath|Thrown/.test(p.label)).length, 3,
    'Modern coexistence produces one phase per independent channel');

  // R3.4: cover the complete modern roster boundary, not just a hand-authored fixture. Every
  // non-ranged channel of a multi-channel roster unit surfaces as a melee phase, and a
  // conventional ranged channel remains selectable.
  const typeMap = { Missile: 'missile', Boulder: 'boulder', Magic: 'magic', 'Magic-lightning': 'magic_lightning' };
  const warlordRoster = Object.values(evalInContext(ctx, 'WARLORD_UNITS_DATA'));
  const multiChannelRoster = warlordRoster.filter(unit =>
    ['ranged', 'thrown', 'fire_breath', 'lightning_breath'].filter(key => Number(unit[key]) > 0).length > 1);
  // 1.5.12.9 has 30: Aerial Support Drones [364] is Thrown 7 alongside Ranged 9.
  assertEqual(multiChannelRoster.length, 30, 'Warlord roster contains the expected multi-channel units');
  for (const unit of multiChannelRoster) {
    const records = {
      ranged: unit.ranged ? attackChannel(typeMap[unit.ranged_type], unit.ranged, 1) : null,
      thrown: unit.thrown ? attackChannel('thrown', unit.thrown, 1) : null,
      fireBreath: unit.fire_breath ? attackChannel('fire', unit.fire_breath, 1) : null,
      lightningBreath: unit.lightning_breath
        ? attackChannel('lightning', unit.lightning_breath, 1) : null,
    };
    const projection = records.ranged || records.thrown || records.fireBreath || records.lightningBreath;
    const attacker = publishedUnit({
      figs: unit.figures, atk: unit.melee, def: unit.defense, res: unit.resist, hp: unit.hp,
      rtb: projection.strength, baseRtb: projection.strength,
      rangedType: records.ranged ? records.ranged.type : 'none', toHitRtb: 1,
      modernAttacks: Object.fromEntries(Object.entries(records).filter(([, record]) => record)),
    });
    const expectedKeys = Object.keys(records).filter(key => records[key]);
    const melee = ctx.resolveCombat(attacker, channelTarget,
      { version: 'com2_warlord_1.5.12.9', isRanged: false, wallOfFire: false });
    const expectedMeleeChannels = expectedKeys.filter(key => key !== 'ranged').length;
    assertEqual((melee.phases || []).filter(p => /Breath|Thrown/.test(p.label)).length, expectedMeleeChannels,
      `${unit.name} resolves every non-ranged channel`);
    if (records.ranged) {
      const ranged = ctx.resolveCombat(attacker, channelTarget,
        { version: 'com2_warlord_1.5.12.9', isRanged: true, wallOfFire: false });
      assert(ranged.totalDmgToB.some((p, damage) => damage > 0 && p > 1e-15),
        `${unit.name} resolves its independent conventional ranged channel`);
    }
  }

  // The zero-strength abort is a distinct 1.31-only dispatcher gate. A gaze can admit
  // combat for a zero-melee attacker; CP then dispatches the common touch on both calls,
  // while 1.31 discards the zero-strength melee call's rider.
  const zeroMeleeGazeTouch = version => {
    const attacker = publishedUnit({
      rtb: 1, baseRtb: 1, effectiveGazeRanged: 1, baseGazeRanged: 1, hp: 10, toHitRtb: 1,
      abilities: { stoningTouch: -10 },
    });
    const target = publishedUnit({
      figs: 2, def: 1, hp: 10, toBlock: 1, abilities: { deathImmunity: true },
    });
    return ctx.resolveCombat(attacker, target,
      { version, isRanged: false, wallOfFire: false, distance: 1 });
  };
  // MoM 1.31 through the port: the Death Gaze call (its kill loop skipped on the target's Death
  // Immunity) lands its 1 and runs its touch group, killing one figure; the zero-strength melee
  // call's strength abort (131:0x99ED2) discards its own touch group.
  assertEqual(portResolve131(ctx,
    { atk: 0, hp: 10, rtbType: 'gaze_death', rtb: 1, toHitMod: 70, toHitRtbMod: 70,
      dosSpecial: { magnitude: 10, flags: { stoningTouch: true } } },
    { figs: 2, hp: 10, abilities: { deathImmunity: true } }).totalDmgToB[11], 1,
  'B7 MoM 1.31 zero-strength melee abort leaves only the gaze-carried common touch');
  assertEqual(zeroMeleeGazeTouch('mom_cp_1.60.00').totalDmgToB[20], 1,
    'B7 CP 1.60 patched abort lets the common touch fire on gaze and zero-strength melee');

  assertEqual(ctx.buildWallOfFirePhase(false, {}), null, 'Inactive Wall of Fire phase is null');
  const wallOfFire = ctx.buildWallOfFirePhase(true, {
    version: 'mom_1.31',
    wofStr: 1,
    wofToHit: 1,
    aDefForImm: 0,
    aToBlock: 0,
    aHP: 1,
    aInvulnBonus: null,
  });
  const wofResult = wallOfFire.compute(0, 2, 2);
  assertDistSumsToOne(wofResult.dist, 'Wall of Fire distribution');
  assertEqual(wofResult.dist[2], 1, 'Wall of Fire deterministic smoke damage');
  assertEqual(wofResult.lifeStealEV, 0, 'Wall of Fire has no life steal');

  assertEqual(ctx.buildThrownPhase(false, {}), null, 'Inactive thrown phase is null');
  const thrown = ctx.buildThrownPhase(true, {
    a: { rtb: 2, hp: 1, toHitImmolation: 0.3, combatVersion: 'com2_1.05.11' },
    b: { hp: 3 },
    version: 'com2_1.05.11',
    aDoomsB: true,
    aBlackSleep: false,
    aToHitRtbVert: 0.3,
    bDefForThrown: 0,
    bToBlockVsAThrEW: 0,
    bInvulnBonus: null,
    bBlurChance: 0,
    blurBuggy: false,
    isCoM2: false,
    aMinDamageFromHits: null,
    aImmWithThrown: false,
    immStr: 0,
    bDefForImm: 0,
    bToBlockVsAAll: 0,
    aPoisonStrT: 0,
    aPoisonFailT: 0,
    aStoningFailT: 0,
    aLifeStealModT: null,
    lifeStealRes: 0,
    aHaste: false,
  });
  const thrownResult = thrown.compute(2, 2, 5);
  assertDistSumsToOne(thrownResult.dist, 'Thrown doom distribution');
  assertEqual(thrownResult.dist[4], 1, 'Thrown doom smoke damage');
  assertEqual(thrownResult.lifeStealEV, 0, 'Thrown doom without touch attacks has no life steal');

  const hastedThrown = ctx.buildThrownPhase(true, {
    a: { rtb: 1, hp: 1, toHitImmolation: 0.3, combatVersion: 'com2_1.05.11' },
    b: { hp: 3 },
    version: 'com2_1.05.11',
    aDoomsB: true,
    aBlackSleep: false,
    aToHitRtbVert: 0.3,
    bDefForThrown: 0,
    bToBlockVsAThrEW: 0,
    bInvulnBonus: null,
    bBlurChance: 0,
    blurBuggy: false,
    isCoM2: false,
    aMinDamageFromHits: null,
    aImmWithThrown: false,
    immStr: 0,
    bDefForImm: 0,
    bToBlockVsAAll: 0,
    aPoisonStrT: 0,
    aPoisonFailT: 0,
    aStoningFailT: 0,
    aLifeStealModT: null,
    lifeStealRes: 0,
    aHaste: true,
  });
  const hastedThrownResult = hastedThrown.compute(2, 2, 5);
  assertDistSumsToOne(hastedThrownResult.dist, 'Hasted thrown doom distribution');
  assertEqual(hastedThrownResult.dist[4], 1, 'Hasted thrown self-convolves damage');

  // The builder's Life Steal resistance parameter travels with the rider that queried it. Both
  // cases above pass `aLifeStealModT: null`, so neither reads it; this one activates the rider so
  // a wrong or missing name shows up as a wrong drain rather than passing. CP 1.60's unit carries
  // the DOS healing record, which a hand-built unit can state; a MoM 1.31 unit heals the battle
  // record the port publishes.
  const drainingThrown = ctx.buildThrownPhase(true, {
    a: { rtb: 1, hp: 1, figs: 2, dmg: 0, toHitImmolation: 0.3, combatVersion: 'mom_cp_1.60.00' },
    b: { hp: 3 },
    aDoomsB: true,
    aBlackSleep: false,
    aToHitRtbVert: 0.3,
    bDefForThrown: 0,
    bToBlockVsAThrEW: 0,
    bInvulnBonus: null,
    bBlurChance: 0,
    blurBuggy: false,
    isCoM2: false,
    aMinDamageFromHits: null,
    aImmWithThrown: false,
    immStr: 0,
    bDefForImm: 0,
    bToBlockVsAAll: 0,
    aPoisonStrT: 0,
    aPoisonFailT: 0,
    aStoningFailT: 0,
    aLifeStealModT: 0,
    lifeStealRes: 0,
    aHaste: false,
    version: 'mom_cp_1.60.00',
  });
  const drainingResult = drainingThrown.compute(2, 2, 5);
  assertDistSumsToOne(drainingResult.dist, 'Thrown Life Steal distribution');
  assert(drainingResult.lifeStealEV > 0,
    "An active Life Steal rider reads the builder's lifeStealRes and drains");
}

// F222.2 / F222.3: the per-rider histograms each combat phase emits, in all five engines. One key
// per rider that writes into an `ApplyAttack` damage bucket, uncapped HP, presence separate from
// value. The modern block runs first, the DOS block second; the machinery under them is shared.
function runRiderHistogramChecks(ctx) {
  const mean = dist => dist.reduce((total, p, damage) => total + p * damage, 0);
  const sum = dist => dist.reduce((total, p) => total + p, 0);
  const resolve = (version, aFields, bFields, opts = {}) => ctx.resolveCombat(
    unitFor(version, aFields), unitFor(version, bFields),
    { version, isRanged: false, wallOfFire: false, distance: 1, ...opts });

  // Haste is only here to force a breakdown row: a bare melee exchange with no other phase
  // leaves `phases` null, and the rider histograms hang off the rows.
  const modernMelee = { atk: 4, def: 1, toHitMelee: 1, toHitRtb: 1, hp: 10 };
  const modernAttacker = {
    ...modernMelee, figs: 2, abilities: { stoningTouch: -3, poison: 2, haste: true },
  };
  const modernTarget = { figs: 3, atk: 1, res: 5, hp: 6 };

  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const result = resolve(version, modernAttacker, modernTarget);
    let sawRiders = false;
    for (const phase of result.phases || []) {
      const riders = phase.riders || [];
      if (!riders.length) continue;
      sawRiders = true;
      for (const rider of riders) {
        assertClose(sum(rider.dist), 1,
          `F222 ${version} ${phase.label} rider ${rider.key} is a valid PMF`, 1e-9);
      }
      // The three damage buckets partition every HP the attack produced, and the riders carry
      // those uncapped figures. What the phase *publishes* is capped at the HP the target had
      // entering it, so the two agree only while nothing overkills: the rider sum is an upper
      // bound on the published total, and the published total never runs past the target's
      // remaining HP. Both halves are asserted, because either one alone passes a cap applied
      // in the wrong place.
      for (const [side, dist, remHP] of [['def', phase.defDist, phase.defHP],
        ['atk', phase.atkDist, phase.atkHP]]) {
        const placed = riders
          .filter(rider => rider.side === side && rider.quantity === 'targetHp');
        if (!placed.length) continue;
        const riderTotal = placed.reduce((total, rider) => total + mean(rider.dist), 0);
        assert(riderTotal >= mean(dist) - 1e-9,
          `F222 ${version} ${phase.label} ${side} riders bound the phase total`);
        assert(dist.length - 1 <= remHP,
          `F222 ${version} ${phase.label} ${side} phase total stops at remaining HP`);
      }
    }
    assert(sawRiders, `F222 ${version} emits at least one rider histogram`);

    // R5: presence is the placement gate, not the value. A rider the attacker does not carry
    // emits no key; a placed one whose roll can never succeed emits with all its mass at 0.
    const plain = resolve(version, { ...modernMelee, abilities: { haste: true } }, modernTarget);
    for (const phase of plain.phases || []) {
      for (const rider of phase.riders || []) {
        assertEqual(rider.key, 'melee',
          `F222 ${version} an unplaced rider emits no key in ${phase.label}`);
      }
    }
    const resistant = resolve(version,
      { ...modernMelee, abilities: { stoningTouch: 0, haste: true } },
      { ...modernTarget, res: 10 });
    const stoningRows = (resistant.phases || []).flatMap(
      phase => (phase.riders || []).filter(rider => rider.key === 'stoningTouch'));
    assert(stoningRows.length > 0,
      `F222 ${version} a placed rider that cannot land still emits a histogram`);
    for (const rider of stoningRows) {
      assertClose(rider.dist[0], 1,
        `F222 ${version} a rider that cannot land draws all its mass at 0`, 1e-9);
    }

    // The other half of that pair: an immunity that skips the block outright is a false gate,
    // so it emits nothing at all rather than an empty panel. `ApplyAttack` tests
    // `not magicimmunity` before every one of these rolls.
    const immune = resolve(version,
      { ...modernMelee, abilities: { stoningTouch: 0, deathTouch: 0, exorcise: 0,
        destruction: 0, lifeSteal: 0, poison: 2, haste: true } },
      { ...modernTarget, unitType: 'fantastic_death',
        abilities: { poisonImmunity: true, magicImmunity: true } });
    for (const phase of immune.phases || []) {
      for (const rider of phase.riders || []) {
        assertEqual(rider.key, 'melee',
          `F222 ${version} an immunity that skips the block emits no key in ${phase.label}`);
      }
    }
  }

  // F222.3: the same emission from the three DOS resolvers. The rider set differs — no
  // Destruction, and Dispel Evil is MoM's name for the slot CoM 1 reads as Exorcise — and the
  // DOS phases reach `convolveTouchAttacks` through their own builders (the shared ranged flag
  // record, the DOS gaze branch, the CoM 1 First-Strike fallthrough), so each is exercised here
  // rather than inferred from the modern runs above.
  //
  // INV-1 in full: a sum of 1 alone admits a negative bin against an oversized one, and `NaN`
  // slips through any `Math.abs(x - y) > eps` test, so each bin is checked for being a real
  // probability before the sum is.
  const assertRiderPmf = (rider, label) => {
    const bad = rider.dist.findIndex(
      p => !Number.isFinite(p) || p < -1e-12 || p > 1 + 1e-12);
    assert(bad === -1,
      `${label} rider ${rider.key} has a bin outside [0,1] at ${bad}: ${rider.dist[bad]}`);
    assertClose(sum(rider.dist), 1, `${label} rider ${rider.key} is a valid PMF`, 1e-9);
  };
  // The three damage buckets partition every HP the attack produced and the riders carry those
  // uncapped figures, so their sum bounds what the phase publishes; the published total is
  // capped at the HP the target had entering the phase, so the two coincide only when nothing
  // overkills.
  //
  // The bound alone is weak — it survives a rider marginal read at the wrong probability
  // weight, because the other riders' means still clear the published total. So a rider set
  // that cannot overkill asserts the equality instead, which is the case that actually pins
  // the weighting; `assertRidersPartitionTotal` below is that case, and every caller that may
  // overkill gets the bound plus the support test.
  const assertRidersBoundTotal = (rows, total, remHP, label) => {
    if (!rows.length) return;
    const riderSum = rows.reduce((acc, rider) => acc + mean(rider.dist), 0);
    assert(riderSum >= mean(total) - 1e-9, `${label} riders bound the phase total`);
    assert(total.length - 1 <= remHP,
      `${label} the phase total stops at the target's remaining HP `
      + `(${total.length - 1} > ${remHP})`);
    assert(rows.reduce((acc, rider) => acc + (rider.dist.length - 1), 0) >= total.length - 1,
      `${label} the riders' maxima bound the phase total's maximum`);
  };
  // No path in this phase can have overkilled, so the clip was the identity and the riders
  // still partition the total exactly. This is the assertion that fails when a rider marginal
  // is accumulated at the wrong weight.
  const assertRidersPartitionTotal = (rows, total, remHP, label) => {
    assert(rows.length > 0, `${label} placed a rider to partition`);
    assert(total.length - 1 < remHP,
      `${label} is a non-overkill fixture (max ${total.length - 1} < remHP ${remHP})`);
    assertClose(rows.reduce((acc, rider) => acc + mean(rider.dist), 0), mean(total),
      `${label} riders sum to the phase total exactly`, 1e-9);
  };
  // The post-combat composition is only as good as the gate that decides whether the joint
  // carries per-path damage state at all (`trackModernHealing`, `combat.js`). When it does not,
  // the composition is reported as wholly regular damage, on the claim that no rider able to
  // write a non-normal bucket can be placed without turning that gate on. If the gate ever
  // misses one, the reading silently becomes "100% Regular" for a wound that is partly
  // permanent — a wrong answer that looks like a measurement. So every rider that writes a
  // non-normal bucket is placed here and its category asserted present.
  const compositionOf = (result, side) => {
    const mean = result[side + 'PostCombatStateMean'];
    return { irrec: mean.irreversibleDamage, undead: mean.undeadDamage,
      regular: mean.regularDamage };
  };
  // A DOS gaze is a ranged type, not a bare ability, so its fixture states the channel the
  // build reads; a modern gaze is its own record field and needs nothing else.
  const dosGazeChannel = {
    rtb: 1, baseRtb: 1, effectiveGazeRanged: 1, baseGazeRanged: 1, toHitRtb: 0.37,
  };
  // Each family states To Hit on its own fields: 100% on the modern melee record, 37% on the DOS.
  const toHitOf = version => (version.startsWith('com2')
    ? { toHitMelee: 1, toHitRtb: 1 } : { toHitMelee: 0.37 });
  const compositionTarget = { figs: 4, atk: 1, res: 5, hp: 10 };
  const nonNormalRiders = [
    ['stoningTouch', { stoningTouch: -3 }, {}, 'irrec',
      ['com_6.08', 'com2_1.05.11']],
    ['lifeSteal', { lifeSteal: -3 }, {}, 'undead',
      ['com_6.08', 'com2_1.05.11']],
    ['destruction', { destruction: 0 }, {}, 'irrec', ['com2_1.05.11']],
    // Both families. `combat.c:4419` writes the DOS stoning gaze's kill into `local_damage[2]`,
    // the irreversible bucket (index 0 is regular and index 1 is undead — `combat.c:4934/4936`,
    // the Create Undead branch), exactly as `Combat.ApplyAttack.pas:405` does; booking it as
    // regular damage would make it healable where the engine's is not
    // (`healable = damage[DMG_UNDEATH] + damage[DMG_REGULAR]`, `0x7FCC5`).
    ['stoningGaze', { stoningGaze: 0 }, dosGazeChannel, 'irrec',
      ['mom_cp_1.60.00', 'com_6.08', 'com2_1.05.11']],
  ];
  for (const [name, abilities, dosChannel, bucket, versions] of nonNormalRiders) {
    for (const version of versions) {
      const composition = compositionOf(resolve(version,
        { figs: 2, atk: 2, def: 1, hp: 10, ...toHitOf(version),
          ...(version.startsWith('com2') ? {} : dosChannel), abilities },
        compositionTarget), 'b');
      assert(composition[bucket] > 0,
        `F222 ${version} ${name} reaches the post-combat composition as ${bucket} damage `
        + `(got irrec ${composition.irrec}, undead ${composition.undead}, `
        + `regular ${composition.regular})`);
    }
  }
  // A DOS gaze carries the touch group, so a Stoning Touch can reach the irrecoverable bucket
  // with no melee or thrown placement at all, a shape the joint's tracking gate must still see.
  for (const version of ['com_6.08']) {
    const composition = compositionOf(resolve(version,
      { hp: 10, def: 1, toHitMelee: 0.37, ...dosGazeChannel,
        abilities: { deathGaze: 0, stoningTouch: -10 } },
      { figs: 2, atk: 1, hp: 10, abilities: { deathImmunity: true } }), 'b');
    assert(composition.irrec > 0,
      `F222 ${version} a gaze-carried Stoning Touch reaches the composition as irrecoverable `
      + `damage (got irrec ${composition.irrec}, regular ${composition.regular})`);
  }

  // And the converse: a rider that writes the normal bucket must not colour the composition.
  for (const version of ['com2_1.05.11']) {
    const composition = compositionOf(resolve(version,
      { figs: 2, atk: 2, def: 1, hp: 10, ...toHitOf(version), abilities: { deathTouch: -3 } },
      compositionTarget), 'b');
    assertEqual(composition.irrec, 0,
      `F222 ${version} Death Touch writes no irrecoverable damage`);
    assertEqual(composition.undead, 0, `F222 ${version} Death Touch writes no undead damage`);
    assert(composition.regular > 0, `F222 ${version} Death Touch is regular damage`);
  }

  // INV-1 on what a phase publishes, not just on what a rider does. Every distribution the
  // breakdown draws is a PMF, including a row for a strike a build suppresses: CoM 1 omits the
  // Haste repeat against a top figure above 24 HP, and that row must fold its mass in at 0
  // rather than publish `[0]`.
  const phaseDistSums = (result, label) => {
    for (const phase of result.phases || []) {
      for (const [side, dist] of [['atk', phase.atkDist], ['def', phase.defDist]]) {
        assertClose(sum(dist), 1,
          `${label} ${phase.label} ${side} distribution is a PMF`, 1e-9);
      }
    }
  };
  for (const [version, target] of [
    // The CoM 1 suppression arm, and the same package where First Strike is not suppressed.
    ['com_6.08', { figs: 1, atk: 1, res: 5, hp: 30 }],
    ['com_6.08', { figs: 2, atk: 1, res: 5, hp: 6 }],
  ]) {
    phaseDistSums(
      resolve(version,
        { figs: 2, atk: 3, def: 1, toHitMelee: 0.33, hp: 10,
          abilities: { firstStrike: true, haste: true } },
        target),
      `F222 ${version} hp${target.hp} FS+Haste`);
  }

  // A rider set that cannot reach the target's HP in any path, in both engine families: the
  // clip is the identity here, so the riders partition the published total exactly. Every
  // other rider fixture can overkill and so can only assert the bound.
  for (const version of ['com2_1.05.11']) {
    const small = resolve(version,
      { figs: 1, atk: 2, def: 1, hp: 10, ...toHitOf(version),
        abilities: { poison: 2, haste: true } },
      { figs: 4, atk: 1, res: 4, hp: 20 });
    let partitioned = 0;
    for (const phase of small.phases || []) {
      const rows = (phase.riders || [])
        .filter(rider => rider.side === 'def' && rider.quantity === 'targetHp');
      if (!rows.length) continue;
      assertRidersPartitionTotal(rows, phase.defDist, phase.defHP,
        `F222 ${version} ${phase.label} def`);
      partitioned++;
    }
    assert(partitioned > 0,
      `F222 ${version} the non-overkill fixture drew a rider row to partition`);
  }

  // Every DOS rider the attacker carries, against a Chaos-realm Fantastic target so that
  // Dispel Evil / Exorcise is eligible and neither Death Touch nor Life Steal is turned off by
  // a Death immunity. Life Steal is not on this card: a DOS drain is wide and
  // `repeatTouchAttack` squares the outcome list per joint cell, so it gets its own
  // single-figure fixture below rather than riding this one. Both Life-realm rider names are on
  // the card, so the version's scope is what decides which one the resolver names.
  const riders = {
    stoningTouch: -3, deathTouch: -3, poison: 2, destruction: 0, dispelEvil: true, exorcise: -1,
  };
  const dosTarget = { figs: 2, atk: 1, res: 5, hp: 6, unitType: 'fantastic_chaos' };
  // The DOS attacker: 33% To Hit on both records, and the shared slot as the Thrown or ranged
  // type it names.
  const dosAttacker = { atk: 4, def: 1, toHitMelee: 0.33, toHitRtb: 0.33, hp: 10, figs: 2 };
  const dosThrown = { rtb: 3, baseRtb: 3, thrownType: 'thrown' };
  // Which name each build gives the one Life-realm rider slot, and which riders it has at all.
  // `TOUCH_KEY_SCOPE_IDS` -> `COMBAT_VERSION_SCOPES` owns that fact; this asserts the resolver
  // reads it, so INV-2 holds at the histogram: a rider a version does not carry emits no key.
  const dosLifeRiderKey = {
    'mom_cp_1.60.00': 'dispelEvil',
    'com_6.08': 'exorcise',
  };

  for (const version of ['mom_cp_1.60.00', 'com_6.08']) {
    const lifeRider = dosLifeRiderKey[version];
    const otherLifeRider = lifeRider === 'dispelEvil' ? 'exorcise' : 'dispelEvil';
    // A Thrown attack gives the run a second row without Haste, and it is the DOS shared
    // ranged flag record — `touchRecordForPhase` sends every non-melee DOS call to it.
    const dos = resolve(version, { ...dosAttacker, ...dosThrown, abilities: riders }, dosTarget);
    const dosRows = (dos.phases || []).filter(phase => (phase.riders || []).length);
    assert(dosRows.length >= 2,
      `F222 ${version} emits rider histograms on both the Thrown and the melee row`);
    for (const phase of dosRows) {
      for (const rider of phase.riders) {
        assertRiderPmf(rider, `F222 ${version} ${phase.label}`);
        assert(rider.key !== 'destruction',
          `F222 ${version} does not emit a Destruction histogram in ${phase.label}`);
        assert(rider.key !== otherLifeRider,
          `F222 ${version} names the Life-realm rider ${lifeRider}, not ${otherLifeRider}`);
      }
      for (const [side, dist, remHP] of [['def', phase.defDist, phase.defHP],
        ['atk', phase.atkDist, phase.atkHP]]) {
        assertRidersBoundTotal(
          phase.riders.filter(rider => rider.side === side && rider.quantity === 'targetHp'),
          dist, remHP, `F222 ${version} ${phase.label} ${side}`);
      }
    }
    const dosKeys = new Set(dosRows.flatMap(phase => phase.riders.map(rider => rider.key)));
    for (const key of [lifeRider, 'stoningTouch', 'deathTouch', 'poison', 'melee']) {
      assert(dosKeys.has(key), `F222 ${version} emits a ${key} histogram`);
    }

    // The DOS gaze places the touch riders: `BU_ProcessAttack` merges the ranged flag record
    // into every non-melee call, so unlike a modern gaze the group is not jumped past.
    const dosGaze = resolve(version,
      { ...dosAttacker, rtb: 1, baseRtb: 1, effectiveGazeRanged: 1, baseGazeRanged: 1,
        abilities: { stoningGaze: 0, ...riders } },
      dosTarget);
    const gazeRow = (dosGaze.phases || []).find(phase => /Gaze/.test(phase.label));
    assert(!!gazeRow, `F222 ${version} deals an attacker gaze row`);
    const gazeKeys = (gazeRow.riders || []).map(rider => rider.key);
    for (const key of [lifeRider, 'stoningTouch', 'deathTouch', 'poison', 'melee']) {
      assert(gazeKeys.includes(key),
        `F222 ${version} a DOS gaze places the ${key} rider on its own row`);
    }
    for (const rider of gazeRow.riders) assertRiderPmf(rider, `F222 ${version} gaze`);
    assertRidersBoundTotal(
      gazeRow.riders.filter(rider => rider.side === 'def' && rider.quantity === 'targetHp'),
      gazeRow.defDist, gazeRow.defHP, `F222 ${version} the DOS gaze row's`);

    // The ranged volley resolves without a joint and carries the same array at the top level,
    // read off the outcome accumulators rather than off a joint traversal — so it gets the same
    // PMF and sum-to-total checks, against `totalDmgToB`, which is that volley's own total.
    const dosVolley = resolve(version,
      { ...dosAttacker, rtb: 3, baseRtb: 3, rangedType: 'missile', abilities: riders },
      dosTarget, { isRanged: true });
    const volleyKeys = (dosVolley.riders || []).map(rider => rider.key);
    for (const key of [lifeRider, 'stoningTouch', 'deathTouch', 'poison', 'melee']) {
      assert(volleyKeys.includes(key),
        `F222 ${version} the DOS ranged volley emits a ${key} histogram`);
    }
    assert(!volleyKeys.includes('destruction'),
      `F222 ${version} the DOS ranged volley emits no Destruction histogram`);
    for (const rider of dosVolley.riders) assertRiderPmf(rider, `F222 ${version} volley`);
    assertRidersBoundTotal(
      dosVolley.riders.filter(rider => rider.side === 'def' && rider.quantity === 'targetHp'),
      dosVolley.totalDmgToB, dosVolley.bRemHP,
      `F222 ${version} the DOS ranged volley's`);

    // R5, first half: a placed rider whose roll can never succeed still draws, at 0. A
    // Resistance of 10 leaves `stoningFailProb` no margin, and the block is still entered.
    const dosResistant = resolve(version,
      { ...dosAttacker, ...dosThrown, abilities: { stoningTouch: 0 } },
      { ...dosTarget, res: 10 });
    const dosStoningRows = (dosResistant.phases || []).flatMap(
      phase => (phase.riders || []).filter(rider => rider.key === 'stoningTouch'));
    assert(dosStoningRows.length > 0,
      `F222 ${version} a placed DOS rider that cannot land still emits a histogram`);
    for (const rider of dosStoningRows) {
      assertRiderPmf(rider, `F222 ${version} inert-rider`);
      assertClose(rider.dist[0], 1,
        `F222 ${version} a DOS rider that cannot land draws all its mass at 0`, 1e-9);
    }

    // R5, second half: the DOS Magic-Immunity gate at `0x99F67` jumps past all five touch
    // blocks in one test — `Reference docs/DOS reconstructed/combat.c`, the
    // `!(Attribs_1 & USA_IMMUNITY_MAGIC)` guard that opens the rider group — so none of them
    // emits. Poison sits outside that gate, at `0x9A2D8` behind its own Poison-Immunity test,
    // and still does.
    const dosImmune = resolve(version,
      { ...dosAttacker, ...dosThrown, abilities: { ...riders, lifeSteal: -3 } },
      { ...dosTarget, abilities: { magicImmunity: true } });
    const immuneKeys = new Set((dosImmune.phases || [])
      .flatMap(phase => (phase.riders || []).map(rider => rider.key)));
    for (const key of [lifeRider, 'stoningTouch', 'deathTouch', 'lifeSteal', 'lifeStealHeal']) {
      assert(!immuneKeys.has(key),
        `F222 ${version} the DOS Magic-Immunity gate leaves ${key} with no histogram`);
    }
    assert(immuneKeys.has('poison'),
      `F222 ${version} Poison is outside the DOS Magic-Immunity gate and still emits`);

    // Life Steal is the one DOS rider with a source-side histogram (R2), and it runs the DOS
    // healing record rather than the modern one (`calcDosLifeStealHealOutcomes`). One attacking
    // figure keeps the drain's outcome list small; First Strike is what gives the run a row
    // without Haste, and in `com_6.08` it also takes the DOS-only `isCoM1Only` arm of
    // `applyFsBlockNoHaste` — the 24-HP top-figure test, here satisfied so the strike is dealt.
    const dosDrain = resolve(version,
      { atk: 4, def: 1, toHitMelee: 0.33, hp: 10, figs: 1,
        abilities: { lifeSteal: -3, firstStrike: true } },
      { figs: 2, atk: 1, res: 5, hp: 6 });
    const drainRow = (dosDrain.phases || []).find(
      phase => (phase.riders || []).some(rider => rider.key === 'lifeSteal'));
    assert(!!drainRow, `F222 ${version} emits a DOS Life Steal drain histogram`);
    const drainHeal = drainRow.riders.find(rider => rider.key === 'lifeStealHeal');
    assert(!!drainHeal, `F222 ${version} emits the DOS Life Steal healing histogram beside it`);
    assertEqual(drainHeal.quantity, 'sourceHp',
      `F222 ${version} the DOS Life Steal healing plots source HP, not the shared axis`);
    assertEqual(drainHeal.side, 'atk',
      `F222 ${version} the DOS Life Steal healing is drawn under the draining unit`);
    for (const rider of drainRow.riders) assertRiderPmf(rider, `F222 ${version} life-steal`);
    assertRidersBoundTotal(
      drainRow.riders.filter(rider => rider.side === 'def' && rider.quantity === 'targetHp'),
      drainRow.defDist, drainRow.defHP, `F222 ${version} the DOS Life Steal row's`);

    // The other side of `isCoM1Only`: CoM 1 suppresses First Strike when the target's top figure
    // is above 24 HP and falls through to a simultaneous main/counter pair, an arm no other
    // build reaches. Its rider tally is a separate code path from the dealt-strike arm above.
    const dosBigTarget = resolve(version,
      { atk: 4, def: 1, toHitMelee: 0.33, hp: 10, figs: 2,
        abilities: { ...riders, firstStrike: true } },
      { ...dosTarget, figs: 1, hp: 30 });
    const bigRows = (dosBigTarget.phases || []).filter(phase => (phase.riders || []).length);
    assert(bigRows.length > 0,
      `F222 ${version} a First Strike against a 30-HP figure still emits rider histograms`);
    for (const phase of bigRows) {
      for (const rider of phase.riders) {
        assertRiderPmf(rider, `F222 ${version} ${phase.label}`);
      }
      for (const [side, dist, remHP] of [['def', phase.defDist, phase.defHP],
        ['atk', phase.atkDist, phase.atkHP]]) {
        assertRidersBoundTotal(
          phase.riders.filter(rider => rider.side === side && rider.quantity === 'targetHp'),
          dist, remHP, `F222 ${version} ${phase.label} ${side}`);
      }
    }

  }

  // MoM 1.31 through the engine port (`portResolve131`): the touch riders are the card's special
  // block, a gaze its shared slot's type, and To Hit a whole step.
  const portSpecial = (magnitude, ...flags) => ({ dosSpecial: { magnitude,
    flags: Object.fromEntries(flags.map(flag => [flag, true])) } });
  // MoM 1.31: `BU_ProcessAttack` books Stoning Touch and the stoning gaze kill into the
  // irreversible bucket and Life Steal's margin into undeath (`combat.c` 131:0x9A091, 0x99DF7,
  // 0x9A185).
  const portAttackerBase = { figs: 2, atk: 2, def: 1, hp: 10, toHitMod: 10, toHitRtbMod: 10 };
  const dosNonNormalRiders = [
    ['stoningTouch', portSpecial(3, 'stoningTouch'), 'irrec'],
    ['lifeSteal', portSpecial(3, 'lifeSteal'), 'undead'],
    ['stoningGaze', { rtbType: 'gaze_stoning', rtb: 1 }, 'irrec'],
  ];
  for (const [name, fields, bucket] of dosNonNormalRiders) {
    const composition = compositionOf(portResolve131(ctx, { ...portAttackerBase, ...fields },
      compositionTarget), 'b');
    assert(composition[bucket] > 0,
      `F222 mom_1.31 ${name} reaches the post-combat composition as ${bucket} damage `
      + `(got irrec ${composition.irrec}, undead ${composition.undead}, `
      + `regular ${composition.regular})`);
  }
  // A DOS gaze call carries the touch group, so a Stoning Touch reaches the irrecoverable bucket
  // with no melee or thrown placement at all, a shape the joint's tracking gate must still see.
  {
    const composition = compositionOf(portResolve131(ctx,
      { hp: 10, def: 1, rtbType: 'gaze_death', rtb: 1, ...portSpecial(10, 'stoningTouch') },
      { figs: 2, atk: 1, hp: 10, abilities: { deathImmunity: true } }), 'b');
    assert(composition.irrec > 0,
      'F222 mom_1.31 a gaze-carried Stoning Touch reaches the composition as irrecoverable '
      + `damage (got irrec ${composition.irrec}, regular ${composition.regular})`);
  }

  // And the converse: a rider that writes the normal bucket must not colour the composition.
  {
    const composition = compositionOf(portResolve131(ctx,
      { ...portAttackerBase, ...portSpecial(3, 'deathTouch') }, compositionTarget), 'b');
    assertEqual(composition.irrec, 0, 'F222 mom_1.31 Death Touch writes no irrecoverable damage');
    assertEqual(composition.undead, 0, 'F222 mom_1.31 Death Touch writes no undead damage');
    assert(composition.regular > 0, 'F222 mom_1.31 Death Touch is regular damage');
  }

  // INV-1 on every distribution a MoM 1.31 breakdown draws.
  phaseDistSums(
    portResolve131(ctx,
      { figs: 2, atk: 3, def: 1, hp: 10, abilities: { firstStrike: true } },
      { figs: 1, atk: 1, res: 5, hp: 30 }),
    'F222 mom_1.31 hp30 First Strike');

  // The non-overkill rider set, on MoM 1.31: the riders partition the published total exactly.
  // The Thrown call is what gives the run a row; Haste is a request the port does not execute yet.
  for (const [label, small] of [
    ['mom_1.31', portResolve131(ctx,
      { figs: 1, atk: 2, def: 1, hp: 10, toHitMod: 70, toHitRtbMod: 70, rtbType: 'thrown',
        rtb: 1, ...portSpecial(2, 'poison') },
      { figs: 4, atk: 1, res: 4, hp: 20 })],
  ]) {
    let partitioned = 0;
    for (const phase of small.phases || []) {
      const rows = (phase.riders || [])
        .filter(rider => rider.side === 'def' && rider.quantity === 'targetHp');
      if (!rows.length) continue;
      assertRidersPartitionTotal(rows, phase.defDist, phase.defHP,
        `F222 ${label} ${phase.label} def`);
      partitioned++;
    }
    assert(partitioned > 0,
      `F222 ${label} the non-overkill fixture drew a rider row to partition`);
  }

  // Every MoM 1.31 rider the attacker carries, against a Chaos-realm Fantastic target so that
  // Dispel Evil is eligible and neither Death Touch nor Life Steal is turned off by a Death
  // immunity. Life Steal is not on this card: a DOS drain is wide, so it gets its own
  // single-figure card below. The riders share the special block's one magnitude.
  const portRiders = { abilities: { dispelEvil: true },
    ...portSpecial(3, 'stoningTouch', 'deathTouch', 'poison') };
  const portTarget = { figs: 2, atk: 1, res: 5, hp: 6,
    identity: { baseRace: 'Chaos', baseFantastic: true } };
  const portAttacker = { atk: 4, def: 1, hp: 10, figs: 2 };
  const portThrown = { rtbType: 'thrown', rtb: 3 };
  const portRiderKeys = ['dispelEvil', 'stoningTouch', 'deathTouch', 'poison', 'melee'];
  {
    // A Thrown attack gives the run a second row, and it is its own `am_ThrownOrBreath` call.
    const dos = portResolve131(ctx, { ...portAttacker, ...portThrown, ...portRiders }, portTarget);
    const portRows = (dos.phases || []).filter(phase => (phase.riders || []).length);
    assert(portRows.length >= 2,
      'F222 mom_1.31 emits rider histograms on both the Thrown and the melee row');
    for (const phase of portRows) {
      for (const rider of phase.riders) {
        assertRiderPmf(rider, `F222 mom_1.31 ${phase.label}`);
        assert(rider.key !== 'destruction' && rider.key !== 'exorcise',
          `F222 mom_1.31 emits no ${rider.key} histogram in ${phase.label}`);
      }
      for (const [side, dist, remHP] of [['def', phase.defDist, phase.defHP],
        ['atk', phase.atkDist, phase.atkHP]]) {
        assertRidersBoundTotal(
          phase.riders.filter(rider => rider.side === side && rider.quantity === 'targetHp'),
          dist, remHP, `F222 mom_1.31 ${phase.label} ${side}`);
      }
    }
    const portKeys = new Set(portRows.flatMap(phase => phase.riders.map(rider => rider.key)));
    for (const key of portRiderKeys) {
      assert(portKeys.has(key), `F222 mom_1.31 emits a ${key} histogram`);
    }
  }
  {
    // The DOS gaze call places the touch riders: `BU_ProcessAttack` merges the ranged flag
    // record into every non-melee call, so unlike a modern gaze the group is not jumped past.
    const portGaze = portResolve131(ctx,
      { ...portAttacker, rtbType: 'gaze_stoning', rtb: 1, ...portRiders }, portTarget);
    const gazeRow = (portGaze.phases || []).find(phase => /Gaze/.test(phase.label));
    assert(!!gazeRow, 'F222 mom_1.31 deals an attacker gaze row');
    const gazeKeys = (gazeRow.riders || []).map(rider => rider.key);
    for (const key of portRiderKeys) {
      assert(gazeKeys.includes(key),
        `F222 mom_1.31 a DOS gaze places the ${key} rider on its own row`);
    }
    for (const rider of gazeRow.riders) assertRiderPmf(rider, 'F222 mom_1.31 gaze');
    assertRidersBoundTotal(
      gazeRow.riders.filter(rider => rider.side === 'def' && rider.quantity === 'targetHp'),
      gazeRow.defDist, gazeRow.defHP, "F222 mom_1.31 the DOS gaze row's");
  }
  {
    // The ranged volley resolves without a joint and carries the same array at the top level,
    // so it gets the same PMF and sum-to-total checks, against its own `totalDmgToB`.
    const portVolley = portResolve131(ctx,
      { ...portAttacker, rtbType: 'missile', rtb: 3, ...portRiders }, portTarget, { isRanged: true });
    const volleyKeys = (portVolley.riders || []).map(rider => rider.key);
    for (const key of portRiderKeys) {
      assert(volleyKeys.includes(key),
        `F222 mom_1.31 the DOS ranged volley emits a ${key} histogram`);
    }
    for (const rider of portVolley.riders) assertRiderPmf(rider, 'F222 mom_1.31 volley');
    assertRidersBoundTotal(
      portVolley.riders.filter(rider => rider.side === 'def' && rider.quantity === 'targetHp'),
      portVolley.totalDmgToB, portVolley.bRemHP, "F222 mom_1.31 the DOS ranged volley's");
  }
  {
    // R5, first half: a placed rider whose roll can never succeed still draws, at 0.
    const portResistant = portResolve131(ctx,
      { ...portAttacker, ...portThrown, ...portSpecial(0, 'stoningTouch') },
      { ...portTarget, res: 10 });
    const portStoningRows = (portResistant.phases || []).flatMap(
      phase => (phase.riders || []).filter(rider => rider.key === 'stoningTouch'));
    assert(portStoningRows.length > 0,
      'F222 mom_1.31 a placed DOS rider that cannot land still emits a histogram');
    for (const rider of portStoningRows) {
      assertRiderPmf(rider, 'F222 mom_1.31 inert-rider');
      assertClose(rider.dist[0], 1,
        'F222 mom_1.31 a DOS rider that cannot land draws all its mass at 0', 1e-9);
    }
  }
  {
    // R5, second half: the DOS Magic-Immunity gate at `0x99F67` jumps past the whole rider
    // group, so none of them emits. Poison sits outside that gate, at `0x9A2D8` behind its own
    // Poison-Immunity test, and still does.
    const portImmune = portResolve131(ctx,
      { ...portAttacker, ...portThrown, abilities: { dispelEvil: true },
        ...portSpecial(3, 'stoningTouch', 'deathTouch', 'poison', 'lifeSteal') },
      { ...portTarget, abilities: { magicImmunity: true } });
    const immuneKeys = new Set((portImmune.phases || [])
      .flatMap(phase => (phase.riders || []).map(rider => rider.key)));
    for (const key of ['dispelEvil', 'stoningTouch', 'deathTouch', 'lifeSteal', 'lifeStealHeal']) {
      assert(!immuneKeys.has(key),
        `F222 mom_1.31 the DOS Magic-Immunity gate leaves ${key} with no histogram`);
    }
    assert(immuneKeys.has('poison'),
      'F222 mom_1.31 Poison is outside the DOS Magic-Immunity gate and still emits');
  }
  {
    // Life Steal is the one DOS rider with a source-side histogram (R2), and it runs the DOS
    // healing record (`calcDosLifeStealHealOutcomes`). One attacking figure keeps the drain's
    // outcome list small; First Strike is what gives the run a row.
    const portDrain = portResolve131(ctx,
      { atk: 4, def: 1, hp: 10, figs: 1, abilities: { firstStrike: true },
        ...portSpecial(3, 'lifeSteal') },
      { figs: 2, atk: 1, res: 5, hp: 6 });
    const drainRow = (portDrain.phases || []).find(
      phase => (phase.riders || []).some(rider => rider.key === 'lifeSteal'));
    assert(!!drainRow, 'F222 mom_1.31 emits a DOS Life Steal drain histogram');
    const drainHeal = drainRow.riders.find(rider => rider.key === 'lifeStealHeal');
    assert(!!drainHeal, 'F222 mom_1.31 emits the DOS Life Steal healing histogram beside it');
    assertEqual(drainHeal.quantity, 'sourceHp',
      'F222 mom_1.31 the DOS Life Steal healing plots source HP, not the shared axis');
    assertEqual(drainHeal.side, 'atk',
      'F222 mom_1.31 the DOS Life Steal healing is drawn under the draining unit');
    for (const rider of drainRow.riders) assertRiderPmf(rider, 'F222 mom_1.31 life-steal');
    assertRidersBoundTotal(
      drainRow.riders.filter(rider => rider.side === 'def' && rider.quantity === 'targetHp'),
      drainRow.defDist, drainRow.defHP, "F222 mom_1.31 the DOS Life Steal row's");
  }

  // F222.4: every base-roll slot has a name for the side it rolled on.
  //
  // `melee` is the base-roll slot in every phase, so a gaze row's slot holds the gaze's own
  // damage and a Thrown row's holds the Thrown roll. The UI labels the slot from the row's
  // `attackLabels[side]` and halts when there is none, which would be a page crash. A row can
  // carry two `melee` entries — one per direction of a simultaneous exchange — so the name is
  // per side, and a name stated for the wrong side is as bad as a missing one.
  //
  // Asserted here rather than in the browser because the gap is per phase shape per version,
  // and the resolver is where the field is written. The fixtures carry no touch riders: the
  // base slot is present on every damage row regardless, and a rider stack makes the DOS
  // resolutions slow.
  // `aModern`/`bModern` replace the DOS shared slot where the modern record states the attack
  // on a named channel or as a bare gaze ability instead. The DOS gaze publishes its
  // conventional component on the shared slot.
  const dosStoningGaze = {
    rtb: 1, baseRtb: 1, effectiveGazeRanged: 1, baseGazeRanged: 1,
    abilities: { stoningGaze: -3 },
  };
  const labelShapes = [
    { name: 'Thrown', match: /^Thrown/, sides: { def: 'Thrown' },
      a: { atk: 4, hp: 10, rtb: 3, baseRtb: 3, thrownType: 'thrown' },
      aModern: toHit => ({ atk: 4, hp: 10,
        modernAttacks: { thrown: attackChannel('thrown', 3, toHit) } }) },
    { name: 'Fire Breath', match: /^Fire Breath/, sides: { def: 'Fire Breath' },
      a: { atk: 4, hp: 10, rtb: 3, baseRtb: 3, thrownType: 'fire' },
      aModern: toHit => ({ atk: 4, hp: 10,
        modernAttacks: { fireBreath: attackChannel('fire', 3, toHit) } }) },
    { name: 'attacker gaze', match: /Gaze/, sides: { def: 'Stoning Gaze' },
      a: { atk: 4, hp: 10, ...dosStoningGaze },
      aModern: () => ({ atk: 4, hp: 10, baseRtb: 1, abilities: { stoningGaze: -3 } }) },
    { name: 'defender gaze', match: /Gaze/, sides: { atk: 'Stoning Gaze' },
      a: { atk: 4, hp: 10 },
      b: dosStoningGaze,
      bModern: { abilities: { stoningGaze: -3 } } },
    { name: 'First Strike', match: /^First Strike/, sides: { def: 'First Strike' },
      a: { atk: 4, hp: 10, abilities: { firstStrike: true } } },
    { name: 'Hasted 2nd Strike', match: /^Hasted 2nd Strike/,
      sides: { def: 'Hasted 2nd Strike', atk: 'Counter-attack' },
      a: { atk: 4, hp: 10, abilities: { firstStrike: true, haste: true } } },
    { name: 'Hasted Melee', match: /^Hasted Melee/,
      sides: { def: 'Hasted Melee', atk: 'Counter-attack' },
      a: { atk: 4, hp: 10, abilities: { haste: true } } },
    { name: 'Wall of Fire', match: /^Wall of Fire/, sides: {},
      a: { atk: 4, hp: 10 }, opts: { wallOfFire: true } },
  ];
  for (const version of
    ['mom_cp_1.60.00', 'com_6.08', 'com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const modern = version.startsWith('com2');
    // 80% To Hit on the modern records; the DOS records keep the 30% base.
    const toHitChance = modern ? 0.8 : 0.3;
    const toHit = { toHitMelee: toHitChance, toHitRtb: toHitChance };
    for (const shape of labelShapes) {
      const aShape = (modern && shape.aModern) ? shape.aModern(toHitChance) : shape.a;
      const bShape = (modern && shape.bModern) || shape.b || {};
      const result = resolve(version,
        { figs: 2, def: 1, res: 1, ...toHit, ...aShape },
        { figs: 2, res: 5, hp: 6, atk: 3, ...toHit, ...bShape },
        shape.opts || {});
      const rows = result.phases || [];
      const row = rows.find(phase => shape.match.test(phase.label));
      assert(!!row, `F222 ${version} deals a ${shape.name} row for the attack-label check`);
      for (const [side, expected] of Object.entries(shape.sides)) {
        assertEqual((row.attackLabels || {})[side], expected,
          `F222 ${version} the ${shape.name} row names its ${side}-side attack`);
      }
      // Whatever the shape, every base-roll slot on every row has a name for its own side.
      for (const phase of rows) {
        for (const rider of phase.riders || []) {
          if (rider.key !== 'melee') continue;
          const named = (phase.attackLabels || {})[rider.side];
          assert(typeof named === 'string' && named.length > 0,
            `F222 ${version} ${phase.label} names its ${rider.side}-side base-roll slot`);
        }
      }
    }
    // The ranged volley has no phase rows and carries the array at the top level, so its name
    // rides on the result itself.
    const volley = resolve(version,
      { figs: 2, atk: 1, def: 1, ...toHit, hp: 10, rtb: 3, baseRtb: 3, rangedType: 'missile',
        ...(modern ? { modernAttacks: { ranged: attackChannel('missile', 3, toHitChance) } } : {}) },
      { figs: 2, atk: 1, res: 5, hp: 6, ...toHit },
      { isRanged: true });
    assert((volley.riders || []).some(rider => rider.key === 'melee'),
      `F222 ${version} the ranged volley emits its base-roll slot`);
    for (const rider of volley.riders) {
      if (rider.key !== 'melee') continue;
      assertEqual((volley.attackLabels || {})[rider.side], 'Ranged',
        `F222 ${version} the ranged volley names its base-roll slot`);
    }
  }

  // The same shapes as MoM 1.31 cards through the engine port. Haste and Wall of Fire are requests
  // the port does not execute yet, so their shapes are absent here.
  const portLabelShapes = [
    ['Thrown', { atk: 4, hp: 10, rtbType: 'thrown', rtb: 3 }, {}],
    ['Fire Breath', { atk: 4, hp: 10, rtbType: 'fire', rtb: 3 }, {}],
    ['attacker gaze', { atk: 4, hp: 10, rtbType: 'gaze_stoning', rtb: 1,
      dosSpecial: { magnitude: 3 } }, {}],
    ['defender gaze', { atk: 4, hp: 10 },
      { rtbType: 'gaze_stoning', rtb: 1, dosSpecial: { magnitude: 3 } }],
    ['First Strike', { atk: 4, hp: 10, abilities: { firstStrike: true } }, {}],
  ];
  for (const [name, aCard, bCard] of portLabelShapes) {
    const shape = labelShapes.find(entry => entry.name === name);
    const result = portResolve131(ctx, { figs: 2, def: 1, res: 1, ...aCard },
      { figs: 2, res: 5, hp: 6, atk: 3, ...bCard });
    const rows = result.phases || [];
    const row = rows.find(phase => shape.match.test(phase.label));
    assert(!!row, `F222 mom_1.31 deals a ${name} row for the attack-label check`);
    for (const [side, expected] of Object.entries(shape.sides)) {
      assertEqual((row.attackLabels || {})[side], expected,
        `F222 mom_1.31 the ${name} row names its ${side}-side attack`);
    }
    for (const phase of rows) {
      for (const rider of phase.riders || []) {
        if (rider.key !== 'melee') continue;
        const named = (phase.attackLabels || {})[rider.side];
        assert(typeof named === 'string' && named.length > 0,
          `F222 mom_1.31 ${phase.label} names its ${rider.side}-side base-roll slot`);
      }
    }
  }
  {
    const volley = portResolve131(ctx,
      { figs: 2, atk: 1, def: 1, hp: 10, rtbType: 'missile', rtb: 3 },
      { figs: 2, atk: 1, res: 5, hp: 6 }, { isRanged: true });
    assert((volley.riders || []).some(rider => rider.key === 'melee'),
      'F222 mom_1.31 the ranged volley emits its base-roll slot');
    for (const rider of volley.riders) {
      if (rider.key !== 'melee') continue;
      assertEqual((volley.attackLabels || {})[rider.side], 'Ranged',
        'F222 mom_1.31 the ranged volley names its base-roll slot');
    }
  }

  // `Result.field_00 := 150` is an assignment, so a Destruction success discards the
  // irrecoverable HP the Exorcise and Stoning Touch blocks put there earlier in the same
  // ApplyAttack, and a later figure's success accumulates on top of the 150
  // (`Reference docs/Caster binary/Combat.ApplyAttack.pas`, the `$005B2DC2` write).
  const destructionSpec = extra => ({
    poisonStr: 0, poisonFail: 0, stoningFail: 0, deathTouchFail: 0,
    dispelEvilFail: 0, exorciseFail: 0, destructionFail: 0, targetHP: 10,
    lifeStealMod: null, lifeStealRes: 0, immDist: null, bloodsucker: false,
    version: 'com2_1.05.11', ...extra,
  });
  const certain = evalInContext(ctx, 'convolveTouchAttacks')(
    [1], 2, destructionSpec({ exorciseFail: 1, destructionFail: 1 }));
  assertClose(certain.dist[150], 1,
    'F222 a certain Destruction discards the Exorcise HP booked before it', 1e-12);
  const certainRiders = evalInContext(ctx, 'outcomeRiderDists')(
    certain.outcomes, certain.ridersPresent, 'riders');
  assertClose(certainRiders.dists.exorcise[0], 1,
    'F222 the discarded Exorcise HP is attributed to no rider', 1e-12);
  const half = evalInContext(ctx, 'convolveTouchAttacks')(
    [1], 1, destructionSpec({ exorciseFail: 1, destructionFail: 0.5 }));
  assertClose(half.dist[150], 0.5,
    'F222 a Destruction success replaces the Exorcise kill rather than adding to it', 1e-12);
  assertClose(half.dist[10], 0.5,
    'F222 the Exorcise kill stands when Destruction does not fire', 1e-12);
  // The figures after the last success accumulate on top of the 150.
  const after = evalInContext(ctx, 'convolveTouchAttacks')(
    [1], 2, destructionSpec({ exorciseFail: 1, destructionFail: 0.5 }));
  assertClose(after.dist[160], 0.25,
    'F222 a figure after the last Destruction success adds its Exorcise kill to the 150',
    1e-12);
}

// F222.5: the hover chain each rider histogram carries. The claim under test is not that a
// chain exists but that it is the one the query that produced the rider's number built — so
// every assertion below re-derives the figure from the same routine the resolver called and
// requires the chain to end on it, and requires the realm to be the one the rider's source
// names (`Combat.ApplyAttack.pas:485`/`:494`/`:502`/`:511`/`:521`/`:533` and
// `combat.c:4556`/`:4617`/`:4641`/`:4672`/`:4686`/`:4905`, transcribed in `combat_effects.js`).
function runRiderChainChecks(ctx) {
  const resolve = (version, aFields, bFields, opts = {}) => ctx.resolveCombat(
    unitFor(version, aFields), unitFor(version, bFields),
    { version, isRanged: false, wallOfFire: false, distance: 1, ...opts });
  const allRiders = result => [
    ...(result.phases || []).flatMap(phase => (phase.riders || []).map(
      rider => ({ phase: phase.label, rider }))),
    ...(result.riders || []).map(rider => ({ phase: 'Ranged volley', rider })),
  ];

  // The realm each rider's roll names. `melee` is the base-roll slot and is not on this list:
  // what it carries is the phase's own effective defense, plus — on a gaze row — the kill
  // rolls, which are the gaze call's own rather than riders on it (F223). The DOS stoning gaze
  // is the exception F225.2 made: its loop writes a bucket of its own, so it draws its own row
  // and its Nature roll heads that row instead of the base-roll slot.
  const RIDER_REALMS = {
    stoningGaze: 'nature',
    dispelEvil: 'life',
    exorcise: 'life',
    stoningTouch: 'nature',
    deathTouch: 'death',
    lifeSteal: 'death',
    lifeStealHeal: 'death',
    destruction: 'chaos',
    poison: null,
  };
  // The two riders that make no roll of their own: Blood Sucker is a flat amount dealt after
  // the per-figure loop closes, and its healing is the same event read on the source.
  const CHAINLESS_RIDERS = new Set(['bloodsucker', 'bloodsuckerHeal']);

  // One figure a side, and no Haste. Six riders on one exchange is the stack F222.2 measured
  // at tens of seconds for a multi-figure card, and nothing here needs more than one path per
  // rider: the claim is about the chains, and the histograms themselves are covered above.
  const modernMelee = { atk: 4, def: 1, toHitMelee: 1, toHitRtb: 1, hp: 4, figs: 1 };
  const attacker = {
    ...modernMelee,
    abilities: { stoningTouch: -3, deathTouch: -2, lifeSteal: -1, destruction: -1, exorcise: -2, poison: 1 },
  };
  const target = {
    figs: 1, atk: 1, def: 4, res: 8, hp: 4, unitType: 'fantastic_chaos',
    abilities: { bless: true, resistElements: true, resistMagic: true },
  };

  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const withChains = resolve(version, attacker, target, { riderChains: true });
    const rows = allRiders(withChains);
    assert(rows.length > 0, `F222.5 ${version} emits rider rows to hang chains on`);

    // The matrix asks for no chains and must pay for none: same matchup, same rows, no field.
    for (const { rider, phase } of allRiders(resolve(version, attacker, target))) {
      assert(rider.chains === undefined,
        `F222.5 ${version} ${phase} rider ${rider.key} carries no chain unless one is asked for`);
    }

    const realmsSeen = new Set();
    for (const { phase, rider } of rows) {
      const label = `F222.5 ${version} ${phase} rider ${rider.key}`;
      if (CHAINLESS_RIDERS.has(rider.key)) {
        assert(!rider.chains, `${label} makes no roll and carries no chain`);
        continue;
      }
      assert(rider.chains && rider.chains.length > 0, `${label} carries a chain`);
      for (const record of rider.chains) {
        // INV-2: a chain may not name a step this engine family does not run. The two families
        // transcribe two different routines, and each step id carries its routine's name.
        for (const entry of record.trace.entries) {
          assertEqual(entry.phase, 'attackSpecific', `${label} chain entry is attack-specific`);
          assert(!/^dos/.test(entry.id),
            `${label} modern chain names no DOS step (${entry.id})`);
        }
      }
      if (rider.key === 'melee') {
        // The base-roll slot: the defense the phase's attack was scored against.
        const defense = rider.chains.filter(record => record.quantity === 'defense');
        assertEqual(defense.length, 1, `${label} carries exactly one effective-defense chain`);
        continue;
      }
      const expectedRealm = RIDER_REALMS[rider.key];
      assert(expectedRealm !== undefined, `${label} is a rider this check knows the realm of`);
      assertEqual(rider.chains.length, 1, `${label} carries one resistance chain`);
      const record = rider.chains[0];
      assertEqual(record.quantity, 'resistance', `${label} chain is a resistance chain`);
      assertEqual(record.realm, expectedRealm, `${label} chain names its source's realm`);
      realmsSeen.add(String(expectedRealm));
      // The chain is the projection of the trace the query produced, so it must end on the
      // figure that query returns for this target and realm, and start from the record value
      // its seeding step reads.
      const defender = unitFor(version, target);
      assertEqual(record.trace.base, defender.res, `${label} chain starts at the record's Resistance`);
      // "Emitted by the computing path" is a structural property and cannot be asserted
      // directly. What can be: the chain is the whole ordered list of steps that fired in that
      // query, not merely a set of writes that happen to reach the same total. A chain rebuilt
      // in the UI from the controls would have to reproduce this version's step list, its
      // order, and its predicates exactly to pass.
      const witnessTrace = [];
      const witnessValue = ctx.effectiveResistance(defender, version, expectedRealm, true,
        witnessTrace);
      const witness = ctx.projectStatTrace(witnessTrace, 'effectiveResistance', defender.res,
        witnessValue, { baseId: 'effectiveResistance:base' });
      assertEqual(record.trace.result, witnessValue,
        `${label} chain ends on the figure the roll used`);
      assertSameKeyList(record.trace.entries.map(entry => entry.id),
        witness.entries.map(entry => entry.id),
        `${label} chain is the query's own ordered step list`);
      assertEqual(record.trace.entries.map(entry => `${entry.from}>${entry.to}`).join(','),
        witness.entries.map(entry => `${entry.from}>${entry.to}`).join(','),
        `${label} chain carries the query's own running values`);
      let running = record.trace.base;
      for (const entry of record.trace.entries) {
        assertEqual(entry.from, running, `${label} chain is continuous at ${entry.id}`);
        running = entry.to;
      }
      assertEqual(running, record.trace.result, `${label} chain reaches its own result`);
    }
    // The point of putting the realm in the header: one target, one attack, five different
    // effective resistances, and they are not all the same number.
    assertEqual(realmsSeen.size, 5,
      `F222.5 ${version} one attack asks five realms of one target`);
    const byRealm = new Map();
    for (const { rider } of rows) {
      if (!rider.chains || CHAINLESS_RIDERS.has(rider.key) || rider.key === 'melee') continue;
      byRealm.set(String(rider.chains[0].realm), rider.chains[0].trace.result);
    }
    assert(new Set(byRealm.values()).size > 1,
      `F222.5 ${version} those five figures are not one figure under five names`);
    // Poison passes realm 0, so not one realm-conditional term of the query reaches it — not
    // Magic Immunity, not Resist Magic, not Bless, not Resist Elements — and it therefore
    // stands at the record's own Resistance while every named realm has moved off it.
    assertEqual(byRealm.get('null'), target.res,
      `F222.5 ${version} the realm-less Poison roll takes no realm-conditional term`);
    assert(byRealm.get('life') > byRealm.get('null'),
      `F222.5 ${version} a named realm does take them`);
  }

  // The DOS families run their own routine, and no chain may name a modern step. Dispel Evil
  // stands in for Exorcise in the two MoM builds; Destruction is not placed in any DOS build.
  // Both Life-realm rider names are on the card; the version's scope places one of them.
  const dosAttacker = {
    atk: 4, def: 1, toHitMelee: 0.31, hp: 4, figs: 1,
    abilities: { stoningTouch: -3, deathTouch: -2, poison: 1, dispelEvil: true, exorcise: -1 },
  };
  const dosTarget = {
    figs: 1, atk: 1, def: 5, res: 8, hp: 4, unitType: 'fantastic_chaos', weapon: 'magic',
    abilities: { bless: true, resistElements: true },
  };
  for (const version of ['mom_cp_1.60.00', 'com_6.08']) {
    const result = resolve(version, dosAttacker, dosTarget, { riderChains: true });
    const defender = unitFor(version, dosTarget);
    let sawResistanceChain = false;
    for (const { phase, rider } of allRiders(result)) {
      const label = `F222.5 ${version} ${phase} rider ${rider.key}`;
      assertEqual(rider.key === 'destruction', false, `${label} is not Destruction in a DOS build`);
      if (CHAINLESS_RIDERS.has(rider.key)) continue;
      assert(rider.chains && rider.chains.length > 0, `${label} carries a chain`);
      for (const record of rider.chains) {
        for (const entry of record.trace.entries) {
          assert(/^dos/.test(entry.id), `${label} DOS chain names only DOS steps (${entry.id})`);
        }
        if (record.quantity !== 'resistance') continue;
        sawResistanceChain = true;
        // Against the rider's own realm from the table above, not against the realm the record
        // happens to carry: reading the record back would let a wrong realm agree with itself.
        const expectedRealm = RIDER_REALMS[rider.key];
        assert(expectedRealm !== undefined,
          `${label} is a rider this check knows the realm of`);
        assertEqual(record.realm, expectedRealm, `${label} chain names its source's realm`);
        assertEqual(record.trace.base, defender.res,
          `${label} chain starts at the record's Resistance`);
        assertEqual(record.trace.result,
          ctx.dosEffectiveResistance(defender, version, expectedRealm),
          `${label} chain ends on the figure the DOS roll used`);
        let running = record.trace.base;
        for (const entry of record.trace.entries) {
          assertEqual(entry.from, running, `${label} DOS chain is continuous at ${entry.id}`);
          running = entry.to;
        }
        assertEqual(running, record.trace.result, `${label} DOS chain reaches its own result`);
      }
    }
    assert(sawResistanceChain, `F222.5 ${version} emits at least one DOS resistance chain`);
  }

  // A gaze row is one `ApplyAttack` call in the modern builds and names one kill roll, so its
  // base-roll slot must not carry the other roll's chain.
  const gazer = { ...modernMelee, abilities: { stoningGaze: -2, deathGaze: -1 } };
  const gazed = { figs: 1, atk: 1, def: 4, res: 8, hp: 4,
    abilities: { bless: true, resistElements: true } };
  const gazeResult = resolve('com2_1.05.11', gazer, gazed, { riderChains: true });
  const gazeRows = (gazeResult.phases || []).filter(phase => /Gaze/.test(phase.label));
  assert(gazeRows.length >= 2, 'F222.5 the modern gazer emits a row per kill gaze');
  for (const phase of gazeRows) {
    const base = (phase.riders || []).find(rider => rider.key === 'melee');
    assert(base, `F222.5 ${phase.label} carries its base-roll slot`);
    const realms = (base.chains || []).filter(record => record.quantity === 'resistance')
      .map(record => record.realm);
    assertEqual(realms.length, 1, `F222.5 ${phase.label} names one kill roll`);
    assertEqual(realms[0], /Stoning/.test(phase.label) ? 'nature' : 'death',
      `F222.5 ${phase.label} names its own kill roll's realm`);
  }

  // F225.2: a DOS combined gaze splits its stoning kill into a rider of its own, so the roll
  // that produced it heads that rider rather than the row's base-roll slot — which keeps the
  // death roll, whose `hits` are still part of the base distribution. Both halves are asserted,
  // because moving the record to the wrong slot passes either one alone. Type 104 publishes both
  // gaze modifiers and its shared-slot strength as the Doom strength.
  const dosCombinedGazer = {
    atk: 1, def: 1, toHitRtb: 0.33, hp: 10, figs: 1,
    rtb: 1, baseRtb: 1, effectiveDoomGaze: 1, baseDoomGaze: 1,
    abilities: { stoningGaze: -3, deathGaze: -3, doomGaze: 1 },
  };
  const dosGazed = { figs: 4, atk: 1, res: 5, hp: 10 };
  for (const version of ['mom_cp_1.60.00', 'com_6.08']) {
    const dosGaze = resolve(version, dosCombinedGazer, dosGazed, { riderChains: true });
    const row = (dosGaze.phases || []).find(phase => /Gaze/.test(phase.label));
    assert(!!row, `F225.2 ${version} deals a DOS combined gaze row`);
    const stoningRow = (row.riders || []).find(rider => rider.key === 'stoningGaze');
    assert(!!stoningRow, `F225.2 ${version} the DOS stoning kill draws its own histogram`);
    assertEqual((stoningRow.chains || []).length, 1,
      `F225.2 ${version} that histogram carries one chain`);
    assertEqual(stoningRow.chains[0].quantity, 'resistance',
      `F225.2 ${version} and it is the resistance the kill roll had to beat`);
    assertEqual(stoningRow.chains[0].realm, 'nature',
      `F225.2 ${version} headed by the Nature realm the stoning loop rolls in`);
    const baseRow = (row.riders || []).find(rider => rider.key === 'melee');
    const baseRealms = (baseRow.chains || [])
      .filter(record => record.quantity === 'resistance').map(record => record.realm);
    assertSameKeyList(baseRealms, ['death'],
      `F225.2 ${version} the base-roll slot keeps the death roll and only the death roll`);
    // And the placement gate: an immunity that skips the loop outright emits no key at all,
    // rather than a row of zeroes claiming a roll the engine never made (0x99D8F).
    const immune = resolve(version, dosCombinedGazer,
      { ...dosGazed, abilities: { stoningImmunity: true } }, { riderChains: true });
    const immuneRow = (immune.phases || []).find(phase => /Gaze/.test(phase.label));
    assert(!(immuneRow.riders || []).some(rider => rider.key === 'stoningGaze'),
      `F225.2 ${version} Stoning Immunity skips the loop and draws no histogram`);
  }

  // MoM 1.31 reads its chains back from the ported attack routines (`dos_run.js`,
  // `dosAttackCall`): each resistance chain is the values `Combat_Effective_Resistance` logged in
  // the one call that produced the rider's figure, so it starts from the record's `resist`, runs
  // continuously, names only that routine's sites, and ends on the resistance the rider rolled
  // against. Dispel Evil is MoM's Life-realm rider; no DOS card places Destruction.
  const portChainAttacker = { atk: 4, def: 1, hp: 4, figs: 1, abilities: { dispelEvil: true },
    dosSpecial: { magnitude: 2, flags: { stoningTouch: true, deathTouch: true, poison: true } } };
  const portChainTarget = { figs: 1, atk: 1, def: 5, res: 8, hp: 4,
    identity: { baseRace: 'Chaos', baseFantastic: true } };
  const assertDosChain = (chain, label) => {
    let running = chain.base;
    for (const entry of chain.entries) {
      assertEqual(entry.from, running, `${label} is continuous at ${entry.site}`);
      running = entry.to;
    }
    assertEqual(running, chain.result, `${label} reaches its own result`);
  };
  {
    const click = portClick131(ctx, portChainAttacker, portChainTarget);
    const result = ctx.resolveCombat(click.a, click.b,
      { version: 'mom_1.31', isRanged: false, wallOfFire: false, riderChains: true });
    // The figure each rider rolled against, as the attack call published it.
    const rolled = Object.fromEntries(click.a.dos.calls.melee.riders
      .map(roll => [roll.key, roll.resistance]));
    rolled.poison = click.a.dos.calls.melee.poison.resistance;
    rolled.lifeStealHeal = rolled.lifeSteal;
    let sawResistanceChain = false;
    for (const { phase, rider } of allRiders(result)) {
      const label = `F222.5 mom_1.31 ${phase} rider ${rider.key}`;
      assertEqual(rider.key === 'destruction', false, `${label} is not Destruction in a DOS build`);
      assert(rider.chains && rider.chains.length > 0, `${label} carries a chain`);
      for (const record of rider.chains) {
        const routine = record.quantity === 'resistance'
          ? 'Combat_Effective_Resistance' : 'Battle_Unit_Defense_Special';
        for (const entry of record.chain.entries) {
          assertEqual(entry.stack[entry.stack.length - 1], routine,
            `${label} ${record.quantity} chain names only ${routine}'s writes (${entry.site})`);
        }
        assertDosChain(record.chain, `${label} ${record.quantity} chain`);
        if (record.quantity !== 'resistance') continue;
        sawResistanceChain = true;
        // Against the rider's own realm from the table above, not against the realm the record
        // happens to carry: reading the record back would let a wrong realm agree with itself.
        const expectedRealm = RIDER_REALMS[rider.key];
        assert(expectedRealm !== undefined, `${label} is a rider this check knows the realm of`);
        assertEqual(record.realm, expectedRealm, `${label} chain names its source's realm`);
        assertEqual(record.chain.base, click.b.res,
          `${label} chain starts at the record's Resistance`);
        assertEqual(record.chain.result, rolled[rider.key],
          `${label} chain ends on the figure the DOS roll used`);
      }
    }
    assert(sawResistanceChain, 'F222.5 mom_1.31 emits at least one DOS resistance chain');
  }
  // Magic Immunity's +30 is a write of the resistance routine for any named realm (131:0x990B6),
  // so a Death roll the gate does not skip — Cause Fear's — carries it as a chain entry.
  {
    const click = portClick131(ctx, { atk: 1, hp: 4, abilities: { fear: true } },
      { figs: 1, atk: 1, res: 5, hp: 4, abilities: { magicImmunity: true } });
    const chain = click.a.dos.fear.roll.chain;
    assertEqual(chain.realm, 'death', 'F222.5 mom_1.31 the Cause Fear roll is a Death roll');
    assertEqual(chain.chain.base, 5, 'F222.5 mom_1.31 the fear chain starts at the record 5');
    assertEqual(chain.chain.entries.map(entry => entry.site).join(),
      'Combat_Effective_Resistance@mom131:0x990B6',
      'F222.5 mom_1.31 Magic Immunity is the fear chain\'s one write, at its site');
    assertEqual(chain.chain.result, 35, 'F222.5 mom_1.31 and ends on 5 + 30');
  }

  // F225.2: a DOS combined gaze splits its stoning kill into a rider of its own, so the roll
  // that produced it heads that rider rather than the row's base-roll slot — which keeps the
  // death roll, whose `hits` are still part of the base distribution. Both halves are asserted,
  // because moving the record to the wrong slot passes either one alone.
  const portCombinedGazer = { atk: 1, def: 1, hp: 10, figs: 1, rtbType: 'gaze_multiple', rtb: 1,
    dosSpecial: { magnitude: 3 } };
  const portGazed = { figs: 4, atk: 1, res: 5, hp: 10 };
  {
    const portGaze = portResolve131(ctx, portCombinedGazer, portGazed);
    const row = (portGaze.phases || []).find(phase => /Gaze/.test(phase.label));
    assert(!!row, 'F225.2 mom_1.31 deals a DOS combined gaze row');
    const stoningRow = (row.riders || []).find(rider => rider.key === 'stoningGaze');
    assert(!!stoningRow, 'F225.2 mom_1.31 the DOS stoning kill draws its own histogram');
    assertEqual((stoningRow.chains || []).length, 1,
      'F225.2 mom_1.31 that histogram carries one chain');
    assertEqual(stoningRow.chains[0].quantity, 'resistance',
      'F225.2 mom_1.31 and it is the resistance the kill roll had to beat');
    assertEqual(stoningRow.chains[0].realm, 'nature',
      'F225.2 mom_1.31 headed by the Nature realm the stoning loop rolls in');
    const baseRow = (row.riders || []).find(rider => rider.key === 'melee');
    const baseRealms = (baseRow.chains || [])
      .filter(record => record.quantity === 'resistance').map(record => record.realm);
    assertSameKeyList(baseRealms, ['death'],
      'F225.2 mom_1.31 the base-roll slot keeps the death roll and only the death roll');
    // And the placement gate: an immunity that skips the loop outright emits no key at all,
    // rather than a row of zeroes claiming a roll the engine never made (0x99D8F).
    const immune = portResolve131(ctx, portCombinedGazer,
      { ...portGazed, abilities: { stoningImmunity: true } });
    const immuneRow = (immune.phases || []).find(phase => /Gaze/.test(phase.label));
    assert(!(immuneRow.riders || []).some(rider => rider.key === 'stoningGaze'),
      'F225.2 mom_1.31 Stoning Immunity skips the loop and draws no histogram');
  }
  // A rider whose roll is made and cannot succeed draws at zero, and shows the chain that says
  // why: the figure the roll had to beat is in it.
  const hopeless = resolve('com2_1.05.11',
    { ...modernMelee, abilities: { stoningTouch: 0 } },
    { figs: 1, atk: 1, res: 10, hp: 4, abilities: { resistElements: true } },
    { riderChains: true });
  const zeroRows = allRiders(hopeless).filter(({ rider }) => rider.key === 'stoningTouch');
  assert(zeroRows.length > 0, 'F222.5 a rider that cannot land still emits a row');
  for (const { rider } of zeroRows) {
    assertClose(rider.dist[0], 1, 'F222.5 that rider draws all its mass at 0', 1e-9);
    assertEqual(rider.chains.length, 1, 'F222.5 and carries its chain unchanged');
    assertEqual(rider.chains[0].realm, 'nature', 'F222.5 headed by the realm it rolled in');
    assert(rider.chains[0].trace.entries.some(entry => entry.id.endsWith(':resistElements')),
      'F222.5 and naming the transform that put the roll out of reach');
  }

  // The other half of that pair, and the one R5's placement gate does not already cover: the
  // gaze row's base-roll slot always draws, so an immunity that makes the engine skip the kill
  // roll must take the chain with it rather than leave a figure nothing was rolled against.
  const skipped = resolve('com2_1.05.11', gazer,
    { ...gazed, abilities: { ...gazed.abilities, stoningImmunity: true } },
    { riderChains: true });
  const skippedRows = (skipped.phases || []).filter(phase => /Stoning Gaze/.test(phase.label));
  assert(skippedRows.length > 0, 'F222.5 the skipped gaze still draws its row');
  for (const phase of skippedRows) {
    const base = (phase.riders || []).find(rider => rider.key === 'melee');
    const resistance = (base.chains || []).filter(record => record.quantity === 'resistance');
    assertEqual(resistance.length, 0,
      `F222.5 ${phase.label} shows no chain for a roll the immunity skipped`);
  }

  // Only a gaze's conventional component is scored against Defense. The gazer above carries
  // none, so its rows must claim none; giving it one turns the same rows' claim on.
  for (const phase of gazeRows) {
    const base = (phase.riders || []).find(rider => rider.key === 'melee');
    assertEqual((base.chains || []).filter(record => record.quantity === 'defense').length, 0,
      `F222.5 ${phase.label} is scored against no Defense and says so`);
  }
  // The positive arm, on the shared DOS slot, which is where a conventional gaze component
  // lives: that component *is* rolled against Defense, so the same slot must claim it.
  const conventionalGaze = portResolve131(ctx,
    { atk: 1, def: 1, rtbType: 'gaze_stoning', rtb: 10, toHitMod: 70, toHitRtbMod: 70, hp: 10,
      figs: 1 },
    { figs: 1, atk: 1, def: 4, res: 8, hp: 20 });
  const conventionalRows = (conventionalGaze.phases || [])
    .filter(phase => /Gaze/.test(phase.label));
  assert(conventionalRows.length > 0, 'F222.5 the conventional gazer emits its rows');
  for (const phase of conventionalRows) {
    const base = (phase.riders || []).find(rider => rider.key === 'melee');
    assertEqual((base.chains || []).filter(record => record.quantity === 'defense').length, 1,
      `F222.5 ${phase.label} does carry the Defense its conventional component rolled against`);
  }

  // The Immolation consumer reads no Defense on either early-return arm.
  const immolator = { ...modernMelee, abilities: { stoningTouch: -3, immolation: true } };
  const immolationDefense = targetAbilities => {
    const result = resolve('com2_1.05.11', immolator,
      { figs: 1, atk: 1, def: 4, res: 8, hp: 4, abilities: targetAbilities },
      { riderChains: true });
    return allRiders(result).filter(({ rider }) => rider.key === 'immolation')
      .map(({ rider }) => (rider.chains || []).length);
  };
  const rolled = immolationDefense({});
  assert(rolled.length > 0 && rolled.every(count => count === 1),
    'F222.5 an Immolation that rolls against Defense carries that chain');
  for (const [name, targetAbilities] of [
    ['Magic Immunity', { magicImmunity: true }],
    ['Black Sleep', { blackSleep: true }]]) {
    const counts = immolationDefense(targetAbilities);
    assert(counts.length > 0, `F222.5 Immolation still draws under ${name}`);
    assert(counts.every(count => count === 0),
      `F222.5 and claims no Defense chain under ${name}`);
  }
  // The DOS defense chain: continuous, and carrying the City Walls bonus its own routine adds
  // after the sequence rather than losing it or double-counting it.
  const walled = resolve('mom_cp_1.60.00',
    { atk: 6, def: 1, toHitMelee: 0.31, hp: 4, figs: 1, abilities: { stoningTouch: -3 } },
    { figs: 1, atk: 1, def: 5, res: 8, hp: 4, cityWallBonus: 3 },
    { riderChains: true });
  const walledBase = allRiders(walled).map(({ rider }) => rider)
    .find(rider => rider.key === 'melee' && rider.side === 'def');
  assert(walledBase && walledBase.chains, 'F222.5 the DOS melee row carries its Defense chain');
  const walledChain = walledBase.chains.find(record => record.quantity === 'defense');
  assert(walledChain, 'F222.5 that chain is a Defense chain');
  assertEqual(walledChain.trace.base, 5, 'F222.5 it starts at the record Defense');
  assertEqual(walledChain.trace.result, 8, 'F222.5 and ends on 5 + the intact-wall 3');
  let dosRunning = walledChain.trace.base;
  for (const entry of walledChain.trace.entries) {
    assertEqual(entry.from, dosRunning, `F222.5 DOS Defense chain is continuous at ${entry.id}`);
    dosRunning = entry.to;
  }
  assertEqual(dosRunning, walledChain.trace.result,
    'F222.5 DOS Defense chain reaches its own result');
  assertEqual(walledChain.trace.entries.filter(
    entry => entry.id === 'dosEffectiveDefense:cityWalls').length, 1,
  'F222.5 the wall bonus is one entry, not none and not two');
  // The MoM 1.31 defense chain: continuous, and carrying each write
  // `Battle_Unit_Defense_Special` makes at its site. Large Shield adds 2 against any attack but
  // melee (131:0x9A64F), so a ranged volley shows it.
  const shielded = portResolve131(ctx,
    { atk: 1, def: 1, hp: 4, figs: 1, rtbType: 'missile', rtb: 6 },
    { figs: 1, atk: 1, def: 5, res: 8, hp: 4, abilities: { largeShield: true } },
    { isRanged: true });
  const shieldedBase = (shielded.riders || []).find(rider => rider.key === 'melee');
  assert(shieldedBase && shieldedBase.chains, 'F222.5 the 1.31 volley carries its Defense chain');
  const shieldedChain = shieldedBase.chains.find(record => record.quantity === 'defense');
  assert(shieldedChain, 'F222.5 that chain is a Defense chain');
  assertEqual(shieldedChain.chain.base, 5, 'F222.5 it starts at the record Defense');
  assertEqual(shieldedChain.chain.result, 7, 'F222.5 and ends on 5 + the Large Shield 2');
  assertEqual(shieldedChain.chain.entries.map(entry => entry.site).join(),
    'Battle_Unit_Defense_Special@mom131:0x9A64F',
    'F222.5 the Large Shield bonus is one entry at its site, not none and not two');
  assertDosChain(shieldedChain.chain, 'F222.5 1.31 Defense chain');
}

// --- F25: the modern gaze call runs no touch rider ---
//
// Tag: regression.  Anchor: F25.  Migrated out of `tests/modern-riders.spec.js` by F268.4 and
// reduced there under that item's deletion default.  Kept its own `--only modern-gaze-riders-f25`
// through `MIGRATED_SUITES` so the anchor stays runnable; folded into this file rather than given
// one of its own, because the rider-routing checks it belongs beside are already here.
//
// The claim: modern `ApplyAttack` attack types 6..8 jump past all six rider blocks
// (`Reference docs/Caster binary/Combat.ApplyAttack.R5.2c.evidence.md`), so adding every rider an
// attacker can carry cannot move what its gaze call does — while the same six riders must
// visibly move that attacker's melee call against the same defender, or they are inert for
// reasons of their own and the equality proves nothing.
//
// Corpus-unreachable, measured: forcing the modern gaze to build rider parameters
// (`modernGazeSkipsRiders = false`, `combat_phases.js`) left all 1,161 fixtures green on all four
// moments and all ten damage-category moments, and the other 29,664 Node assertions with them.
//
// **The exclusion is enforced three times over, and two of the three are not the live one.**
// Flipping `modernGazeSkipsRiders`, and separately giving the modern gaze the melee touch record,
// each leave the gaze row's *damage* exactly as it was, so neither the retired spec nor these
// checks fail on them; the review's qualification is that the first of those does add zero-valued
// rider entries to the row's published rider output, which is a change in what the phase reports
// but not in what it deals.  The live mechanism is the modern gaze phase builder's `commonSpec`,
// which hard-codes every rider probability to zero.  Wiring those to the touch values the DOS
// gaze wires — with the upstream flag flipped as well — *does* move damage, and is caught here
// and by the retired spec.  That is what establishes these assertions are not vacuous, and it
// took four mutations to find; the first two would have retired the claim on false evidence.
//
// What F268.4 dropped from the retired spec, having shown it covered elsewhere: the whole F26
// half — Destruction's flat 150 payload is pinned by nine fixtures (`destructionWholeUnitCoM2`
// and the eight beside it) and its independent per-surviving-figure attempts by
// `destructionPerAttackerFigureCoM2`, while the matrix-worker/main-thread parity it asserted is
// asserted twice more, by `identity-r8.4` on the ranged branch (verified by mutation: a 1.5x
// divergence fails it at `identity-r8.4.spec.js:390`) and by `chaos-conjunction-f39` on the melee
// one.  Also dropped: the DOS control, which `runPhaseChecks`' B7 cases above already make
// over every DOS channel including both gazes; the Dispel Evil pair, whose claim is that
// `dispelEvil` is MoM-scoped, which `runRiderHistogramChecks` asserts for the three DOS builds; and
// the rider tooltips' "never on Gaze" wording, which no other check makes — see the F268.4
// report's coverage-given-up paragraph.

const F25_RIDER_ABILITIES = {
  poison: 2,
  stoningTouch: -1,
  deathTouch: -1,
  lifeSteal: -1,
  exorcise: -1,
  destruction: 0,
};

// Stoning and Death Gaze carry a *signed resistance modifier*, negative being stronger
// (`effectiveRes = defRes + modifier`).  Doom Gaze is a positive damage value instead, published
// as the unit's Doom Gaze strength.
const F25_GAZE_CASES = [
  ['Stoning Gaze', { abilities: { stoningGaze: -3 } }],
  ['Death Gaze', { abilities: { deathGaze: -3 } }],
  ['Doom Gaze', { effectiveDoomGaze: 3, baseDoomGaze: 3, abilities: {} }],
];

// 100% To Hit and To Block, ten HP.
function f25Unit(fields = {}) {
  return publishedUnit({
    hp: 10, toHitMelee: 1, toHitRtb: 1, toBlock: 1, modernAttacks: {}, ...fields,
  });
}

function runModernRidersF25Checks(ctx) {
  const samePhase = (x, y) => JSON.stringify(x.defDist) === JSON.stringify(y.defDist)
    && x.defDestroyPct === y.defDestroyPct;

  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const target = f25Unit({ figs: 4, res: 5, unitType: 'fantastic_nature' });
    for (const [name, gaze] of F25_GAZE_CASES) {
      const opts = { version, isRanged: false, wallOfFire: false, distance: 1 };
      const baseline = ctx.resolveCombat(f25Unit(gaze), target, opts);
      const actual = ctx.resolveCombat(
        f25Unit({ ...gaze, abilities: { ...gaze.abilities, ...F25_RIDER_ABILITIES } }),
        target, opts);
      const gazeOf = result => result.phases.find(phase => phase.label.includes(name));
      const meleeOf = result => result.phases.find(phase => phase.label.startsWith('Melee'));
      const label = `${version} ${name}`;

      // [F25-1] The rule itself, read off the gaze call rather than off the combat total.
      assert(samePhase(gazeOf(baseline), gazeOf(actual)),
        `${label}: adding every touch rider does not change what the gaze call does`);
      // [F25-2] and the two controls without which that equality proves nothing: the gaze must
      // resolve something, and the same riders must move the melee call against this defender.
      assert(gazeOf(baseline).defDist[0] < 1 || gazeOf(baseline).defDestroyPct > 0,
        `${label}: the gaze resolves something, so the equality is not between two empty rows`);
      assert(!samePhase(meleeOf(baseline), meleeOf(actual)),
        `${label}: the same six riders do move the melee call against this defender`);
      // [F25-3] the row is the gaze row it claims to be, the riders that are live heal, and the
      // published total is a valid distribution (INV-1).
      assertIs(gazeOf(actual).label, `Attacker ${name}`, `${label}: the phase is named`);
      assertGreaterThan(actual.aLifeStealExpected, 0,
        `${label}: Life Steal is live on the melee call it does reach`);
      assertCloseToPrecision(actual.totalDmgToB.reduce((sum, p) => sum + p, 0), 1, 12,
        `${label}: the published total is a valid PMF (INV-1)`);
    }
  }

  // The non-gaze control: the same flags stay live on an admitted magical ranged call, so the
  // exclusion is the gaze call's alone and not the riders being inert in the modern engine.
  const version = 'com2_1.05.11';
  const rangedTarget = f25Unit({ figs: 4, def: 1, res: 5, unitType: 'fantastic_nature' });
  const rangedChannel = {
    rtb: 1, baseRtb: 1, rangedType: 'magic',
    modernAttacks: { ranged: attackChannel('magic', 1, 1) },
  };
  const rangedOpts = { version, isRanged: true, wallOfFire: false, distance: 1 };
  const baseRanged = ctx.resolveCombat(f25Unit(rangedChannel), rangedTarget, rangedOpts);
  const richRanged = ctx.resolveCombat(
    f25Unit({ ...rangedChannel, abilities: F25_RIDER_ABILITIES }), rangedTarget, rangedOpts);
  // [F25-4]
  assert(JSON.stringify(richRanged.totalDmgToB) !== JSON.stringify(baseRanged.totalDmgToB),
    'The same touch riders do move an admitted modern magical ranged call');
  assertGreaterThan(richRanged.aLifeStealExpected, 0,
    'Life Steal is live on an admitted modern magical ranged call');
}


// --- haste-gaze-fear-f30-f31, migrated out of Playwright by F268.5 ---
//
// Tag: regression.  Anchor: F30, F31, F58.  `TESTS.md` keeps this suite's own section; the command
// there names this family, not the Playwright file it came from.  (The registry entry said
// "F30, F31" while two of the retired spec's six tests were F58's; F268.5 corrected it.)
//
// **Why so much of this survived, when F268.4 deleted most of what it examined.**  It is not that
// two moments are too weak to see these claims — F268.3 and F268.7 both predicted the independence
// claim would survive for that reason, and the measurement says otherwise.  Forcing the two Hasted
// melee calls to share one Cause Fear sample turns the total into `2 x Binomial(2, 1/2)` where it
// was `Binomial(4, 1/2)`: same mean 2, but standard deviation 1 -> 1.414, which F268.3's `sdDmgToB`
// catches outright.  What used to stop it was **corpus composition**, and that is no longer true
// for half of [HGF-6]: `hasteIndependentFearSampleCoM2` (`presets_ranged_and_haste.js`) is a
// two-figure CoM2 attacker with Haste against a Cause Fear defender, and it is the only fixture in
// the corpus that fails when the second call reuses the first call's sample (measured: 1 of 1,162,
// mean 2.000 standing, spread 1.000 -> 1.414).
//
// **What the fixture does not close, and why this test still runs both arms.**  The
// `firstStrike = true` arm resolves through `applyFsBlockHasteWithHealing`
// (`combat_state.js`), where the two strikes are separate phase objects each drawing their own
// fear inside `buildMeleePhase`, not the `statefulDoubleStrike` block in
// `combat_fear_and_touch.js` — the same mutation leaves it at 1.000 in both modern versions.  So
// the fixture covers `firstStrike = false` for both, and the First-Strike arm is still carried
// only here.  The gaze claims ([HGF-1]..[HGF-5]) remain unreached by any fixture.
//
// **What F268.5 retired, shown covered elsewhere by mutation:** the DOS arm of both tests.  Making
// a DOS gaze repeat under Haste fails the corpus (`hasteGazeNotDoubled` and the four
// `hasteComplex*` fixtures), and so does giving the DOS engines the modern independent sample, so
// their established one-sample coupling needs no assertion here.  Also retired: the `#breakdownGrid`
// DOM reads (row headers and column captions), which are the page's and not this family's, and the
// Black Sleep rows — removing the Black-Sleeping source's early return moved none of the retired
// spec's own assertions, so those rows asserted nothing that a wrong implementation breaks.
function runHasteGazeFearF30F31Checks(ctx) {
  // 100% To Hit, 0% To Block, Resistance 5, ten HP.
  const makeUnit = (fields = {}) => publishedUnit({
    res: 5, hp: 10, toHitMelee: 1, toHitRtb: 1, toBlock: 0, modernAttacks: {}, ...fields,
  });
  // A modern Doom Gaze is published as the unit's Doom Gaze strength.
  const doomGaze = strength => ({ effectiveDoomGaze: strength, baseDoomGaze: strength });
  const opts = version => ({ version, isRanged: false, wallOfFire: false, distance: 1 });
  const MODERN = ['com2_1.05.11', 'com2_warlord_1.5.12.9'];
  const countLabel = (result, label) =>
    (result.phases || []).filter(phase => phase.label === label).length;
  const fearRows = result => (result.phases || [])
    .filter(phase => phase.mode === 'feared')
    .map(phase => ({ label: phase.label, atkDist: phase.atkDist, defDist: phase.defDist }));

  for (const version of MODERN) {
    const target = makeUnit();
    const gazeResult = gaze => ctx.resolveCombat(
      makeUnit({ ...gaze, abilities: { ...gaze.abilities, haste: true } }), target, opts(version));

    // [HGF-1] F30 — Haste repeats each *initiating* modern gaze.  `combat.js:877` is the site
    // (`const repeats = aHaste ? 2 : 1`), and pinning it to 1 passes the corpus and every other
    // Node family: no fixture pairs a modern gaze with Haste.  Both the row count and the
    // resulting PMF are asserted, because a repeat that emitted two rows while resolving one
    // call would satisfy the count alone.
    const stoning = gazeResult({ abilities: { stoningGaze: 0 } });
    assertIs(countLabel(stoning, 'Attacker Stoning Gaze'), 2,
      `[HGF-1] F30 ${version} Haste repeats the initiating Stoning Gaze`);
    assertCloseToPrecision(stoning.totalDmgToB[0], 0.25, 12,
      `[HGF-1] F30 ${version} two Stoning Gaze calls each fail at 50%`);
    assertCloseToPrecision(stoning.totalDmgToB[10], 0.75, 12,
      `[HGF-1] F30 ${version} either Stoning Gaze call kills the one-figure target`);

    const death = gazeResult({ abilities: { deathGaze: 0 } });
    assertIs(countLabel(death, 'Attacker Death Gaze'), 2,
      `[HGF-2] F30 ${version} Haste repeats the initiating Death Gaze`);
    assertCloseToPrecision(death.totalDmgToB[0], 0.25, 12,
      `[HGF-2] F30 ${version} two Death Gaze calls each fail at 50%`);
    assertCloseToPrecision(death.totalDmgToB[10], 0.75, 12,
      `[HGF-2] F30 ${version} either Death Gaze call kills the one-figure target`);

    const doom = gazeResult(doomGaze(1));
    assertIs(countLabel(doom, 'Attacker Doom Gaze'), 2,
      `[HGF-3] F30 ${version} Haste repeats the initiating Doom Gaze`);
    assertCloseToPrecision(doom.totalDmgToB[2], 1, 12,
      `[HGF-3] F30 ${version} the repeated Doom Gaze delivers its damage twice`);

    // [HGF-4] F30 — the *retaliation* gaze stays single.  `applyDefenderGazePhase` is called once
    // per defender gaze whatever the attacker's Haste, and repeating it there is caught by
    // nothing: it moves only the opening row order, which no fixture reads.
    const retaliation = ctx.resolveCombat(makeUnit({ atk: 1 }),
      makeUnit({ ...doomGaze(1), abilities: { haste: true } }), opts(version));
    assertIs(countLabel(retaliation, 'Defender Doom Gaze'), 1,
      `[HGF-4] F30 ${version} a Hasted defender's retaliation gaze still resolves once`);
    assertCloseToPrecision(retaliation.totalDmgToA[1], 1, 12,
      `[HGF-4] F30 ${version} the single retaliation Doom Gaze delivers its damage once`);

    // [HGF-5] F30 — the opening row order: both repeats of every attacker gaze precede every
    // defender gaze, rather than the two sides interleaving.
    const everyGaze = { ...doomGaze(1), abilities: { stoningGaze: 10, deathGaze: 10 } };
    const ordered = ctx.resolveCombat(
      makeUnit({ ...everyGaze, abilities: { ...everyGaze.abilities, haste: true } }),
      makeUnit(everyGaze),
      opts(version));
    assertStrictArrayEqual(ordered.phases.map(phase => phase.label).slice(0, 9), [
      'Attacker Stoning Gaze', 'Attacker Stoning Gaze',
      'Attacker Death Gaze', 'Attacker Death Gaze',
      'Attacker Doom Gaze', 'Attacker Doom Gaze',
      'Defender Stoning Gaze', 'Defender Death Gaze', 'Defender Doom Gaze',
    ], `[HGF-5] F30 ${version} both gaze repeats precede the retaliation gazes`);

    // [HGF-6] F31 — Each modern melee ApplyAttack call runs its own Cause Fear loop, so the two
    // Hasted strikes make *independent* samples and a two-figure attacker's total is
    // Binomial(4, 1/2).  The DOS-style shared sample gives 2 x Binomial(2, 1/2) —
    // `[0.25, 0, 0.5, 0, 0.25]`, the same mean, a different spread.  Since
    // `hasteIndependentFearSampleCoM2` the corpus sees that for `firstStrike = false`; the
    // `firstStrike = true` arm below is a different code path (see the header) and is carried
    // only here.
    const independent = [0.0625, 0.25, 0.375, 0.25, 0.0625];
    for (const firstStrike of [false, true]) {
      const result = ctx.resolveCombat(
        makeUnit({ figs: 2, atk: 1, res: 8,
          abilities: { haste: true, ...(firstStrike ? { firstStrike: true } : {}) } }),
        makeUnit({ res: 8, abilities: { fear: true } }),
        opts(version));
      independent.forEach((probability, damage) => {
        assertCloseToPrecision(result.totalDmgToB[damage], probability, 12,
          `[HGF-6] F31 ${version} firstStrike=${firstStrike} damage=${damage}: the two Hasted `
          + 'melee calls sample Cause Fear independently');
      });
    }

    // [HGF-7] F58 — the second call's sample is published as its own row.  Dropping the Haste
    // row leaves the totals untouched, so only a row-level assertion sees it.
    const feared = ctx.resolveCombat(
      makeUnit({ figs: 2, atk: 1, res: 8, abilities: { haste: true, fear: true } }),
      makeUnit({ figs: 2, atk: 1, res: 8, abilities: { fear: true } }),
      opts(version));
    const rows = fearRows(feared);
    assertStrictArrayEqual(rows.map(row => row.label),
      ['Main Cause Fear', 'Haste Cause Fear', 'Counter Cause Fear'],
      `[HGF-7] F58 ${version} each modern melee ApplyAttack call publishes its own Cause Fear row`);
    const twoFigures = [0.25, 0.5, 0.25];
    assertStrictArrayEqual(rows[0].atkDist, twoFigures,
      `[HGF-7] F58 ${version} the first call's feared-count sample is Binomial(2, 1/2)`);
    assertStrictArrayEqual(rows[1].atkDist, twoFigures,
      `[HGF-7] F58 ${version} the Haste call's sample is its own draw of the same shape`);
    assertStrictArrayEqual(rows[2].defDist, twoFigures,
      `[HGF-7] F58 ${version} the counter call samples the defender's Cause Fear`);
  }

  // The remaining three are Warlord-only in the retired spec and stay that way: each turns on the
  // modern combat-healing path, which both modern builds share.
  const warlord = 'com2_warlord_1.5.12.9';

  // [HGF-8] F58 — a target the opening gazes already killed does not suppress the melee call's
  // Cause Fear loop.  `ApplyAttack` returns early on zero *source* figures, not on a dead target,
  // so `cap = 0` still carries a real feared-count sample; returning `[1]` there instead is caught
  // by nothing, because a suppressed sample changes no damage.
  const deadTarget = fearRows(ctx.resolveCombat(
    makeUnit({ figs: 2, atk: 1, res: 8, ...doomGaze(10), abilities: { haste: true } }),
    makeUnit({ figs: 2, atk: 1, res: 8, abilities: { fear: true } }),
    opts(warlord)));
  assertStrictArrayEqual(deadTarget.map(row => row.label),
    ['Main Cause Fear', 'Haste Cause Fear', 'Counter Cause Fear'],
    '[HGF-8] F58 a dead target still leaves all three modern Cause Fear rows');
  assertStrictArrayEqual(deadTarget[0].atkDist, [0.25, 0.5, 0.25],
    '[HGF-8] F58 the melee call against a dead target still samples Cause Fear');
  assertStrictArrayEqual(deadTarget[1].atkDist, [0.25, 0.5, 0.25],
    '[HGF-8] F58 so does its Haste repeat');

  // [HGF-9] F31 — the defender snapshot is frozen across the pending pair.  Both Hasted calls
  // precede all three tail `Dealdamage` calls, so the second one still sees the live one-HP
  // defender and its positive result still triggers Bloodsucker.  Skipping the second call once
  // the first call's damage would have killed the target passes the corpus and the whole Node
  // tree, and halves the healing benefit.  The attacker enters on one current HP of ten.
  const woundedBloodSucker = (firstStrike, res) => makeUnit({
    res, atk: 1, dmg: 9, totalDamage: 9,
    abilities: { bloodSucker: true, haste: true, ...(firstStrike ? { firstStrike: true } : {}) },
  });
  const snapshot = ({ firstStrike = false, fear = false } = {}) => ctx.resolveCombat(
    woundedBloodSucker(firstStrike, 8),
    makeUnit({ res: 8, hp: 1, abilities: fear ? { fear: true } : {} }),
    opts(warlord));
  assertCloseToPrecision(snapshot().aLifeStealExpected, 4, 12,
    '[HGF-9] F31 both Hasted calls see the live one-HP defender, so both heal 2');
  const independentFear = snapshot({ fear: true });
  assertCloseToPrecision(independentFear.aAppliedHealingBenefitDist[0], 0.25, 12,
    '[HGF-9] F31 neither call triggers when both fear samples fail');
  assertCloseToPrecision(independentFear.aAppliedHealingBenefitDist[2], 0.5, 12,
    '[HGF-9] F31 exactly one of the two independent fear samples admits a trigger');
  assertCloseToPrecision(independentFear.aAppliedHealingBenefitDist[4], 0.25, 12,
    '[HGF-9] F31 pending first-call damage does not suppress the two-success outcome');
  assertCloseToPrecision(snapshot({ firstStrike: true }).aLifeStealExpected, 2, 12,
    '[HGF-9] F31 an admitted First Strike is dealt at once, so only its own trigger remains');

  // [HGF-10] F31 — Haste healing stays correlated while melee damage is still pending.  Both
  // initiating calls heal 2 before the counter is computed, so the counter reads the *revised*
  // source record (five current HP) and lands all three of its deterministic damage, even though
  // the attacker entered the exchange on one current HP.  `combat_state.js`' counter reads
  // `outcomeB.state || path.aState`; reading `path.aState` instead — the frozen pre-attack record
  // — is caught by nothing.
  for (const firstStrike of [false, true]) {
    const healed = ctx.resolveCombat(woundedBloodSucker(firstStrike, 10),
      makeUnit({ res: 10, atk: 3, hp: 100 }), opts(warlord));
    assertCloseToPrecision(healed.totalDmgToA[3], 1, 12,
      `[HGF-10] F31 firstStrike=${firstStrike}: the counter reads the healed record and lands all `
      + 'three damage');
    assertCloseToPrecision(healed.aLifeStealExpected, 4, 12,
      `[HGF-10] F31 firstStrike=${firstStrike}: both initiating calls healed 2 before it`);
  }
}


// --- life-steal-healing, migrated out of Playwright by F268.5 ---
//
// Tag: regression.  Anchor: F27, F28, F57.  `TESTS.md` keeps this suite's own section; the command
// there names this family, not the Playwright file it came from.  (The registry entry named F28 and
// F57 while two of the retired spec's eight tests were F27's; F268.5 corrected it.)
//
// **This is the largest survivor of the F268 disposition passes, and the reason is measurable.**
// F268.7 found that the corpus's six non-zero-healing fixtures are all DOS and all heal an
// *undamaged* attacker, and that the overheal branch is entered 30 times across all 1,161 fixtures
// with exactly one living figure every time.  F268.5 confirmed the consequence by mutation: the
// whole of `combatHealTransition` — heal ordering, the irrecoverable exclusion, the 90-point bonus
// cap, the dead-figure adjustment, the regeneration arm and the overheal divisor — can be broken
// six different ways with all 1,161 fixtures green on four moments and ten category moments, and
// the other ~29,900 Node assertions green with them.  Same for the DOS byte arithmetic in
// `dosLifeStealHealTransition`.  These helpers are reached by fixtures only through their
// no-op paths.
//
// **What F268.5 retired, shown covered elsewhere by mutation:** the non-negative front-figure
// clamp (corpus, plus `phases.js`' Life Steal rider check); the stateless First Strike suppression
// (corpus); Bloodsucker's zero-damage gate, its overkill non-clipping and its regeneration-rather-
// than-overheal call (corpus, over the nine Warlord Bloodsucker fixtures).  Retired as asserting
// nothing a wrong implementation breaks: the signed-versus-unsigned figure comparison and the
// 200-point category ceiling, neither of which any probe in the retired spec distinguishes.
// Retired as belonging elsewhere: the last test's state-restore and rendering claims — retired
// control ids, `matrixPropertyCandidates`, the `collectState` round-trip and the
// `#aCombatStateSummary` share text.  Its three "output mean" assertions are subsumed by
// `runRiderHistogramChecks`' composition sweep above, which asserts the same buckets over more
// riders and more engines.
function runLifeStealHealingChecks(ctx) {
  const heal = (state, amount, overheal, isregen) =>
    ctx.combatHealTransition(state, amount, overheal, isregen);
  const dosHeal = (state, amount) => ctx.dosLifeStealHealTransition(state, amount);
  // MoM 1.31 heals through the port: `Battle_Unit_Heal(0, amount, 1)` on the attacker's battle
  // record of a click, stated to hold the probe's damage, figures and Extra Hits first. The
  // card's Hits are the record's hits the rebuild starts from.
  const portHeal = ({ figures, hits, damage, Cur_Figures, front_figure_damage, Extra_Hits },
    amount) => {
    const { g } = portClick131(ctx, { figs: figures, hp: hits, atk: 1 }, { atk: 1 }).run;
    const bu = g.BATTLE_UNIT[0];
    const state = evalInContext(ctx, 'putStated');
    damage.forEach((kind, i) => state(bu, 'damage', kind, 'the probe', i));
    state(bu, 'Cur_Figures', Cur_Figures, 'the probe');
    state(bu, 'front_figure_damage', front_figure_damage, 'the probe');
    state(bu, 'Extra_Hits', Extra_Hits, 'the probe');
    evalInContext(ctx, 'Battle_Unit_Heal')(g, 0, amount, 1);
    return bu;
  };

  // [LSH-1] F28 — Combatheal removes ordinary damage before undead damage.  Healing 8 of a
  // 15-damage record carrying 2 irrecoverable and 4 undead leaves the undead 4 untouched.
  const ordered = heal({ figures: 3, hp: 10, totalDamage: 15,
    irrecoverableDamage: 2, undeadDamage: 4, bonusHp: 0 }, 8, true, false);
  assertIs(ordered.healedDamage, 8, '[LSH-1] F28 Combatheal removes the whole requested amount');
  assertIs(ordered.state.totalDamage, 7, '[LSH-1] F28 and the record drops by it');
  assertIs(ordered.state.undeadDamage, 4,
    '[LSH-1] F28 ordinary damage is taken first, so the undead bucket is untouched');

  // [LSH-2] F28 — irrecoverable damage is not healable, so an oversized request stops at it and
  // the remainder becomes bonus HP.  Treating the whole total as healable passes everything.
  const irrecoverable = heal({ figures: 3, hp: 10, totalDamage: 15,
    irrecoverableDamage: 2, undeadDamage: 4, bonusHp: 0 }, 20, true, false);
  assertIs(irrecoverable.state.totalDamage, 2,
    '[LSH-2] F28 healing stops at the irrecoverable floor');
  assertIs(irrecoverable.state.irrecoverableDamage, 2,
    '[LSH-2] F28 the irrecoverable bucket itself never heals');
  assertIs(irrecoverable.state.undeadDamage, 0,
    '[LSH-2] F28 the undead bucket heals once ordinary damage is gone');
  // [LSH-3] F28 — and the overheal remainder is divided among the *living* figures.  Dropping the
  // divisor is the one F268.7 measured the corpus cannot express at all: its overheal branch is
  // entered only with a single living figure, where the divisor is the identity.
  assertIs(irrecoverable.bonusHpGain, 2,
    '[LSH-3] F28 the overheal remainder is divided among the living figures');

  // [LSH-4] F28 — the bonus-HP grant is capped at 90 per figure.
  const capped = heal({ figures: 2, hp: 10, totalDamage: 0,
    irrecoverableDamage: 0, undeadDamage: 0, bonusHp: 89 }, 5, true, false);
  assertIs(capped.bonusHpGain, 1, '[LSH-4] F28 the grant stops at the 90-point ceiling');
  assertIs(capped.state.bonusHp, 90, '[LSH-4] F28 and the record holds exactly 90');

  // [LSH-5] F28 — granting bonus HP to a partly-dead stack raises the record's damage by the
  // grant times the dead figures, so the dead do not come back as the per-figure capacity rises.
  // On a No-Healing unit that adjustment is irrecoverable.
  const deadNoHealing = heal({ figures: 3, hp: 10, totalDamage: 20,
    irrecoverableDamage: 20, undeadDamage: 0, bonusHp: 0, noHealing: true }, 8, true, false);
  assertIs(deadNoHealing.state.bonusHp, 8, '[LSH-5] F28 the living figure takes the grant');
  assertIs(deadNoHealing.state.totalDamage, 36,
    '[LSH-5] F28 the dead figures\' share is added back as damage');
  assertIs(deadNoHealing.state.irrecoverableDamage, 36,
    '[LSH-5] F28 and is irrecoverable on a No-Healing unit');

  // [LSH-6] F28 — regeneration heals a No-Healing unit where ordinary healing cannot, and grants
  // no bonus HP because it is not an overheal call.
  const regen = heal({ figures: 1, hp: 10, totalDamage: 5,
    irrecoverableDamage: 1, undeadDamage: 2, bonusHp: 0, noHealing: true }, 2, false, true);
  assertIs(regen.healedDamage, 2, '[LSH-6] F28 regeneration heals through the No-Healing flag');
  assertIs(regen.bonusHpGain, 0, '[LSH-6] F28 and grants no bonus HP');

  // [LSH-7] F57 — the DOS record heals its regular bucket before its undead bucket, and the three
  // builds agree on the category half of the transition.
  const momCategory = portHeal({ figures: 3, hits: 10, damage: [6, 4, 2], Cur_Figures: 2,
    front_figure_damage: 2, Extra_Hits: 0 }, 8);
  assertStrictArrayEqual(momCategory.damage, [0, 2, 2],
    '[LSH-7] F57 mom_1.31 the ported heal empties the regular bucket, then takes from the undead '
    + 'bucket, and never heals the irreversible one');
  assertIs(momCategory.Cur_Figures, 3, '[LSH-7] F57 mom_1.31 the healed figures are restored');
  assertIs(momCategory.front_figure_damage, 4,
    '[LSH-7] F57 mom_1.31 and the front figure keeps the remainder');
  for (const version of ['mom_cp_1.60.00', 'com_6.08']) {
    const category = dosHeal({ version, figures: 3, baseHp: 10, totalDamage: 12,
      irreversibleDamage: 2, undeadDamage: 4, extraHits: 0 }, 8);
    assertIs(category.state.regularDamage, 0,
      `[LSH-7] F57 ${version} DOS healing empties the regular bucket first`);
    assertIs(category.state.undeadDamage, 2,
      `[LSH-7] F57 ${version} and only then takes from the undead bucket`);
    assertIs(category.state.irreversibleDamage, 2,
      `[LSH-7] F57 ${version} the irreversible bucket never heals`);
    assertIs(category.state.currentFigures, 3,
      `[LSH-7] F57 ${version} the healed figures are restored`);
    assertIs(category.state.frontFigureDamage, 4,
      `[LSH-7] F57 ${version} and the front figure keeps the remainder`);
  }

  // [LSH-8] F57 — CoM 1 caps Extra Hits at 90 where both MoM builds let the byte wrap.  The 1.31
  // and 1.60 arms of the same probe are the contrast that makes the cap legible.
  const comCap = dosHeal({ version: 'com_6.08', figures: 1, baseHp: 10, regularDamage: 0,
    undeadDamage: 0, irreversibleDamage: 0, currentFigures: 1, frontFigureDamage: 0,
    extraHits: 88 }, 20);
  assertIs(comCap.state.extraHits, 90,
    '[LSH-8] F57 CoM 1 stops Extra Hits at 90 rather than wrapping the byte');
  assertIs(comCap.bonusHpGain, 2,
    '[LSH-8] F57 and reports only the gain the cap actually admitted');

  // [LSH-9] F57 — CP 1.60 alone subtracts the figures already lost to irreversible damage from
  // the restore ceiling, so a stack whose irreversible damage has killed figures cannot restore
  // them.  MoM 1.31 and CoM 1 restore against the full figure count.
  const extra = version => dosHeal({ version, figures: 4, baseHp: 10, regularDamage: 0,
    undeadDamage: 0, irreversibleDamage: 20, currentFigures: 1, frontFigureDamage: 0,
    extraHits: 0 }, 50);
  const momExtra = portHeal({ figures: 4, hits: 10, damage: [0, 0, 20], Cur_Figures: 1,
    front_figure_damage: 0, Extra_Hits: 0 }, 50);
  assertIs(momExtra.Cur_Figures, 4,
    '[LSH-9] F57 MoM 1.31 restores against the full figure count');
  assertIs(momExtra.Extra_Hits, 5, '[LSH-9] F57 and banks the surplus as Extra Hits');
  assertIs(momExtra.hits, 15, '[LSH-9] F57 which the rebuild adds to the hits of the record');
  const cpExtra = extra('mom_cp_1.60.00');
  assertIs(cpExtra.state.currentFigures, 2,
    '[LSH-9] F57 CP 1.60 restores only to the ceiling irreversible damage leaves');
  assertIs(cpExtra.state.extraHits, 20,
    '[LSH-9] F57 and banks the rest against that smaller ceiling');
  assertIs(cpExtra.state.irreversibleDamage, 60,
    '[LSH-9] F57 whose Extra Hits raise the irreversible damage with them');
  const comExtra = extra('com_6.08');
  assertIs(comExtra.state.currentFigures, 4,
    '[LSH-9] F57 CoM 1 keeps MoM 1.31\'s full-count restore');
  assertIs(comExtra.state.extraHits, 5, '[LSH-9] F57 and its surplus with it');

  // [LSH-10] F57 — CoM 1 suppresses First Strike against a front figure above 24 HP and falls
  // back to one frozen simultaneous exchange, which also drops the Haste second strike.  There
  // are two sites, the DOS-healing path and the Haste path, and each needs its own probe: moving
  // one cutoff leaves the other's result standing.
  // 100% To Hit and To Block. A Doom unit's published melee strength is the halved figure its
  // exact-damage phase deals: 1 damage per 2 points of attack strength, rounded down.
  const com1Unit = fields => publishedUnit({
    hp: 10, toHitMelee: 1, toHitRtb: 1, toBlock: 1, ...fields,
  });
  for (const haste of [false, true]) {
    const suppressed = ctx.resolveCombat(
      com1Unit({
        atk: 30,
        abilities: { doom: true, firstStrike: true, lifeSteal: -20, ...(haste ? { haste: true } : {}) },
      }),
      com1Unit({ atk: 5, hp: 30, abilities: { doom: true } }),
      { version: 'com_6.08', isRanged: false, wallOfFire: false });
    assertCloseToPrecision(suppressed.totalDmgToA[5], 1, 12,
      `[LSH-10] F57 CoM 1 haste=${haste}: a 30-HP front figure suppresses First Strike, so the `
      + 'defender\'s deterministic counter still lands');
  }

  // [LSH-12] F57 — `BU_ApplyDamage` saturates each stored DOS category independently at 200,
  // while its front-figure calculation still consumes the full sum.  F268.5 first recorded this
  // as asserting nothing, having mutated the wrong site: the 200 that its probe reached is the
  // one inside `dosLifeStealHealTransition`'s Extra Hits arm, while the claim is about the three
  // incoming-damage clamps in `applyOutcomeDamageToState` (`combat_state.js:137-142`).  Its review
  // aimed the mutation correctly — all three `Math.min(200, ...)` widened — and it passes the
  // corpus and the rest of this family, taking the three categories to 205 / 205 / 204.
  const incomingCaps = ctx.applyOutcomeDamageToState(ctx.normalizeDosCombatHealState({
    version: 'com_6.08', figures: 10, baseHp: 10,
    regularDamage: 190, undeadDamage: 195, irreversibleDamage: 199,
    currentFigures: 10, frontFigureDamage: 0, extraHits: 0,
  }), { damage: 30, normalDamage: 15, undeadDamage: 10, irrecoverableDamage: 5 });
  assertIs(incomingCaps.regularDamage, 200,
    '[LSH-12] F57 incoming regular damage saturates at the 200-point category ceiling');
  assertIs(incomingCaps.undeadDamage, 200,
    '[LSH-12] F57 so does incoming undead damage, independently');
  assertIs(incomingCaps.irreversibleDamage, 200,
    '[LSH-12] F57 and incoming irreversible damage');
  assertIs(incomingCaps.currentFigures, 7,
    '[LSH-12] F57 while the figure calculation still consumes the whole uncapped sum');
  assertIs(incomingCaps.frontFigureDamage, 0,
    '[LSH-12] F57 leaving the new front figure undamaged');

  // [LSH-11] F27 — Bloodsucker is Warlord's alone.  Every shipped Bloodsucker fixture is Warlord,
  // so admitting the effect in base CoM 2 as well passes the whole corpus.
  const bloodsuckerSpec = version => ({
    poisonStr: 0, poisonFail: 0, stoningFail: 0, deathTouchFail: 0, dispelEvilFail: 0,
    exorciseFail: 0, destructionFail: 0, targetHP: 10, lifeStealMod: null, lifeStealRes: 0,
    immDist: null, bloodsucker: true, version,
    sourceState: { figures: 4, hp: 10, totalDamage: 5, irrecoverableDamage: 0,
      undeadDamage: 2, bonusHp: 0 },
  });
  const baseCoM2 = ctx.convolveTouchAttacks([0, 1], 4, bloodsuckerSpec('com2_1.05.11'));
  assertCloseToPrecision(baseCoM2.dist[1], 1, 12,
    '[LSH-11] F27 Bloodsucker adds nothing in base CoM 2');
  const warlordOnce = ctx.convolveTouchAttacks([0, 1], 4,
    bloodsuckerSpec('com2_warlord_1.5.12.9'));
  assertCloseToPrecision(warlordOnce.dist[3], 1, 12,
    '[LSH-11] F27 and adds its 2 once per Warlord ApplyAttack call, not once per figure');
  assertCloseToPrecision(warlordOnce.bloodsuckerHealEV, 2, 12,
    '[LSH-11] F27 healing the source by the same configured amount');
}

module.exports = {
  runPhaseChecks, runRiderHistogramChecks, runRiderChainChecks,
  runHasteGazeFearF30F31Checks, runLifeStealHealingChecks,
  runModernRidersF25Checks,
};
