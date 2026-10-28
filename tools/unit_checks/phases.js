// The native card's phase rows, riders and chains on MoM 1.31 probe clicks (`portResolve131`,
// the card as the page computes it, `dosNativeCard`), and the two sinks of one native plan: the
// card's distributions and the matrix's means, in MoM 1.31 (`native_card_resolve`,
// `native_plan_solve`) and in CoM2 (`native_click_card`, `native_click_solve_means`), and the CoM2
// card's rider chains.

'use strict';

const {
  assert, assertEqual, assertClose, assertSameKeyList, assertIs,
  assertStrictArrayEqual, nativeClick131, portClick131, portResolve131,
} = require('./assertions');
const { evalInContext } = require('../calculator_sources');

// The matrix's means against the card's distributions, on the same prepared pair: the matrix
// worker's calls (`Calculator/ui_matrix_worker.js`: the version's engine's `preparedUnit`,
// `inputImage`, `matrixLoad` and the loaded matrix's `cell`, solved exactly) on the engine module
// the card resolved with. An admitted plan's two terminal means are the expectations of the card's
// two published totals, and its caps are the card's remaining HP; a refused plan's statement is
// the card's refusal or invalid matchup.
function nativeSinkAgreement(ctx, card) {
  const { a, b } = card.prepared;
  const { context } = a;
  const { version } = context.globals;
  const engine = ctx.engineRoutines(version);
  const unit = prepared => engine.preparedUnit(prepared).unit;
  const matrix = engine.matrixLoad(ctx.nativeEngineRoutines(version),
    engine.inputImage(context, [unit(a)], [unit(b)]));
  const cell = matrix.cell(0, 0, context, { isRanged: !!context.globals.rangedCheck });
  const { result } = card;
  if (cell.unsupported) throw new Error(`nativeSinkAgreement: ${cell.unsupported.join('; ')}`);
  if (cell.refusal || cell.invalid) {
    return { refused: true,
      same: JSON.stringify({ refusal: cell.refusal || null, invalid: cell.invalid || [] })
        === JSON.stringify({ refusal: result.refusal, invalid: result.invalid })
        && !!(result.refusal || result.invalid.length) };
  }
  if (cell.sampled) throw new Error('nativeSinkAgreement: an exact solve was sampled');
  const { means } = cell;
  const { a: sideA, b: sideB } = result.sides;
  const expected = [ctx.expectedDamage(sideA.damage), ctx.expectedDamage(sideB.damage)];
  const [aRemHP, bRemHP] = cell.caps;
  return { refused: false, means, expected,
    caps: aRemHP === sideA.remainingHp && bRemHP === sideB.remainingHp,
    same: !result.refusal && means.every((mean, side) => Math.abs(mean - expected[side]) <= 1e-12
      * Math.max(1, Math.abs(expected[side]))) };
}

// The two sinks of one CoM2 plan on roster pairs (casterNativeCard, the card as the page computes
// it): a melee exchange, a held exchange whose counterattack heals, a First Strike exchange with
// Life Steal, a hasted volley gated on ammunition, hasted gazes with Fear and Doom, a refused
// click and an invalid matchup.
function runCasterSinkChecks(ctx) {
  const version = 'com2_1.05.11';
  const probes = [
    ['melee exchange', 'High Men Spearmen', 'Orc Spearmen', {}],
    ['held exchange', 'Hell Hounds', 'Vampire', {}],
    ['First Strike on Life Steal', 'Barbarian Cavalry', 'Wraiths', {}],
    ['hasted volley', 'Slingers', 'High Men Spearmen', { haste: true }, { rangedCheck: true,
      rangedDist: '3' }],
    ['hasted gazes', 'Chaos Spawn', 'Jackal Riders', { haste: true }],
    ['refused click', 'Paladins', 'Death Knights', {}],
    ['invalid matchup', 'Trireme', 'High Men Spearmen', {}],
  ];
  const refused = [];
  for (const [label, aUnitName, bUnitName, abilities, globals = {}] of probes) {
    const states = ctx.presetToCardState(`CoM2 ${label}`,
      { version, aUnitName, bUnitName, a: { abilities } });
    const card = ctx.casterNativeCard(ctx.casterPrepareCards(states.a, states.b,
      { ...states.globals, ...globals }));
    if (!card.supported) throw new Error(`CoM2 ${label}: the card is not computed`);
    const sinks = nativeSinkAgreement(ctx, card);
    if (sinks.refused) {
      refused.push(label);
      assert(sinks.same, `the CoM2 matrix plan refuses the ${label} with the card's statement`);
      continue;
    }
    assert(sinks.same, `the CoM2 matrix means of the ${label} are the card's expected totals `
      + `(${sinks.means} against ${sinks.expected})`);
    assert(sinks.caps, `the CoM2 matrix caps of the ${label} are the card's remaining HP`);
  }
  assertSameKeyList(refused, ['refused click', 'invalid matchup'],
    'only the CoM2 refused and invalid probes are refused by both sinks');
}

function runPhaseChecks(ctx) {
  // The zero-strength abort is 1.31's dispatcher gate. A gaze can admit combat for a zero-melee
  // attacker, and 1.31 discards the zero-strength melee call's rider.
  // MoM 1.31 through the port: the Death Gaze call (its kill loop skipped on the target's Death
  // Immunity) lands its 1 and runs its touch group, killing one figure; the zero-strength melee
  // call's strength abort (131:0x99ED2) discards its own touch group.
  assertEqual(portResolve131(ctx,
    { atk: 0, hp: 10, rtbType: 'gaze_death', rtb: 1, toHitMod: 70,
      dosSpecial: { magnitude: 10, flags: { stoningTouch: true } } },
    { figs: 2, hp: 10, abilities: { deathImmunity: true } }).sides.b.damage[11], 1,
  'B7 MoM 1.31 zero-strength melee abort leaves only the gaze-carried common touch');

  // One plan, two sinks: each phase kind the card publishes, run once into the matrix's means.
  const special = (magnitude, ...flags) => ({ dosSpecial: { magnitude,
    flags: Object.fromEntries(flags.map(flag => [flag, true])) } });
  const sinkProbes = [
    ['melee exchange', { figs: 4, atk: 5, hp: 3 }, { figs: 6, def: 3, atk: 2, hp: 2 }],
    ['thrown with touch riders', { figs: 2, atk: 2, hp: 10, rtbType: 'thrown', rtb: 3,
      abilities: { dispelEvil: true }, ...special(3, 'stoningTouch', 'deathTouch', 'poison') },
    { figs: 2, atk: 1, res: 5, hp: 6, identity: { baseRace: 'Chaos', baseFantastic: true } }],
    ['First Strike and Haste', { figs: 2, atk: 3, hp: 10,
      abilities: { firstStrike: true, haste: true } }, { figs: 3, atk: 2, res: 5, hp: 8 }],
    ['both gazes', { atk: 1, hp: 10, rtbType: 'gaze_multiple', rtb: 1, dosSpecial: { magnitude: 3 } },
      { figs: 4, atk: 1, res: 5, hp: 10, rtbType: 'gaze_stoning', rtb: 1,
        dosSpecial: { magnitude: 2 } }],
    ['Life Steal healing before the counter', { figs: 2, atk: 4, hp: 5,
      abilities: { firstStrike: true }, ...special(3, 'lifeSteal') },
    { figs: 2, atk: 3, res: 2, hp: 10, ...special(4, 'deathTouch') }],
    ['Life Steal healing after the counter, with Haste', { figs: 2, atk: 4, hp: 5, dmg: 3,
      abilities: { haste: true }, ...special(3, 'lifeSteal') },
    { figs: 3, atk: 3, res: 2, hp: 6 }],
    ['Life Steal on both sides', { figs: 2, atk: 4, hp: 5, dmg: 2, ...special(3, 'lifeSteal') },
      { figs: 2, atk: 3, res: 3, hp: 6, dmg: 4, ...special(2, 'lifeSteal') }],
    ['Cause Fear', { figs: 2, atk: 3, hp: 10, abilities: { fear: true } },
      { figs: 4, atk: 2, res: 3, hp: 5 }],
    ['ranged volley', { atk: 1, hp: 10, rtbType: 'missile', rtb: 4, abilities: { haste: true } },
      { figs: 3, def: 2, hp: 4 }, { rangedCheck: true, rangedDist: '2' }],
    ['Wall of Fire', { figs: 2, atk: 3, hp: 10, cityPosition: 'outside' },
      { figs: 2, atk: 2, hp: 10, cityPosition: 'wall' },
      { cityWalls: 'intact', wallOfFire: true }],
    ['refused click', { atk: 1, hp: 4, rtbType: 'missile', rtb: 4 },
      { hp: 4, abilities: { invisibility: true } }, { rangedCheck: true, rangedDist: '2' }],
  ];
  const refusedSinks = [];
  for (const [label, aFields, bFields, globals] of sinkProbes) {
    const sinks = nativeSinkAgreement(ctx, portClick131(ctx, aFields, bFields, globals || {}));
    if (sinks.refused) {
      refusedSinks.push(label);
      assert(sinks.same, `the matrix plan refuses the ${label} with the card's refusal`);
      continue;
    }
    assert(sinks.same, `the matrix means of the ${label} are the card's expected totals `
      + `(${sinks.means} against ${sinks.expected})`);
    assert(sinks.caps, `the matrix caps of the ${label} are the card's remaining HP`);
  }
  assertSameKeyList(refusedSinks, ['refused click'],
    'only the refused probe is refused by both sinks');
}

// The per-rider histograms each combat phase emits. One key per rider that
// writes into a `BU_ProcessAttack` damage bucket, uncapped HP, presence separate from value.
function runRiderHistogramChecks(ctx) {
  const mean = dist => dist.reduce((total, p, damage) => total + p * damage, 0);
  const sum = dist => dist.reduce((total, p) => total + p, 0);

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
  // The post-combat composition is read off each joint path's battle record, so every rider
  // that writes a non-normal bucket is placed here and its category asserted present: a wound
  // that is partly permanent must not read as wholly regular.
  const compositionOf = (result, side) => {
    const categories = result.sides[side].categories;
    return { irrec: ctx.expectedDamage(categories.irreversibleDamage),
      undead: ctx.expectedDamage(categories.undeadDamage),
      regular: ctx.expectedDamage(categories.regularDamage) };
  };
  const compositionTarget = { figs: 4, atk: 1, res: 5, hp: 10 };

  // INV-1 on what a phase publishes, not just on what a rider does. Every distribution the
  // breakdown draws is a PMF.
  const phaseDistSums = (result, label) => {
    for (const phase of result.phases) {
      for (const [side, { dist }] of Object.entries(phase.sides)) {
        assertClose(sum(dist), 1,
          `${label} ${phase.label} ${side} distribution is a PMF`, 1e-9);
      }
    }
  };

  // MoM 1.31 through the native card (`portResolve131`): the touch riders are the card's special
  // block, a gaze its shared slot's type, and To Hit a whole step.
  const portSpecial = (magnitude, ...flags) => ({ dosSpecial: { magnitude,
    flags: Object.fromEntries(flags.map(flag => [flag, true])) } });
  // MoM 1.31: `BU_ProcessAttack` books Stoning Touch and the stoning gaze kill into the
  // irreversible bucket and Life Steal's margin into undeath (`combat.c` 131:0x9A091, 0x99DF7,
  // 0x9A185).
  const portAttackerBase = { figs: 2, atk: 2, def: 1, hp: 10, toHitMod: 10 };
  const dosNonNormalRiders = [
    ['createUndead', { abilities: { createUndead: true } }, 'undead'],
    ['stoningTouch', portSpecial(3, 'stoningTouch'), 'irrec'],
    ['lifeSteal', portSpecial(3, 'lifeSteal'), 'undead'],
    ['stoningGaze', { rtbType: 'gaze_stoning', rtb: 1 }, 'irrec'],
  ];
  for (const [name, fields, bucket] of dosNonNormalRiders) {
    const composition = compositionOf(portResolve131(ctx, { ...portAttackerBase, ...fields },
      compositionTarget), 'b');
    assert(composition[bucket] > 0,
      `mom_1.31 ${name} reaches the post-combat composition as ${bucket} damage `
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
      'mom_1.31 a gaze-carried Stoning Touch reaches the composition as irrecoverable '
      + `damage (got irrec ${composition.irrec}, regular ${composition.regular})`);
  }

  // And the converse: a rider that writes the normal bucket must not colour the composition.
  {
    const composition = compositionOf(portResolve131(ctx,
      { ...portAttackerBase, ...portSpecial(3, 'deathTouch') }, compositionTarget), 'b');
    assertEqual(composition.irrec, 0, 'mom_1.31 Death Touch writes no irrecoverable damage');
    assertEqual(composition.undead, 0, 'mom_1.31 Death Touch writes no undead damage');
    assert(composition.regular > 0, 'mom_1.31 Death Touch is regular damage');
  }

  // INV-1 on every distribution a MoM 1.31 breakdown draws.
  phaseDistSums(
    portResolve131(ctx,
      { figs: 2, atk: 3, def: 1, hp: 10, abilities: { firstStrike: true } },
      { figs: 1, atk: 1, res: 5, hp: 30 }),
    'mom_1.31 hp30 First Strike');

  // The non-overkill rider set, on MoM 1.31: the riders partition the published total exactly.
  // The Thrown call is what gives the run a row; Haste is a request the port does not execute yet.
  for (const [label, small] of [
    ['mom_1.31', portResolve131(ctx,
      { figs: 1, atk: 2, def: 1, hp: 10, toHitMod: 70, rtbType: 'thrown',
        rtb: 1, ...portSpecial(2, 'poison') },
      { figs: 4, atk: 1, res: 4, hp: 20 })],
  ]) {
    let partitioned = 0;
    for (const phase of small.phases) {
      const rows = (phase.riders || [])
        .filter(rider => rider.side === 'b' && rider.quantity === 'targetHp');
      if (!rows.length) continue;
      assertRidersPartitionTotal(rows, phase.sides.b.dist, small.sides.b.remainingHp,
        `${label} ${phase.label} b`);
      partitioned++;
    }
    assert(partitioned > 0,
      `${label} the non-overkill fixture drew a rider row to partition`);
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
    const portRows = dos.phases.filter(phase => (phase.riders || []).length);
    assert(portRows.length >= 2,
      'mom_1.31 emits rider histograms on both the Thrown and the melee row');
    for (const phase of portRows) {
      for (const rider of phase.riders) {
        assertRiderPmf(rider, `mom_1.31 ${phase.label}`);
        assert(rider.key !== 'destruction' && rider.key !== 'exorcise',
          `mom_1.31 emits no ${rider.key} histogram in ${phase.label}`);
      }
      for (const side of ['b', 'a']) {
        assertRidersBoundTotal(
          phase.riders.filter(rider => rider.side === side && rider.quantity === 'targetHp'),
          phase.sides[side].dist, dos.sides[side].remainingHp, `mom_1.31 ${phase.label} ${side}`);
      }
    }
    const portKeys = new Set(portRows.flatMap(phase => phase.riders.map(rider => rider.key)));
    for (const key of portRiderKeys) {
      assert(portKeys.has(key), `mom_1.31 emits a ${key} histogram`);
    }
  }
  {
    // The DOS gaze call places the touch riders: `BU_ProcessAttack` merges the ranged flag
    // record into every non-melee call, so unlike a modern gaze the group is not jumped past.
    const portGaze = portResolve131(ctx,
      { ...portAttacker, rtbType: 'gaze_stoning', rtb: 1, ...portRiders }, portTarget);
    const gazeRow = portGaze.phases.find(phase => /Gaze/.test(phase.label));
    assert(!!gazeRow, 'mom_1.31 deals an attacker gaze row');
    const gazeKeys = (gazeRow.riders || []).map(rider => rider.key);
    for (const key of portRiderKeys) {
      assert(gazeKeys.includes(key),
        `mom_1.31 a DOS gaze places the ${key} rider on its own row`);
    }
    for (const rider of gazeRow.riders) assertRiderPmf(rider, 'mom_1.31 gaze');
    assertRidersBoundTotal(
      gazeRow.riders.filter(rider => rider.side === 'b' && rider.quantity === 'targetHp'),
      gazeRow.sides.b.dist, portGaze.sides.b.remainingHp, "mom_1.31 the DOS gaze row's");
  }
  {
    // The ranged volley is the click's one row, and gets the same PMF and sum-to-total checks.
    const portVolley = portResolve131(ctx,
      { ...portAttacker, rtbType: 'missile', rtb: 3, ...portRiders }, portTarget, { isRanged: true });
    assertSameKeyList(portVolley.phases.map(phase => phase.kind), ['ranged'],
      'mom_1.31 the ranged volley is the click\'s one row');
    const [volleyRow] = portVolley.phases;
    const volleyKeys = volleyRow.riders.map(rider => rider.key);
    for (const key of portRiderKeys) {
      assert(volleyKeys.includes(key),
        `mom_1.31 the DOS ranged volley emits a ${key} histogram`);
    }
    for (const rider of volleyRow.riders) assertRiderPmf(rider, 'mom_1.31 volley');
    assertRidersBoundTotal(
      volleyRow.riders.filter(rider => rider.side === 'b' && rider.quantity === 'targetHp'),
      volleyRow.sides.b.dist, portVolley.sides.b.remainingHp, "mom_1.31 the DOS ranged volley's");
  }
  {
    // R5, first half: a placed rider whose roll can never succeed still draws, at 0.
    const portResistant = portResolve131(ctx,
      { ...portAttacker, ...portThrown, ...portSpecial(0, 'stoningTouch') },
      { ...portTarget, res: 10 });
    const portStoningRows = portResistant.phases.flatMap(
      phase => (phase.riders || []).filter(rider => rider.key === 'stoningTouch'));
    assert(portStoningRows.length > 0,
      'mom_1.31 a placed DOS rider that cannot land still emits a histogram');
    for (const rider of portStoningRows) {
      assertRiderPmf(rider, 'mom_1.31 inert-rider');
      assertClose(rider.dist[0], 1,
        'mom_1.31 a DOS rider that cannot land draws all its mass at 0', 1e-9);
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
    const immuneKeys = new Set(portImmune.phases
      .flatMap(phase => (phase.riders || []).map(rider => rider.key)));
    for (const key of ['dispelEvil', 'stoningTouch', 'deathTouch', 'lifeSteal', 'lifeStealHeal']) {
      assert(!immuneKeys.has(key),
        `mom_1.31 the DOS Magic-Immunity gate leaves ${key} with no histogram`);
    }
    assert(immuneKeys.has('poison'),
      'mom_1.31 Poison is outside the DOS Magic-Immunity gate and still emits');
  }
  {
    // Life Steal is the one DOS rider with a source-side histogram (R2), the HP its heals
    // restore (`Battle_Unit_Heal`). One attacking figure keeps the drain's outcome list small;
    // First Strike is what gives the run a row.
    const portDrain = portResolve131(ctx,
      { atk: 4, def: 1, hp: 10, figs: 1, abilities: { firstStrike: true },
        ...portSpecial(3, 'lifeSteal') },
      { figs: 2, atk: 1, res: 5, hp: 6 });
    const drainRow = portDrain.phases.find(
      phase => (phase.riders || []).some(rider => rider.key === 'lifeSteal'));
    assert(!!drainRow, 'mom_1.31 emits a DOS Life Steal drain histogram');
    const drainHeal = drainRow.riders.find(rider => rider.key === 'lifeStealHeal');
    assert(!!drainHeal, 'mom_1.31 emits the DOS Life Steal healing histogram beside it');
    assertEqual(drainHeal.quantity, 'sourceHp',
      'mom_1.31 the DOS Life Steal healing plots source HP, not the shared axis');
    assertEqual(drainHeal.side, 'a',
      'mom_1.31 the DOS Life Steal healing is drawn under the draining unit');
    for (const rider of drainRow.riders) assertRiderPmf(rider, 'mom_1.31 life-steal');
    assertRidersBoundTotal(
      drainRow.riders.filter(rider => rider.side === 'b' && rider.quantity === 'targetHp'),
      drainRow.sides.b.dist, portDrain.sides.b.remainingHp, "mom_1.31 the DOS Life Steal row's");
  }

  // Every base-roll slot has a name for the side it rolled on.
  //
  // `melee` is the base-roll slot in every phase, so a gaze row's slot holds the gaze's own
  // damage (a Stoning or Death Gaze's hidden attack, Multiple Gaze's Doom) and a Thrown row's holds
  // the Thrown roll. The UI labels the slot from the row's
  // `attackLabels[side]` and halts when there is none, which would be a page crash. A row can
  // carry two `melee` entries — one per direction of a simultaneous exchange — so the name is
  // per side, and a name stated for the wrong side is as bad as a missing one.
  const portLabelShapes = [
    ['Thrown', /^Thrown/, { b: 'Thrown' }, { atk: 4, hp: 10, rtbType: 'thrown', rtb: 3 }, {}],
    ['Fire Breath', /^Fire Breath/, { b: 'Fire Breath' },
      { atk: 4, hp: 10, rtbType: 'fire', rtb: 3 }, {}],
    ['attacker gaze', /Gaze/, { b: 'Hidden Gaze Attack' }, { atk: 4, hp: 10,
      rtbType: 'gaze_stoning', rtb: 1, dosSpecial: { magnitude: 3 } }, {}],
    ['defender gaze', /Gaze/, { a: 'Hidden Gaze Attack' }, { atk: 4, hp: 10 },
      { rtbType: 'gaze_stoning', rtb: 1, dosSpecial: { magnitude: 3 } }],
    ['multiple gaze', /Gaze/, { b: 'Doom Gaze' }, { atk: 4, hp: 10, rtbType: 'gaze_multiple',
      rtb: 1, dosSpecial: { magnitude: 3 } }, {}],
    ['First Strike', /^First Strike/, { b: 'First Strike' },
      { atk: 4, hp: 10, abilities: { firstStrike: true } }, {}],
  ];
  for (const [name, match, sides, aCard, bCard] of portLabelShapes) {
    const result = portResolve131(ctx, { figs: 2, def: 1, res: 1, ...aCard },
      { figs: 2, res: 5, hp: 6, atk: 3, ...bCard });
    const rows = result.phases;
    const row = rows.find(phase => match.test(phase.label));
    assert(!!row, `mom_1.31 deals a ${name} row for the attack-label check`);
    for (const [side, expected] of Object.entries(sides)) {
      assertEqual((row.attackLabels || {})[side], expected,
        `mom_1.31 the ${name} row names its ${side}-side attack`);
    }
    for (const phase of rows) {
      for (const rider of phase.riders || []) {
        if (rider.key !== 'melee') continue;
        const named = (phase.attackLabels || {})[rider.side];
        assert(typeof named === 'string' && named.length > 0,
          `mom_1.31 ${phase.label} names its ${rider.side}-side base-roll slot`);
      }
    }
  }
  // A Multiple Gaze's kill loops are riders of their own beside its Doom base roll.
  {
    const result = portResolve131(ctx, { figs: 2, def: 1, res: 1, atk: 4, hp: 10,
      rtbType: 'gaze_multiple', rtb: 1, dosSpecial: { magnitude: 3 } },
    { figs: 2, res: 5, hp: 6, atk: 3 });
    const row = result.phases.find(phase => /Gaze/.test(phase.label));
    const keys = row.riders.filter(rider => rider.side === 'b' && rider.quantity === 'targetHp')
      .map(rider => rider.key);
    for (const key of ['melee', 'stoningGaze', 'deathGaze']) {
      assert(keys.includes(key), `mom_1.31 a Multiple Gaze row places its ${key} rider`);
    }
    assertEqual(row.label, 'Attacker Doom Gaze + Stoning Gaze + Death Gaze',
      'mom_1.31 a Multiple Gaze row names its base roll and both kill riders');
  }
  {
    const volley = portResolve131(ctx,
      { figs: 2, atk: 1, def: 1, hp: 10, rtbType: 'missile', rtb: 3 },
      { figs: 2, atk: 1, res: 5, hp: 6 }, { isRanged: true });
    const [volleyRow] = volley.phases;
    assert(volleyRow.riders.some(rider => rider.key === 'melee'),
      'mom_1.31 the ranged volley emits its base-roll slot');
    for (const rider of volleyRow.riders) {
      if (rider.key !== 'melee') continue;
      assertEqual((volleyRow.attackLabels || {})[rider.side], 'Ranged',
        'mom_1.31 the ranged volley names its base-roll slot');
    }
  }
}

// The hover chain each rider histogram carries. The claim under test is not that a
// chain exists but that it is the one the attack call that produced the rider's number built,
// and that its realm is the one the rider's source names (`combat.c:4556`/`:4617`/`:4641`/
// `:4672`/`:4686`/`:4905`).
function runRiderChainChecks(ctx) {
  const allRiders = result => result.phases.flatMap(phase => (phase.riders || []).map(
    rider => ({ phase: phase.label, rider })));

  // The realm each rider's roll names. `melee` is the base-roll slot and is not on this list:
  // what it carries is the phase's own effective defense. A gaze's kill loops are riders of
  // their own, each headed by its roll's realm.
  const RIDER_REALMS = {
    stoningGaze: 'nature',
    deathGaze: 'death',
    dispelEvil: 'life',
    stoningTouch: 'nature',
    deathTouch: 'death',
    lifeSteal: 'death',
    lifeStealHeal: 'death',
    poison: null,
  };

  // MoM 1.31 reads its chains back from the engine module's click trace
  // (`dosNativeClickChains`, `dos_card.js`): each resistance chain is the values
  // `Combat_Effective_Resistance` traced in the one call that produced the rider's figure, then
  // the save modifier terms `BU_ProcessAttack` traced for that roll, so it starts from the
  // record's `resist`, runs continuously, names only those routines' sites, each change with its
  // cause, and ends on the resistance plus the save modifier the rider rolled against. Dispel Evil
  // is MoM's Life-realm rider; no DOS card places Destruction.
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
    const { result } = click;
    // The figure each rider rolled against, as the attack call published it.
    const { melee } = nativeClick131(ctx, click).a.calls;
    const rolled = Object.fromEntries(melee.riders.map(roll =>
      [roll.key, roll.resistance + roll.save_modifier]));
    rolled.poison = melee.poison.resistance + melee.poison.save_modifier;
    rolled.lifeStealHeal = rolled.lifeSteal;
    let sawResistanceChain = false;
    for (const { phase, rider } of allRiders(result)) {
      const label = `mom_1.31 ${phase} rider ${rider.key}`;
      assertEqual(rider.key === 'destruction', false, `${label} is not Destruction in a DOS build`);
      assert(rider.chains && rider.chains.length > 0, `${label} carries a chain`);
      for (const record of rider.chains) {
        const routines = [record.quantity === 'resistance'
          ? 'Combat_Effective_Resistance' : 'Battle_Unit_Defense_Special', 'BU_ProcessAttack'];
        for (const entry of record.chain.entries) {
          assert(routines.includes(entry.stack[entry.stack.length - 1]),
            `${label} ${record.quantity} chain names only ${routines.join(' and ')}'s terms `
            + `(${entry.site})`);
          assert(!!entry.cause, `${label} ${record.quantity} chain names the cause at ${entry.site}`);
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
    assert(sawResistanceChain, 'mom_1.31 emits at least one DOS resistance chain');
  }
  // Magic Immunity's +30 is a write of the resistance routine for any named realm (131:0x990B6),
  // so a Death roll the gate does not skip — Cause Fear's — carries it as a chain entry.
  {
    const click = portClick131(ctx, { atk: 1, hp: 4, abilities: { fear: true } },
      { figs: 1, atk: 1, res: 5, hp: 4, abilities: { magicImmunity: true } });
    const chain = nativeClick131(ctx, click).a.fear.roll.chain;
    assertEqual(chain.realm, 'death', 'mom_1.31 the Cause Fear roll is a Death roll');
    assertEqual(chain.chain.base, 5, 'mom_1.31 the fear chain starts at the record 5');
    assertEqual(chain.chain.entries.map(entry => entry.site).join(),
      'Combat_Effective_Resistance@mom131:0x990B6',
      'mom_1.31 Magic Immunity is the fear chain\'s one write, at its site');
    assertEqual(chain.chain.result, 35, 'mom_1.31 and ends on 5 + 30');
  }

  // A DOS combined gaze splits each kill loop into a rider of its own, so the roll that produced
  // it heads that rider rather than the row's base-roll slot, which then carries no resistance
  // roll. Both halves are asserted, because moving a record to the wrong slot passes either one
  // alone.
  const portCombinedGazer = { atk: 1, def: 1, hp: 10, figs: 1, rtbType: 'gaze_multiple', rtb: 1,
    dosSpecial: { magnitude: 3 } };
  const portGazed = { figs: 4, atk: 1, res: 5, hp: 10 };
  {
    const portGaze = portResolve131(ctx, portCombinedGazer, portGazed);
    const row = portGaze.phases.find(phase => /Gaze/.test(phase.label));
    assert(!!row, 'mom_1.31 deals a DOS combined gaze row');
    for (const [key, realm] of [['stoningGaze', 'nature'], ['deathGaze', 'death']]) {
      const killRow = (row.riders || []).find(rider => rider.key === key);
      assert(!!killRow, `mom_1.31 the DOS ${key} kill draws its own histogram`);
      assertEqual((killRow.chains || []).length, 1,
        `mom_1.31 the ${key} histogram carries one chain`);
      assertEqual(killRow.chains[0].quantity, 'resistance',
        `mom_1.31 and it is the resistance the ${key} roll had to beat`);
      assertEqual(killRow.chains[0].realm, realm,
        `mom_1.31 headed by the ${realm} realm the ${key} loop rolls in`);
    }
    const baseRow = (row.riders || []).find(rider => rider.key === 'melee');
    assertSameKeyList((baseRow.chains || [])
      .filter(record => record.quantity === 'resistance').map(record => record.realm), [],
    'mom_1.31 the base-roll slot carries no kill roll');
    // And the placement gate: an immunity that skips the loop outright emits no key at all,
    // rather than a row of zeroes claiming a roll the engine never made (0x99D8F).
    const immune = portResolve131(ctx, portCombinedGazer,
      { ...portGazed, abilities: { stoningImmunity: true } });
    const immuneRow = immune.phases.find(phase => /Gaze/.test(phase.label));
    assert(!(immuneRow.riders || []).some(rider => rider.key === 'stoningGaze'),
      'mom_1.31 Stoning Immunity skips the loop and draws no histogram');
  }

  // Only a gaze's conventional component is scored against Defense, so a gaze call with one
  // carries the Defense chain on its base-roll slot.
  const conventionalGaze = portResolve131(ctx,
    { atk: 1, def: 1, rtbType: 'gaze_stoning', rtb: 10, toHitMod: 70, hp: 10,
      figs: 1 },
    { figs: 1, atk: 1, def: 4, res: 8, hp: 20 });
  const conventionalRows = conventionalGaze.phases
    .filter(phase => /Gaze/.test(phase.label));
  assert(conventionalRows.length > 0, 'the conventional gazer emits its rows');
  for (const phase of conventionalRows) {
    const base = (phase.riders || []).find(rider => rider.key === 'melee');
    assertEqual((base.chains || []).filter(record => record.quantity === 'defense').length, 1,
      `${phase.label} does carry the Defense its conventional component rolled against`);
  }
  // The MoM 1.31 defense chain: continuous, and carrying each write
  // `Battle_Unit_Defense_Special` makes at its site. Large Shield adds 2 against any attack but
  // melee (131:0x9A64F), so a ranged volley shows it.
  const shielded = portResolve131(ctx,
    { atk: 1, def: 1, hp: 4, figs: 1, rtbType: 'missile', rtb: 6 },
    { figs: 1, atk: 1, def: 5, res: 8, hp: 4, abilities: { largeShield: true } },
    { isRanged: true });
  const shieldedBase = shielded.phases[0].riders.find(rider => rider.key === 'melee');
  assert(shieldedBase && shieldedBase.chains, 'the 1.31 volley carries its Defense chain');
  const shieldedChain = shieldedBase.chains.find(record => record.quantity === 'defense');
  assert(shieldedChain, 'that chain is a Defense chain');
  assertEqual(shieldedChain.chain.base, 5, 'it starts at the record Defense');
  assertEqual(shieldedChain.chain.result, 7, 'and ends on 5 + the Large Shield 2');
  assertEqual(shieldedChain.chain.entries.map(entry => entry.site).join(),
    'Battle_Unit_Defense_Special@mom131:0x9A64F',
    'the Large Shield bonus is one entry at its site, not none and not two');
  assertEqual(shieldedChain.chain.entries[0].cause, 'largeShield',
    'and it names Large Shield as its cause');
  assertDosChain(shieldedChain.chain, '1.31 Defense chain');
}

// --- life-steal-healing ---
//
// The heal, `Battle_Unit_Heal`, in the engine module (native/shared_routines.c) through its probe
// (native/probes.c), on a record stated to hold the probe's damage: the corpus's healing fixtures
// all heal an *undamaged* attacker, so the heal's category order and its Extra Hits arm are
// reached only here.
function runLifeStealHealingChecks(ctx) {
  // MoM 1.31's `Battle_Unit_Heal(0, amount, 1)` on a battle record of the probe's figures, damage,
  // Extra Hits and hits: the record words the shared routines exchange
  // (DOS_NATIVE_RECORD_WORDS), packed into the routine area with an operand, the probe export
  // called (native/shared_routines.c), and the record it leaves read back.
  const E = expression => evalInContext(ctx, expression);
  const routine = (name, args, record, operand = []) => {
    const wasm = E("nativeEngineRoutines('mom_1.31')");
    const at = path => E('nativeMemberAt')(E('DOS_NATIVE_ROUTINE_AREA'), path);
    const words = at('record');
    const operandAt = at('operand');
    const base = wasm.native_routine_area();
    const view = () => new DataView(wasm.memory.buffer);
    const recordWords = E('DOS_NATIVE_RECORD_WORDS');
    recordWords.forEach(([field, index], w) => view().setInt32(base + words.offset + 4 * w,
      index === undefined ? record[field] : record[field][index], true));
    operand.forEach((value, i) => view().setInt32(base + operandAt.offset + 4 * i, value, true));
    const status = wasm[name](...args);
    assertIs(status, E('NATIVE_STATUS.solve.OK'), `${name} returns OK`);
    const left = {};
    recordWords.forEach(([field, index], w) => {
      const value = view().getInt32(base + words.offset + 4 * w, true);
      if (index === undefined) left[field] = value;
      else (left[field] = left[field] || [])[index] = value;
    });
    return left;
  };
  const portHeal = ({ figures, hits, damage, Cur_Figures, front_figure_damage, Extra_Hits },
    amount) => routine('native_probe_battle_unit_heal', [figures, amount, 1],
    { damage, Cur_Figures, front_figure_damage, Extra_Hits, hits });

  // [LSH-7] The record heals its regular bucket before its undead bucket, and never its
  // irreversible one.
  const momCategory = portHeal({ figures: 3, hits: 10, damage: [6, 4, 2], Cur_Figures: 2,
    front_figure_damage: 2, Extra_Hits: 0 }, 8);
  assertStrictArrayEqual(momCategory.damage, [0, 2, 2],
    '[LSH-7] mom_1.31 the native heal empties the regular bucket, then takes from the undead '
    + 'bucket, and never heals the irreversible one');
  assertIs(momCategory.Cur_Figures, 3, '[LSH-7] mom_1.31 the healed figures are restored');
  assertIs(momCategory.front_figure_damage, 4,
    '[LSH-7] mom_1.31 and the front figure keeps the remainder');

  // [LSH-9] MoM 1.31 restores against the full figure count, and banks the surplus as
  // Extra Hits.
  const momExtra = portHeal({ figures: 4, hits: 10, damage: [0, 0, 20], Cur_Figures: 1,
    front_figure_damage: 0, Extra_Hits: 0 }, 50);
  assertIs(momExtra.Cur_Figures, 4,
    '[LSH-9] MoM 1.31 restores against the full figure count');
  assertIs(momExtra.Extra_Hits, 5, '[LSH-9] and banks the surplus as Extra Hits');
  assertIs(momExtra.hits, 15, '[LSH-9] which the rebuild adds to the hits of the record');

  // `BU_ApplyDamage` with the damage pending (131:0x87389), on a record whose hits exceed a byte.
  const damaged = routine('native_probe_bu_apply_damage', [1], { damage: [0, 0, 0],
    Cur_Figures: 1, front_figure_damage: 0, Extra_Hits: 201, hits: 300 }, [170, 0, 0]);
  assertIs(damaged.front_figure_damage, 170,
    'damage cells retain front-figure damage above the signed-byte range');
  assertIs(damaged.Cur_Figures, 1, 'the damaged high-HP figure remains alive');
}

// The CoM2 card's rider chains (casterClickChains, casterRidersWithChains,
// `Calculator/caster_card.js`), on roster pairs: each resistance chain is headed by the realm its
// roll asked and ends on the roll's threshold, its last step the rider's save; each defense chain
// on a strike starts from the target's stored defense, the stat its card displays; Immolation's
// ends on the target's Fire Immunity; and a Doom gaze and a gaze kill's strength-0 strike carry no
// defense chain.
function runCasterRiderChainChecks(ctx) {
  const version = 'com2_1.05.11';
  const card = (aUnitName, bUnitName, abilities = {}) => {
    const states = ctx.presetToCardState(`CoM2 chains ${aUnitName}`,
      { version, aUnitName, bUnitName, a: { abilities } });
    const shown = ctx.casterNativeCard(ctx.casterPrepareCards(states.a, states.b, states.globals,
      { trace: true }));
    assert(shown.supported, `the CoM2 ${aUnitName} card is computed`);
    return shown;
  };
  const riders = (shown, key) => shown.result.phases.flatMap(phase => (phase.riders || [])
    .filter(rider => rider.key === key));
  const only = (shown, key, quantity) => {
    const chains = riders(shown, key).flatMap(rider => rider.chains || [])
      .filter(record => record.quantity === quantity);
    assert(chains.length > 0, `the ${key} rider carries a ${quantity} chain`);
    return chains;
  };
  const lastCause = chain => chain.entries[chain.entries.length - 1].cause;
  const wraiths = card('Wraiths', 'High Men Spearmen');
  for (const key of ['lifeSteal', 'lifeStealHeal']) {
    const [record] = only(wraiths, key, 'resistance');
    assertEqual(JSON.stringify([record.realm, record.chain.base, record.chain.result,
      lastCause(record.chain)]), JSON.stringify(['death', wraiths.b.res, wraiths.b.res - 3,
      'lifeSteal']), `the ${key} chain asks Death and ends on the resistance with Life Steal's save`);
    assertEqual(riders(wraiths, key)[0].chainSubject, 'b', `the ${key} chain is about the defender`);
  }
  const [strike] = only(wraiths, 'melee', 'defense');
  assertEqual(strike.chain.base, wraiths.b.def, "the strike's defense chain starts from the "
    + "defender's displayed defense");
  const spawn = card('Chaos Spawn', 'Jackal Riders');
  assertEqual(JSON.stringify(only(spawn, 'stoningGaze', 'resistance').map(record =>
    [record.realm, lastCause(record.chain)])[0]), JSON.stringify(['nature', 'stoningGaze']),
  'a Stoning Gaze chain asks Nature and ends on its save');
  const gazes = spawn.result.phases.filter(phase => phase.kind === 'gaze');
  assert(gazes.length > 0 && gazes.every(phase => phase.riders.filter(rider => rider.key === 'melee')
    .every(rider => !(rider.chains || []).some(record => record.quantity === 'defense'))),
  'no gaze strike of the Chaos Spawn is scored against an effective defense');
  const immolation = card('Barbarian Spearmen', 'Fire Elemental', { enchantment_immolation: true });
  const [fire] = only(immolation, 'immolation', 'defense');
  assertEqual(JSON.stringify([fire.chain.result, lastCause(fire.chain)]),
    JSON.stringify([100, 'fireImmunity']), "Immolation's defense chain ends on Fire Immunity");
}

function run(ctx) {
  runPhaseChecks(ctx);
  runCasterSinkChecks(ctx);
  runRiderHistogramChecks(ctx);
  runRiderChainChecks(ctx);
  runCasterRiderChainChecks(ctx);
  runLifeStealHealingChecks(ctx);
}

module.exports = { run };
