// The interface every native engine module shares: the layout tool that lays a declared struct
// out as C does, with the packing and reading of its members; and the shared declarations
// tools/build_native.js generates the shared C header, native/common/native_abi.h, from — the
// statuses, the field stores, the record head and field descriptor, the halt and the trace —
// collected in NATIVE_COMMON_DECLARATIONS. Each engine's own declarations (DOS_NATIVE_DECLARATIONS,
// `dos_abi.js`; CASTER_NATIVE_DECLARATIONS, `caster_abi.js`) are fingerprinted with these
// (nativeFingerprint).
'use strict';

// --- The native statuses ---
//
// What `native_plan_pair`, `native_card_resolve` and `native_plan_solve` return, and the card
// result's status. tools/build_native.js declares them to C as the PairStatus and SolveStatus
// enums, each name prefixed with its group's; the worker and the card read them here.
// - pair: the plan was admitted, refused by the engine, or named no packed input.
// - solve: the means or the card's distributions were published; or memory ran out (CAPACITY) or
//   the deadline passed (DEADLINE), both resource failures on which the worker samples the plan
//   (`native_plan_sample`) instead and the card, which has no deadline, reports the click
//   unsupported; or the native record
//   arithmetic reached a signed division by zero or a Life Steal restore through zero hits
//   (NATIVE_GAP), a frontier's mass was not 1 or an outcome's booking would take a pending damage
//   category out of its 16-bit word (INVALID_OUTCOME), or the plan held a value its step cannot
//   take (INVALID_DESCRIPTOR).
const NATIVE_STATUS = Object.freeze({
  pair: Object.freeze({ INVALID_INPUT: -1, ADMITTED: 0, REFUSED: 1 }),
  solve: Object.freeze({ OK: 0, CAPACITY: 1, NATIVE_GAP: 2, INVALID_OUTCOME: 3,
    INVALID_DESCRIPTOR: 4, DEADLINE: 5 }),
});

// The matrix rankings' groups of a refused attack (ui_matrix.js), which each engine's refusal
// sites state (DOS_CLICK_SITES, `dos_sites.js`; CASTER_CLICK_REFUSALS, `caster_card.js`): the
// attacker cannot attack any defender, a loss in the attacker's ranking only; and the defender
// cannot be hit, a loss for the attacker and a win for the defender. An invalid matchup counts in
// neither ranking.
const NATIVE_REFUSAL_RANKING = Object.freeze({ ATTACKER: 'attacker', DEFENDER: 'defender' });

// --- The layout tool ---
//
// Each struct is declared once: tools/build_native.js generates its C struct from the
// declaration, and JavaScript packs and reads it through the same declaration. A struct lays its
// members out as C does, sorted by alignment, and the header asserts every offset. A record field
// takes its C type from the width and signedness its engine's record layout states and holds the
// values a store into the record can leave (record_put, native/common/record_store.c); any other
// field states its type, and a field JavaScript packs how its source value is encoded. Each
// member's `about` names what it holds, which the header states beside it.

const NATIVE_TYPES = Object.freeze({
  int8: Object.freeze({ bytes: 1, min: -0x80, max: 0x7f, set: 'setInt8', c: 'int8_t' }),
  uint8: Object.freeze({ bytes: 1, min: 0, max: 0xff, set: 'setUint8', c: 'uint8_t' }),
  int16: Object.freeze({ bytes: 2, min: -0x8000, max: 0x7fff, set: 'setInt16', c: 'int16_t' }),
  uint16: Object.freeze({ bytes: 2, min: 0, max: 0xffff, set: 'setUint16', c: 'uint16_t' }),
  int32: Object.freeze({ bytes: 4, min: -0x80000000, max: 0x7fffffff, set: 'setInt32',
    c: 'int32_t' }),
  uint32: Object.freeze({ bytes: 4, min: 0, max: 0xffffffff, set: 'setUint32', c: 'uint32_t' }),
  // Output only: the cell result's means and the card result's probabilities
  // (DOS_NATIVE_CELL_RESULT, DOS_NATIVE_CARD_RESULT).
  float64: Object.freeze({ bytes: 8, min: -Infinity, max: Infinity, set: 'setFloat64',
    c: 'double' }),
  // Output only, read as a BigInt: a halted store's index and value (Halt, NATIVE_RUN_STRUCTS).
  int64: Object.freeze({ bytes: 8, min: -Infinity, max: Infinity, set: 'setBigInt64',
    c: 'int64_t' }),
});

// How a packed field's source value becomes its integer; undefined where it has none. A field
// with a token list encodes a token as its index in the list.
const NATIVE_ENCODINGS = Object.freeze({
  flag: value => value === true ? 1 : value === false ? 0 : undefined,
  decimal: value => typeof value === 'string' && /^(0|[1-9][0-9]*)$/.test(value)
    ? Number(value) : undefined,
});

// One field: its C member name and type, what it holds (`about`), and optionally an element
// count, an encoding, the token list a token field indexes, and a range narrower than its type's;
// a range its type cannot hold halts.
function nativeField(name, type, { about, count = null, encode = null, tokens = null, min,
  max }) {
  if (!NATIVE_TYPES[type]) throw new Error(`Native layout: ${name} has type ${type}`);
  const range = { min: min ?? NATIVE_TYPES[type].min, max: max ?? NATIVE_TYPES[type].max };
  if (range.min < NATIVE_TYPES[type].min || range.max > NATIVE_TYPES[type].max) {
    throw new Error(`Native layout: ${name} (${type}) cannot hold ${range.min}..${range.max}.`);
  }
  return Object.freeze({ name, type, about, count,
    encode: tokens ? value => tokens.indexOf(value) : encode && NATIVE_ENCODINGS[encode],
    tokens: tokens && Object.freeze([...tokens]), ...range });
}

// A member named `name` holding one, or `count`, of the laid-out struct `struct`, a C typedef
// (DOS_NATIVE_CLICK_STRUCTS); `about` names what it holds.
function nativeStructMember(name, struct, about, count = null) {
  return Object.freeze({ name, struct, about, count });
}

// A struct or member group laid out as C lays it out: members sorted by alignment, each at the
// next offset its alignment allows, and the size padded to the largest alignment.
function nativeLayout(member) {
  if (member.struct) {
    return Object.freeze({ ...member, align: member.struct.align,
      size: member.struct.size * (member.count || 1) });
  }
  if (!member.members) {
    const bytes = NATIVE_TYPES[member.type].bytes;
    return Object.freeze({ ...member, align: bytes, size: bytes * (member.count || 1) });
  }
  let offset = 0;
  const members = member.members.map(nativeLayout).sort((p, q) => q.align - p.align)
    .map(laid => {
      offset = Math.ceil(offset / laid.align) * laid.align;
      const placed = Object.freeze({ ...laid, offset });
      offset += laid.size;
      return placed;
    });
  const align = Math.max(1, ...members.map(laid => laid.align));
  return Object.freeze({ ...member, members: Object.freeze(members), align,
    size: Math.ceil(offset / align) * align });
}

// Writes the struct or member group `struct` at `base` of `view` from `source`, an object holding
// each member's value under the member's name: a member group's an object of its members, a
// member of a struct type the list of its `count` elements' objects (or the one object), and a
// counted field the list of its values. An absent or null value, or one its field cannot hold,
// halts.
function nativePack(struct, source, view, base, where = struct.name) {
  if (!source || typeof source !== 'object') {
    throw new Error(`Native input: ${where} is ${JSON.stringify(source)}, not an object.`);
  }
  for (const member of struct.members) {
    const at = base + member.offset;
    const path = `${where}.${member.name}`;
    const raw = source[member.name];
    if (member.members) { nativePack(member, raw, view, at, path); continue; }
    if (member.struct) {
      const elements = member.count ? raw : [raw];
      if (!Array.isArray(elements) || elements.length !== (member.count || 1)) {
        throw new Error(`Native input: ${path} is not ${member.count || 1} elements.`);
      }
      elements.forEach((element, i) => nativePack(member.struct, element, view,
        at + i * member.struct.size, member.count ? `${path}[${i}]` : path));
      continue;
    }
    if (member.count && !((Array.isArray(raw) || ArrayBuffer.isView(raw))
        && raw.length === member.count)) {
      throw new Error(`Native input: ${path} is not ${member.count} values.`);
    }
    const type = NATIVE_TYPES[member.type];
    for (let i = 0; i < (member.count || 1); i++) {
      const value = member.count ? raw[i] : raw;
      const place = member.count ? `${path}[${i}]` : path;
      if (value === undefined || value === null) {
        throw new Error(`Native input: ${place} is ${value === null ? 'null' : 'absent'}.`);
      }
      const encoded = member.encode ? member.encode(value) : value;
      if (!Number.isInteger(encoded) || encoded < member.min || encoded > member.max) {
        throw new Error(`Native input: ${place} is ${JSON.stringify(value)}, which `
          + `${member.name} (${member.type}, ${member.min}..${member.max}) cannot hold.`);
      }
      view[type.set](at + i * type.bytes, encoded, true);
    }
  }
}

// Whether `value` is a byte array or buffer of this or another realm: a structured clone or a
// `vm` context makes its own.
function nativeIsBytes(value, kind = 'Uint8Array') {
  return Object.prototype.toString.call(value) === `[object ${kind}]`;
}

// The member at the dotted path `path` of `struct`, and its offset from the struct's start. A path
// through a member with a count, or to none, halts.
function nativeMemberAt(struct, path) {
  let holder = struct;
  let offset = 0;
  let member = null;
  for (const name of path.split('.')) {
    if (member && member.count) throw new Error(`Native layout: ${path} passes through an array.`);
    member = holder && holder.members && holder.members.find(candidate => candidate.name === name);
    if (!member) throw new Error(`Native layout: ${struct.name} has no member ${path}.`);
    offset += member.offset;
    holder = member.struct || member;
  }
  return { offset, member };
}

// The member `member` at `at` of `view`: a value, an array where it has a count, and a struct
// member as an object (nativeReadStruct).
function nativeReadMember(view, at, member) {
  const read = i => {
    if (member.struct) return nativeReadStruct(view, at + i * member.struct.size, member.struct);
    const type = NATIVE_TYPES[member.type];
    return view['get' + type.set.slice(3)](at + i * type.bytes, true);
  };
  return member.count ? Array.from({ length: member.count }, (_, i) => read(i)) : read(0);
}

// The struct `struct` at `base` of `view`, each member read by nativeReadMember and a member
// group as an object of its members.
function nativeReadStruct(view, base, struct) {
  const result = {};
  for (const member of struct.members) {
    result[member.name] = member.members ? nativeReadStruct(view, base + member.offset, member)
      : nativeReadMember(view, base + member.offset, member);
  }
  return result;
}

// Writes `value` as element `i` of the scalar member `member` at `at` of `view`.
function nativeWriteMember(view, at, member, i, value) {
  const type = NATIVE_TYPES[member.type];
  view[type.set](at + i * type.bytes, value, true);
}

// --- The record head and field descriptor ---
//
// The engine records every store goes through (native/common/record_store.c), whose families and
// fields each engine declares:
// - NATIVE_FIELD_STORES: how a field's store narrows a value, FIELD_STORE_<name>: wrapped to its
//   width and read back signed or unsigned, held only on [0, half) for an unresolved signedness,
//   and held as an integer (DOS: the integer-HP deviation, dosIntegerHPField, `dos_records.js`);
//   ABSENT, a field the module's binary does not lay out, which a store halts on.
// - NATIVE_RECORD_HEAD: RecordHead, at offset 0 of every record: the record's family, RECORD_*
//   from 1, so a zeroed record names none, and its instance within the family, the identity its
//   log entries carry.
// - NATIVE_RECORD_FIELD: RecordField, one field's descriptor, which also names the field's offset
//   in the engine's own record (`layout_offset`), where a routine copying raw bytes reads it.
const NATIVE_FIELD_STORES = Object.freeze(['SIGNED', 'UNSIGNED', 'UNRESOLVED', 'INTEGER',
  'ABSENT']);
const NATIVE_RECORD_HEAD = nativeLayout({ name: 'RecordHead', members: [
  nativeField('family', 'int32', { about: 'the record\'s family, RECORD_*' }),
  nativeField('instance', 'int32', { about: 'the record\'s index among its family\'s' }),
] });
const NATIVE_RECORD_FIELD = nativeLayout({ name: 'RecordField', members: [
  ['family', 'its family, RECORD_*'], ['offset', 'its member\'s offset in Rec_<family>'],
  ['width', 'its width in bytes, which a store wraps to; 0 where the build does not lay it out'],
  ['bytes', 'its member\'s element size in bytes'], ['store', 'its store, FIELD_STORE_*'],
  ['count', 'its element count, 0 for a scalar'],
  ['layout_offset', 'its offset in the engine\'s record'],
].map(([name, about]) => nativeField(name, 'int32', { about })) });

// --- The trace and the halt ---
//
// The trace and the halt (native/common/recorder.c), which every export that can halt leaves.
// tools/build_native.js declares the two tables to C as enums in their order and each struct of
// NATIVE_RUN_STRUCTS as a typedef, in this order.
// - NATIVE_HALT_KINDS, HALT_<name>: what stopped the module. NONE, until a halt; ERROR, a fault
//   (Error); SUPPORT_GAP, an input the port does not execute (combatSupportGap,
//   `native_module.js`); NOT_PORTED, a reconstructed branch the port does not execute
//   (nativeHaltError).
// - NATIVE_TRACE_KINDS, TRACE_<name>: a routine frame's entry (its name at `site`) and its
//   leave; a routine's store (the routine's name at `site`, its address at `address`) and a stated
//   store (its source at `site`), each with its cause at `cause`; a value a routine's local takes
//   (the routine's name at `site`, its address at `address`, the local's name at `quantity`, the
//   value at `after`, and at `cause` the cause of a term, a value the routine states one for
//   (TRACE_TERM), otherwise 0); and the click's tags (DOS: the slot of BU_AttackTarget's next
//   attack call, SLOT_*, at `index`; and the roll of BU_ProcessAttack's next resistance query,
//   DOS_NATIVE_ATTACK_ROLLS, at `index`, with the riders its outcome is booked in, a bit per
//   DOS_NATIVE_CARD_RIDERS index, at `after`).
// - NATIVE_RUN_STRUCTS: Halt (the halt: its kind and message, and for a store's halt the
//   field descriptor, or -1, the store's site, the innermost routine frame, the index and the
//   value; for another halt, the value its message names at `%d`); TraceEntry (one trace entry: a
//   store's field descriptor, or -1, record instance, index, or -1 for a scalar, the words before
//   and after, each its field's bits as a signed word, and its cause); Trace (the entry count and
//   the block holding them: its first, TRACE_CAP entries in the area, or past them a larger block
//   the trace grows into in the solver's arena, native/common/recorder.c); RunArea (the halt and
//   the trace of the last traced run, at `native_run_area`). Strings are pointers to
//   NUL-terminated text in the module's memory.
const NATIVE_HALT_KINDS = Object.freeze(['NONE', 'ERROR', 'SUPPORT_GAP', 'NOT_PORTED']);
const NATIVE_HALT_KIND = Object.freeze(Object.fromEntries(
  NATIVE_HALT_KINDS.map((name, code) => [name, code])));
const NATIVE_TRACE_KINDS = Object.freeze(['ENTER', 'LEAVE', 'STORE', 'STATED', 'VALUE', 'SLOT',
  'ROLL']);
const NATIVE_TRACE_KIND = Object.freeze(Object.fromEntries(
  NATIVE_TRACE_KINDS.map((name, code) => [name, code])));
const NATIVE_RUN_STRUCTS = (() => {
  const member = (name, type, about) => nativeField(name, type, { about });
  const halt = nativeLayout({ name: 'Halt', members: [
    member('kind', 'int32', 'the halt\'s kind, HALT_*'),
    member('message', 'uint32', 'its message'),
    member('field', 'int32', 'a halted store\'s field descriptor, or -1'),
    member('stated', 'int32', 'whether the store is stated'),
    member('site', 'uint32', 'the store\'s routine name or stated source'),
    member('address', 'uint32', 'the store\'s address'),
    member('frame', 'uint32', 'the innermost routine frame\'s name, or 0'),
    member('index', 'int64', 'the store\'s index'),
    member('value', 'int64', 'the store\'s value, or the value the message names'),
  ] });
  const entry = nativeLayout({ name: 'TraceEntry', members: [
    member('kind', 'int32', 'the entry kind, TRACE_*'),
    member('field', 'int32', 'the field descriptor'),
    member('instance', 'int32', 'the record\'s instance'),
    member('index', 'int32', 'the element, or -1; a tag\'s slot or roll'),
    member('before', 'int32', 'the field\'s word before'),
    member('after', 'int32', 'the field\'s word after; a value; a roll\'s riders'),
    member('site', 'uint32', 'the routine name or stated source'),
    member('address', 'uint32', 'the store\'s or value\'s address'),
    member('quantity', 'uint32', 'a value\'s local'),
    member('cause', 'int32', 'a store\'s or a term\'s cause, CAUSE_*, or 0'),
  ] });
  const trace = nativeLayout({ name: 'Trace', members: [
    member('count', 'int32', 'the entries listed'),
    member('capacity', 'int32', 'the entries the block at `at` holds'),
    member('at', 'uint32', 'the block holding the entries: `entry`, or a grown block in the arena'),
    nativeStructMember('entry', entry, 'the first block of entries', 16384),
  ] });
  const area = nativeLayout({ name: 'RunArea', members: [
    nativeStructMember('halt', halt, 'the halt'),
    nativeStructMember('trace', trace, 'the trace of the last traced run'),
  ] });
  return Object.freeze([halt, entry, trace, area]);
})();
const NATIVE_RUN_AREA = NATIVE_RUN_STRUCTS[3];

// --- The shared declarations and the fingerprint ---
//
// Every table tools/build_native.js declares to C in the shared header, under the name it reads
// it by; the generator reads no other, and halts on one here it does not emit.
const NATIVE_COMMON_DECLARATIONS = Object.freeze({
  types: NATIVE_TYPES, statuses: NATIVE_STATUS, fieldStores: NATIVE_FIELD_STORES,
  recordHead: NATIVE_RECORD_HEAD, recordField: NATIVE_RECORD_FIELD, haltKinds: NATIVE_HALT_KINDS,
  traceKinds: NATIVE_TRACE_KINDS, runStructs: NATIVE_RUN_STRUCTS,
});

// The fingerprint of an engine's declarations `declarations` with the shared ones: the FNV-1a
// hash of their text, each struct member of a struct type naming its typedef. The engine's
// generated header states it, its module exports it (native_fingerprint), and the loader halts on
// a module whose fingerprint differs (nativeEngineChecked, `native_module.js`), so a module built
// from any other declaration does not load.
function nativeFingerprint(declarations) {
  const text = JSON.stringify({ common: NATIVE_COMMON_DECLARATIONS, engine: declarations },
    (key, value) => key === 'struct' ? value.name : value);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return hash;
}
