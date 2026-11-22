// Generator: writes the engine modules' C headers and builds the shipped WebAssembly engine modules
// from native/, for each engine (ENGINES) one per build it names. The page loads the checked-in
// products directly; it needs no build step and no compiler.
//   node tools/build_native.js            rewrites every product
//   node tools/build_native.js --check    fails if any checked-in product differs from a rebuild
// `npm test` neither rebuilds nor checks the products (user, 2026-10-06): a change under native/
// or to the declarations in Calculator/native_abi.js, dos_abi.js or caster_abi.js is followed by a
// rebuild and its --check.
// The shared header, native/common/native_abi.h, is generated from NATIVE_COMMON_DECLARATIONS
// (Calculator/native_abi.js): the statuses, the field stores, the record head and field
// descriptor, and the halt and the trace. Each engine's header includes it and is generated from
// that engine's declarations, every one of them: the DOS header, native/dos_native.h, from
// DOS_NATIVE_DECLARATIONS (Calculator/dos_abi.js) — the input context, the engine constants and
// constant tables JavaScript also reads, those whose values differ by build under each build's
// `#if BUILD` (a name the hand-written native/engine_constants.h also defines halts), the
// admission's codes, the shared routines' record words and the pending words after them, the
// attack slots, the routine area, the click's call structs, exits and resistance rolls, the cell
// result, the card result with its riders and flags, the engine records with each build's field
// descriptors, selectors and the record words' fields, the write causes, each build's shipped
// unit_types and SPELLDAT tables, and the preparation input, engine state and prepared unit; the
// Caster header, native/caster/caster_native.h, from CASTER_NATIVE_DECLARATIONS
// (Calculator/caster_abi.js). Each engine header states its engine's fingerprint
// (nativeFingerprint), which each of its modules exports and the loader checks
// (nativeEngineChecked, Calculator/native_module.js). Each build an engine's builds table names
// (DOS_ENGINE_BUILDS, Calculator/dos_module.js; CASTER_ENGINE_BUILDS, Calculator/caster_module.js)
// is compiled from the engine's unity build with BUILD defined to its token, and ships as the
// script Calculator/<prefix>_engine_<build>.wasm.js, which holds <prefix>_engine_<build>.wasm as
// base64 in <PREFIX>_ENGINE_WASM_<build> (the loader is nativeEngineBytes).
// WASM_CC names the compiler, Zig 0.17.0 (`zig cc`). Another compiler or version emits different
// code, so the build halts on any other. Builds carry no debug information, which would embed the
// source and output paths, so a product depends only on the sources, the flags and the compiler.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { performance } = require('perf_hooks');
const { spawnSync } = require('child_process');
const { bindings, loadCalculatorContext } = require('./calculator_sources');

const ZIG_VERSION = '0.17.0';
const root = path.resolve(__dirname, '..');

// An engine module: one translation unit (its engine's unity build), so LTO adds nothing. Built
// without SIMD: with Zig 0.17.0, -msimd128 slows the DOS sampler and leaves its exact solve
// unchanged. The stack pointer is exported so that JavaScript can restore it after a halt's trap
// (nativeCall, Calculator/native_module.js).
const ENGINE_FLAGS = Object.freeze(['-target', 'wasm32-freestanding', '-O3', '-g0',
  '-nostdlib', '-Wl,--no-entry', '-Wl,--export-memory', '-Wl,--export=__stack_pointer']);

// The shared header, generated from NATIVE_COMMON_DECLARATIONS.
const COMMON_HEADER = 'native/common/native_abi.h';

// The engines: each one's unity build (`source`), its generated header and the path by which that
// header includes the shared one, the bindings of its declarations, fingerprint and builds table,
// the prefix that names its products, and the function writing its header's own declarations.
const ENGINES = Object.freeze([
  Object.freeze({ engine: 'dos', source: 'native/engine.c', header: 'native/dos_native.h',
    include: 'common/native_abi.h', declarations: 'DOS_NATIVE_DECLARATIONS',
    fingerprint: 'DOS_NATIVE_FINGERPRINT', builds: 'DOS_ENGINE_BUILDS', prefix: 'dos',
    headerLines: (...args) => dosHeaderLines(...args) }),
  Object.freeze({ engine: 'caster', source: 'native/caster/engine.c',
    header: 'native/caster/caster_native.h', include: '../common/native_abi.h',
    declarations: 'CASTER_NATIVE_DECLARATIONS', fingerprint: 'CASTER_NATIVE_FINGERPRINT',
    builds: 'CASTER_ENGINE_BUILDS', prefix: 'caster',
    headerLines: (...args) => casterHeaderLines(...args) }),
]);

// The module of each build the engine `engine`'s builds table `builds` names, in its order:
// `build` is its token; `module` is the file the module is linked as, which names it; `product`
// is its script form, and `constant` the binding that holds its base64 text.
function engineProducts(engine, builds) {
  const tokens = [...new Set(Object.values(builds).map(({ build }) => build))];
  return tokens.map(build => {
    if (!/^[A-Z][A-Z0-9]*$/.test(build)) throw new Error(`${engine.builds}: ${build} is not a build token`);
    const name = build.toLowerCase();
    return Object.freeze({ build, source: engine.source, module: `${engine.prefix}_engine_${name}.wasm`,
      product: `Calculator/${engine.prefix}_engine_${name}.wasm.js`,
      constant: `${engine.prefix.toUpperCase()}_ENGINE_WASM_${build}`,
      define: `-DBUILD=${build}`, flags: [...ENGINE_FLAGS, `-DBUILD=${build}`] });
  });
}
// The length of the script form's base64 lines.
const BASE64_LINE = 100;

// The DOS engine constants only the C reads, hand-written.
const CONSTANTS_HEADER = 'native/engine_constants.h';

// The C declaration of one laid-out member of `struct`, each field's comment naming what it holds,
// and the asserts of its offsets from the struct's start; its group starts at `base`. `types` is
// NATIVE_TYPES (Calculator/native_abi.js), which names each type's C type. A member of a struct type names its typedef,
// whose own asserts state its fields.
function memberLines(types, member, struct, prefix, indent, base) {
  const path = prefix ? `${prefix}.${member.name}` : member.name;
  const offset = base + member.offset;
  const assert = `_Static_assert(__builtin_offsetof(${struct},${path})==${offset},"${struct}.${path}");`;
  if (member.struct) {
    const declaration = `${indent}${member.struct.name} ${member.name}${member.count ? `[${member.count}]` : ''};`;
    return { lines: [`${declaration.padEnd(40)} // ${member.about}`], asserts: [assert] };
  }
  if (member.members) {
    const inner = member.members.map(field => memberLines(types, field, struct, path, indent + '  ',
      offset));
    return { lines: [`${indent}struct {`, ...inner.flatMap(field => field.lines),
      `${indent}} ${member.name};`], asserts: [assert, ...inner.flatMap(field => field.asserts)] };
  }
  const declaration = `${indent}${types[member.type].c} ${member.name}${member.count ? `[${member.count}]` : ''};`;
  return { lines: [`${declaration.padEnd(40)} // ${member.about}`], asserts: [assert] };
}

// The C macro of an engine constant: a flag word in unsigned hexadecimal, any other value in signed
// decimal. A value outside 32 bits halts.
function constantLine(name, value, flag) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) || !Number.isInteger(value)) {
    throw new Error(`Native constant ${name} = ${value} is not a C integer constant`);
  }
  if (flag) {
    if (value < 0 || value > 0xffffffff) throw new Error(`Native flag ${name} is not 32 unsigned bits`);
    return `#define ${name} 0x${value.toString(16).toUpperCase().padStart(value > 0xffff ? 8 : 4, '0')}u`;
  }
  if (value < -0x80000000 || value > 0x7fffffff) throw new Error(`Native value ${name} is not 32 bits`);
  return `#define ${name} ${value < 0 ? `(${value})` : value}`;
}

// A per-build table's `#if BUILD == <build>` branches, one for each build DOS_ENGINE_BUILDS
// (`builds`) names, in its order, each holding `lines(table, versions)` for the table of the versions that build
// serves, and an #error branch for any other build. `tables` lists [version, table]. A version
// without a build, a build without a table, and a build whose versions' tables differ halt.
function buildBranches(builds, tables, what, lines) {
  const byVersion = new Map(tables);
  const unbuilt = [...byVersion.keys()].filter(version => !Object.prototype.hasOwnProperty.call(builds, version));
  if (unbuilt.length) throw new Error(`Native ${what}: no engine build serves ${unbuilt.join(', ')}`);
  const out = [];
  for (const { build } of engineProducts(ENGINES[0], builds)) {
    const versions = Object.keys(builds).filter(version => builds[version].build === build);
    const missing = versions.filter(version => !byVersion.has(version));
    if (missing.length) throw new Error(`Native ${what}: build ${build}'s ${missing.join(', ')} has no table`);
    const [table, ...others] = versions.map(version => byVersion.get(version));
    if (others.some(other => JSON.stringify(other) !== JSON.stringify(table))) {
      throw new Error(`Native ${what}: build ${build} serves ${versions.join(', ')}, whose tables differ`);
    }
    out.push(`#${out.length ? 'elif' : 'if'} BUILD == ${build}`, ...lines(table, versions));
  }
  out.push('#else', `#error "No ${what} table is stated for this BUILD"`, '#endif');
  return out;
}

// `declarations` (named `what`) as `read(tables)` reads them: every declaration is emitted, so one
// it reads that is not declared halts, and so does one declared that it does not read.
function emitEvery(declarations, what, read) {
  const seen = new Set();
  const tables = new Proxy(declarations, { get(target, name) {
    if (!Object.prototype.hasOwnProperty.call(target, name)) {
      throw new Error(`${what} has no ${String(name)}`);
    }
    seen.add(name);
    return target[name];
  } });
  const lines = read(tables);
  const unread = Object.keys(declarations).filter(name => !seen.has(name));
  if (unread.length) throw new Error(`${what}: declarations the header does not emit: ${unread.join(', ')}`);
  return lines;
}

// A C string literal of printable ASCII `text`.
function cString(text) {
  if (!/^[ -~]*$/.test(text)) throw new Error(`Native string ${text} is not printable ASCII`);
  return JSON.stringify(text);
}

// The C identifier `name`, which halts where it is none.
function identifier(name) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new Error(`Native name ${name} is not a C identifier`);
  return name;
}

// The C typedef of the laid-out struct `struct`, with the asserts of its size and offsets.
function structLines(types, struct) {
  const members = struct.members.map(member => memberLines(types, member, struct.name, '', '  ', 0));
  return ['', 'typedef struct {', ...members.flatMap(member => member.lines), `} ${struct.name};`,
    `_Static_assert(sizeof(${struct.name})==${struct.size},"${struct.name} size");`,
    ...members.flatMap(member => member.asserts)];
}

// The shared header, from NATIVE_COMMON_DECLARATIONS (`common`).
function commonHeader(common) {
  const lines = emitEvery(common, 'NATIVE_COMMON_DECLARATIONS', ({ types, statuses, fieldStores,
    recordHead, recordField, haltKinds, traceKinds, runStructs }) => {
    const out = ['// Generated by tools/build_native.js from the declarations in Calculator/native_abi.js.',
      '// Do not edit. Every engine\'s generated header includes it.', '#include <stdint.h>'];
    for (const [group, type] of [['pair', 'PairStatus'], ['solve', 'SolveStatus']]) {
      out.push('', `typedef enum { ${Object.entries(statuses[group]).map(([name, value]) =>
        `${group.toUpperCase()}_${name} = ${value}`).join(', ')} } ${type};`);
    }
    out.push('', '// The field stores (NATIVE_FIELD_STORES).',
      `enum { ${fieldStores.map((store, code) => `FIELD_STORE_${identifier(store)} = ${code}`)
        .join(', ')} };`, '',
      '// The record head (NATIVE_RECORD_HEAD) and the field descriptor (NATIVE_RECORD_FIELD).');
    for (const struct of [recordHead, recordField]) out.push(...structLines(types, struct));
    const [, , trace] = runStructs;
    const count = trace.members.find(member => member.name === 'entry').count;
    out.push('', "// The halt kinds (NATIVE_HALT_KINDS) and the trace's entry kinds",
      '// (NATIVE_TRACE_KINDS).',
      `enum { ${haltKinds.map((name, code) => `HALT_${identifier(name)} = ${code}`).join(', ')} };`,
      `enum { ${traceKinds.map((name, code) => `TRACE_${identifier(name)} = ${code}`)
        .join(', ')} };`,
      "// The halt, the trace's entry, the trace and the area (NATIVE_RUN_STRUCTS).",
      `#define TRACE_CAP ${count}`);
    for (const struct of runStructs) out.push(...structLines(types, struct));
    return out;
  });
  return Buffer.from(lines.join('\n') + '\n');
}

// The engine `engine`'s header: its generator's lines, after the include of the shared header,
// and its fingerprint.
function engineHeader(engine, common, declarations, fingerprint, builds) {
  const lines = emitEvery(declarations, engine.declarations,
    tables => engine.headerLines(common.types, tables, builds));
  return Buffer.from([
    `// Generated by tools/build_native.js from the declarations in Calculator/${engine.prefix}_abi.js.`,
    '// Do not edit.', `#include "${engine.include}"`, '',
    `// The fingerprint of the declarations (${engine.fingerprint}).`,
    `#define NATIVE_FINGERPRINT 0x${fingerprint.toString(16).padStart(8, '0').toUpperCase()}u`,
    ...lines].join('\n') + '\n');
}

// The engine records' declarations, from an engine's record tables (`what` names them, its
// <what>_RECORD_FAMILIES and the rest): the families, the record structs, each family's size, the
// field descriptors, each family's field indices, `afterFields(unionFields, out)`'s lines, the
// selectors by which a store (native/common/record_store.c) names its field and its record's
// family from the record's type, and the write causes.
function recordHeaderLines(types, { recordFamilies, recordStructs, recordFields, writeCauses },
  builds, what, afterFields) {
  const out = [];
  const families = recordFamilies.map(identifier);
  out.push('', `// The record families, from 1 (${what}_RECORD_FAMILIES).`,
    `enum { ${families.map((family, code) => `RECORD_${family} = ${code + 1}`).join(', ')}, `
      + `RECORD_FAMILY_END = ${families.length + 1} };`, '',
    `// The records (${what}_RECORD_STRUCTS).`);
  for (const struct of recordStructs) out.push(...structLines(types, struct));
  const records = recordStructs;
  if (records.length !== families.length
      || records.some((struct, f) => struct.name !== `Rec_${families[f]}`)) {
    throw new Error(`${what}_RECORD_STRUCTS does not follow ${what}_RECORD_FAMILIES`);
  }
  // The fields, the same in every version's table, each as the first version's lays it out.
  const [[, unionFields]] = recordFields;
  if (recordFields.some(([, table]) => table.length !== unionFields.length
      || table.some((field, code) => field.family !== unionFields[code].family
        || field.name !== unionFields[code].name))) {
    throw new Error(`${what}_RECORD_FIELD_TABLES do not list the same fields in one order`);
  }
  out.push('', "// Each family's record size, by RECORD_* (0 names none).",
    `static const int32_t RECORD_SIZES[RECORD_FAMILY_END] = { 0, ${records.map(struct =>
      struct.size).join(', ')} };`,
    `// The field descriptors (${what}_RECORD_FIELDS), by the index a store names: every`,
    "// binary's fields, each laid out as the build's binary lays it out (width 0 where it does",
    "// not), and each family's field indices into RECORD_FIELDS, by field name, of the fields the",
    "// build's binary lays out.",
    `#define RECORD_FIELD_COUNT ${unionFields.length}`,
    ...buildBranches(builds, recordFields, 'RECORD_FIELDS', table => [
      'static const RecordField RECORD_FIELDS[RECORD_FIELD_COUNT] = {',
      ...table.map((field, code) => `  {.family = RECORD_${identifier(field.family)}, `
        + `.offset = ${field.offset}, .width = ${field.width}, .bytes = ${field.bytes}, `
        + `.store = FIELD_STORE_${identifier(field.store)}, .count = ${field.count}, `
        + `.layout_offset = ${field.layout_offset}},`
        + ` // ${code}: ${field.family}.${field.name}`),
      '};',
      ...families.flatMap(family => {
        const fields = table.map((field, code) => [field, code])
          .filter(([field]) => field.family === family && field.store !== 'ABSENT');
        return [`typedef struct { ${fields.map(([field]) => `int32_t ${identifier(field.name)};`)
          .join(' ')} } RecordFieldIndex_${family};`,
        `static const RecordFieldIndex_${family} record_field_index_${family} = { ${fields.map(
          ([field, code]) => `.${field.name} = ${code}`).join(', ')} };`];
      })]));
  afterFields(unionFields, out);
  // A selector on the record type `rec` points to; a pointer to anything else does not compile.
  const select = (name, value) => [`#define ${name}(rec) _Generic((rec), \\`,
    ...families.map((family, f) => `  Rec_${family} *: ${value(family)}`
      + (f < families.length - 1 ? ', \\' : ')'))];
  out.push('', '// The field indices and the family of the record `rec` points to, and the index of',
    '// its field `field`.',
    ...select('RECORD_FIELD_INDEX', family => `record_field_index_${family}`),
    ...select('RECORD_FAMILY', family => `RECORD_${family}`),
    '#define RECORD_FIELD(rec,field) (RECORD_FIELD_INDEX(rec).field)');
  out.push('', `// The write causes (${what}_WRITE_CAUSES), numbered from 1; a store states one, below`,
    '// WRITE_CAUSE_END.',
    'enum {', ...writeCauses.map(({ name }, k) => `  CAUSE_${identifier(name)} = ${k + 1},`),
    `  WRITE_CAUSE_END = ${writeCauses.length + 1}`, '};',
    '// The halt message of each inactive cause at its code, and null for every other: a store or',
    '// term stating an inactive cause halts with it (record_put, trace_term).',
    'static const char *const WRITE_CAUSE_INACTIVE[WRITE_CAUSE_END] = {',
    ...writeCauses.filter(({ halt }) => halt !== null)
      .map(({ name, halt }) => `  [CAUSE_${identifier(name)}] = ${cString(halt)},`),
    '};');
  return out;
}

// A camelCase table name in upper snake case, as the card tables name it in C.
function cardUpper(name) {
  return identifier(name).replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase();
}

// The card result's lines, from an engine's card declarations (`<prefix>_CARD_*`): its metrics,
// phases and riders, each table an enum in its order, then the engine's own `middle` lines, its
// indices, and its struct.
function cardHeaderLines(types, { cardMetrics, cardPhases, cardRiders, cardIndex, card }, prefix,
  middle) {
  return ['', `// The card result's metrics (${prefix}_CARD_METRICS), phases (${prefix}_CARD_PHASES)`,
    `// and riders (${prefix}_CARD_RIDERS).`,
    `enum { ${cardMetrics.map((name, code) => `CARD_METRIC_${cardUpper(name)} = ${code}`)
      .join(', ')}, CARD_METRIC_COUNT = ${cardMetrics.length} };`,
    `enum { ${cardPhases.map((name, code) => `CARD_PHASE_${cardUpper(name)} = ${code}`)
      .join(', ')} };`,
    `enum { ${cardRiders.map((name, code) => `CARD_RIDER_${cardUpper(name)} = ${code}`)
      .join(', ')}, CARD_RIDER_COUNT = ${cardRiders.length} };`,
    ...middle,
    `// The card result's indices (${prefix}_CARD_INDEX).`,
    ...Object.entries(cardIndex).map(([name, value]) => constantLine(name, value, false)),
    ...structLines(types, card)];
}

// The Caster header's own lines, from CASTER_NATIVE_DECLARATIONS (`tables`).
function casterHeaderLines(types, tables, builds) {
  const { recordFamilies, recordStructs, recordFields, writeCauses, unitTemplates, vars,
    scriptConstants, limits, requestOutcomes, terrainRefusals, preparationStructs, cardMetrics,
    cardPhases, cardRiders, cardIndex, card, matrixIndex, matrixCell } = tables;
  const out = recordHeaderLines(types, { recordFamilies, recordStructs, recordFields,
    writeCauses }, builds, 'CASTER_NATIVE', () => {});
  // The unit templates of each build, each row's entries in order, and where each row's start.
  out.push('', "// The unit templates (CASTER_NATIVE_UNIT_TEMPLATES), each build's under its `#if BUILD`:",
    '// each listed member of row t, as its BaseUnits field descriptor, element and value, from',
    '// UNIT_TEMPLATE_START[t] to UNIT_TEMPLATE_START[t+1]; every member a row does not list is 0.',
    'typedef struct { int32_t field; int32_t element; int32_t value; } TemplateEntry;',
    ...buildBranches(builds, Object.entries(unitTemplates), 'UNIT_TEMPLATE', templates => {
      const starts = [];
      const entries = [];
      for (const row of templates) {
        starts.push(entries.length);
        for (const [field, element, value] of row) {
          if (!Number.isInteger(value) || value < -0x80000000 || value > 0x7fffffff) {
            throw new Error(`CASTER_NATIVE_UNIT_TEMPLATES: ${value} is not 32 bits`);
          }
          entries.push(`{${field}, ${element}, ${value}}`);
        }
      }
      starts.push(entries.length);
      return [`#define UNIT_TEMPLATE_ROWS ${templates.length}`,
        `static const TemplateEntry UNIT_TEMPLATE_ENTRIES[${entries.length}] = {`,
        ...Array.from({ length: Math.ceil(entries.length / 8) }, (_, k) =>
          `  ${entries.slice(8 * k, 8 * k + 8).join(', ')},`),
        '};',
        `static const int32_t UNIT_TEMPLATE_START[UNIT_TEMPLATE_ROWS+1] = { ${starts.join(', ')} };`];
    }));
  out.push('', "// The startup globals (CASTER_NATIVE_VARS) and the script constants",
    "// (CASTER_NATIVE_SCRIPT_CONSTANTS), each build's under its `#if BUILD`.",
    ...buildBranches(builds, Object.entries(vars), 'VAR', table =>
      Object.entries(table).map(([name, value]) => (Array.isArray(value)
        ? `static const int32_t ${identifier(name)}[${value.length}] = { ${value.map(v => {
          constantLine(name, v, false);
          return v;
        }).join(', ')} };` : constantLine(name, value, false)))),
    ...buildBranches(builds, Object.entries(scriptConstants), 'CAS', table =>
      Object.entries(table).map(([name, value]) => constantLine(name, value, false))));
  out.push('', "// The preparation input's list lengths (CASTER_NATIVE_DECLARATIONS.limits).",
    ...Object.entries(limits).map(([name, value]) => constantLine(name, value, false)));
  out.push('', "// Each request's outcome (CASTER_NATIVE_DECLARATIONS.requestOutcomes), numbered from 0.",
    ...requestOutcomes.map((name, k) => constantLine(`REQUEST_OUTCOME_${name}`, k, false)));
  out.push('', '// Each Warlord combat-map rewrite that can refuse a stated square',
    '// (CASTER_NATIVE_DECLARATIONS.terrainRefusals), numbered from 1.',
    ...terrainRefusals.map((name, k) => constantLine(`TERRAIN_REFUSAL_${name}`, k + 1, false)));
  out.push('', '// The tile, the preparation input and the engine state',
    '// (CASTER_NATIVE_PREPARATION_STRUCTS).');
  for (const struct of preparationStructs) out.push(...structLines(types, struct));
  out.push(...cardHeaderLines(types, { cardMetrics, cardPhases, cardRiders, cardIndex, card },
    'CASTER_NATIVE', []));
  out.push('', "// The matrix batch's indices (CASTER_NATIVE_MATRIX_INDEX) and cell (CASTER_NATIVE_MATRIX_CELL).",
    ...Object.entries(matrixIndex).map(([name, value]) => constantLine(name, value, false)),
    ...structLines(types, matrixCell));
  return out;
}

// The DOS header's own lines, from DOS_NATIVE_DECLARATIONS (`tables`).
function dosHeaderLines(types, tables, builds) {
  const { input, flags, values, arrays, buildArrays, clicks, sites, queries,
    recordWords,
    pendingWords, slots, routineStructs, attackExits, spellExits, attackRolls,
    clickStructs, cellStructs, matrixIndex, matrixCell, cardMetrics, cardPhases, cardRiders, cardSlotFlags, cardClickFlags,
    cardIndex, card, recordFamilies, recordStructs, recordFields,
    writeCauses, unitTypes, spellData, receivedFields,
    preparationStructs } = tables;
  const handWritten = new Set(Array.from(fs.readFileSync(path.join(root, CONSTANTS_HEADER), 'utf8')
    .matchAll(/^\s*#\s*define\s+(\w+)/gm), ([, name]) => name));
  const twice = Object.keys(flags).filter(name => name in values)
    .concat([...Object.keys(flags), ...Object.keys(values), ...Object.keys(arrays),
      ...Object.keys(buildArrays)]
      .filter(name => handWritten.has(name)));
  if (twice.length) throw new Error(`Native constants declared twice: ${twice.join(', ')}`);
  const out = ['', '// The engine constants (DOS_NATIVE_FLAGS, DOS_NATIVE_VALUES).',
    ...Object.entries(flags).map(([name, value]) => constantLine(name, value, true)),
    ...Object.entries(values).map(([name, value]) => constantLine(name, value, false)), '',
    '// The engine constant tables (DOS_NATIVE_ARRAYS).',
    ...Object.entries(arrays).map(([name, list]) => {
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) || !list.length || list.some(value =>
        !Number.isInteger(value) || value < -0x80000000 || value > 0x7fffffff)) {
        throw new Error(`Native table ${name} is not a C table of 32-bit integers`);
      }
      return `static const int32_t ${name}[${list.length}] = {${list.join(', ')}};`;
    }), '',
    "// The engine constant tables whose values differ by build (DOS_NATIVE_BUILD_ARRAYS), each",
    "// under each build's `#if BUILD`.",
    ...Object.entries(buildArrays).flatMap(([name, byVersion]) => buildBranches(builds,
      Object.entries(byVersion), name, list => {
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) || !list.length || list.some(value =>
          !Number.isInteger(value) || value < -0x80000000 || value > 0x7fffffff)) {
          throw new Error(`Native table ${name} is not a C table of 32-bit integers`);
        }
        return [`static const int32_t ${name}[${list.length}] = {${list.join(', ')}};`];
      }))];
  for (const struct of input) {
    out.push(...structLines(types, struct));
    for (const member of struct.members.filter(member => member.tokens)) {
      out.push(`// ${member.about}`, `enum { ${member.tokens.map(token =>
        `${member.name}_${token}`.toUpperCase()).join(', ')} };`);
    }
  }
  out.push('', "// The click's status (DOS_NATIVE_CLICK_STATUS).",
    `enum { ${clicks.map((name, code) => `CLICK_${name} = ${code}`).join(', ')} };`,
    '', "// The admission's site codes (DOS_NATIVE_SITES).", 'enum {',
    ...sites.map(([name, labels], code) => labels
      ? `${`  SITE_${name} = ${code},`.padEnd(26)}// ${labels[0].split('@')[0]}: `
        + labels.map(label => label.split('@')[1]).join(', ')
      : `  SITE_${name} = ${code},`),
    '};', '', "// BU_AttackTarget's tests on the admitted click (DOS_NATIVE_QUERY).",
    `enum { ${Object.entries(queries).map(([name, value]) => `QUERY_${name} = ${value}`).join(', ')} };`);
  // The shared routines' record words, then the pending words after them, each field named at its
  // first word.
  const sideWords = recordWords.concat(pendingWords);
  const firstWords = sideWords.map(([field], word) => [field, word])
    .filter(([field], word) => sideWords.findIndex(([other]) => other === field) === word);
  const fieldWords = (from, to) => firstWords.filter(([, word]) => word >= from && word < to)
    .map(([field, word]) => `REC_${field.toUpperCase()} = ${word}`).join(', ');
  out.push('', "// The shared routines' battle record words (DOS_NATIVE_RECORD_WORDS).",
    `enum { ${fieldWords(0, recordWords.length)}, REC_WORDS = ${recordWords.length} };`,
    "// The pending damage words the solver's frontier rows and the sampler carry after them, by",
    '// DMG_* kind (DOS_NATIVE_PENDING_WORDS).',
    `enum { ${fieldWords(recordWords.length, sideWords.length)}, SIDE_WORDS = ${sideWords.length} };`);
  // The attack call slots and the routine area.
  out.push('', "// BU_AttackTarget's attack call slots (DOS_NATIVE_ATTACK_SLOTS).",
    `enum { ${slots.map(([side, call], code) => `SLOT_${identifier(side).toUpperCase()}_`
      + `${identifier(call).toUpperCase()} = ${code}`).join(', ')}, ATTACK_SLOT_COUNT = ${slots.length} };`,
    '', '// The routine area (DOS_NATIVE_ROUTINE_STRUCTS).');
  for (const struct of routineStructs) out.push(...structLines(types, struct));
  // The click's call structs, each a typedef after those it holds, and their exits.
  out.push('', "// BU_ProcessAttack's and Apply_Battle_Unit_Damage_From_Spell's early returns "
    + '(DOS_NATIVE_ATTACK_EXITS, DOS_NATIVE_SPELL_EXITS).',
  ...[['ATTACK_EXIT', attackExits], ['SPELL_EXIT', spellExits]].map(([prefix, exits]) =>
    `enum { ${exits.map(([name], code) => `${prefix}_${identifier(name)} = ${code}`).join(', ')} };`),
  "// The resistance rolls a BU_ProcessAttack call can reach (DOS_NATIVE_ATTACK_ROLLS).",
  `enum { ${attackRolls.map(([key], code) => `ATTACK_ROLL_${identifier(key)
    .replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()} = ${code}`).join(', ')}, `
    + `ATTACK_ROLL_COUNT = ${attackRolls.length} };`,
  "// The click's call structs (DOS_NATIVE_CLICK_STRUCTS).");
  for (const struct of clickStructs) out.push(...structLines(types, struct));
  out.push('',
    '// The square, the click, the admission and the cell result (DOS_NATIVE_CELL_STRUCTS).');
  for (const struct of cellStructs) out.push(...structLines(types, struct));
  out.push('', "// The matrix batch's indices (DOS_NATIVE_MATRIX_INDEX) and cell (DOS_NATIVE_MATRIX_CELL).",
    ...Object.entries(matrixIndex).map(([name, value]) => constantLine(name, value, false)),
    ...structLines(types, matrixCell));
  // The card result, with its slot and click flag bits.
  const bits = (prefix, names) => `enum { ${names.map((name, bit) =>
    `${prefix}_${cardUpper(name)} = 1u << ${bit}`).join(', ')} };`;
  out.push(...cardHeaderLines(types, { cardMetrics, cardPhases, cardRiders, cardIndex, card },
    'DOS_NATIVE', [
      "// The card result's slot and click flag bits (DOS_NATIVE_CARD_SLOT_FLAGS, DOS_NATIVE_CARD_CLICK_FLAGS).",
      bits('CARD_SLOT', cardSlotFlags), bits('CARD_CLICK', cardClickFlags)]));
  out.push(...recordHeaderLines(types, { recordFamilies, recordStructs, recordFields,
    writeCauses }, builds, 'DOS_NATIVE', (unionFields, out) => {
    // Each record word's battle record field: its descriptor's index and its element, -1 for a
    // scalar.
    const wordFields = recordWords.map(([name, element]) => {
      const code = unionFields.findIndex(field => field.family === 'BATTLE_UNIT'
        && field.name === name);
      const count = code < 0 ? 0 : unionFields[code].count;
      if (code < 0 || recordFields.some(([, table]) => table[code].store === 'ABSENT')
          || (element === undefined ? count !== 0
        : !(Number.isInteger(element) && element >= 0 && element < count))) {
        throw new Error(`DOS_NATIVE_RECORD_WORDS: ${name}[${element}] is no BATTLE_UNIT field `
          + 'element');
      }
      return `{${code}, ${element === undefined ? -1 : element}}`;
    });
    out.push('', "// Each record word's battle record field (DOS_NATIVE_RECORD_WORDS): its",
      "// descriptor's index in RECORD_FIELDS and its element, -1 for a scalar.",
      'typedef struct { int32_t field; int32_t element; } RecordWord;',
      `static const RecordWord RECORD_WORDS[REC_WORDS] = { ${wordFields.join(', ')} };`);
  }));
  const count = (struct, name) => struct.members.find(member => member.name === name).count;
  // The preparation's tables, each build's under its `#if BUILD` (buildBranches): the shipped
  // unit_types rows with the zero row after them, and the SPELLDAT records, each unstated field
  // with spell_field's halt message; then the received bonuses' records, the preparation input,
  // the engine state and the prepared unit.
  const comment = text => {
    if (!/^[ -~]*$/.test(text) || text.endsWith('\\')) throw new Error(`Native comment ${text}`);
    return text;
  };
  const { stride, rowCount, versions: unitTypeVersions } = unitTypes;
  out.push('', '// The shipped unit_types rows of each build, row t at t*UNIT_TYPE_STRIDE, and one zero',
    '// row after them (DOS_NATIVE_UNIT_TYPE_TABLE).',
    `#define UNIT_TYPE_STRIDE ${stride}`, `#define UNIT_TYPE_ROWS ${rowCount}`,
    ...buildBranches(builds, unitTypeVersions, 'unit_types', (rows, versions) => [
      `// ${versions.join(', ')}`,
      'static const uint8_t UNIT_TYPE_BYTES[(UNIT_TYPE_ROWS+1)*UNIT_TYPE_STRIDE] = {',
      ...rows.map(([name, bytes], type) => `  ${bytes.join(', ')}, // ${type}: ${comment(name)}`),
      `  ${new Array(stride).fill(0).join(', ')}, // the zero row`, '};']));
  const { fields: spellFields, count: spellCount, versions: spellVersions } = spellData;
  out.push('', "// The SPELLDAT records of each build (DOS_NATIVE_SPELL_DATA), by spell index: each field's",
    "// value, and for a field the record does not state, no value and spell_field's halt message.",
    '// A record not stated has no name.',
    `enum { ${spellFields.map((field, code) => `SPELL_FIELD_${identifier(field).toUpperCase()} = ${code}`)
      .join(', ')}, SPELL_FIELD_COUNT = ${spellFields.length} };`,
    `#define SPELL_DATA_COUNT ${spellCount}`,
    'typedef struct { const char *name; int32_t value[SPELL_FIELD_COUNT]; '
      + 'const char *unstated[SPELL_FIELD_COUNT]; } SpellRecord;',
    ...buildBranches(builds, spellVersions, 'SPELLDAT', (spells, versions) => [
      `// ${versions.join(', ')}`,
      'static const SpellRecord SPELL_DATA[SPELL_DATA_COUNT] = {',
      ...spells.map(({ spell, name, values }) => `  [${spell}] = {.name = ${cString(name)}, `
        + `.value = {${values.map(value => value === null ? 0 : value).join(', ')}}, `
        + `.unstated = {${values.map((value, f) => value !== null ? '0'
          : cString(`spell_field: ${name}'s ${spellFields[f]} is not stated: no ported read of `
            + 'that record needed it.')).join(', ')}}},`),
      '};']));
  const [, preparation] = preparationStructs;
  out.push('', "// The received battlefield bonuses' records (DOS_NATIVE_RECEIVED_FIELDS).",
    `enum { ${receivedFields.map((field, code) => `RECEIVED_${identifier(field).toUpperCase()} = `
      + `${code}`).join(', ')}, RECEIVED_COUNT = ${receivedFields.length} };`,
    '// The request, the preparation input, the engine state and the prepared unit',
    '// (DOS_NATIVE_PREPARATION_STRUCTS).',
    `#define PREPARATION_REQUESTS ${count(preparation, 'requests')}`);
  for (const struct of preparationStructs) out.push(...structLines(types, struct));
  return out;
}

let checkedCompiler = null;
function compiler() {
  if (checkedCompiler) return checkedCompiler;
  const zig = process.env.WASM_CC;
  if (!zig) throw new Error(`Set WASM_CC to Zig ${ZIG_VERSION}`);
  const version = spawnSync(zig, ['version'], { encoding: 'utf8', windowsHide: true });
  const reported = version.error ? version.error.message : (version.stdout || version.stderr).trim();
  if (version.status !== 0 || reported !== ZIG_VERSION) {
    throw new Error(`WASM_CC must be Zig ${ZIG_VERSION}; ${zig} reports ${JSON.stringify(reported)}`);
  }
  return checkedCompiler = zig;
}

// Compiles one root source into `directory`. wasm-ld names the module after the output file, so
// `outputName` is part of the product.
function compile(source, flags, outputName, directory) {
  const zig = compiler();
  const output = path.join(directory, outputName);
  const args = ['cc', ...flags, path.join(root, source), '-o', output];
  const start = performance.now();
  const result = spawnSync(zig, args, { encoding: 'utf8', windowsHide: true });
  if (result.error || result.status !== 0) {
    throw new Error(`zig cc ${source} failed: ${result.error ? result.error.message : result.stderr}`);
  }
  return { output, compiler: zig, args, buildMs: performance.now() - start };
}

// The module built from `source`, and its script form, the product the page loads.
function buildProduct({ source, module, product, constant, define, flags }) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'build-native-'));
  try {
    const bytes = fs.readFileSync(compile(source, flags, module, directory).output);
    const base64 = bytes.toString('base64');
    const lines = [];
    for (let at = 0; at < base64.length; at += BASE64_LINE) lines.push(base64.slice(at, at + BASE64_LINE));
    const script = [`// Generated by tools/build_native.js: ${module}, the engine module built from ${source}`,
      `// with ${define}, as base64. Calculator/native_module.js loads it (nativeEngineBytes).`,
      '// Do not edit.', "'use strict';", `const ${constant} = \``, ...lines, '`;', ''].join('\n');
    return { product, moduleBytes: bytes.length, content: Buffer.from(script) };
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

// Writes `content` to `file`, or under --check records `file` in `stale` when it differs. Returns
// whether the file already held it.
function writeProduct(file, content, check, stale) {
  const target = path.join(root, file);
  const same = fs.existsSync(target) && fs.readFileSync(target).equals(content);
  if (check) { if (!same) stale.push(file); }
  else if (!same) fs.writeFileSync(target, content);
  return same;
}

function main() {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--check')) throw new Error('Usage: node tools/build_native.js [--check]');
  const check = args.includes('--check');
  const stale = [];
  const report = (product, same, extra = {}) => console.log(JSON.stringify({ product, ...extra,
    [check ? 'matches' : 'changed']: check ? same : !same }));
  const context = loadCalculatorContext();
  const { NATIVE_COMMON_DECLARATIONS: common } = bindings(context, ['NATIVE_COMMON_DECLARATIONS']);
  // The headers are written before the modules compile against them.
  report(COMMON_HEADER, writeProduct(COMMON_HEADER, commonHeader(common), check, stale));
  for (const engine of ENGINES) {
    const { [engine.declarations]: declarations, [engine.fingerprint]: fingerprint,
      [engine.builds]: builds } = bindings(context,
      [engine.declarations, engine.fingerprint, engine.builds]);
    report(engine.header, writeProduct(engine.header,
      engineHeader(engine, common, declarations, fingerprint, builds), check, stale));
    for (const product of engineProducts(engine, builds)) {
      const built = buildProduct(product);
      report(built.product, writeProduct(built.product, built.content, check, stale),
        { wasmBytes: built.moduleBytes });
    }
  }
  if (stale.length) {
    throw new Error(`Checked-in products differ from a rebuild of native/ with Zig ${ZIG_VERSION}: ${stale.join(', ')}`);
  }
}

main();
