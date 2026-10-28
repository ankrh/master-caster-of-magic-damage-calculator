// The page's dispatch by engine: the routines the page and its workers call to prepare a version's
// cards and resolve its click, from the engine serving the version (nativeEngineOf,
// `native_module.js`). A version no engine serves executes nothing, and neither does an engine
// whose versions have no support table.
'use strict';

// The reason a click a version's engine does not resolve is unsupported.
const ENGINE_CLICK_NOT_PORTED = 'The attack is not calculated for this version yet: its click is '
  + 'not ported.';

// Why the prepared units `units` (`prepareUnit`) are not all prepared: the inputs the port does
// not execute (`unsupported`), each once, and the invalid matchup's statements (`invalid`).
function preparationReasons(units) {
  const unprepared = units.filter(unit => !unit.supported);
  return { unsupported: [...new Set(unprepared.flatMap(unit => unit.unsupported))],
    invalid: unprepared.flatMap(unit => unit.invalid) };
}

// Why the Caster engine shows no card for the prepared units `prepared`: why either unit is not
// prepared, else its click, which is not ported.
function casterCardReasons(prepared) {
  const reasons = preparationReasons([prepared.a, prepared.b]);
  return reasons.unsupported.length || reasons.invalid.length ? reasons
    : { unsupported: [ENGINE_CLICK_NOT_PORTED], invalid: [] };
}

// The routines of a version that executes nothing: no unit is prepared, so no click is resolved
// and no matrix input is built.
const ENGINE_NO_ROUTINES = (() => {
  const none = what => () => {
    throw new Error(`Engine dispatch: a version that executes nothing has no ${what}.`);
  };
  const createContext = (stateA, stateB, globals) => ({ supported: false, globals,
    unsupported: [`${globals.version} is not ported yet`] });
  const prepareUnit = (state, side, context) => ({ supported: false, side, context,
    unsupported: context.unsupported, invalid: [] });
  return Object.freeze({
    createContext,
    prepareUnit,
    prepareCards: (stateA, stateB, globals) => {
      const context = createContext(stateA, stateB, globals);
      return { a: prepareUnit(stateA, 'a', context), b: prepareUnit(stateB, 'b', context) };
    },
    preparedUnit: prepared => ({ supported: false, unsupported: prepared.unsupported,
      invalid: prepared.invalid }),
    preparedStats: ({ a, b }) => ({ supported: false, ...preparationReasons([a, b]) }),
    hasRangedAttack: none('prepared unit'),
    clickSupported: () => false,
    card: prepared => {
      const { unsupported, invalid } = preparationReasons([prepared.a, prepared.b]);
      return { supported: false, unsupported, invalid, stats: null };
    },
    inputImage: none('matrix input'),
    inputLoad: none('matrix input'),
    cellReader: none('cell result'),
    clickOutcome: none('click'),
    noEffectMarks: () => [],
    grantedAbilities: () => [],
    matchupNoEffectJudgements: () => [],
  });
})();

// The routines of each engine, under the names the page calls them by:
// - createContext(stateA, stateB, globals): the fixed settings both cards are prepared under;
// - prepareUnit(state, side, context, options): one card's unit, prepared, or why not
//   (`supported`, `unsupported`, `invalid`); prepareCards(stateA, stateB, globals, options): both;
// - preparedUnit(prepared): a prepared unit as a worker returns it to the page;
// - preparedStats(prepared): both cards' stat views, or why either is not prepared;
// - hasRangedAttack(unit): whether a worker's prepared unit has a ranged attack the ranged
//   matrix lists it by;
// - clickSupported(version): whether the engine's module resolves the version's click;
// - card(prepared): the card the page shows;
// - inputImage(context, aUnits, bUnits), inputLoad(wasm, image), cellReader(wasm) and
//   clickOutcome(admission, context): the matrix's input region, its cell result and the reason
//   for a refused click;
// - noEffectMarks, grantedAbilities and matchupNoEffectJudgements: the controls with no effect
//   on the attack, and the facts a card has at the click that its controls do not state.
const ENGINE_ROUTINES = Object.freeze({
  dos: Object.freeze({
    createContext: dosCreatePreparationContext,
    prepareUnit: dosPrepareUnit,
    prepareCards: portPrepareCards,
    preparedUnit: dosNativePreparedUnit,
    preparedStats: portPreparedStats,
    hasRangedAttack: unit =>
      !!dosConventionalRangedType(dosNativeUnitValue(unit, 'battle.ranged_type'))
      && dosNativeUnitValue(unit, 'battle.ranged') > 0,
    clickSupported: dosClickSupported,
    card: dosNativeCard,
    inputImage: dosNativeInputImage,
    inputLoad: dosNativeInputLoad,
    cellReader: dosNativeCellResultReader,
    clickOutcome: dosClickOutcome,
    noEffectMarks: dosNoEffectMarks,
    grantedAbilities: dosGrantedAbilities,
    matchupNoEffectJudgements: dosMatchupNoEffectJudgements,
  }),
  // The Caster engine translates and prepares cards (casterPrepareUnit, `caster_prepare.js`);
  // its click is not ported, so each routine of the click is a version that executes nothing's,
  // and two prepared units show no card, for the click's reason; the requests preparation refused
  // are marked (casterNoEffectMarks).
  caster: Object.freeze({ ...ENGINE_NO_ROUTINES,
    createContext: casterCreatePreparationContext,
    prepareUnit: casterPrepareUnit,
    prepareCards: casterPrepareCards,
    noEffectMarks: casterNoEffectMarks,
    preparedStats: prepared => ({ supported: false, ...casterCardReasons(prepared) }),
    card: prepared => ({ supported: false, ...casterCardReasons(prepared), stats: null }),
  }),
});

// The routines `version`'s engine supplies (ENGINE_ROUTINES), or ENGINE_NO_ROUTINES for a version
// no engine serves.
function engineRoutines(version) {
  const engine = nativeEngineOf(version);
  return engine === null ? ENGINE_NO_ROUTINES : ENGINE_ROUTINES[engine];
}
