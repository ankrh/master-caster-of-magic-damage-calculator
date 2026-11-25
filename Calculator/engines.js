// The page's dispatch by engine: the routines the page and its workers call to prepare a version's
// cards and resolve its click, from the engine serving the version (nativeEngineOf,
// `native_module.js`). A version no engine serves executes nothing, and neither does an engine
// whose versions have no support table.
'use strict';

// The reason a click a version's engine does not resolve is unsupported.
const ENGINE_CLICK_NOT_PORTED = 'The attack is not calculated for this version yet: its click is '
  + 'not ported.';

// The samples a matrix cell whose exact solve stopped is estimated from, of the same plan.
const ENGINE_MATRIX_SAMPLES = 100000;

// Why the prepared units `units` (`prepareUnit`) are not all prepared: the inputs the port does
// not execute (`unsupported`), each once, and the invalid matchup's statements (`invalid`), each
// once: a statement of the fixed settings refuses every card's preparation alike.
function preparationReasons(units) {
  const unprepared = units.filter(unit => !unit.supported);
  const invalid = new Map(unprepared.flatMap(unit => unit.invalid)
    .map(statement => [JSON.stringify(statement), statement]));
  return { unsupported: [...new Set(unprepared.flatMap(unit => unit.unsupported))],
    invalid: [...invalid.values()] };
}

// The routines of a version that executes nothing: no unit is prepared, so no click is resolved
// and no matrix input is built.
const ENGINE_NO_ROUTINES = (() => {
  const none = what => () => {
    throw new Error(`Engine dispatch: a version that executes nothing has no ${what}.`);
  };
  const contextFromFacts = (factsA, factsB, globals) => ({ supported: false, globals,
    unsupported: [`${globals.version} is not ported yet`] });
  const createContext = (stateA, stateB, globals) => contextFromFacts({}, {}, globals);
  const prepareUnit = (state, side, context) => ({ supported: false, side, context,
    unsupported: context.unsupported, invalid: [] });
  return Object.freeze({
    createContext,
    contextFacts: () => ({}),
    contextFromFacts,
    prepareUnit,
    prepareCards: (stateA, stateB, globals) => {
      const context = createContext(stateA, stateB, globals);
      return { a: prepareUnit(stateA, 'a', context), b: prepareUnit(stateB, 'b', context) };
    },
    preparedUnit: prepared => ({ supported: false, unsupported: prepared.unsupported,
      invalid: prepared.invalid }),
    matrixUnit: (state, side, context) => {
      const { unsupported, invalid } = prepareUnit(state, side, context);
      return { supported: false, unsupported, invalid };
    },
    preparedStats: ({ a, b }) => ({ supported: false, ...preparationReasons([a, b]) }),
    hasRangedAttack: none('prepared unit'),
    clickSupported: () => false,
    card: prepared => {
      const { unsupported, invalid } = preparationReasons([prepared.a, prepared.b]);
      return { supported: false, unsupported, invalid, stats: null };
    },
    inputImage: none('matrix input'),
    matrixLoad: none('matrix input'),
    noEffectMarks: () => [],
    grantedAbilities: () => [],
    matchupNoEffectJudgements: () => [],
    writeCause: none('write cause'),
  });
})();

// The routines of each engine, under the names the page calls them by:
// - createContext(stateA, stateB, globals): the fixed settings both cards are prepared under,
//   contextFromFacts(factsA, factsB, globals) of each card's contextFacts(state, side, version):
//   what the fixed settings read of that card, as JSON, so that the matrix decides them per pair
//   of rows from each row's facts alone;
// - prepareUnit(state, side, context, options): one card's unit, prepared, or why not
//   (`supported`, `unsupported`, `invalid`); prepareCards(stateA, stateB, globals, options): both;
// - preparedUnit(prepared): a prepared unit as a worker returns it to the page;
//   matrixUnit(state, side, context): the same of the card's untraced preparation,
//   preparedUnit(prepareUnit(state, side, context)), which an engine may make reading less;
// - preparedStats(prepared): both cards' stat views, or why either is not prepared;
// - hasRangedAttack(unit): whether a worker's prepared unit has a ranged attack the ranged
//   matrix lists it by;
// - clickSupported(version): whether the engine's module resolves the version's click;
// - card(prepared): the card the page shows;
// - inputImage(context, aUnits, bUnits) and matrixLoad(wasm, image): the matrix's input region,
//   and the matrix it loads into the module, `{ unitPointers, cells }`, whose
//   cells(pairs, context, { isRanged, exactTimeoutMs }) are the clicks of the cells `pairs`, each
//   `[attackerIndex, defenderIndex]`: each `{ unsupported }`, `{ invalid }`, `{ refusal }`,
//   `{ means, caps, sampled }`, or `{ error }`, the message of a halt in that cell;
// - noEffectMarks, grantedAbilities and matchupNoEffectJudgements: the controls with no effect
//   on the attack, and the facts a card has at the click that its controls do not state;
// - writeCause(key, version): what a chain names the write cause `key` by in `version`, its
//   `label`, and whether it holds the value to a bound (`bound`).
const ENGINE_ROUTINES = Object.freeze({
  dos: Object.freeze({
    createContext: dosCreatePreparationContext,
    contextFacts: state => dosContextFacts(state),
    contextFromFacts: dosContextFromFacts,
    prepareUnit: dosPrepareUnit,
    prepareCards: portPrepareCards,
    preparedUnit: dosNativePreparedUnit,
    matrixUnit: (state, side, context) =>
      dosNativePreparedUnit(dosPrepareUnit(state, side, context)),
    preparedStats: portPreparedStats,
    hasRangedAttack: unit =>
      !!dosConventionalRangedType(dosNativeUnitValue(unit, 'battle.ranged_type'))
      && dosNativeUnitValue(unit, 'battle.ranged') > 0,
    clickSupported: dosClickSupported,
    card: dosNativeCard,
    inputImage: dosNativeInputImage,
    matrixLoad: dosNativeMatrixLoad,
    noEffectMarks: dosNoEffectMarks,
    grantedAbilities: dosGrantedAbilities,
    matchupNoEffectJudgements: dosMatchupNoEffectJudgements,
    writeCause: (key, version) => ({ label: dosWriteCauseLabel(key, version),
      bound: !!DOS_WRITE_CAUSES[dosWriteCauseCode(key) - 1].bound }),
  }),
  // The Caster engine translates and prepares cards (casterPrepareUnit, `caster_prepare.js`) and
  // resolves the card's and the matrix's click (casterNativeCard, casterNativeMatrixLoad,
  // `caster_card.js`). The requests preparation refused are marked (casterNoEffectMarks); the
  // judgements of the other controls are a version that executes nothing's.
  caster: Object.freeze({ ...ENGINE_NO_ROUTINES,
    createContext: casterCreatePreparationContext,
    contextFacts: casterContextFacts,
    contextFromFacts: casterContextFromFacts,
    prepareUnit: casterPrepareUnit,
    prepareCards: casterPrepareCards,
    preparedUnit: casterNativePreparedUnit,
    matrixUnit: casterMatrixUnit,
    preparedStats: casterPreparedStats,
    hasRangedAttack: unit => unit.ranged,
    clickSupported: casterClickSupported,
    card: casterNativeCard,
    inputImage: casterNativeInputImage,
    matrixLoad: casterNativeMatrixLoad,
    noEffectMarks: casterNoEffectMarks,
    writeCause: key => {
      const { label, bound } = casterWriteCause(key);
      return { label, bound: !!bound };
    },
  }),
});

// The routines `version`'s engine supplies (ENGINE_ROUTINES), or ENGINE_NO_ROUTINES for a version
// no engine serves or whose preparations the page does not publish (casterPagePublishes).
function engineRoutines(version) {
  const engine = nativeEngineOf(version);
  if (engine === null || (engine === 'caster' && !casterPagePublishes(version))) {
    return ENGINE_NO_ROUTINES;
  }
  return ENGINE_ROUTINES[engine];
}
