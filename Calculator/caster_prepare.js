// One card's preparation in the Caster module, and the engine state it leaves.
'use strict';

// The bytes of the preparation input `source` (CasterPreparation's members by name).
function casterNativePreparationBytes(source) {
  const view = new DataView(new ArrayBuffer(CASTER_NATIVE_PREPARATION.size));
  nativePack(CASTER_NATIVE_PREPARATION, source, view, 0);
  return new Uint8Array(view.buffer);
}

// The engine state `wasm`'s last preparation left (CasterEngineState, at native_prep_state), each
// member as nativeReadStruct reads it, the stated tiles only (tile_count).
function casterNativeEngineState(wasm) {
  const state = nativeReadStruct(new DataView(wasm.memory.buffer), wasm.native_prep_state(),
    CASTER_NATIVE_ENGINE_STATE);
  return { ...state, Map: state.Map.slice(0, state.tile_count),
    TileCityCount: state.TileCityCount.slice(0, state.tile_count) };
}

// The module run of the preparation input `source` of `version`, traced or not: the engine state
// it leaves (casterNativeEngineState) and, traced, its log and terms (nativeLog). A halt throws
// its error (nativeCall); the engine state it leaves is then still `wasm`'s, which `onHalt`, where
// given, receives before the error is thrown; a halted run leaves no log.
function casterNativeRun(source, version, { trace = false, onHalt = null } = {}) {
  const wasm = nativeEngineRoutines(version);
  const bytes = casterNativePreparationBytes(source);
  new Uint8Array(wasm.memory.buffer, wasm.native_prep_input(), bytes.length).set(bytes);
  try {
    nativeCall(wasm, 'native_prepare_unit', [trace ? 1 : 0]);
  } catch (error) {
    if (onHalt) onHalt(casterNativeEngineState(wasm));
    throw error;
  }
  return { state: casterNativeEngineState(wasm), ...(trace ? nativeLog(wasm) : {}) };
}

// The invalid matchup the preparation `state` (casterNativeEngineState) of the card on `side`,
// whose Damage Taken is `damage`, leaves: where the Damage Taken killed the unit (`dead`, which
// `Dealdamage` sets, apply_card_damage in native/caster/prepare.c), it could not make or receive
// the click. Empty where none.
function casterPreparationInvalid(state, side, damage) {
  if (!state.BaseUnits[CASTER_CARD_UNIT[side]].dead) return [];
  return [{ reason: `the ${side === 'a' ? 'Attacker' : 'Defender'} has no hit points left: `
    + `Damage Taken ${damage} destroys every figure`, test: 'Damage Taken', site: null,
  detail: 'The Damage Taken ruling (CLAUDE.md, *Rulings*): the damage leaves the unit no figure '
    + 'standing at the click.' }];
}

// One card's unit, prepared, or why not (`supported`, `unsupported`, `invalid`), for the card
// `state` on `side` under `context` (casterCreatePreparationContext).
function casterPrepareUnit(state, side, context, options = {}) {
  const input = casterPreparationInput(state, side, context);
  if (!input.supported) {
    return { supported: false, side, context, unsupported: input.unsupported, invalid: [] };
  }
  const run = casterNativeRun(input.source, context.globals.version, { trace: !!options.trace });
  const invalid = casterPreparationInvalid(run.state, side, input.source.damage);
  return { supported: !invalid.length, side, context, unsupported: [], invalid,
    requests: casterRequestOutcomes(input.requests, run.state, side), ...run };
}

// The outcomes of the requests `keys` (casterPreparationInput's `requests`, in the order the
// preparation input packs them) on the card `side`, from the engine state `state` its
// preparation left (native/caster/requests.c): each request's key and side (null for a marked
// global), its caster player, whether it ran as an overland cast, and either `stored: true` or
// `refused`, the address of the admission test that refused it. A request not run halts: every
// request the module is given runs in a stage.
function casterRequestOutcomes(keys, state, side) {
  const OUTCOME = Object.fromEntries(CASTER_REQUEST_OUTCOMES.map((name, code) => [name, code]));
  const outcomes = keys.map((key, i) => {
    const row = COM2_REQUESTS.find(entry => entry.key === key);
    const head = { key, side: row.addresses === 'global' ? null : side,
      caster: state.outcome_caster[i], overland: !!state.outcome_overland[i] };
    const code = state.outcome[i];
    if (code === OUTCOME.STORED) return { ...head, stored: true };
    if (code === OUTCOME.REFUSED) return { ...head, stored: false, refused: state.outcome_site[i] };
    throw new Error(`Caster preparation: request '${key}' has the outcome ${code}.`);
  });
  for (let i = keys.length; i < state.outcome.length; i++) {
    if (state.outcome[i] !== OUTCOME.NOT_RUN) {
      throw new Error(`Caster preparation: the module reports an outcome for request ${i}, past `
        + `the ${keys.length} requested.`);
    }
  }
  return outcomes;
}

// The reason a request was refused, by the address of the test that refused it
// (`SpellInvalidConditions` and `ValidUnitSpellTarget`, native/caster/spelltargeting.c;
// `CombatSpellEffect` and `WarpCreatureEffect`, native/caster/combat_spells.c): each a function of
// the request's control label. A refusal at another site halts.
const CASTER_REQUEST_REFUSALS = Object.freeze({
  0x0053DBF7: name => `${name} can be cast only on its caster's own units`,
  0x0053DCCF: name => `only normal units may have ${name} cast on them, and this unit's type is `
    + 'Fantastic',
  0x0053DF7B: name => `${name} cannot be cast on a hero`,
  0x0053DDAC: name => `${name} cannot be cast on a unit whose experience already reaches Elite`,
  0x0053E09A: name => `this unit already has ${name}`,
  0x0053E138: name => `${name} cannot be cast on a unit with Magic Immunity`,
  0x0053E173: name => `${name} cannot be cast on a unit with Missile Immunity`,
  0x0053E20F: name => `${name} cannot be cast on a unit that already flies with at least 6 `
    + 'movement points',
  0x0053E2D2: name => `${name} cannot be cast on a unit with Magic Immunity`,
  0x0053E443: name => `${name} cannot be cast on a unit with Immolation`,
  0x0053E481: name => `${name} cannot be cast on a unit with Illusion Immunity`,
  0x0053E4BF: name => `${name} cannot be cast on a unit with Cause Fear`,
  0x0053E4FA: name => `${name} cannot be cast on a unit with Invisibility`,
  0x0053E5A4: name => `${name} cannot be cast on a unit that already has Weapon Immunity and is `
    + 'Non-Corporeal',
  0x0065978B: name => `${name} cannot be cast while its caster holds Holy Arms`,
  0x006594CC: name => `${name} needs a normal unit of its caster's own army to cast on, and this `
    + "unit's type is Fantastic",
  0x00659458: name => `${name} needs a normal unit of the enemy army to cast on, and this unit is `
    + 'Fantastic',
  0x0053DD2A: name => `only normal units may have ${name} cast on them, and this unit is Fantastic`,
  0x0053E36D: name => `this unit already has every outcome of ${name}`,
  0x0053E6AE: name => `${name} cannot be cast on a unit with Cold Immunity`,
  0x0053E709: name => `${name} cannot be cast on a unit with Fire Immunity`,
  0x0053E764: name => `${name} cannot be cast on a unit with Poison Immunity`,
  0x0053E7BF: name => `${name} cannot be cast on a Non-Corporeal unit`,
  0x0053E81A: name => `${name} cannot be cast on a unit with Stoning Immunity`,
  0x0053E875: name => `${name} cannot be cast on a unit with Death Immunity`,
  0x0053E8D0: name => `${name} cannot be cast on a unit with Cold Immunity`,
  0x0053E951: name => `${name} cannot be cast on a unit with Illusion Immunity`,
  0x0053E9AC: name => `${name} cannot be cast on a unit with Magic Immunity`,
  // `CombatSpellEffect`'s resistance roll, as the Rulings take it (native/caster/combat_spells.c).
  0x005CA0EC: () => "no roll of the die can let this curse land: the unit's resistance to it, "
    + "with the spell's modifier, is 10 or more",
  // `WarpCreatureEffect`'s draw, which never picks an outcome the unit already has.
  0x005C8E8D: name => `this unit already has every outcome of ${name}`,
  0x005C8EDB: name => `this unit already has ${name}`,
  0x0053DD65: name => `only normal units may have ${name} cast on them, and this unit's type is `
    + 'Fantastic',
  0x0053E408: () => 'this unit already has a Chaos Channels outcome',
  0x0053DFB9: name => `${name} cannot be cast on a unit that founds outposts`,
  // Destiny's `RemoveNormalUniteffects` call, which clears a Chaos Channels outcome cast before it.
  0x005C4E6B: name => `Destiny, cast after ${name}, removes it`,
  // The tests of Chaos Channels' draw (`ChaosChannelsEffect`), which no draw passes for the
  // outcome the control states (CLAUDE.md, *Rulings*).
  0x005C41C7: name => `${name} is never drawn for a unit that already flies`,
  0x005C4234: name => `${name} is never drawn for a unit that has Fire Breath`,
  0x005C4275: name => `${name} is never drawn for a unit with a ranged attack`,
  // The raising's tests, which the Undead marker and Animated earlier's Necromancy way pass
  // (CLAUDE.md, *Rulings*; `Combatend`, F867.evidence.md T2 and T3).
  0x005B64F9: name => `${name} states a raising after combat, which skips a Non-Corporeal unit`,
  0x005B652B: name => `${name} states a raising after combat, which skips a unit with Death `
    + 'Immunity',
  0x005B655D: name => `${name} states a raising after combat, which skips a unit with Magic `
    + 'Immunity',
  0x005B6657: name => `${name} states a raising after combat, which skips a hero`,
  0x005B5A11: name => `${name} states Necromancy's raising, which skips a hero`,
  // `GetReviveTargets`' Animate Dead tests, which Animated earlier's Animate Dead way passes.
  0x005BF2EC: name => `${name} states an Animate Dead return, which skips a hero`,
  0x005BF31E: name => `${name} states an Animate Dead return, which skips a Combat Summoned unit`,
  0x005BF350: name => `${name} states an Animate Dead return, which skips an Undead unit`,
  0x005BF3B0: name => `${name} states an Animate Dead return, which skips another player's unit `
    + 'with Magic Immunity',
});

// The no-effect marks of the prepared cards `prepared` (casterPrepareCards), each
// `{ side, control, message }`: each request a supported card's preparation refused, explained by
// the test that refused it (CASTER_REQUEST_REFUSALS). The cards and globals are not read again:
// the click, which would judge the other marked controls, is not ported.
function casterNoEffectMarks(stateA, stateB, globals, prepared) {
  const labels = controlTable(globals.version);
  return ['a', 'b'].flatMap(side => (prepared[side].supported ? prepared[side].requests : []))
    .filter(outcome => !outcome.stored).map(outcome => {
      const reason = CASTER_REQUEST_REFUSALS[outcome.refused];
      if (!reason) {
        throw new Error(`casterNoEffectMarks: request '${outcome.key}' was refused at `
          + `$${outcome.refused.toString(16).toUpperCase()}, which the table does not explain.`);
      }
      const row = labels.panel.get(outcome.key) || labels.globals.get(outcome.key);
      return { side: outcome.side, control: outcome.key,
        ...noEffectExplanation(`No effect: ${reason(row.label)}.`) };
    });
}

// Both cards' units, prepared (casterPrepareUnit), under the context the globals state.
function casterPrepareCards(stateA, stateB, globals, options = {}) {
  const context = casterCreatePreparationContext(stateA, stateB, globals);
  return { a: casterPrepareUnit(stateA, 'a', context, options),
    b: casterPrepareUnit(stateB, 'b', context, options) };
}
