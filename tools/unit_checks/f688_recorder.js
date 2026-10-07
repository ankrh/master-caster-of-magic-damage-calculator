// scaffolding — delete when F688.8 closes
// The native recorder (native/recorder.c) against the JavaScript one (Calculator/port_trace.js),
// through the module's probe exports: every field and element of every native record family
// narrows edge values as portStore does, or halts where it halts, apart from the integer-HP
// deviation's int32; the native record reads back as the JavaScript record; a traced run's log
// decodes (dosNativeLog) to the entries portStore logs for the same stores, nested frames and
// serials included; a store outside its routine's frame halts as portCheckSite does; each halt
// kind throws its error; and thousands of halts leave the stack pointer and memory as they were.
// Run: node tools/unit_checks/f688_recorder.js

'use strict';

const { loadCalculatorContext } = require('../calculator_sources');
const { assert, assertEqual, assertionTotal, evalInContext } = require('./assertions');

const ctx = loadCalculatorContext();
const E = expression => evalInContext(ctx, expression);
const wasm = E('dosEngineRoutines()');
const call = (name, args) => E('dosNativePrepCall')(wasm, name, args);
const FIELDS = E('DOS_NATIVE_RECORD_FIELDS');
const FAMILIES = E('DOS_NATIVE_RECORD_FAMILIES');
const NO_INDEX = E('DOS_NATIVE_NO_INDEX');
const dosNewRecord = E('dosNewRecord');
const portStore = E('portStore');

// The message `run` halts with, or null.
function halted(run) {
  try {
    run();
  } catch (error) {
    return error;
  }
  return null;
}

function sameList(actual, expected, message) {
  assertEqual(JSON.stringify(actual), JSON.stringify(expected), message);
}

// The edge values of a field `width` bytes wide.
function edgeValues(width) {
  const span = 2 ** (8 * width);
  const half = span / 2;
  return [...new Set([0, 1, -1, 2, half - 1, half, half + 1, -half, -half - 1, span - 1, span,
    span + 1, -span, -span - 1, 2 ** 31 - 1, 2 ** 31, -(2 ** 31), -(2 ** 31) - 1, 2 ** 32 - 1,
    2 ** 32, -(2 ** 32), 2 ** 40 + 3, 2 ** 53 - 1, -(2 ** 53 - 1), 123456789])];
}

// Every field's stores, untraced, then one traced routine store and one traced stated store.
function runFieldChecks() {
  const SITE = 'Probe_Store@mom131:0x1234';
  FIELDS.forEach((field, code) => {
    const family = FAMILIES.indexOf(field.family) + 1;
    const pointer = call('native_probe_record', [family, 3]);
    const rec = dosNewRecord(field.family);
    const where = `${field.family}.${field.name}`;
    const elements = field.count ? Array.from({ length: field.count }, (_, i) => i) : [undefined];
    const indices = field.count ? [...elements, -1, field.count, undefined] : [undefined, 0];
    for (const index of indices) {
      const valid = field.count ? Number.isInteger(index) && index >= 0 && index < field.count
        : index === undefined;
      for (const value of valid ? edgeValues(field.width) : [0]) {
        const at = `${where}[${index}] = ${value}`;
        const native = () => call('native_probe_store', [code,
          index === undefined ? NO_INDEX : BigInt(index), BigInt(value), 0, 0]);
        if (field.store === 'INTEGER' && (value < -(2 ** 31) || value >= 2 ** 31)) {
          // The deviation's JavaScript rule is a safe integer; its C member holds an int32.
          assert(Number.isSafeInteger(value), `${at} is a safe integer`);
          const error = halted(native);
          assert(error && /holds an int32/.test(error.message), `${at} halts natively: ${error}`);
          continue;
        }
        let expected;
        const jsError = halted(() => { expected = portStore(rec, field.name, value, SITE, index); });
        let actual;
        const nativeError = halted(() => { actual = native(); });
        assertEqual(!!nativeError, !!jsError, `${at} halts in both or neither `
          + `(${jsError && jsError.message} / ${nativeError && nativeError.message})`);
        if (nativeError) {
          assert(nativeError.message.startsWith(`put: ${where}`), `${at}: ${nativeError.message}`);
        } else assertEqual(Number(actual), expected, `${at} holds the same value`);
      }
    }
    const read = E('dosNativeRecordRead')(wasm, pointer, field.family);
    assertEqual(read.instance, 3, `${field.family}'s record keeps its instance`);
    sameList(read.record, { ...rec }, `${where}: the native ${field.family} record reads back as `
      + 'the JavaScript one');

    // A traced store in a routine's frame, then a traced stated store.
    const index = field.count ? field.count - 1 : undefined;
    const nativeIndex = index === undefined ? NO_INDEX : BigInt(index);
    E('portTraceBegin')(true);
    E('portRoutine')('Probe_Store', () => E('put')(rec, field.name, 7, SITE, index))();
    E('putStated')(rec, field.name, 2, 'probe', index);
    const jsLog = E('portTraceLog()');
    E('portTraceBegin')(false);
    call('native_probe_store', [code, nativeIndex, 7n, 0, 1]);
    const routineLog = E('dosNativeLog')(wasm);
    call('native_probe_store', [code, nativeIndex, 2n, 1, 1]);
    const statedLog = E('dosNativeLog')(wasm);
    const plain = entry => ({ ...entry, record: `${entry.family}[3]` });
    sameList([...routineLog, ...statedLog], jsLog.map(plain), `${where}: the traced stores' log`);
  });
}

// The probe's traced run (native_probe_run scenario 0) against the same stores in JavaScript.
function jsProbeRun(unframed) {
  const put = E('put');
  const units = [dosNewRecord('BATTLE_UNIT'), dosNewRecord('BATTLE_UNIT')];
  const dgroup = dosNewRecord('DGROUP');
  const inner = E('portRoutine')('Probe_Inner', (bu, value) => {
    put(bu, 'melee', value, 'Probe_Inner@mom131:0x1A2B');
    put(bu, 'damage', value + 250, 'Probe_Inner@mom131:0x1A2C', 1);
  });
  const outer = E('portRoutine')('Probe_Outer', () => {
    put(units[0], 'hits', 1000, 'Probe_Outer@mom131:0x2000');
    inner(units[0], 5);
    inner(units[1], -3);
    E('putStated')(dgroup, 'num_players', 2, 'convention:probe players');
    put(units[1], 'enchantments', -1, 'Probe_Outer@mom131:0xABCDE');
    E('putStated')(units[0], 'damage', 7, 'card:probe damage', 2);
    if (unframed) put(units[0], 'melee', 1, 'Probe_Unframed@mom131:0x3000');
  });
  E('portTraceBegin')(true);
  try {
    outer();
    return E('portTraceLog()').map(entry => ({ ...entry, record: entry.record === dgroup
      ? 'DGROUP[0]' : `BATTLE_UNIT[${units.indexOf(entry.record)}]` }));
  } finally {
    E('portTraceBegin')(false);
  }
}

function runLogChecks() {
  assertEqual(call('native_probe_run', [0, 1]), 1, 'the traced probe run returns');
  const log = E('dosNativeLog')(wasm);
  sameList(log, jsProbeRun(false), 'the traced probe run logs what portStore logs');
  sameList(log.map(entry => entry.calls), [[1], [1, 2], [1, 2], [1, 3], [1, 3], [1], [1], [1]],
    'nested frames are numbered per call');
  assert(log[1].stack === log[2].stack && log[1].stack !== log[3].stack
    && log[0].stack === log[5].stack,
    'entries one call logs itself share one frame');
  sameList([log[5].site, log[7].site], ['stated:convention:probe players',
    'stated:card:probe damage'], 'stated stores carry their sources');
  assertEqual(log[6].after, 0xFFFFFFFF, 'an unsigned 32-bit field decodes unsigned');
  assertEqual(call('native_probe_run', [0, 0]), 1, 'the untraced probe run returns');
  sameList(E('dosNativeLog')(wasm), [], 'an untraced run logs nothing');

  // A store outside its routine's frame halts while tracing, here and in JavaScript.
  const jsError = halted(() => jsProbeRun(true));
  assert(jsError && /names Probe_Unframed, but the statement is executed inside Probe_Outer/
    .test(jsError.message), `JavaScript halts the unframed store: ${jsError}`);
  const error = halted(() => call('native_probe_run', [1, 1]));
  assert(error && /^put: BATTLE_UNIT\.melee \(Probe_Unframed@mom131:0x3000\) would store 1: the site's routine is not the innermost routine frame \(inside Probe_Outer\)\.$/
    .test(error.message), `the module halts the unframed store: ${error}`);
  assertEqual(call('native_probe_run', [1, 0]), 1, 'an untraced run does not check frames');

  // The halt kinds.
  const fault = halted(() => call('native_probe_run', [2, 0]));
  assertEqual(fault && fault.message, 'Native halt: A probe fault.', 'HALT throws an Error');
  const gap = halted(() => call('native_probe_run', [3, 0]));
  assert(gap && gap.combatSupportGap && gap.message === 'A probe support gap.',
    `SUPPORT_GAP throws a support gap: ${gap}`);
  const notPorted = halted(() => call('native_probe_run', [4, 0]));
  assert(notPorted && !notPorted.combatSupportGap
    && /^Engine port: a probe branch is not ported\./.test(notPorted.message),
  `NOT_PORTED throws as portNotPorted: ${notPorted}`);
  const deep = halted(() => call('native_probe_run', [5, 1]));
  assert(deep && /outgrew PREP_FRAME_CAP/.test(deep.message), `deep frames halt: ${deep}`);
  assertEqual(call('native_probe_run', [5, 0]), 1, 'untraced frames are not counted');
  const many = halted(() => call('native_probe_run', [6, 1]));
  assert(many && /log outgrew PREP_LOG_CAP/.test(many.message), `a full log halts: ${many}`);
  assertEqual(call('native_probe_run', [6, 0]), 1, 'an untraced run fills no log');

  // A store into a record of another family, and a field descriptor that does not exist.
  call('native_probe_record', [FAMILIES.indexOf('DGROUP') + 1, 0]);
  const melee = FIELDS.findIndex(field => field.family === 'BATTLE_UNIT' && field.name === 'melee');
  const family = halted(() => call('native_probe_store', [melee, NO_INDEX, 1n, 0, 0]));
  assert(family && /not a record of the field's family/.test(family.message),
    `a record of another family halts: ${family}`);
  const none = halted(() => call('native_probe_store', [FIELDS.length, NO_INDEX, 1n, 0, 0]));
  assert(none && /names no field descriptor/.test(none.message), `no descriptor halts: ${none}`);

  // A trap with no halt recorded rethrows the trap, with the stack pointer restored.
  const RuntimeError = E('WebAssembly.RuntimeError');
  const trap = new RuntimeError('probe trap');
  const fake = { native_prep_area: wasm.native_prep_area, memory: wasm.memory,
    __stack_pointer: { value: 5 }, probe() { this.__stack_pointer.value = 1; throw trap; } };
  assert(halted(() => E('dosNativePrepCall')(fake, 'probe')) === trap
    && fake.__stack_pointer.value === 5, 'a trap with no halt rethrows, the stack restored');
}

// Thousands of halts restore the stack pointer each time and grow no memory.
function runHaltChecks() {
  const stack = wasm.__stack_pointer.value;
  const pages = wasm.memory.buffer.byteLength;
  for (let k = 0; k < 5000; k++) {
    const error = halted(() => call('native_probe_run', [1 + k % 6, 1]));
    if (!error || wasm.__stack_pointer.value !== stack) {
      assert(false, `halt ${k}: ${error}; stack pointer ${wasm.__stack_pointer.value}, was ${stack}`);
    }
  }
  assertEqual(wasm.__stack_pointer.value, stack, 'the stack pointer stands where it started');
  assertEqual(wasm.memory.buffer.byteLength, pages, 'the halts grew no memory');
  assertEqual(call('native_probe_run', [0, 1]), 1, 'the module runs after the halts');
  sameList(E('dosNativeLog')(wasm), jsProbeRun(false), 'and logs as before');
}

runFieldChecks();
runLogChecks();
runHaltChecks();
console.log(`f688_recorder: ${assertionTotal()} assertions passed`);
