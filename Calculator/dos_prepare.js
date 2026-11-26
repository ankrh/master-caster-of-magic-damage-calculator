// One card's unit prepared in its version's native module (`native_prepare_unit`,
// `native/prepare.c`, which states the preparation sequence), and the prepared unit as the page
// and the matrix read it: its records, its packed NativeUnit, its stat view and the stat chains of
// its write log.
'use strict';

// The NativeUnit of the supported prepared unit `prepared` (dosPrepareUnit), as the module
// filled it.
function dosNativeUnitBytes(prepared) {
  if (!prepared.supported) {
    throw new Error('Native matrix input: the NativeUnit of a supported prepared unit only');
  }
  const bytes = prepared.nativeUnit;
  if (!nativeIsBytes(bytes) || bytes.length !== DOS_NATIVE_UNIT.size) {
    throw new Error(`Native matrix input: the prepared unit's NativeUnit is ${bytes.length} bytes, `
      + `not ${DOS_NATIVE_UNIT.size}.`);
  }
  return bytes;
}

// A prepared unit as a matrix worker returns it to the page: its packed NativeUnit, or why it is
// not prepared, the inputs the port does not execute (`unsupported`) and the invalid matchup
// (`invalid`), as dosPrepareUnit states them.
function dosNativePreparedUnit(prepared) {
  return prepared.supported ? { supported: true, unit: dosNativeUnitBytes(prepared) }
    : { supported: false, unsupported: prepared.unsupported, invalid: prepared.invalid };
}

// The value of the scalar field at the dotted member path `path` (`battle.ranged`) in the packed
// NativeUnit `unit`.
function dosNativeUnitValue(unit, path) {
  if (!nativeIsBytes(unit) || unit.length !== DOS_NATIVE_UNIT.size) {
    throw new Error('Native matrix input: the unit is not one packed NativeUnit.');
  }
  const { offset, member } = nativeMemberAt(DOS_NATIVE_UNIT, path);
  if (member.count || member.struct || member.members) {
    throw new Error(`Native matrix input: NativeUnit's ${path} is not a scalar field.`);
  }
  return nativeReadMember(new DataView(unit.buffer, unit.byteOffset, unit.length), offset,
    member);
}

// --- One card's preparation in the module ---
//
// JavaScript translates the card and decides what is supported (dosPreparationInput,
// `dos_translate.js`); the module states the engine state from the packed input
// (native_prepare_unit, native/translate.c).

// The packed NativePreparation of a preparation input's `source` (dosPreparationInput,
// `dos_translate.js`).
function dosNativePreparationBytes(source) {
  const view = new DataView(new ArrayBuffer(DOS_NATIVE_PREPARATION.size));
  nativePack(DOS_NATIVE_PREPARATION, source, view, 0);
  return new Uint8Array(view.buffer);
}

// The engine state `wasm`'s last preparation left (EngineState, at native_prep_state): each
// record member's records as dosNativeRecordRead reads them, a record array's records in their
// instances' order and only those stated (node_count, city_count), `hero` and `hero_slot` null
// where none is stated; the other members' values; and `unit_types_bytes` as bytes. With `parts`,
// only the members it names, and of a record array only its first `parts[name]` records where
// that is a number.
// The member of EngineState named `name` and its offset (nativeMemberAt), looked up once.
const DOS_NATIVE_ENGINE_STATE_MEMBERS = new Map();
function dosNativeEngineStateMember(name) {
  let found = DOS_NATIVE_ENGINE_STATE_MEMBERS.get(name);
  if (!found) {
    found = nativeMemberAt(DOS_NATIVE_ENGINE_STATE, name);
    DOS_NATIVE_ENGINE_STATE_MEMBERS.set(name, found);
  }
  return found;
}
function dosNativeEngineState(wasm, parts = null) {
  const view = new DataView(wasm.memory.buffer);
  const base = wasm.native_prep_state();
  const scalar = name => {
    const { offset, member } = dosNativeEngineStateMember(name);
    return nativeReadMember(view, base + offset, member);
  };
  const entry = scalar('entry_stated');
  const stated = { nodes: scalar('node_count'), _CITIES: scalar('city_count'),
    hero: scalar('hero_owner') < 0 ? 0 : 1, hero_slot: scalar('hero_slot_player') < 0 ? 0 : 1,
    entry_battle: entry, entry_unit: entry };
  // The snapshot's copies keep the instance of the record each copies.
  const copies = ['entry_battle', 'entry_unit'];
  const state = {};
  for (const member of DOS_NATIVE_ENGINE_STATE.members) {
    if (parts && !(member.name in parts)) continue;
    const at = base + member.offset;
    if (member.name === 'unit_types_bytes') {
      state[member.name] = new Uint8Array(wasm.memory.buffer.slice(at, at + member.size));
    } else if (member.name === 'unsupported') {
      const bytes = nativeReadMember(view, at, member);
      const end = bytes.indexOf(0);
      if (end < 0) throw new Error('Native engine state: the unsupported reason has no end.');
      state[member.name] = String.fromCharCode(...bytes.slice(0, end));
    } else if (member.struct) {
      const family = DOS_NATIVE_RECORD_FAMILIES[DOS_NATIVE_RECORD_STRUCTS.indexOf(member.struct)];
      const count = member.name in stated ? stated[member.name] : member.count || 1;
      if (count > (member.count || 1)) {
        throw new Error(`Native engine state: ${count} ${member.name} records, more than its `
          + `${member.count || 1}.`);
      }
      const limited = parts && typeof parts[member.name] === 'number';
      const read = limited ? parts[member.name] : count;
      if (limited && (!member.count || !Number.isInteger(read) || read < 0 || read > count)) {
        throw new Error(`Native engine state: ${read} ${member.name} records requested of `
          + `${member.count ? count : 'a single record'}.`);
      }
      const records = Array.from({ length: read }, (_, i) => {
        const { record, instance } = dosNativeRecordRead(wasm, at + i * member.struct.size, family);
        if (instance !== i && !copies.includes(member.name)) {
          throw new Error(`Native engine state: ${member.name}[${i}] is instance ${instance}.`);
        }
        return record;
      });
      state[member.name] = member.count ? records : records[0] || null;
    } else if (member.members) state[member.name] = nativeReadStruct(view, at, member);
    else state[member.name] = nativeReadMember(view, at, member);
  }
  return state;
}

// The conversions a preparation admitted, in their order (run_overland_stages,
// native/prepare.c), each by its display name: the card's in-place conversion `inPlace` (the index
// of its row in UT_IN_PLACE_FANTASTIC_ROWS, or -1), then each conversion request of `requests`
// (dosPreparationInput) the engine state `engine` flags admitted at its stage
// (`outcome_admitted`), whatever outcome a later stage left it.
function dosAdmittedConversions(inPlace, requests, engine, version) {
  requests.forEach((request, i) => {
    if (engine.outcome_admitted[i] && !request.conversion) {
      throw new Error(`Native preparation: request ${i} is flagged an admitted conversion, and is `
        + 'no conversion.');
    }
  });
  return [
    ...(inPlace < 0 ? [] : [dosWriteCauseLabel(UT_IN_PLACE_CONVERSION_CAUSES[inPlace], version)]),
    ...requests.filter((request, i) => engine.outcome_admitted[i])
      .map(request => dosWriteCauseLabel(request.control, version)),
  ];
}

// Where in the stages an overland request's outcome is from, named by the conversions `admitted`
// (dosAdmittedConversions) around its stage `stage`: `before <conversion>` or `after
// <conversion>`; null where no conversion was admitted.
function dosStageName(stage, admitted) {
  if (!admitted.length) return null;
  if (!Number.isInteger(stage) || stage < 0 || stage > admitted.length) {
    throw new Error(`Native preparation: stage ${stage} of ${admitted.length} admitted conversions.`);
  }
  return stage < admitted.length ? `before ${admitted[stage]}` : `after ${admitted[stage - 1]}`;
}

// The outcomes of the requests `requests` (dosPreparationInput) the module ran, from the
// engine state `engine` (dosNativeEngineState): the overland stages' in their order
// (run_overland_stages, native/prepare.c), then the combat requests' in theirs (run_requests).
// Each is the request with its caster, `overland: true` for an overland cast or conversion with
// `stage`, where conversions were admitted, the stage its outcome is from (dosStageName), and
// either `stored: true`, or `refused`, the site that refused it (`<build>:0x<ADDRESS>`, the
// build's annotation token `annotation`, dosNativeSiteAnnotation, or `ruling:<name>` for a
// Ruling's refusal, DOS_NATIVE_RULING_REFUSALS), or `stored: false` with `unstored`, the test
// that left its combat cast unstored (`<build>:0x<ADDRESS>`). `admitted` are the admitted
// conversions (dosAdmittedConversions).
function dosNativeOutcomes(requests, engine, admitted, annotation) {
  const OUTCOME = Object.fromEntries(DOS_NATIVE_REQUEST_OUTCOMES.map((name, code) => [name, code]));
  const overland = [];
  const combat = [];
  requests.forEach((request, i) => {
    const code = engine.outcome[i];
    const caster = engine.outcome_caster[i];
    if (code === OUTCOME.NOT_RUN) return;
    // A conversion's stage is named by the conversion admitted before it, where one was.
    const stage = !engine.outcome_overland[i] ? null
      : !request.conversion ? dosStageName(engine.outcome_stage[i], admitted)
        : engine.outcome_stage[i] > 0 ? dosStageName(engine.outcome_stage[i], admitted
          .slice(0, engine.outcome_stage[i])) : null;
    const head = engine.outcome_overland[i]
      ? { ...request, caster, overland: true, ...(stage ? { stage } : {}) } : { ...request, caster };
    const site = `${annotation}:0x${engine.outcome_site[i].toString(16).toUpperCase()}`;
    let outcome;
    if (code === OUTCOME.REFUSED) outcome = { ...head, refused: site };
    else if (code === OUTCOME.RULED_OUT) {
      const ruling = DOS_NATIVE_RULING_REFUSALS[engine.outcome_site[i] - 1];
      if (!ruling) {
        throw new Error(`Native preparation: request ${i}'s Ruling refusal `
          + `${engine.outcome_site[i]} is not declared.`);
      }
      outcome = { ...head, refused: `ruling:${ruling}` };
    } else if (code === OUTCOME.NOT_STORED) outcome = { ...head, stored: false, unstored: site };
    else if (code === OUTCOME.STORED) outcome = { ...head, stored: true };
    else throw new Error(`Native preparation: request ${i}'s outcome ${code} is not declared.`);
    (engine.outcome_overland[i] ? overland : combat).push(outcome);
  });
  for (let i = requests.length; i < engine.outcome.length; i++) {
    if (engine.outcome[i] !== OUTCOME.NOT_RUN) {
      throw new Error(`Native preparation: the module reports an outcome for request ${i}, past `
        + `the ${requests.length} requested.`);
    }
  }
  return [...overland, ...combat];
}

// The records a prepared unit of `version` keeps (dosPrepareUnit), from the engine state
// `engine` (dosNativeEngineState) a supported preparation left and its unit's `unit_types` row
// bytes `rowBytes`: the battle record and the key its log entries name it by (`battleKey`,
// nativeRecordKey), its persistent record and its `unit_types` row. Each record carries its
// version's layout (dosVersionLayouts) as a non-enumerable member, `__layout`.
function dosNativePreparedRecords(engine, rowBytes, version) {
  const layouts = dosVersionLayouts(version);
  const laid = (family, record) => Object.defineProperty(record, '__layout',
    { value: layouts[family], enumerable: false });
  const units = engine._UNITS.map(record => laid('_UNITS', record));
  const battle = laid('BATTLE_UNIT', engine.BATTLE_UNIT[0]);
  const unit = units[battle.unit_idx];
  if (!unit) throw new Error(`Native preparation: the battle unit's unit_idx ${battle.unit_idx} `
    + 'names no unit record.');
  return { battle, battleKey: nativeRecordKey('BATTLE_UNIT', 0), unit,
    row: dosDecodeUnitTypeRow(rowBytes, version) };
}

// The engine-state members a prepared unit is read from (dosNativeOutcomes,
// dosNativePreparedRecords), for dosNativeEngineState: of the battle records, the first.
const DOS_NATIVE_PREPARED_PARTS = Object.freeze(Object.fromEntries([['BATTLE_UNIT', 1],
  ...['_UNITS', 'unsupported', 'no_figure_standing', 'outcome', 'outcome_caster', 'outcome_overland', 'outcome_site',
    'outcome_stage', 'outcome_admitted']
    .map(name => [name, true])]));

// Why the module's preparation `engine` (dosNativeEngineState) of the card on `side`, whose
// Damage Taken is `damage`, leaves the unit unprepared: the inputs the port does not execute, its
// `unsupported` reason, and an invalid matchup (dosInvalidMatchupMessage, `dos_sites.js`), where
// the Damage Taken leaves no figure standing (`no_figure_standing`, `apply_card_damage`,
// native/prepare.c): the unit could not make or receive the click. Each is empty where none.
function dosNativePreparationReasons(engine, side, damage) {
  const invalid = engine.no_figure_standing ? [{ reason: `the ${side === 'a' ? 'Attacker'
    : 'Defender'} has no hit points left: Damage Taken ${damage} destroys every figure`,
  test: 'Damage Taken', site: null,
  detail: 'The Damage Taken ruling (CLAUDE.md, *Rulings*): the damage leaves the unit no figure '
    + 'standing at the click.' }] : [];
  return { unsupported: engine.unsupported ? [engine.unsupported] : [], invalid };
}

// One card's preparation in the module (native_prepare_unit), traced or not, for the card `state`
// on `side` under `context`: the reasons the card is unsupported, as dosPreparationInput states
// them, with no invalid matchup (`invalid` empty); or `supported`, false where the module states
// a reason (dosNativePreparationReasons: `unsupported` and `invalid`, each empty where none),
// with the request outcomes (`requests`, dosNativeOutcomes), its log and its terms
// (nativeLog, empty untraced), and with `engineState` the whole engine state it leaves (`state`,
// dosNativeEngineState); and for a supported unit the records it keeps (dosNativePreparedRecords)
// and its NativeUnit as the module fills it (`nativeUnit`).
function dosNativePreparation(state, side, context, { trace = false, engineState = false } = {}) {
  const input = dosPreparationInput(state, side, context);
  if (!input.supported) return { ...input, invalid: [] };
  const wasm = nativeEngineRoutines(context.globals.version);
  const bytes = dosNativePreparationBytes(input.source);
  new Uint8Array(wasm.memory.buffer, wasm.native_prep_input(), bytes.length).set(bytes);
  nativeCall(wasm, 'native_prepare_unit', [trace ? 1 : 0]);
  const engine = dosNativeEngineState(wasm, engineState ? null : DOS_NATIVE_PREPARED_PARTS);
  const { unsupported, invalid } = dosNativePreparationReasons(engine, side, input.source.damage);
  const { log, terms } = trace ? nativeLog(wasm) : { log: [], terms: [] };
  const admitted = dosAdmittedConversions(input.source.in_place, input.requests, engine,
    context.globals.version);
  const prepared = { supported: !unsupported.length && !invalid.length, side, context, unsupported,
    invalid,
    requests: dosNativeOutcomes(input.requests, engine, admitted, dosNativeSiteAnnotation(wasm)),
    log, terms,
    traced: trace, ...(engineState ? { state: engine } : {}) };
  if (!prepared.supported) return prepared;
  const version = context.globals.version;
  const stride = dosVersionLayouts(version).unit_types.stride;
  const type = engine._UNITS[engine.BATTLE_UNIT[0].unit_idx]?.type;
  if (!Number.isInteger(type)) throw new Error('Native preparation: the battle unit names no unit.');
  const rowAt = wasm.native_prep_state() + dosNativeEngineStateMember('unit_types_bytes').offset
    + type * stride;
  const at = wasm.native_prep_unit();
  return { ...prepared,
    ...dosNativePreparedRecords(engine, new Uint8Array(wasm.memory.buffer.slice(rowAt,
      rowAt + stride)), version),
    nativeUnit: new Uint8Array(wasm.memory.buffer.slice(at, at + DOS_NATIVE_UNIT.size)) };
}

// --- The prepared unit's stat view ---

const DOS_RACE_NAMES = Object.freeze(Object.fromEntries(
  Object.entries(DOS_RACE_BYTES).map(([name, byte]) => [byte, name])));

// --- The hover chains: the write log, read back per displayed stat ---
//
// Each chain is one displayed stat of one side's battle record: the fields it is read from, how it
// is read, and its base: the `unit_types` value the card states for it (the editable base), or for
// a chance per die the engine's fixed 30% (`fixedBase`). A fixed-base chain names the base `Base`;
// the writes of its `entering` cause to its `entering` field are where the unit's own value enters
// it, and carry that entry's label as a change. The chain is
// every logged write to those fields of that record, in execution order, each with the value the
// stat held before and after it and the write's cause (DOS_WRITE_CAUSES); a write that leaves the
// stat where it was is not a transform and is left out. It ends on the value the record holds at
// the click, which is the displayed result. A write of the experience level bonus also carries the
// persistent record's `Level` as the log has it when the write is made, which `BU_Apply_Level_Bonus`
// reads (`unitcalc.c` 131:0x8F889), with its contributors (dosLevelContributors), and whether the
// unit is a hero (`Hero_Slot`), whose ladder that level names a rank of. A write of the
// constructor's Undead block (cause `undead`) carries the cause of the logged write that set the
// persistent record's Undead mutation (`mutation`): the marker's, or a spell's or return's that
// made the unit undead, which the block's own cause does not tell apart. A write, term or level
// whose cause is an overland request admitted where conversions were also admitted carries the
// stage it was admitted in (`stage`, dosRequestStages).
// A stat whose routine stores a total it computes without storing the parts (`terms`: its local
// `quantity`, stored with the cause `store`) has, in place of each such store, the terms the call
// that computed it traced with their causes (TRACE_TERM, native/common/record_store.c), the first of them
// the `unit_types` value. A level-bonus term carries the level the routine's local holds at it:
// the call's last `level` term before it, or else the persistent `Level` as for a write.
// A level, stored or local, carries its contributors: the causes of the `level` terms of the call
// that computed it, in the engine's order (dosLevelContributors).
// The `Gold_*`/`Grey_*` accumulators are read by no chain: the game's one reader is the unit view,
// `unitview.c` (`Reference docs/DOS reconstructed/F782.gold-grey-signedness.evidence.md`).
const DOS_STAT_CHAINS = Object.freeze({
  figures: { fields: ['Max_Figures'], read: r => r.Max_Figures, base: row => row.Figures },
  melee: { fields: ['melee'], read: r => r.melee, base: row => row.Melee },
  sharedAttack: { fields: ['ranged'], read: r => r.ranged, base: row => row.Ranged,
    // The view publishes no shared attack for a record without a ranged type, so it has no chain.
    shown: bu => bu.ranged_type !== RAT_NONE },
  defense: { fields: ['defense'], read: r => r.defense, base: row => row.Defense },
  resistance: { fields: ['resist'], read: r => r.resist, base: row => row.Resist },
  // BU_HitPoints (131:0x8F306) and BU_Recompute_Hit_Points (131:0x90B81), `unitcalc.c`.
  hits: { fields: ['hits'], read: r => r.hits, base: row => row.Hits,
    terms: { quantity: 'hits', store: 'hitPoints' } },
  // ENGINE-CLAIM[runRecordChances]
// PROVENANCE[runRecordChances]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:340f6a1d0b01887de1987e3a | Reference docs/DOS reconstructed/combat.c@span:22:f1bd863bb2e19d690ca89983
// The chances as the view publishes them before an attack: 30% plus 10% per stored step
  // (`CMB_AttackRoll`, `combat.c` 131:0x98F84; `CMB_DefenseRoll`, 131:0x98FB5..0x98FBA). The
  // ranged distance penalty is the attack's, not the record's, and is not in the chain. The
  // unit's To hit enters `tohit` from its `unit_types` row (`BU_Construct`, 131:0x8EE1F). In
  // 1.31 only the ranged call (attack mode 2) adds `ranged_tohit` (131:0x99B64..0x99B87); the
  // thrown, breath and gaze calls are mode 1 (131:0x994CA, 0x99540, 0x99635). CP 1.60 and CoM 1
  // add it ahead of the mode test (160:0x99B71, com1:0x99B49). The generic chance is `tohit`
  // alone, the value those 1.31 mode-1 calls start from; CP 1.60 and CoM 1 have no call that reads
  // it alone, so they publish no generic chance. The ranged chance is published for a unit with a
  // ranged, thrown, breath or gaze type, the calls that read it.
  toHitGeneric: { fields: ['tohit'], unit: 'percent',
    shown: (bu, version) => isMoM131Version(version),
    read: r => 30 + 10 * r.tohit, base: () => 30, fixedBase: true,
    entering: { cause: 'unitType', field: 'tohit', label: "Unit's To hit" } },
  toHitMelee: { fields: ['tohit', 'melee_tohit'], unit: 'percent',
    read: r => 30 + 10 * (r.tohit + r.melee_tohit), base: () => 30, fixedBase: true,
    entering: { cause: 'unitType', field: 'tohit', label: "Unit's To hit" } },
  toHitShared: { fields: ['tohit', 'ranged_tohit'], unit: 'percent',
    shown: bu => bu.ranged_type !== RAT_NONE,
    read: r => 30 + 10 * (r.tohit + r.ranged_tohit), base: () => 30, fixedBase: true,
    entering: { cause: 'unitType', field: 'tohit', label: "Unit's To hit" } },
  toBlock: { fields: ['toblock'], unit: 'percent', read: r => 30 + 10 * r.toblock, base: () => 30,
    fixedBase: true },
  race: { fields: ['race'], read: r => DOS_RACE_NAMES[r.race], base: row => DOS_RACE_NAMES[row.race] },
  fantastic: { fields: ['Abilities'], read: r => !!(r.Abilities & UA_FANTASTIC),
    base: row => !!(row.Abilities & UA_FANTASTIC) },
});

// The displayed stats that read each field.
const DOS_STAT_CHAIN_READERS = (() => {
  const readers = new Map();
  for (const [key, spec] of Object.entries(DOS_STAT_CHAINS)) {
    for (const field of spec.fields) readers.set(field, [...(readers.get(field) || []), key]);
  }
  return readers;
})();

// One stat's chain from `writes`, the positions in `log` of the logged writes to its fields of
// `bu`, in execution order. A write after the position `loadEnd` is one after the record's
// loading call; `levels` holds the level of each level-bonus write's position, `undead` the
// origin of the Undead mutation at each Undead-block write's, and `expansions` the terms (each
// `{ term, level }`) that stand in place of each store of a computed total, by its position
// (dosStatChains).
function dosStatChain(log, writes, bu, row, spec, loadEnd, levels, undead, expansions, version,
  stages) {
  const staged = cause => (stages.has(cause) ? { stage: stages.get(cause) } : {});
  // The fields as they stood before the first logged write to each, which is where the stat's
  // running value starts.
  const held = {};
  for (const field of spec.fields) {
    const first = writes.find(position => log[position].field === field);
    held[field] = first === undefined ? bu[field] : log[first].before;
  }
  let running = spec.read(held);
  // The value the record's loading call leaves.
  let loaded = running;
  const entries = [];
  let modified = false;
  // A reset that leaves the value where it stands writes no change, but a rebuild follows it: the
  // next entry is marked `afterReset`, so the steps it repeats are kept once (chainStepsByCause,
  // `ui_card.js`).
  let afterReset = false;
  for (const position of writes) {
    const entry = log[position];
    if (entry.index !== undefined) {
      throw new Error(`dosStatChain: ${entry.family}.${entry.field} is an array field.`);
    }
    for (const { term, level } of expansions.get(position) || []) {
      held[entry.field] = term.value;
      const value = spec.read(held);
      if (value === running) continue;
      if (position > loadEnd) modified = true;
      else loaded = value;
      entries.push({ site: term.site, stack: term.stack, calls: term.calls, term: true,
        cause: term.cause, causeKind: term.causeKind, ...staged(term.cause), ...(level ? { level } : {}),
        ...(afterReset ? { afterReset } : {}), from: running, to: value });
      afterReset = false;
      running = value;
    }
    held[entry.field] = entry.after;
    const value = spec.read(held);
    if (value === running) {
      if (entry.causeKind === 'reset') afterReset = true;
      continue;
    }
    if (position > loadEnd) modified = true;
    else loaded = value;
    const entering = spec.entering && entry.cause === spec.entering.cause
      && entry.field === spec.entering.field;
    entries.push({ site: entry.site, stack: entry.stack, calls: entry.calls,
      cause: entry.cause, causeKind: entry.causeKind, ...staged(entry.cause),
      ...(entering ? { entering: spec.entering.label } : {}),
      ...(levels.has(position) ? { level: levels.get(position) } : {}),
      ...(undead.has(position) ? { mutation: undead.get(position) } : {}),
      ...(afterReset && entry.causeKind !== 'reset' ? { afterReset } : {}), from: running, to: value });
    afterReset = false;
    running = value;
  }
  const result = spec.read(bu);
  if (running !== result) {
    throw new Error(`dosStatChain: the write log of ${spec.fields.join(', ')} ends on `
      + `${running}, and the record holds ${result}: a write reached the record outside the `
      + 'recorder.');
  }
  // From a fixed base, the loading call's own changes, the unit's value entering among them, are
  // changes from the base too.
  const base = spec.base(row);
  if (spec.fixedBase && loaded !== base) modified = true;
  return { version, fields: spec.fields, ...(spec.unit ? { unit: spec.unit } : {}),
    ...(spec.fixedBase ? { baseLabel: 'Base' } : {}), base, entries, result, modified };
}

// The level causes that are floors (`Calc_Unit_Level`, 131:0x9779D; `BU_HitPoints`, 0x8E6AA;
// `BU_Recompute_Hit_Points`, 0x8E8BE; CoM 1's `BU_Apply_Level_Bonus`, com1:0x8F8B3): the level
// they set replaces what the causes before them raised it to.
const DOS_LEVEL_FLOOR_CAUSES = new Set(['heroism']);

// The contributors of a level after its `level` term `term`, from `contributors` before it, each
// `{ cause, stage? }`: a term that is no change (the experience level, `unitLevel`) starts the
// list empty, a floor starts it with its own cause, and any other change adds its cause once.
function dosLevelContributors(contributors, term, staged) {
  if (term.causeKind !== 'change') return [];
  const contributor = { cause: term.cause, ...staged(term.cause) };
  if (DOS_LEVEL_FLOOR_CAUSES.has(term.cause)) return [contributor];
  return contributors.some(entry => entry.cause === term.cause) ? contributors
    : [...contributors, contributor];
}

// Every displayed stat's chain in `version` for the battle record `bu`, whose log entries name it
// by `key` (nativeRecordKey), and its persistent record `unit`, or none when the preparation ran
// untraced. One pass over the log finds the record's loading call, each displayed stat's writes,
// the persistent `Level` at each level-bonus write and the origin of the Undead mutation at each
// Undead-block write, and gives each store of a computed total
// (`terms`, DOS_STAT_CHAINS) the terms of its call (`run.terms`, nativeLog): the one traced
// call made from the store's own routine call that no earlier store took, whose last term of the
// total is the stored value. A store with no such call, and a call whose total no store takes,
// halt. A store of the persistent `Level` takes the last traced `level` call made from its own
// routine call, or traced by that call itself, whose last term must be the stored value; earlier
// such calls, and a `Calc_Unit_Level` call whose return nothing stores (`prepare_unit`,
// native/prepare.c), are dropped. A store that traced no call keeps the level's contributors
// where it leaves the value as it was, and otherwise names its own cause where it is a change.
function dosStatChains(run, key, bu, unit, row, version, stages = new Map()) {
  if (!run.traced) return {};
  const staged = cause => (stages.has(cause) ? { stage: stages.get(cause) } : {});
  // The first complete loader call establishes the baseline, including its nested
  // constructor. Preserve those writes in each chain, but only later changes to the
  // displayed value make the result a modified stat, except in a fixed-base chain
  // (dosStatChain). A later reset/reapply counts even when the final value equals the loaded
  // value.
  const shown = Object.entries(DOS_STAT_CHAINS)
    .filter(([, spec]) => !spec.shown || spec.shown(bu, version));
  const writes = Object.fromEntries(shown.map(([key]) => [key, []]));
  const log = run.log;
  let loadCall;
  let loadEnd = -1;
  const unitKey = nativeRecordKey('_UNITS', bu.unit_idx);
  const hero = unit.Hero_Slot > -1;
  let level = null;
  const levels = new Map();
  // The last logged write that set the persistent record's Undead mutation.
  let undeadOrigin = null;
  const undead = new Map();
  const expansions = new Map();
  const totals = new Map(Object.values(DOS_STAT_CHAINS).filter(spec => spec.terms)
    .map(spec => [spec.terms.store, spec.terms.quantity]));
  // The traced calls whose terms no store has taken yet, by their call serial.
  const pending = new Map();
  const sameCalls = (x, y) => x.length === y.length && x.every((id, k) => id === y[k]);
  const levelOnly = call => call.terms.every(term => term.quantity === 'level');
  let next = 0;
  for (let position = 0; position <= log.length; position++) {
    for (; next < run.terms.length && run.terms[next].position === position; next++) {
      const term = run.terms[next];
      // A resistance term is a term of the figure a curse's resistance roll is made against
      // (Combat_Effective_Resistance, called by Combat_Resistance_Check at 131:0x98FE2), which no
      // stat chain stores.
      if (term.quantity === 'resistance') continue;
      const serial = term.calls[term.calls.length - 1];
      if (!pending.has(serial)) pending.set(serial, { calls: term.calls.slice(0, -1), terms: [] });
      pending.get(serial).terms.push(term);
    }
    if (position === log.length) break;
    const entry = log[position];
    if (totals.has(entry.cause)) {
      const quantity = totals.get(entry.cause);
      const calls = [...pending].filter(([, call]) => sameCalls(call.calls, entry.calls)
        && call.terms.some(term => term.quantity === quantity));
      const traced = calls.length === 1
        ? calls[0][1].terms.filter(term => term.quantity === quantity) : [];
      if (!traced.length || traced[traced.length - 1].value !== entry.after) {
        throw new Error(`dosStatChains: the ${entry.cause} store at ${entry.site} takes `
          + `${entry.after}, and ${calls.length} pending traced call(s) of its routine call `
          + 'do not end on that total alone.');
      }
      const [serial, call] = calls[0];
      pending.delete(serial);
      if (entry.record === key) {
        let local = null;
        expansions.set(position, call.terms.flatMap(term => {
          if (term.quantity !== quantity) {
            if (term.quantity !== 'level') {
              throw new Error(`dosStatChains: ${term.site} traces a term of ${term.quantity}.`);
            }
            local = { value: term.value, hero, local: true,
              contributors: dosLevelContributors(
                (local || level || { contributors: [] }).contributors, term, staged) };
            return [];
          }
          if (term.cause !== 'levelBonus') return [{ term }];
          if (!local && !level) {
            throw new Error('dosStatChains: a level-bonus term precedes every logged write to '
              + 'the persistent Level.');
          }
          return [{ term, level: local || level }];
        }));
      }
    }
    if (entry.record === unitKey && entry.field === 'Level') {
      const calls = [...pending].filter(([serial, call]) => levelOnly(call)
        && (sameCalls(call.calls, entry.calls) || sameCalls([...call.calls, serial], entry.calls)));
      if (calls.length) {
        const [, call] = calls[calls.length - 1];
        for (const [serial] of calls) pending.delete(serial);
        if (call.terms[call.terms.length - 1].value !== entry.after) {
          throw new Error(`dosStatChains: the Level store at ${entry.site} takes ${entry.after}, `
            + 'and its traced level call does not end on it.');
        }
        level = { value: entry.after, hero,
          contributors: call.terms.reduce((list, term) => dosLevelContributors(list, term, staged),
            []) };
      } else if (!level || entry.after !== entry.before) {
        level = { value: entry.after, hero, contributors: entry.causeKind === 'change'
          ? [{ cause: entry.cause, ...staged(entry.cause) }] : [] };
      }
    }
    if (entry.record === unitKey && entry.field === 'mutations'
        && (entry.after & UM_UNDEAD) && !(entry.before & UM_UNDEAD)) {
      undeadOrigin = { cause: entry.cause, causeKind: entry.causeKind, ...staged(entry.cause) };
    }
    if (entry.record !== key) continue;
    if (entry.cause === 'undead') {
      if (!undeadOrigin) throw new Error('dosStatChains: an Undead-block write precedes every '
        + 'logged write of the Undead mutation.');
      undead.set(position, undeadOrigin);
    }
    if (entry.cause === 'levelBonus') {
      if (!level) throw new Error('dosStatChains: a level-bonus write precedes every logged write '
        + 'to the persistent Level.');
      levels.set(position, level);
    }
    if (loadCall === undefined) {
      const depth = entry.stack.indexOf('Load_Battle_Unit');
      if (depth >= 0) loadCall = entry.calls[depth];
    }
    if (loadCall !== undefined && entry.calls.includes(loadCall)) loadEnd = position;
    for (const key of DOS_STAT_CHAIN_READERS.get(entry.field) || []) {
      if (writes[key]) writes[key].push(position);
    }
  }
  if (loadCall === undefined) {
    throw new Error('dosStatChains: the battle record has no traced loading call.');
  }
  for (const [serial, call] of pending) if (levelOnly(call)) pending.delete(serial);
  if (next !== run.terms.length || pending.size) {
    throw new Error('dosStatChains: a traced total is taken by no store.');
  }
  const chains = {};
  for (const [key, spec] of shown) {
    chains[key] = dosStatChain(log, writes[key], bu, row, spec, loadEnd, levels, undead,
      expansions, version, stages);
  }
  return chains;
}

// The damage a battle record of `version` holds: the stat view publishes the one total. In
// MoM 1.31 and CP 1.60, the damage kinds' sum, checked against the figure count and front-figure
// damage, with no extra hits; in CoM 1, the total the figures state (`battle_damage`,
// native/prepare.c), which its Exaltation's extra hits and its returns' restored figures leave
// apart from the damage kinds.
function dosBattleDamage(bu, version) {
  const figured = (bu.Max_Figures - bu.Cur_Figures) * bu.hits + bu.front_figure_damage;
  if (version === 'com_6.08') return figured;
  const total = bu.damage.reduce((sum, kind) => sum + (kind & 0xFF), 0);
  if (figured !== total || bu.Extra_Hits !== 0) {
    throw new Error(`dosBattleDamage: the record holds damage ${total} beside ${bu.Cur_Figures} of `
      + `${bu.Max_Figures} figures, ${bu.front_figure_damage} front-figure damage and `
      + `${bu.Extra_Hits} extra hits; the readers take one total.`);
  }
  return total;
}

// One prepared unit's displayed stats, read off its battle record as preparation left it, which
// is the record the click is made with, and its stat chains (`dosStatChains`). No click is made:
// the page's modified display and the ranged control read it, and the click's own output is
// the native card's.
function dosPreparedStatView(prepared) {
  const bu = prepared.battle;
  return {
    figs: bu.Max_Figures,
    atk: bu.melee,
    rtb: bu.ranged_type === RAT_NONE ? 0 : bu.ranged,
    def: bu.defense,
    res: bu.resist,
    hp: bu.hits,
    rangedType: dosConventionalRangedType(bu.ranged_type)
      ? dosRangedTypeToken(bu.ranged_type, prepared.context.globals.version) : 'none',
    // The record's race, by its `DOS_RACE_BYTES` name, and its Fantastic bit.
    race: DOS_RACE_NAMES[bu.race],
    fantastic: !!(bu.Abilities & UA_FANTASTIC),
    // The persistent unit's type byte.
    unittype: prepared.unit.type,
    dmg: dosBattleDamage(bu, prepared.context.globals.version),
    modifierTraces: prepared.modifierTraces,
  };
}

// Both cards' prepared stat views (`dosPreparedStatView`), or why either card is not prepared:
// the inputs the port does not execute (`unsupported`) and the invalid matchup (`invalid`).
function portPreparedStats({ a, b }) {
  if (!a.supported || !b.supported) return { supported: false, ...preparationReasons([a, b]) };
  return { supported: true, a: dosPreparedStatView(a), b: dosPreparedStatView(b) };
}

// Preparation and matchup are separate stages. Matrices share one fixed context and call
// dosPrepareUnit once per distinct row; the single calculator prepares its two cards here.
function portPrepareCards(stateA, stateB, globals, options = {}) {
  const context = dosCreatePreparationContext(stateA, stateB, globals);
  return { a: dosPrepareUnit(stateA, 'a', context, options),
    b: dosPrepareUnit(stateB, 'b', context, options) };
}

// Copy existing engine records, retaining their layouts and integer HP values. These are
// snapshots of the native writes, not new stat calculations.
function dosCopyPreparedValue(value) {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(dosCopyPreparedValue);
  if (ArrayBuffer.isView(value)) return value.slice();
  const copy = { ...value };
  for (const key of Object.keys(copy)) {
    if (copy[key] && typeof copy[key] === 'object') copy[key] = dosCopyPreparedValue(copy[key]);
  }
  if (value.__layout) Object.defineProperty(copy, '__layout', { value: value.__layout });
  return copy;
}

// The stage each stored overland request of the outcomes `requests` (dosNativeOutcomes) was
// admitted in, by its control, the cause its writes state: `admitted before <conversion>` or
// `admitted after <conversion>`, where conversions were admitted. A chain names it beside the
// request's cause (`stage`, dosStatChain; chainCauseLabel, `ui_card.js`).
function dosRequestStages(requests) {
  return new Map(requests.filter(outcome => outcome.stored && outcome.stage)
    .map(outcome => [outcome.control, `admitted ${outcome.stage}`]));
}

// One card's unit, prepared in the native module (dosNativePreparation) from its
// own card and `context`: no opponent record is constructed, and participation and targeting are
// deferred under the preparation/refusal contract.
//
// The prepared unit keeps what is read after preparation: its battle record and the key its log
// entries name it by (`battleKey`), its persistent record, its `unit_types` row, the requests, the
// write log and its chains, and the NativeUnit the module fills for the click (`nativeUnit`). The
// rest of the engine state, the private `unit_types` table among it, is left behind. A matrix
// reuses a prepared unit across its opponents, so no reader writes to one. A support gap the
// module reaches (combatSupportGap) is the card's unsupported reason, after its side. A unit not
// prepared states its side, its context and why: `unsupported` and `invalid`
// (dosNativePreparation).
function dosPrepareUnit(state, side, context, options = {}) {
  const traced = !!options.trace;
  try {
    const native = dosNativePreparation(state, side, context, { trace: traced });
    if (!native.supported) {
      return { supported: false, side, context, unsupported: native.unsupported,
        invalid: native.invalid };
    }
    const { battle, battleKey, unit, row, requests, log, terms, nativeUnit } = native;
    return { supported: true, side, context, battle, battleKey, unit, row, requests, log, terms,
      traced, nativeUnit, modifierTraces: dosStatChains({ log, terms, traced }, battleKey, battle,
        unit, row, context.globals.version, dosRequestStages(requests)) };
  } catch (error) {
    if (!error.combatSupportGap) throw error;
    return { supported: false, side, context,
      unsupported: [`${side === 'a' ? 'Attacker' : 'Defender'}: ${error.message}`], invalid: [] };
  }
}

// Publish each request once, preserving the declared order without replaying its native stores.
// A card not prepared (dosPrepareUnit) publishes none of its requests; the marked globals'
// outcomes are card a's preparation's, or card b's where card a is not prepared.
function dosPreparedRequestOutcomes(a, b) {
  const first = [a, b].find(prepared => prepared.supported);
  if (!first) return [];
  const keys = DOS_REQUEST_ORDER[first.context.globals.version].keys;
  const outcomes = [...(a.supported ? a.requests.filter(r => r.side !== 'b') : []),
    ...(b.supported ? b.requests.filter(r => r.side === 'b' || (r.side === null && !a.supported))
      : [])];
  return outcomes.sort((x, y) => Number(!!y.overland) - Number(!!x.overland)
    || keys.indexOf(x.key) - keys.indexOf(y.key)
    || [null, 'a', 'b'].indexOf(x.side) - [null, 'a', 'b'].indexOf(y.side));
}

// --- The controls that have no effect ---

// What the click reads of the supported prepared unit `prepared` (dosPrepareUnit), from its
// NativeUnit: everything the attack against any opponent can depend on, and nothing else.
// - The battle record, read throughout the click, save its `Gold_*` and `Grey_*` accumulators,
//   which no click routine reads, and its enchantment words, which are read only as below.
// - The battle and persistent enchantments, which the click reads only together: OR-ed
//   (click_image_effect, native/click_admission.c; Battle_Unit_Defense_Special's Righteousness
//   test, native/attack_calls.c) or merged with the item enchantments the battle record keeps
//   (record_merged_enchantments, native/shared_routines.c); and of them only the bits it tests
//   (CLICK_ENCHANTMENTS, native/click_admission.c).
// - Of the persistent record, its type and mutations (match_prepared_units,
//   native/click_admission.c; BU_ProcessAttack's Undead save, native/attack_calls.c) and its hero
//   slot, and of the hero record its Charmed bit (record_hero_charmed, native/shared_routines.c).
// - Of the `unit_types` row, its movement flags (Battle_Unit_Is_Flying, match_prepared_units).
// - Of the loader's snapshot, what FUN_9E979's water participation test reads
//   (match_prepared_units): the battle record's Abilities, UNKNOWN_12 and Move_Flags, and the
//   persistent record's type and its enchantment bits the click tests, Wind Walking among them;
//   and the ally flags, which the same test reads (DOS_NATIVE_ALLY_MEMBERS); and whether the
//   unit was summoned during the combat, which the special-type test reads.
// - Of the persistent record's enchantments apart, the bits it tests: CoM 1's Blood Lust reads the
//   battle and persistent records only, and its Spell Lock the persistent record alone
//   (BU_ProcessAttack, native/attack_calls.c).
// - Of the battlefield, its walls and wall flags; of DGROUP, the words match_prepared_units,
//   click_image_effect and the city-wall tests read; of the combat enchantments, Blur's two
//   slots (BU_ProcessAttack); and the special type word. The click zeroes the two DGROUP words
//   each preparation leaves for its own load (click_battle), and reads no other.
// The side-bonus words are the engine state's, not the NativeUnit's: their effect reaches the click
// only through the battle record they are folded into (Calc_Battlefield_Bonuses).
function dosClickReadUnit(prepared) {
  const bytes = dosNativeUnitBytes(prepared);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const read = path => {
    const { offset, member } = nativeMemberAt(DOS_NATIVE_UNIT, path);
    return nativeReadMember(view, offset, member);
  };
  const tested = nativeEngineRoutines(prepared.context.globals.version).native_click_enchantments();
  const { head, enchantments, ...battle } = read('battle');
  for (const field of Object.keys(battle)) {
    if (/^(Gold|Grey)_/.test(field)) delete battle[field];
  }
  const unit = read('unit');
  const entryBattle = read('entry_battle');
  const CE = read('combat_enchantments.CE');
  return {
    battle,
    enchantments: ((unit.enchantments | enchantments) & tested) >>> 0,
    unit: { type: unit.type, mutations: unit.mutations, Hero_Slot: unit.Hero_Slot,
      enchantments: (unit.enchantments & tested) >>> 0 },
    charmed: (read('hero.abilities') & HA_CHARMED) !== 0,
    rowMoveFlags: read('row.Move_Flags'),
    entry: { Abilities: entryBattle.Abilities, UNKNOWN_12: entryBattle.UNKNOWN_12,
      Move_Flags: entryBattle.Move_Flags, type: read('entry_unit.type'),
      enchantments: (read('entry_unit.enchantments') & tested) >>> 0 },
    battlefield: Object.fromEntries(['walled', 'walls', 'wall_of_fire', 'wall_of_darkness']
      .map(field => [field, read(`battlefield.${field}`)])),
    DGROUP: Object.fromEntries(['g_9284', 'g_C436', 'g_C51C', '_combat_attacker_player',
      '_combat_defender_player'].map(word => [word, read(`DGROUP.${word}`)])),
    blur: [CE[BLUR_ATTKR], CE[BLUR_DFNDR]],
    special_type_word: read('special_type_word'),
    allies: DOS_NATIVE_ALLY_MEMBERS.map(name => read(name)),
    combatSummoned: read('combat_summoned'),
  };
}

// The click's reading of each prepared unit (dosClickReadUnit), as text, kept per prepared unit:
// no reader writes to one (dosPrepareUnit).
const DOS_CLICK_READS = new WeakMap();
function dosClickReadText(prepared) {
  if (!DOS_CLICK_READS.has(prepared)) {
    DOS_CLICK_READS.set(prepared, JSON.stringify(dosClickReadUnit(prepared)));
  }
  return DOS_CLICK_READS.get(prepared);
}

// Whether each of the prepared units `again` (dosPrepareUnit), side by side with `prepared`, is
// supported and the same as the click reads it (dosClickReadUnit).
function dosSameClickRead(prepared, again) {
  return prepared.every((unit, k) => again[k].supported
    && dosClickReadText(unit) === JSON.stringify(dosClickReadUnit(again[k])));
}

// The card fields dosNoEffectMarks judges as marked controls where they are not at their off value.
const DOS_JUDGED_CARD_FIELDS = Object.freeze(['level', 'weapon', 'armor']);

// The page's marks of the controls the cards `stateA` and `stateB` and the globals `globals` mark
// that have no effect, given their traced preparation `prepared` (portPrepareCards), each
// `{ side, control, message }`, by its side ('a', 'b', or null for a globals-frame
// control) and its control's key:
// - each request refused or left unstored (dosPreparedRequestOutcomes), explained by its site
//   (dosRequestExplanation);
// - each other marked control decided by preparation whose card, prepared again without it, the
//   click reads the same (dosSameClickRead), whose attack's results are therefore the same
//   (dosSameResultsExplanation). A card's controls are those it attempts, not those that state the
//   unit's own record (rosterRecordStatesAbility), and are judged on its own card, which alone
//   reads them, where that card is prepared. Its Level, Weapon and Armor (DOS_JUDGED_CARD_FIELDS)
//   are judged the same way, at their off values: the translation states level 0, XP 0 and no
//   weapon quality on a Fantastic-type or combat-summoned unit, and refuses Orihalcon on a unit
//   with none and on a hero (native/translate.c). A global is judged on both cards, where both
//   are prepared; a global the preparation input does not read (dosPreparationInput) is the
//   click's own setting, and none of preparation's.
// Each judgement prepares one card, or both, once more. A control whose card, prepared again
// without it, is not supported or halts on a value not established (dosUnlessUnestablished) is
// not marked.
function dosNoEffectMarks(stateA, stateB, globals, prepared) {
  const marks = dosPreparedRequestOutcomes(prepared.a, prepared.b)
    .filter(outcome => !outcome.stored)
    .map(outcome => ({ side: outcome.side, control: outcome.control,
      ...dosRequestExplanation(outcome) }));
  const marked = new Set(marks.map(mark => `${mark.side}:${mark.control}`));
  const version = globals.version;
  const states = { a: stateA, b: stateB };
  for (const side of ['a', 'b']) {
    const unit = prepared[side];
    if (!unit.supported) continue;
    for (const { uiKey } of dosMarkedControls(states[side], version)) {
      const def = abilityUiDefs().find(entry => cardStateAbilityUiKey(entry) === uiKey);
      if (rosterRecordStatesAbility(def, version) || marked.has(`${side}:${uiKey}`)) continue;
      const without = { ...states[side], abilities: { ...states[side].abilities,
        [uiKey]: versionGatedClearedValue(def, version) } };
      const again = dosUnlessUnestablished(() => dosPrepareUnit(without, side, unit.context));
      if (!again || !dosSameClickRead([unit], [again])) continue;
      marks.push({ side, control: uiKey,
        ...dosSameResultsExplanation(dosCardOffCondition(def, version)) });
    }
    for (const key of DOS_JUDGED_CARD_FIELDS) {
      const off = fieldOffValue(cardField(key));
      if (states[side][key] === off) continue;
      const again = dosUnlessUnestablished(() => dosPrepareUnit({ ...states[side], [key]: off },
        side, unit.context));
      if (!again || !dosSameClickRead([unit], [again])) continue;
      marks.push({ side, control: key,
        ...dosSameResultsExplanation(dosCardFieldOffCondition(key, version)) });
    }
  }
  if (!prepared.a.supported || !prepared.b.supported) return marks;
  const input = (state, side, context) => JSON.stringify(dosPreparationInput(state, side, context));
  for (const key of controlTable(version).globals.keys()) {
    const field = globalField(key);
    const off = fieldOffValue(field);
    if ((field.type === 'num' ? dosInteger(globals[key], key) : globals[key]) === off
        || marked.has(`null:${key}`)) continue;
    const context = dosCreatePreparationContext(stateA, stateB, { ...globals, [key]: off });
    if (['a', 'b'].every(side => input(states[side], side, context)
      === input(states[side], side, prepared[side].context))) continue;
    const again = dosUnlessUnestablished(() => ['a', 'b']
      .map(side => dosPrepareUnit(states[side], side, context)));
    if (!again || !dosSameClickRead([prepared.a, prepared.b], again)) continue;
    marks.push({ side: null, control: key,
      ...dosSameResultsExplanation(dosGlobalOffCondition(key, version)) });
  }
  return marks;
}

function dosConventionalRangedType(type) {
  const cls = RAT_CLASS(type);
  return type !== RAT_NONE && cls >= RAT_CLASS_BOULDER && cls <= RAT_CLASS_MAGIC;
}
