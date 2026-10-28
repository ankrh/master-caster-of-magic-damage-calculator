// The Caster engine's card: the click of two prepared units resolved by the module
// (native/caster/click.c, native/caster/card_sink.c) and decoded into the card result the page
// renders, in the shape of the DOS card's (dosNativeCardResult, `dos_card.js`).
'use strict';

// The engine tests the click's admission refuses at (native/caster/click.c), by address: each the
// routine that makes it, and why, in plain words, or, for `CheckCombatEnd`, the invalid matchup
// combat entry cannot construct (CLAUDE.md, *Rulings*).
const CASTER_CLICK_REFUSALS = Object.freeze({
  0x006D38C4: { test: 'CheckCombatEnd', invalid: 'a side has no unit standing in the combat' },
  0x005BB360: { test: 'Meleeattackvalid', plain: 'the two units have the same owner' },
  0x005BB373: { test: 'Meleeattackvalid', plain: 'the units are not adjacent, so no melee attack '
    + 'reaches' },
  0x005BB3B0: { test: 'Meleeattackvalid', plain: 'the defender flies, and the attacker can neither '
    + 'fly nor make a thrown, breath or gaze attack' },
  0x005BB541: { test: 'Meleeattackvalid', plain: "an intact city wall stands between the attacker "
    + 'and the defender inside it' },
  0x005BB594: { test: 'Meleeattackvalid', plain: 'the defender is inside a Flying Fortress city, '
    + 'and the attacker does not fly' },
  0x005BB60C: { test: 'Rangedattackvalid', plain: 'the two units have the same owner' },
  0x005BB63D: { test: 'Rangedattackvalid', plain: 'the attacker has no ranged attack' },
  0x005BB66F: { test: 'Rangedattackvalid', plain: 'the attacker has no ammunition left' },
  0x005BB6CF: { test: 'Rangedattackvalid', plain: 'the defender is invisible, and the attacker '
    + 'has no Illusion Immunity' },
  0x005BB722: { test: 'Rangedattackvalid', plain: 'the defender is behind a Wall of Darkness, and '
    + 'the attacker has no Illusion Immunity' },
});

// The refused click's statement: its engine test at `site`, as a refused attack (`refusal`) or an
// invalid matchup (`invalid`) the refusal table names (CASTER_CLICK_REFUSALS); a ranged click the
// engine would make as a melee attack names the ranged test that failed (CLAUDE.md, *Rulings*: the
// Ranged attack control states the kind of attack). A site the table lacks halts.
function casterClickOutcome(site, ranged) {
  const entry = CASTER_CLICK_REFUSALS[site];
  if (!entry) {
    throw new Error(`casterClickOutcome: the click was refused at $${site.toString(16)
      .toUpperCase()}, which the table does not explain.`);
  }
  const at = `$${site.toString(16).toUpperCase().padStart(8, '0')}`;
  if (entry.invalid) {
    return { refusal: null, invalid: [{ reason: entry.invalid, test: entry.test, site: at,
      detail: `Refused by ${entry.test} (${at}).` }] };
  }
  const kind = ranged ? 'ranged attack' : 'melee attack';
  return { refusal: { test: entry.test, site: at,
    message: `Attack refused: no ${kind} can be made: ${entry.plain}.`,
    detail: `Refused by ${entry.test} (${at}): ${entry.plain}.` }, invalid: [] };
}

// The card result the last `native_click_card` of `wasm` left (CasterCardResult): each member as
// an array, or a number where it has no count, and each distribution as the array
// `addDistProbability` builds, or null where it has no bins.
function casterNativeCardRead(wasm) {
  const view = new DataView(wasm.memory.buffer);
  const result = nativeReadStruct(view, wasm.native_card_result_ptr(), CASTER_NATIVE_CARD_RESULT);
  result.dists = result.dist_count.map((count, i) => {
    if (!count) return null;
    const bins = new Float64Array(wasm.memory.buffer, result.dist_bins[i], count);
    const dist = [0];
    for (let k = 0; k < count; k++) addDistProbability(dist, result.dist_low[i] + k, bins[k]);
    return dist;
  });
  return result;
}

// The attack types `ApplyAttack` names (`Combat.ApplyAttack.pas`, its const section), by the
// names the card gives a record's call.
const CASTER_ATTACK_NAMES = Object.freeze({ 0: 'Wall of Fire', 1: 'Ranged', 2: 'Melee',
  3: 'Fire Breath', 4: 'Lightning Breath', 5: 'Thrown', 6: 'Doom Gaze', 7: 'Death Gaze',
  8: 'Stoning Gaze' });

// The phase kinds (CASTER_NATIVE_CARD_PHASES) of the Cause Fear records, whose marginals are
// figures removed rather than damage.
const CASTER_CARD_FEAR_PHASES = Object.freeze(['fear']);

// The name of card result record `j`'s call, by its kind, attack type and Haste repeat.
function casterCardCallName(card, j) {
  const kind = CASTER_NATIVE_CARD_PHASES[card.phase_kind[j]];
  const repeat = card.phase_repeat[j] ? ' (Haste repeat)' : '';
  switch (kind) {
    case 'first_strike': return FIRST_STRIKE_ATTACK_NAME;
    case 'melee': return meleeAttackName(false);
    case 'haste': return 'Hasted Melee (Haste repeat)';
    case 'counter': return counterAttackName(false);
    default: return CASTER_ATTACK_NAMES[card.phase_at[j]] + repeat;
  }
}

// The rider rows of card result record `j`, of its attacking side `source` (0 for A), in the
// page's order (CASTER_NATIVE_CARD_RIDERS): each placed rider's histogram, under the target's side
// for damage and under the attacking side for Life Steal's healing, with its panel name.
function casterNativeCardRiderRows(card, j, source) {
  const { CARD_DIST_RIDER, CARD_RIDER_TARGETS } = CASTER_NATIVE_CARD_INDEX;
  const present = card.rider_present[2 * j + source];
  const [own, other] = source === 0 ? ['a', 'b'] : ['b', 'a'];
  const rows = [];
  CASTER_NATIVE_CARD_RIDERS.forEach(({ key, panel }, r) => {
    if (!(present & (1 << r))) return;
    const dist = card.dists[CARD_DIST_RIDER
      + (2 * j + source) * CASTER_NATIVE_CARD_RIDERS.length + r];
    if (!dist) throw new Error(`Caster card: placed rider ${key} has no distribution.`);
    rows.push(r < CARD_RIDER_TARGETS ? { key, panel, side: other, quantity: 'targetHp', dist }
      : { key, panel, side: own, quantity: 'sourceHp', dist });
  });
  return rows;
}

// The phase rows of the card result `card`, one per record, in order. Each row states its kind
// (CASTER_NATIVE_CARD_PHASES) and label, and by side its marginal, `dist`. A Cause Fear row's
// marginals are the figures removed from its call's attacker (CASTER_CARD_FEAR_PHASES); a call
// row's are damage, and it also states by side its probability of being `dead` after it, the
// attack its target takes (`attackLabels`) and its riders.
function casterNativeCardPhases(card) {
  const { CARD_DIST_PHASE, CARD_DESTROYED_PHASE } = CASTER_NATIVE_CARD_INDEX;
  const dist = (j, k) => card.dists[CARD_DIST_PHASE + 2 * j + k] || [1];
  const destroyed = (j, k) => card.destroyed[CARD_DESTROYED_PHASE + 2 * j + k];
  const sideName = k => (k === 0 ? 'Attacker' : 'Defender');
  const phases = [];
  for (let j = 0; j < card.phase_count; j++) {
    const kind = CASTER_NATIVE_CARD_PHASES[card.phase_kind[j]];
    const source = card.phase_attacker[j];
    const target = source === 0 ? 'b' : 'a';
    if (CASTER_CARD_FEAR_PHASES.includes(kind)) {
      phases.push({ kind, label: `${sideName(1 - source)} Cause Fear on the `
        + `${casterCardCallName(card, j + 1)}`,
      sides: { a: { dist: dist(j, 0) }, b: { dist: dist(j, 1) } } });
      continue;
    }
    const attack = casterCardCallName(card, j);
    const riders = casterNativeCardRiderRows(card, j, source);
    // A gaze row's call names its kills; its base roll is the Doom arm's damage, or the strike of
    // a Stoning or Death Gaze's strength 0.
    const gaze = kind === 'gaze';
    const titled = CASTER_NATIVE_CARD_RIDERS.filter(({ key }) => riders.some(rider =>
      rider.key === key) && !(gaze && (key === 'stoningGaze' || key === 'deathGaze')));
    const base = gaze ? (card.phase_at[j] === 6 ? 'Doom Gaze' : 'Hidden Gaze Attack') : attack;
    phases.push({ kind, label: phaseTitle((gaze ? `${sideName(source)} ` : '') + attack, titled),
      attackLabels: { [target]: base },
      sides: { a: { dist: dist(j, 0), destroyed: destroyed(j, 0) },
        b: { dist: dist(j, 1), destroyed: destroyed(j, 1) } },
      riders });
  }
  return phases;
}

// The post-combat categories of card result side `k`, by key (COMBAT_CATEGORY_METRICS,
// `dos_card.js`), each read from the metric of its name.
function casterNativeCardMetric(card, k, name) {
  const dist = card.dists[k * CASTER_NATIVE_CARD_METRICS.length
    + CASTER_NATIVE_CARD_METRICS.indexOf(name)];
  if (!dist) throw new Error(`Caster card: side ${k} has no ${name} distribution.`);
  return dist;
}

// The card result of the card run `card` (casterNativeCardRead), what the page renders: the
// refused attack (`refusal`) or invalid matchup (`invalid`), or else the exchange, whether the
// admitted click is `PerformRangedAttack` (`ranged`); each side's facts by side and the phase
// rows. A side states its remaining HP at the click, its HP per figure and its living
// figures (`LivingFigures`: `BaseUnits.figures` less `Totaldamage div HpPerFigure`); its total
// damage distribution and its probability of being `dead` at the end of the click; and its
// post-combat category distributions. A refused click runs no phase.
function casterNativeCardResult(card, outcome, ranged) {
  const side = k => ({ remainingHp: card.start_hp[k], hitsPerFigure: card.hits[k],
    figures: Math.max(0, card.figures[k] - Math.floor(card.damage[k] / card.hits[k])),
    damage: casterNativeCardMetric(card, k, 'damage'), destroyed: card.destroyed[k],
    categories: Object.fromEntries(Object.entries(COMBAT_CATEGORY_METRICS)
      .map(([key, name]) => [key, casterNativeCardMetric(card, k, name)])) });
  const refused = !!(outcome.refusal || outcome.invalid.length);
  return { refusal: outcome.refusal, invalid: outcome.invalid,
    exchange: refused ? null : { ranged }, sides: { a: side(0), b: side(1) },
    phases: casterNativeCardPhases(card) };
}

// The click distance the globals `globals` state: the Ranged attack distance for a ranged click,
// and 1, adjacent, for a melee one.
function casterClickDistance(globals) {
  return globals.rangedCheck ? Number(globals.rangedDist) : 1;
}

// The card result of the prepared units `a` and `b` (casterPrepareUnit), resolved by the module:
// each card's preparation run again untraced and kept as its side's (native_click_keep), the
// click planned at the globals' distance with the Ranged attack control (native_click_plan) and
// run into the card sink (native_click_card). A support gap the module reaches, or a solve that
// runs out of memory or reaches a native gap, is `{ unsupported }`; any other status halts.
function casterNativeCardResolve(a, b) {
  const { globals } = a.context;
  const wasm = nativeEngineRoutines(globals.version);
  try {
    for (const [k, unit] of [[0, a], [1, b]]) {
      casterNativeRun(unit.source, globals.version);
      nativeCall(wasm, 'native_click_keep', [k]);
    }
    const plan = nativeCall(wasm, 'native_click_plan', [globals.rangedCheck ? 1 : 0,
      casterClickDistance(globals)]);
    const outcome = plan === 1
      ? casterClickOutcome(wasm.native_click_refusal_site() >>> 0, !!globals.rangedCheck)
      : { refusal: null, invalid: [] };
    const status = nativeCall(wasm, 'native_click_card');
    const SOLVE = NATIVE_STATUS.solve;
    if (status === SOLVE.CAPACITY) {
      return { unsupported: ['The exact calculation of this attack needs more memory than the '
        + 'calculator has.'] };
    }
    if (status === SOLVE.NATIVE_GAP) {
      return { unsupported: ['A unit has 0 hit points per figure, which the click divides by.'] };
    }
    if (status !== SOLVE.OK) {
      const name = Object.keys(SOLVE).find(key => SOLVE[key] === status);
      throw new Error(`Caster card: solve status ${name || status}.`);
    }
    return casterNativeCardResult(casterNativeCardRead(wasm), outcome,
      !!wasm.native_click_ranged());
  } catch (error) {
    if (!error.combatSupportGap) throw error;
    return { unsupported: [error.message] };
  }
}

// One prepared unit's displayed stats, read off its calculated record as preparation left it, the
// record the click reads. Its stat chains are not yet read from the write log.
function casterPreparedStatView(prepared) {
  const k = CASTER_CARD_UNIT[prepared.side];
  const unit = prepared.state.Units[k];
  const base = prepared.state.BaseUnits[k];
  return { figs: unit.figures, atk: unit.attack, rtb: unit.rangedtype > 0 ? unit.ranged : 0,
    def: unit.defense, res: unit.resistance, hp: unit.hp + unit.bonushp,
    dmg: base.Totaldamage, modifierTraces: {} };
}

// Both cards' prepared stat views (casterPreparedStatView), or why either card is not prepared.
function casterPreparedStats({ a, b }) {
  if (!a.supported || !b.supported) return { supported: false, ...preparationReasons([a, b]) };
  return { supported: true, a: casterPreparedStatView(a), b: casterPreparedStatView(b) };
}

// The card result of prepared cards whose preparation states the matchup invalid (`invalid`): no
// click is made, no phase and no damage to either side, and no post-combat categories. A prepared
// side states its remaining HP, HP per figure and living figures off its records.
function casterInvalidPreparationResult(prepared, invalid) {
  const side = unit => {
    if (!unit.supported) {
      return { remainingHp: 0, hitsPerFigure: 0, figures: 0, destroyed: null, damage: [1],
        categories: null };
    }
    const view = casterPreparedStatView(unit);
    return { remainingHp: Math.max(0, view.hp * view.figs - view.dmg), hitsPerFigure: view.hp,
      figures: Math.max(0, view.figs - Math.floor(view.dmg / view.hp)), destroyed: 0, damage: [1],
      categories: null };
  };
  return { refusal: null, invalid, exchange: null,
    sides: { a: side(prepared.a), b: side(prepared.b) }, phases: [] };
}

// The card as the page computes it from the prepared cards `prepared` (casterPrepareCards), in
// the DOS card's shape (dosNativeCard): `{ supported: false, unsupported, invalid, stats }` where
// an input is not executed, else `{ supported: true, prepared, a, b, result }`.
function casterNativeCard(prepared) {
  const stats = casterPreparedStats(prepared);
  if (!stats.supported) {
    if (stats.unsupported.length) {
      return { supported: false, unsupported: stats.unsupported, invalid: stats.invalid,
        stats: null };
    }
    const view = unit => (unit.supported ? casterPreparedStatView(unit) : null);
    return { supported: true, prepared, a: view(prepared.a), b: view(prepared.b),
      result: casterInvalidPreparationResult(prepared, stats.invalid) };
  }
  const result = casterNativeCardResolve(prepared.a, prepared.b);
  if (result.unsupported) {
    return { supported: false, unsupported: result.unsupported, invalid: [], stats };
  }
  return { supported: true, prepared, a: stats.a, b: stats.b, result };
}
