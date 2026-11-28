// The Caster engine's card and matrix: the click of two prepared units resolved by the module
// (native/caster/click.c, native/caster/card_sink.c) and decoded into the card result the page
// renders, in the shape of the DOS card's (dosNativeCardResult, `dos_card.js`); and the matrix's
// cells, the same click's means (native/caster/terminal.c).
'use strict';

// Whether the module resolves `version`'s click (the support table's `click`,
// `caster_translate.js`); one it does not resolve is unsupported (ENGINE_CLICK_NOT_PORTED,
// `engines.js`).
function casterClickSupported(version) {
  const table = casterSupportTable(version);
  return !!(table && table.click);
}

// What native_click_plan returns: a refused click or an admitted one (native/caster/click.c).
const CASTER_CLICK_STATUS = Object.freeze({ REFUSED: 1, ADMITTED: 2 });

// The engine tests the click's admission refuses at (native/caster/click.c), by address: each the
// routine that makes it, and why, in plain words, with the matrix rankings' group of the refused
// attack (`ranking`, NATIVE_REFUSAL_RANKING); or, for `CheckCombatEnd`, the invalid matchup combat
// entry cannot construct (CLAUDE.md, *Rulings*). Below every address, the refusals a Ruling or a
// deviation makes at no engine test (`CLICK_SITE_*`), each an invalid matchup with the rule it
// follows (`rule`).
const CASTER_CLICK_REFUSALS = (() => {
  const { ATTACKER, DEFENDER } = NATIVE_REFUSAL_RANKING;
  return Object.freeze({
    1: { test: 'Sailing with a stated city', rule: 'A deliberate deviation: Sailing with a '
      + 'stated city refuses the matchup (CLAUDE.md, deliberate deviations).',
    invalid: 'the calculator does not model a unit with Sailing in a city battle (city walls or a '
      + 'city enchantment is set)' },
    2: { test: 'city positions', rule: 'The City positions ruling (CLAUDE.md, *Rulings*: '
      + 'positions).', invalid: "no square of the Attacker's city position lies at the attack's "
      + "distance from one of the Defender's" },
    0x006D38C4: { test: 'CheckCombatEnd', invalid: 'a side has no unit standing in the combat' },
    0x006D3A22: { test: 'CombatUI', ranking: ATTACKER, plain: 'the attacker has no moves left, so '
      + 'it cannot be selected to make the click' },
    0x005BB360: { test: 'Meleeattackvalid', ranking: ATTACKER,
      plain: 'the two units have the same owner' },
    0x005BB373: { test: 'Meleeattackvalid', ranking: ATTACKER,
      plain: 'the units are not adjacent, so no melee attack reaches' },
    0x005BB3B0: { test: 'Meleeattackvalid', ranking: DEFENDER, plain: 'the defender flies, and the '
      + 'attacker can neither fly nor make a thrown, breath or gaze attack' },
    0x005BB541: { test: 'Meleeattackvalid', ranking: DEFENDER, plain: 'an intact city wall stands '
      + 'between the attacker and the defender inside it' },
    0x005BB594: { test: 'Meleeattackvalid', ranking: DEFENDER, plain: 'the defender is inside a '
      + 'Flying Fortress city, and the attacker does not fly' },
    0x005BB60C: { test: 'Rangedattackvalid', ranking: ATTACKER,
      plain: 'the two units have the same owner' },
    0x005BB63D: { test: 'Rangedattackvalid', ranking: ATTACKER,
      plain: 'the attacker has no ranged attack' },
    0x005BB66F: { test: 'Rangedattackvalid', ranking: ATTACKER,
      plain: 'the attacker has no ammunition left' },
    0x005BB6CF: { test: 'Rangedattackvalid', ranking: DEFENDER, plain: 'the defender is invisible, '
      + 'and the attacker has no Illusion Immunity' },
    0x005BB722: { test: 'Rangedattackvalid', ranking: DEFENDER, plain: 'the defender is behind a '
      + 'Wall of Darkness, and the attacker has no Illusion Immunity' },
  });
})();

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
  if (entry.rule) {
    return { refusal: null, invalid: [{ reason: entry.invalid, test: entry.test, site: null,
      detail: entry.rule }] };
  }
  const at = `$${site.toString(16).toUpperCase().padStart(8, '0')}`;
  if (entry.invalid) {
    return { refusal: null, invalid: [{ reason: entry.invalid, test: entry.test, site: at,
      detail: `Refused by ${entry.test} (${at}).` }] };
  }
  const kind = ranged ? 'ranged attack' : 'melee attack';
  return { refusal: { test: entry.test, site: at,
    message: `Attack refused: no ${kind} can be made: ${entry.plain}.`,
    detail: `Refused by ${entry.test} (${at}): ${entry.plain}.`, ranking: entry.ranking },
  invalid: [] };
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

// The name of the call of card result record `j`, a call record other than the exchange's or the
// Cause Fear record of one call, by its kind, attack type, attacking side and Haste repeat. A Cause
// Fear record's call is the record after it where that is First Strike's; else a melee call is the
// counterattack (B's) or A's melee or its Haste repeat.
function casterCardCallName(card, j) {
  const kind = CASTER_NATIVE_CARD_PHASES[card.phase_kind[j]];
  const repeat = card.phase_repeat[j] ? ' (Haste repeat)' : '';
  if (kind === 'first_strike') return FIRST_STRIKE_ATTACK_NAME;
  if (kind === 'exchange') throw new Error('casterCardCallName: the exchange is no one call.');
  if (kind === 'fear' && CASTER_NATIVE_CARD_PHASES[card.phase_kind[j + 1]] === 'first_strike') {
    return FIRST_STRIKE_ATTACK_NAME;
  }
  if (CASTER_ATTACK_NAMES[card.phase_at[j]] === 'Melee') {
    return card.phase_attacker[j] ? counterAttackName(false) : meleeAttackName(false) + repeat;
  }
  return CASTER_ATTACK_NAMES[card.phase_at[j]] + repeat;
}

// The rider rows of step `k`'s call by its attacking side `source` (0 for A), in the page's order
// (CASTER_NATIVE_CARD_RIDERS): each placed rider's histogram, under the target's side for damage
// and under the attacking side for Life Steal's healing, with its panel name.
function casterNativeCardRiderRows(card, k, source) {
  const { CARD_DIST_RIDER, CARD_RIDER_TARGETS } = CASTER_NATIVE_CARD_INDEX;
  const present = card.rider_present[2 * k + source];
  const [own, other] = source === 0 ? ['a', 'b'] : ['b', 'a'];
  const rows = [];
  CASTER_NATIVE_CARD_RIDERS.forEach(({ key, panel }, r) => {
    if (!(present & (1 << r))) return;
    const dist = card.dists[CARD_DIST_RIDER
      + (2 * k + source) * CASTER_NATIVE_CARD_RIDERS.length + r];
    if (!dist) throw new Error(`Caster card: placed rider ${key} has no distribution.`);
    rows.push(r < CARD_RIDER_TARGETS ? { key, panel, side: other, quantity: 'targetHp', dist }
      : { key, panel, side: own, quantity: 'sourceHp', dist });
  });
  return rows;
}

// The label and attack labels of the exchange's record, as the DOS card titles its exchange
// (dosNativeCardRowLabels, `dos_card.js`), from whether a First Strike record precedes it (`first`),
// whether A's melee is hasted (`hasted`), and the riders its calls place (`titled`). The Haste
// repeat's riders beside A's melee in the same record are named as its own (casterNativeCardPhases).
function casterExchangeLabels(first, hasted, titled) {
  const counter = counterAttackName(false);
  if (first && hasted) {
    const attack = secondStrikeAttackName(true);
    return { label: phaseTitle(attack, titled, counter), attackLabels: { b: attack, a: counter } };
  }
  if (first) return { label: phaseTitle(counter, titled), attackLabels: { a: counter } };
  return { label: phaseTitle(meleeAttackName(hasted), titled, counter),
    attackLabels: { b: meleeAttackName(false), a: counter } };
}

// The phase rows of the card result `card`, one per record, in order. Each row states its kind
// (CASTER_NATIVE_CARD_PHASES) and label, and by side its marginal, `dist`. A Cause Fear row's
// marginals are the figures removed from its call's attacker (CASTER_CARD_FEAR_PHASES); a call
// row's are damage, and it also states by side its probability of being `dead` after it, the
// attack each side takes (`attackLabels`) and its riders, each with its hover chains
// (casterRidersWithChains). The riders are by step of the plan, each step's call booking into the
// record `step_record` names: one step per call record, except the exchange's, whose last step is
// B's counterattack and whose others are A's. Where A's melee and its Haste repeat share the
// exchange's record, the repeat's riders carry its name. A card whose call records are not the
// plan's steps halts.
function casterNativeCardPhases(card, plan) {
  const { CARD_DIST_PHASE, CARD_DESTROYED_PHASE } = CASTER_NATIVE_CARD_INDEX;
  const dist = (j, k) => card.dists[CARD_DIST_PHASE + 2 * j + k] || [1];
  const destroyed = (j, k) => card.destroyed[CARD_DESTROYED_PHASE + 2 * j + k];
  const sideName = k => (k === 0 ? 'Attacker' : 'Defender');
  const steps = plan.consults.length;
  const kinds = Array.from({ length: card.phase_count },
    (_, j) => CASTER_NATIVE_CARD_PHASES[card.phase_kind[j]]);
  const phases = [];
  let step = 0;
  for (let j = 0; j < card.phase_count; j++) {
    const kind = kinds[j];
    const source = card.phase_attacker[j];
    if (CASTER_CARD_FEAR_PHASES.includes(kind)) {
      phases.push({ kind, label: `${sideName(1 - source)} Cause Fear on the `
        + `${casterCardCallName(card, j)}`,
      sides: { a: { dist: dist(j, 0) }, b: { dist: dist(j, 1) } } });
      continue;
    }
    const own = [];
    while (step < steps && card.step_record[step] === j) own.push(step++);
    if (!own.length || (kind !== 'exchange' && own.length !== 1)) {
      throw new Error(`Caster card: call record ${j} (${kind}) books ${own.length} of the plan's `
        + `${steps} steps.`);
    }
    const exchange = kind === 'exchange';
    const first = exchange && kinds.slice(0, j).includes('first_strike');
    const melee = own.length - 1;
    const riders = own.flatMap((k, n) => {
      const from = exchange ? (n === melee ? 1 : 0) : source;
      let rows = casterNativeCardRiderRows(card, k, from);
      if (exchange && n === 1 && from === 0) {
        rows = rows.map(row => ({ ...row,
          panel: `${row.panel || meleeAttackName(false)} (Haste repeat)` }));
      }
      return casterRidersWithChains(rows, kind, from, plan.chains[k], plan.consults[k]);
    });
    // A gaze row's call names its kills; its base roll is the Doom arm's damage. A Stoning or Death
    // Gaze's strike has strength 0 (`atk := 0`, `Combat.ApplyAttack.pas` shared target $005B2030),
    // so `AttackRoll(0, tohit)` deals nothing and its panel is omitted; the strike halts here if it
    // ever books damage.
    const gaze = kind === 'gaze';
    if (gaze && card.phase_at[j] !== 6) {
      const strike = riders.findIndex(rider => rider.key === 'melee');
      if (strike !== -1) {
        const mass = riders[strike].dist;
        if (Math.abs((mass[0] || 0) - 1) > 1e-12) {
          throw new Error(`Caster card: the ${CASTER_ATTACK_NAMES[card.phase_at[j]]} call's `
            + 'strength-0 strike books damage.');
        }
        riders.splice(strike, 1);
      }
    }
    const titled = CASTER_NATIVE_CARD_RIDERS.filter(({ key }) => riders.some(rider =>
      rider.key === key) && !(gaze && (key === 'stoningGaze' || key === 'deathGaze')));
    let labels;
    if (exchange) {
      labels = casterExchangeLabels(first, first ? melee === 1 : melee === 2, titled);
    } else {
      const attack = casterCardCallName(card, j);
      const base = gaze ? (card.phase_at[j] === 6 ? 'Doom Gaze' : null) : attack;
      labels = { label: phaseTitle((gaze ? `${sideName(source)} ` : '') + attack, titled),
        attackLabels: base ? { [source === 0 ? 'b' : 'a']: base } : {} };
    }
    phases.push({ kind, ...labels,
      sides: { a: { dist: dist(j, 0), destroyed: destroyed(j, 0) },
        b: { dist: dist(j, 1), destroyed: destroyed(j, 1) } },
      riders });
  }
  if (step !== steps) {
    throw new Error(`Caster card: the call records book ${step} of the plan's ${steps} steps.`);
  }
  return phases;
}

// --- The click's chains ---

// The realms a resistance roll names (`Combat.ApplyAttack.pas`'s realm constants,
// native/caster/apply_attack.c), by the names the card heads a chain with; 0 names none.
const CASTER_REALM_NAMES = Object.freeze({ 0: null, 1: 'nature', 2: 'sorcery', 3: 'chaos',
  4: 'life', 5: 'death' });

// What a step's rows read (native_click_step_consults, native/caster/click.c): its strike rolls
// against its call's effective defense, and its `DamageSpell` against the spell's.
const CASTER_CLICK_CONSULTS = Object.freeze({ STRIKE: 1, SPELL: 2 });

// The chains of the plan's steps, from the trace `entries` of a traced `native_click_plan`
// (nativeTrace, `native_module.js`), by step (its TRACE_SLOT tag), in `version`: each step's
// effective-defense chain of its `ApplyAttack` call (`defense`, its EffectiveDefense call), the
// effective-resistance chain of each of the call's resistance rolls (`rolls`, each
// `{ roll, riders, realm, chain }`: the roll and card riders its TRACE_ROLL tag names, the realm
// GetEffectiveResistance was asked, and the chain, ending on the threshold its ResistanceRoll
// adds the save to), and its `DamageSpell`'s effective-defense chain (`spell`). A step whose call
// made none of them has no entry, nor has a `DamageSpell` that Magic Immunity ends. The chains
// have the stat chains' shape (dosValueChain, `dos_card.js`). Routine calls that trace no value
// are passed over; any other halts.
function casterClickChains(entries, version) {
  const groups = [];
  let depth = 0;
  let slot = null;
  let tag = null;
  for (const entry of entries) {
    if (entry.kind === 'STORE' || entry.kind === 'STATED') continue;
    if (entry.kind === 'SLOT' || entry.kind === 'ROLL') {
      if (depth !== 0 || tag) throw new Error(`Caster click trace: a ${entry.kind} tag inside a call.`);
      if (entry.kind === 'SLOT') slot = entry.slot;
      else tag = { roll: entry.roll, riders: entry.riders };
      continue;
    }
    if (depth === 0) {
      if (entry.kind !== 'ENTER') {
        throw new Error(`Caster click trace: a ${entry.kind} entry outside a routine call.`);
      }
      if (tag && entry.routine !== 'ResistanceRoll') {
        throw new Error('Caster click trace: a roll tag is not followed by its ResistanceRoll.');
      }
      groups.push({ routine: entry.routine, slot, tag, values: [] });
      tag = null;
    }
    if (entry.kind === 'ENTER') depth++;
    else if (entry.kind === 'LEAVE') depth--;
    else if (entry.kind === 'VALUE') groups[groups.length - 1].values.push(entry);
    else throw new Error(`Caster click trace: a ${entry.kind} entry is not expected here.`);
  }
  if (tag || depth !== 0) throw new Error('Caster click trace: a roll tag or call is left open.');
  const steps = [];
  const stepOf = group => {
    if (group.slot === null) {
      throw new Error(`Caster click trace: ${group.routine} is traced before the first step.`);
    }
    return steps[group.slot] || (steps[group.slot] = { defense: null, rolls: [], spell: null });
  };
  const only = (values, quantity) => values.filter(entry => entry.quantity === quantity);
  for (const group of groups) {
    const { routine, values } = group;
    if (routine === 'ResistanceRoll') {
      if (!group.tag) throw new Error('Caster click trace: a ResistanceRoll call is not tagged.');
      const realm = only(values, 'realm');
      const resistance = only(values, 'resistance');
      if (realm.length !== 1 || !resistance.length
          || !Object.hasOwn(CASTER_REALM_NAMES, realm[0].value)) {
        throw new Error('Caster click trace: a ResistanceRoll call traces no one realm and '
          + 'resistance.');
      }
      const result = resistance[resistance.length - 1].value;
      const saves = only(values, 'save').map(term => ({ ...term, value: result + term.value }));
      stepOf(group).rolls.push({ roll: group.tag.roll, riders: group.tag.riders,
        realm: CASTER_REALM_NAMES[realm[0].value],
        chain: dosValueChain([...resistance, ...saves], version) });
    } else if (routine === 'DamageSpell' && !values.length) {
      // Magic Immunity's exit ($005C12E5..$005C133D) leaves before EffectiveDefense: the call
      // reads no defense, and native_click_step_consults reads none of it.
      continue;
    } else if (routine === 'EffectiveDefense' || routine === 'DamageSpell') {
      const step = stepOf(group);
      const key = routine === 'EffectiveDefense' ? 'defense' : 'spell';
      if (step[key]) throw new Error(`Caster click trace: step ${group.slot} has two ${key} chains.`);
      step[key] = dosValueChain(only(values, 'defense'), version);
    } else if (values.length) {
      throw new Error(`Caster click trace: ${routine} traces values outside the click's chains.`);
    }
  }
  return steps;
}

// The rider rows `rows` of side `source`'s (0 for A) call record of kind `kind`
// (casterNativeCardRiderRows), each with its hover chains where it has any, and the side they are
// about, the call's target, from its step's chains `chains` (casterClickChains) and what its rows
// read, `consults` (CASTER_CLICK_CONSULTS): each resistance chain on every rider its roll's tag
// names; on the base-roll slot (`melee`), the call's effective defense where its strike reads it,
// or, on a Wall of Fire record, the spell's; and on Immolation the spell's where it reads it.
function casterRidersWithChains(rows, kind, source, chains, consults) {
  if (!rows.length) return rows;
  const subject = source === 0 ? 'b' : 'a';
  const byKey = {};
  const add = (key, record) => (byKey[key] = byKey[key] || []).push(record);
  const need = (chain, what) => {
    if (!chain) throw new Error(`Caster card: a ${kind} record reads its ${what} untraced.`);
    return chain;
  };
  for (const { riders, realm, chain } of chains ? chains.rolls : []) {
    CASTER_NATIVE_CARD_RIDERS.forEach(({ key }, r) => {
      if (riders & (1 << r)) add(key, { quantity: 'resistance', realm, chain });
    });
  }
  if (consults & CASTER_CLICK_CONSULTS.STRIKE) {
    add('melee', { quantity: 'defense', realm: null,
      chain: need(chains && chains.defense, 'effective defense') });
  }
  if (consults & CASTER_CLICK_CONSULTS.SPELL) {
    add(kind === 'wall_of_fire' ? 'melee' : 'immolation', { quantity: 'defense', realm: null,
      chain: need(chains && chains.spell, "spell's effective defense") });
  }
  return rows.map(row => (byKey[row.key] ? { ...row, chains: byKey[row.key], chainSubject: subject }
    : row));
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
// post-combat category distributions. A refused click runs no phase. `plan` holds the steps'
// chains and what each step's rows read (casterNativeCardPhases).
function casterNativeCardResult(card, outcome, ranged, plan) {
  const side = k => ({ remainingHp: card.start_hp[k], hitsPerFigure: card.hits[k],
    figures: Math.max(0, card.figures[k] - Math.floor(card.damage[k] / card.hits[k])),
    damage: casterNativeCardMetric(card, k, 'damage'), destroyed: card.destroyed[k],
    categories: Object.fromEntries(Object.entries(COMBAT_CATEGORY_METRICS)
      .map(([key, name]) => [key, casterNativeCardMetric(card, k, name)])) });
  const refused = !!(outcome.refusal || outcome.invalid.length);
  return { refusal: outcome.refusal, invalid: outcome.invalid,
    exchange: refused ? null : { ranged }, sides: { a: side(0), b: side(1) },
    phases: casterNativeCardPhases(card, plan) };
}

// Why a click that reaches a native gap (SOLVE_NATIVE_GAP) is unsupported.
const CASTER_NATIVE_GAP_REASON = 'A unit has 0 hit points per figure, which the click divides by.';

// The click distance the globals `globals` state: the Ranged attack distance for a ranged click,
// 3 to 9, whose 3 states any distance up to 3 (`click_squares`, native/caster/click.c), and 1,
// adjacent, for a melee one. A distance the control does not offer halts.
function casterClickDistance(globals) {
  if (!globals.rangedCheck) return 1;
  const distance = numberControlEntry(fieldNumberRange(globalField('rangedDist'), globals.version),
    globals.rangedDist);
  if (distance === null) {
    throw new Error(`Caster click: Ranged attack distance ${JSON.stringify(globals.rangedDist)} is `
      + `not one ${globals.version} offers.`);
  }
  return distance;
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
      casterClickDistance(globals), 1]);
    // The plan's trace, read before another call into the module begins a run.
    const chains = casterClickChains(nativeTrace(wasm), globals.version);
    const consults = Array.from({ length: wasm.native_click_step_count() },
      (_, k) => nativeCall(wasm, 'native_click_step_consults', [k]));
    if (chains.length > consults.length) {
      throw new Error(`Caster card: the plan's trace tags step ${chains.length - 1} of `
        + `${consults.length}.`);
    }
    const outcome = plan === 1
      ? casterClickOutcome(wasm.native_click_refusal_site() >>> 0, !!globals.rangedCheck)
      : { refusal: null, invalid: [] };
    const status = nativeCall(wasm, 'native_click_card');
    const SOLVE = NATIVE_STATUS.solve;
    if (status === SOLVE.CAPACITY) {
      return { unsupported: ['The exact calculation of this attack needs more memory than the '
        + 'calculator has.'] };
    }
    if (status === SOLVE.NATIVE_GAP) return { unsupported: [CASTER_NATIVE_GAP_REASON] };
    if (status !== SOLVE.OK) {
      const name = Object.keys(SOLVE).find(key => SOLVE[key] === status);
      throw new Error(`Caster card: solve status ${name || status}.`);
    }
    return casterNativeCardResult(casterNativeCardRead(wasm), outcome,
      !!wasm.native_click_ranged(), { chains, consults });
  } catch (error) {
    if (!error.combatSupportGap) throw error;
    return { unsupported: [error.message] };
  }
}

// One prepared unit's displayed stats, read off its calculated record as preparation left it, the
// record the click reads, its unit type (`unittype`) and its stat chains (casterStatChains,
// `caster_prepare.js`).
function casterPreparedStatView(prepared) {
  const k = CASTER_CARD_UNIT[prepared.side];
  const unit = prepared.state.Units[k];
  const base = prepared.state.BaseUnits[k];
  return { figs: unit.figures, atk: unit.attack, rtb: unit.rangedtype > 0 ? unit.ranged : 0,
    def: unit.defense, res: unit.resistance, hp: unit.hp + unit.bonushp, unittype: unit.unittype,
    dmg: base.Totaldamage, modifierTraces: prepared.modifierTraces };
}

// Both cards' prepared stat views (casterPreparedStatView), or why either card is not prepared,
// or, where both are, the invalid matchup their fixed settings state (`context.invalid`,
// casterCreatePreparationContext), which refuses the matchup alone.
function casterPreparedStats({ a, b }) {
  if (!a.supported || !b.supported) return { supported: false, ...preparationReasons([a, b]) };
  if (a.context.invalid.length) {
    return { supported: false, unsupported: [], invalid: a.context.invalid };
  }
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

// --- The matrix ---

// A prepared unit as a matrix worker returns it to the page (casterPrepareUnit): the engine state
// its preparation left, as bytes (`state`, CasterEngineState); whether it has a ranged attack the
// ranged matrix lists it by (`ranged`: casterPreparedStatView's ranged strength, which a
// `Units.rangedtype` of 0 or less zeroes); and `key`, the FNV-1a hash of its packed preparation
// input, from which a sampled cell's seed is derived (click_matrix_seed, native/caster/matrix.c).
// Or why it is not prepared: the inputs the port does not execute (`unsupported`) and the invalid
// matchup (`invalid`).
function casterNativePreparedUnit(prepared) {
  if (!prepared.supported) {
    return { supported: false, unsupported: prepared.unsupported, invalid: prepared.invalid };
  }
  const unit = prepared.state.Units[CASTER_CARD_UNIT[prepared.side]];
  return casterPackedUnit(prepared.stateBytes, unit.rangedtype, unit.ranged, prepared.inputBytes);
}

// A supported prepared unit as a worker returns it: its engine state's bytes `stateBytes`,
// whether its calculated record's `rangedtype` and `ranged` give it a ranged attack (the stat
// view's `rtb`, casterPreparedStatView), and the key of its packed preparation input
// `inputBytes` (casterNativeRun).
function casterPackedUnit(stateBytes, rangedtype, ranged, inputBytes) {
  return { supported: true, unit: { state: stateBytes, ranged: rangedtype > 0 && ranged > 0,
    key: casterFnv1a(2166136261, inputBytes) } };
}

// The 32-bit FNV-1a hash of the bytes `bytes`, continued from `hash`.
function casterFnv1a(hash, bytes) {
  let h = hash >>> 0;
  for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 16777619) >>> 0;
  return h;
}

// The input region's bytes: each supported row's engine state (casterNativePreparedUnit), of
// `aUnits` and then `bUnits`, at the engine state's alignment, with each row's key; a null row has
// no struct and a null offset. The click's own settings are read off the context's globals when
// each batch of cells is made (casterNativeMatrixCells).
function casterNativeInputImage(context, aUnits, bUnits) {
  if (!context.supported || !casterClickSupported(context.globals.version)) {
    throw new Error('Native matrix input requires a supported context of a version whose click '
      + 'the module resolves');
  }
  const { size, align } = CASTER_NATIVE_ENGINE_STATE;
  const stride = Math.ceil(size / align) * align;
  const count = [...aUnits, ...bUnits].filter(unit => unit !== null).length;
  const bytes = new Uint8Array(count * stride);
  let next = 0;
  const place = units => units.map(unit => {
    if (unit === null) return null;
    if (!nativeIsBytes(unit.state) || unit.state.length !== size) {
      throw new Error('Native matrix input: a unit is not one CasterEngineState.');
    }
    bytes.set(unit.state, next);
    next += stride;
    return next - stride;
  });
  const keys = units => units.map(unit => (unit === null ? null : unit.key));
  return { bytes: bytes.buffer, offsets: { a: place(aUnits), b: place(bUnits) },
    keys: { a: keys(aUnits), b: keys(bUnits) } };
}

// The matrix of the input region `image` (casterNativeInputImage), loaded into the region `wasm`
// reserves (native_input_reserve): each row's unit pointer, null where the row has no struct, each
// row's key, and the cells of a list of attacker and defender rows (casterNativeMatrixCells).
function casterNativeMatrixLoad(wasm, image) {
  const { bytes, offsets, keys } = image;
  if (!nativeIsBytes(bytes, 'ArrayBuffer') || !offsets || !keys) {
    throw new Error('Native matrix input: the image is not bytes, offsets and keys.');
  }
  const base = wasm.native_input_reserve(bytes.byteLength);
  if (!base) {
    throw new Error(`Native matrix input: the module cannot reserve ${bytes.byteLength} bytes`);
  }
  if (base % CASTER_NATIVE_ENGINE_STATE.align) {
    throw new Error('Native matrix input: the input region is misaligned');
  }
  new Uint8Array(wasm.memory.buffer, base, bytes.byteLength).set(new Uint8Array(bytes));
  const pointer = offset => (offset === null ? null : base + offset);
  const matrix = { unitPointers: { a: offsets.a.map(pointer), b: offsets.b.map(pointer) }, keys,
    cells: (pairs, context, options) => casterNativeMatrixCells(wasm, matrix, pairs, context,
      options) };
  return matrix;
}

// Each CasterMatrixCell member's offset in its cell, by name; every member is 4- or 8-aligned.
const CASTER_MATRIX_CELL_AT = Object.freeze(Object.fromEntries(
  CASTER_NATIVE_MATRIX_CELL.members.map(member => [member.name, member.offset])));

// The cells of the loaded matrix `matrix` (casterNativeMatrixLoad) at `pairs`, each an attacker
// row's and a defender row's index, run in the module's batch area (native_click_matrix_cells,
// native/caster/matrix.c), MATRIX_BATCH_CAP cells to a call. Each cell's click is made as the
// card makes it (casterNativeCardResolve): each row's engine state kept as its card's, and the
// click planned at the globals' distance with the matrix's kind of attack, `isRanged`, which the
// globals' Ranged attack control states. An admitted click's means are solved exactly within
// `exactTimeoutMs` of the solve's start (none where undefined); where the solve stops at the
// deadline or at memory, the same plan is sampled ENGINE_MATRIX_SAMPLES times from the cell's seed
// and the means taken over the sampled bank. A halt ends the call in the cell it halted in, which
// is that cell's error, and the batch resumes after it.
// The cells are read once the batch has run (casterMatrixCellOutcome). Under an invalid matchup
// the fixed settings state (`context.invalid`), every cell is that invalid matchup, and no click
// is made.
function casterNativeMatrixCells(wasm, matrix, pairs, context, { isRanged, exactTimeoutMs }) {
  const { globals } = context;
  if (!!globals.rangedCheck !== isRanged) {
    throw new Error('Caster matrix: the globals state another kind of attack than the matrix.');
  }
  if (context.invalid.length) return pairs.map(() => ({ invalid: context.invalid }));
  const { MATRIX_BATCH_CAP } = CASTER_NATIVE_MATRIX_INDEX;
  const at = CASTER_MATRIX_CELL_AT;
  const words = CASTER_NATIVE_MATRIX_CELL.size / 4;
  const distance = casterClickDistance(globals);
  const args = [isRanged ? 1 : 0, distance, exactTimeoutMs === undefined ? -1 : exactTimeoutMs,
    ENGINE_MATRIX_SAMPLES];
  const base = wasm.native_click_matrix_batch();
  const outcomes = new Array(pairs.length);
  for (let first = 0; first < pairs.length; first += MATRIX_BATCH_CAP) {
    const count = Math.min(MATRIX_BATCH_CAP, pairs.length - first);
    const input = new Uint32Array(wasm.memory.buffer, base, count * words);
    for (let k = 0; k < count; k++) {
      const [attackerIndex, defenderIndex] = pairs[first + k];
      const cell = k * words;
      input[cell + at.attacker / 4] = matrix.unitPointers.a[attackerIndex];
      input[cell + at.defender / 4] = matrix.unitPointers.b[defenderIndex];
      input[cell + at.attacker_key / 4] = matrix.keys.a[attackerIndex];
      input[cell + at.defender_key / 4] = matrix.keys.b[defenderIndex];
    }
    const errors = new Array(count).fill(null);
    for (let from = 0; from < count;) {
      try {
        nativeCall(wasm, 'native_click_matrix_cells', [from, count, ...args]);
        from = count;
      } catch (error) {
        const halted = wasm.native_click_matrix_at();
        if (halted < from || halted >= count) throw error;
        errors[halted] = error;
        from = halted + 1;
      }
    }
    // The module's memory can grow while the batch runs, so the cells are read through views
    // made after it.
    const int32 = new Int32Array(wasm.memory.buffer, base, count * words);
    const float64 = new Float64Array(wasm.memory.buffer, base, count * words / 2);
    for (let k = 0; k < count; k++) {
      outcomes[first + k] = casterMatrixCellOutcome(int32, float64, k * words, errors[k],
        isRanged);
    }
  }
  return outcomes;
}

// The outcome of the batch cell at word `cell` of the views `int32` and `float64` of the batch
// area (CasterMatrixCell), which halted with `halt` where not null. A refused click is its
// statement (casterClickOutcome), `{ refusal }` or `{ invalid }`. An admitted click is
// `{ means, caps, sampled, solveStatus, solveMs, sampleMs }`: each side's mean net HP loss and its
// HP at the start of the attack, whether it was sampled, the exact solve's status by name, and the
// milliseconds of the solve and of the sample with the means over its bank (0 where not sampled).
// A support gap the module reaches, or a native gap, is `{ unsupported }`; any other halt, and any
// other status, is the cell's `{ error }`.
function casterMatrixCellOutcome(int32, float64, cell, halt, isRanged) {
  const SOLVE = NATIVE_STATUS.solve;
  const at = CASTER_MATRIX_CELL_AT;
  const word = name => int32[cell + at[name] / 4];
  try {
    if (halt) throw halt;
    const plan = word('plan');
    if (plan === CASTER_CLICK_STATUS.REFUSED) {
      const { refusal, invalid } = casterClickOutcome(word('refusal_site') >>> 0, isRanged);
      return invalid.length ? { invalid } : { refusal };
    }
    if (plan !== CASTER_CLICK_STATUS.ADMITTED) throw new Error(`Caster matrix: plan status ${plan}.`);
    if (!!word('ranged') !== isRanged) {
      throw new Error(`Caster matrix: the module admitted a ${isRanged ? 'melee' : 'ranged'} click.`);
    }
    const solve = word('solve');
    let status = solve;
    const sampled = status === SOLVE.DEADLINE || status === SOLVE.CAPACITY;
    if (sampled) {
      status = word('sample_status');
      if (status === SOLVE.OK) status = word('means_status');
    }
    if (status === SOLVE.NATIVE_GAP) return { unsupported: [CASTER_NATIVE_GAP_REASON] };
    if (status !== SOLVE.OK) {
      const name = Object.keys(SOLVE).find(key => SOLVE[key] === status);
      throw new Error(`Caster matrix: solve status ${name || status}.`);
    }
    const mean = cell / 2 + at.mean / 8;
    const startHp = cell + at.start_hp / 4;
    return { means: [float64[mean], float64[mean + 1]], caps: [int32[startHp], int32[startHp + 1]],
      sampled, solveStatus: Object.keys(SOLVE).find(key => SOLVE[key] === solve),
      solveMs: float64[cell / 2 + at.solve_ms / 8], sampleMs: float64[cell / 2 + at.sample_ms / 8] };
  } catch (error) {
    return error.combatSupportGap ? { unsupported: [error.message] } : { error: error.message };
  }
}
