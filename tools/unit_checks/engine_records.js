// The engine port's records: field widths and wrap, the recorder's refusals, and the write log
// the hover chain reads back.

'use strict';

const fs = require('fs');
const path = require('path');
const { assert, assertEqual, assertIs, evalInContext } = require('./assertions');
const { repoRoot } = require('../calculator_sources');

// Whether `run` halts with a message matching `pattern`.
function assertHalts(run, pattern, message) {
  let halted = null;
  try {
    run();
  } catch (error) {
    halted = String((error && error.message) || error);
  }
  assert(halted !== null && pattern.test(halted),
    `${message}; got ${halted === null ? 'no halt' : JSON.stringify(halted.slice(0, 200))}`);
}

// A card state the MoM 1.31 support table executes: a custom unit with no abilities.
function slicedCard(ctx, prefix, overrides = {}) {
  const state = evalInContext(ctx, `presetDefaultCardState(${JSON.stringify(prefix)}, 'mom_1.31')`);
  return { ...state, prefix, ...overrides };
}

function slicedGlobals(overrides = {}) {
  return {
    version: 'mom_1.31', nodeAura: 'none', wallOfFire: false, trueLight: false, darkness: false,
    chaosSurge: '0', rangedCheck: false, rangedDist: '1', warpReality: false,
    chaosConjunction: false, hurricane: false, poxHost: false, blazingEyes: '0',
    perSide: { a: { eternalNight: false, eyeOfHeaven: false },
      b: { eternalNight: false, eyeOfHeaven: false } },
    ...overrides,
  };
}

function runLayoutChecks(ctx) {
  // The layouts are one JSON block, the one the Python binary tools read (dos_record_layouts.py).
  const source = fs.readFileSync(path.join(repoRoot, 'Calculator', 'dos_records.js'), 'utf8');
  const block = /\/\* DOS-RECORD-LAYOUTS:BEGIN \*\/([\s\S]*?)\/\* DOS-RECORD-LAYOUTS:END \*\//
    .exec(source);
  assert(!!block, 'dos_records.js carries the DOS-RECORD-LAYOUTS block');
  const layouts = JSON.parse(block[1]);
  assertEqual(layouts.binary, 'mom131', 'the layouts state the binary they collate');
  // No two fields of a record share a byte, and a strided record's fields fit its stride.
  for (const [family, layout] of Object.entries(layouts)) {
    if (family === 'binary') continue;
    const covered = new Map();
    const stride = layout.stride ? parseInt(layout.stride, 16) : null;
    for (const field of layout.fields) {
      const offset = parseInt(field.offset, 16);
      const bytes = field.width * (field.count || 1);
      if (stride !== null) {
        assert(offset + bytes <= stride, `${family}.${field.name} fits the record's stride`);
      }
      for (let byte = offset; byte < offset + bytes; byte++) {
        assert(!covered.has(byte), `${family}.${field.name} shares byte 0x${byte.toString(16)} `
          + `with ${covered.get(byte)}`);
        covered.set(byte, field.name);
      }
    }
  }
  // F398's signedness, as the port stores it: hits signed, mana_max unsigned.
  const bu = evalInContext(ctx, 'DOS_LAYOUTS.BATTLE_UNIT.fields');
  assertEqual(bu.hits.sign, 's', 'BATTLE_UNIT.hits is signed (F398)');
  assertEqual(bu.mana_max.sign, 'u', 'BATTLE_UNIT.mana_max is unsigned (F398)');
}

function runRecorderChecks(ctx) {
  const run = expression => evalInContext(ctx, expression);
  // A store wraps to the field's width and signedness.
  const wrapped = run(`(() => {
    const bu = dosNewRecord('BATTLE_UNIT');
    const out = {};
    const probe = portRoutine('BU_Construct', () => {
      out.melee = put(bu, 'melee', 130, 'BU_Construct@mom131:0x8EEF0');
      out.damage = put(bu, 'damage', -1, 'BU_Construct@mom131:0x8EEF0', 2);
      out.ench = put(bu, 'enchantments', -1, 'BU_Construct@mom131:0x8EEF0');
    });
    probe();
    return out;
  })()`);
  assertIs(wrapped.melee, -126, 'a signed byte store of 130 holds -126');
  assertIs(wrapped.damage, 255, 'an unsigned byte store of -1 holds 255');
  assertIs(wrapped.ench, 0xFFFFFFFF, 'a 32-bit flag store of -1 holds 0xFFFFFFFF');

  const halts = (label, body, pattern) => assertHalts(() => run(`(() => {
    const bu = dosNewRecord('BATTLE_UNIT');
    portRoutine('BU_Construct', () => { ${body} })();
  })()`), pattern, label);
  halts('a field whose signedness F398 leaves unresolved refuses a negative value',
    "put(bu, 'Gold_Melee', -1, 'BU_Construct@mom131:0x8EE63');", /signedness is unresolved/);
  halts('and a value above the half range',
    "put(bu, 'Gold_Melee', 128, 'BU_Construct@mom131:0x8EE63');", /signedness is unresolved/);
  halts('a field the layout does not state halts',
    "put(bu, 'Grey_Hits', 0, 'BU_Construct@mom131:0x8EE63');", /has no field 'Grey_Hits'/);
  halts('a site naming another routine halts',
    "put(bu, 'melee', 1, 'Load_Battle_Unit@mom131:0x8EAEA');", /names Load_Battle_Unit/);
  halts('a site without a build and address halts',
    "put(bu, 'melee', 1, 'BU_Construct');", /a site is <routine>@<build>:<address>/);
  halts('an index outside an array field halts',
    "put(bu, 'damage', 0, 'BU_Construct@mom131:0x8EE63', 3);", /indexes an array of 3/);
  assertHalts(() => run(`put(dosNewRecord('BATTLE_UNIT'), 'melee', 1, 'BU_Construct@mom131:0x8EEF0')`),
    /made inside no ported routine/, 'a write outside any ported routine halts');
}

function runWriteLogChecks(ctx) {
  const run = expression => evalInContext(ctx, expression);
  ctx.__probeCards = {
    a: slicedCard(ctx, 'a', { atk: '5', level: 'elite' }),
    b: slicedCard(ctx, 'b', { atk: '3' }),
    globals: slicedGlobals(),
  };
  const outcome = run(`(() => {
    const translation = dosTranslateClick(__probeCards.a, __probeCards.b, __probeCards.globals);
    const traced = dosRunClick(translation, { trace: true });
    const bu = traced.g.BATTLE_UNIT[0];
    const melee = traced.log.filter(entry => entry.record === bu && entry.field === 'melee');
    return {
      supported: translation.supported,
      final: bu.melee,
      entries: melee.map(entry => ({ site: entry.site, before: entry.before, after: entry.after,
        top: entry.stack[entry.stack.length - 1] })),
      logged: traced.log.length,
      untraced: dosRunClick(dosTranslateClick(__probeCards.a, __probeCards.b,
        __probeCards.globals)).log.length,
    };
  })()`);
  assertIs(outcome.supported, true, 'the probe click is one the MoM 1.31 support table executes');
  assert(outcome.entries.length > 0, 'the write log records the attacker\'s melee writes');
  // The log reads back: each entry starts where the previous one ended, and the last one ends on
  // the value the record holds at the click.
  for (let k = 1; k < outcome.entries.length; k++) {
    assertIs(outcome.entries[k].before, outcome.entries[k - 1].after,
      `melee write ${k} starts from the value write ${k - 1} left`);
  }
  assertIs(outcome.entries[outcome.entries.length - 1].after, outcome.final,
    'the last logged melee write is the value the record holds at the click');
  assert(outcome.entries.some(entry => entry.site === 'BU_Apply_Level_Bonus@mom131:0x8FAA8'),
    'the elite ladder\'s melee step is logged at its reconstruction site');
  for (const entry of outcome.entries) {
    assert(entry.site.startsWith('stated:') || entry.site.startsWith(`${entry.top}@`),
      `a logged write's site names the routine that made it (${entry.site} in ${entry.top})`);
  }
  assertEqual(outcome.untraced, 0, 'with tracing off the write log stays empty');
  delete ctx.__probeCards;
}

function runEngineRecordChecks(ctx) {
  runLayoutChecks(ctx);
  runRecorderChecks(ctx);
  runWriteLogChecks(ctx);
}

module.exports = { runEngineRecordChecks };
