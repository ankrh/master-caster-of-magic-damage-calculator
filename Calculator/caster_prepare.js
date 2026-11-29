// One card's preparation in the Caster module, and the engine state it leaves.
'use strict';

// The bytes of the preparation input `source` (CasterPreparation's members by name).
function casterNativePreparationBytes(source) {
  const view = new DataView(new ArrayBuffer(CASTER_NATIVE_PREPARATION.size));
  nativePack(CASTER_NATIVE_PREPARATION, source, view, 0);
  return new Uint8Array(view.buffer);
}

// The bytes of the engine state `wasm`'s last preparation left (CasterEngineState, at
// native_prep_state), copied.
function casterNativeEngineStateBytes(wasm) {
  return new Uint8Array(wasm.memory.buffer, wasm.native_prep_state(),
    CASTER_NATIVE_ENGINE_STATE.size).slice();
}

// The engine state `wasm`'s last preparation left (CasterEngineState, at native_prep_state), each
// member as nativeReadStruct reads it, the stated tiles only (tile_count).
function casterNativeEngineState(wasm) {
  const state = nativeReadStruct(new DataView(wasm.memory.buffer), wasm.native_prep_state(),
    CASTER_NATIVE_ENGINE_STATE);
  return { ...state, Map: state.Map.slice(0, state.tile_count),
    TileCityCount: state.TileCityCount.slice(0, state.tile_count) };
}

// A reader of the engine state bytes `bytes` (casterNativeEngineStateBytes), each member as
// nativeReadMember reads it: `read(name)` the member at the dotted path `name`, and
// `read(name, k, field)` the member `field` of record `k` of the record array `name`.
function casterEngineStateReader(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return (name, k, field) => {
    const { offset, member } = nativeMemberAt(CASTER_NATIVE_ENGINE_STATE, name);
    if (field === undefined) return nativeReadMember(view, offset, member);
    if (!member.struct || !(Number.isInteger(k) && k >= 0 && k < member.count)) {
      throw new Error(`Caster engine state: ${name} has no record ${k}.`);
    }
    const inner = nativeMemberAt(member.struct, field);
    return nativeReadMember(view, offset + k * member.struct.size + inner.offset, inner.member);
  };
}

// The module run of the preparation input `source` of `version`, traced or not: the input's
// packed bytes (`inputBytes`, casterNativePreparationBytes), the bytes of the
// engine state it leaves (`stateBytes`, casterNativeEngineStateBytes), that state decoded
// (casterNativeEngineState) unless `decode` is false, and, traced, its log and terms (nativeLog).
// A halt throws its error (nativeCall); the engine state it leaves is then still `wasm`'s, which
// `onHalt`, where given, receives decoded before the error is thrown; a halted run leaves no log.
function casterNativeRun(source, version, { trace = false, onHalt = null, decode = true } = {}) {
  const wasm = nativeEngineRoutines(version);
  const bytes = casterNativePreparationBytes(source);
  new Uint8Array(wasm.memory.buffer, wasm.native_prep_input(), bytes.length).set(bytes);
  try {
    nativeCall(wasm, 'native_prepare_unit', [trace ? 1 : 0]);
  } catch (error) {
    if (onHalt) onHalt(casterNativeEngineState(wasm));
    throw error;
  }
  return { ...(decode ? { state: casterNativeEngineState(wasm) } : {}),
    inputBytes: bytes, stateBytes: casterNativeEngineStateBytes(wasm),
    ...(trace ? nativeLog(wasm) : {}) };
}

// The persistent record (`BaseUnits`) of the card's unit as its creation from the preparation
// input `source` of `version` leaves it (native_create_unit, native/caster/prepare.c), each member
// as nativeReadMember reads it. A halt throws its error (nativeCall).
function casterNativeCreatedUnit(source, version) {
  const wasm = nativeEngineRoutines(version);
  const bytes = casterNativePreparationBytes(source);
  new Uint8Array(wasm.memory.buffer, wasm.native_prep_input(), bytes.length).set(bytes);
  nativeCall(wasm, 'native_create_unit', [0]);
  const { offset, member } = nativeMemberAt(CASTER_NATIVE_ENGINE_STATE, 'BaseUnits');
  return nativeReadStruct(new DataView(wasm.memory.buffer),
    wasm.native_prep_state() + offset + source.card * member.struct.size, member.struct);
}

// The reason a Combat Summoned card's summon could not be cast, by the address of the placement
// test that refused it on the last square of its side (`ValidCombatSpellTarget`'s arm 2,
// native/caster/combat_spells.c).
const CASTER_SUMMON_REFUSALS = Object.freeze({
  0x0053C9C3: 'every square of its side is an intact city wall corner',
  0x0053CAB6: 'every square of its side is sea (in Warlord, the square its card states for it), '
    + 'and the summoned unit neither flies, walks on water, sails nor is Non-Corporeal',
  0x0053CAF8: 'every square of its side is a mountain (in Warlord, the square its card states for '
    + 'it)',
  0x0053CB3A: "every square of its side is the battlefield's central structure",
});

// The invalid matchup the preparation of the card on `side`, whose Damage Taken is `damage`,
// leaves, from its engine state's `summonSite` (`summon_site`), `terrainRefusal`
// (`terrain_refusal`), `auraRefusal` (`aura_refusal`) and its unit's `dead`: where the card's
// summon could not be cast on any
// square of its side (combat_summon in native/caster/requests.c), its unit was never made
// (CLAUDE.md, *Rulings*); where `GenerateCombatCity` or a combat-map rewrite left no square of the
// card's City position the kind of square the card states (rewrite_refusal,
// native/caster/scripts_warlord.c), the
// card is refused (CLAUDE.md, *Rulings*: the Warlord terrain Ruling); where on the Sorcery Node
// combat tile an aura other than Sorcery changed the node aura's bonus to the unit (aura_refusal,
// native/caster/recalculate.c), the card is refused (the same Ruling); where the Damage Taken
// killed the unit (`dead`, which `Dealdamage` sets, apply_card_damage in
// native/caster/prepare.c), it could not make or receive the click. Empty where none.
function casterPreparationInvalid({ summonSite, terrainRefusal, auraRefusal, dead }, side,
  damage) {
  const who = side === 'a' ? 'Attacker' : 'Defender';
  if (auraRefusal) {
    return [{ reason: `the globals state the Combat tile Sorcery Node with a Node aura other than `
      + `Sorcery, which changes the node aura's bonus to the ${who}`, test: 'Node aura',
    site: null,
    detail: "The Warlord terrain ruling (CLAUDE.md, *Rulings*): a Sorcery Node's own square has the "
      + 'Sorcery aura (InitNodeAuraOn $005D9C72; F459.11.evidence.md T4), and another aura is '
      + "refused where RecalculateUnits' node-aura test ($005A2671) treats the unit otherwise." }];
  }
  if (terrainRefusal) {
    const rewrite = CASTER_TERRAIN_REFUSALS[terrainRefusal - 1];
    if (!rewrite) {
      throw new Error(`Caster preparation: the ${who}'s square was refused by rewrite `
        + `${terrainRefusal}, which CASTER_TERRAIN_REFUSALS does not name.`);
    }
    const after = rewrite[1] ? `the combat-map rewrite that ends at the label ${rewrite[1]} of `
      + 'UnitCalc.CAS' : 'GenerateCombatCity, which makes every wall and inner square the city '
      + "tile's kind (Floating under Flying Fortress), and the combat-map rewrites";
    return [{ reason: `the ${who}'s Combat square can stand on no square of its City position `
      + `after ${after}`, test: rewrite[1] ? 'UnitCalc.CAS' : 'GenerateCombatCity', site: null,
    detail: 'The Warlord terrain ruling (CLAUDE.md, *Rulings*): a card whose stated kind '
      + 'neither GenerateCombatCity nor a rewrite can leave on any square of its stated City '
      + 'position is refused.' }];
  }
  if (summonSite) {
    const reason = CASTER_SUMMON_REFUSALS[summonSite];
    if (!reason) {
      throw new Error(`Caster preparation: the ${who}'s summon was refused at `
        + `$${summonSite.toString(16).toUpperCase()}, which the table does not explain.`);
    }
    return [{ reason: `the ${who} is summoned during the combat, and the combat spellbook refuses `
      + `its summon on every square of its side: ${reason}`, test: 'ValidCombatSpellTarget',
    site: summonSite, detail: 'The Combat Summoned ruling (CLAUDE.md, *Rulings*): a summon '
      + 'the combat spellbook refuses on every square of its side is an invalid matchup.' }];
  }
  if (!dead) return [];
  return [{ reason: `the ${side === 'a' ? 'Attacker' : 'Defender'} has no hit points left: `
    + `Damage Taken ${damage} destroys every figure`, test: 'Damage Taken', site: null,
  detail: 'The Damage Taken ruling (CLAUDE.md, *Rulings*): the damage leaves the unit no figure '
    + 'standing at the click.' }];
}

// The preparation input of the card `state` on `side` under `context` and the module run of it
// (casterNativeRun, with `options`), as `{ input, run }`; or, where the card is not prepared,
// `{ unsupported }`: the input's unsupported reasons, or a support gap the module reaches
// (combatSupportGap), after its side, whether the module run reaches it or the translation's own
// module call does (the creation-city completion's casterNativeCreatedUnit). An invalid matchup
// the fixed settings state (`context.invalid`, casterCreatePreparationContext) does not stop the
// preparation: it refuses only the matchup (casterPreparedStats, casterNativeMatrixLoad;
// CLAUDE.md, *Architecture*).
function casterPreparationRun(state, side, context, options) {
  try {
    const input = casterPreparationInput(state, side, context);
    if (!input.supported) return { unsupported: input.unsupported };
    return { input, run: casterNativeRun(input.source, context.globals.version, options) };
  } catch (error) {
    if (!error.combatSupportGap) throw error;
    return { unsupported: [`${side === 'a' ? 'Attacker' : 'Defender'}: ${error.message}`] };
  }
}

// One card's unit, prepared, or why not (`supported`, `unsupported`, `invalid`), for the card
// `state` on `side` under `context` (casterCreatePreparationContext; casterPreparationRun). A
// traced preparation also carries its stat chains (`modifierTraces`, casterStatChains); an
// untraced one has none. A summon the combat spellbook refuses on every square of its side makes
// no unit (`combat_summon`, native/caster/requests.c), so its card has neither request outcomes
// nor stat chains.
function casterPrepareUnit(state, side, context, options = {}) {
  const { unsupported, input, run } = casterPreparationRun(state, side, context,
    { trace: !!options.trace });
  if (unsupported) return { supported: false, side, context, unsupported, invalid: [] };
  const k = CASTER_CARD_UNIT[side];
  const invalid = casterPreparationInvalid({ summonSite: run.state.summon_site,
    terrainRefusal: run.state.terrain_refusal, auraRefusal: run.state.aura_refusal,
    dead: run.state.BaseUnits[k].dead }, side, input.source.damage);
  return { supported: !invalid.length, side, context, unsupported: [], invalid,
    source: input.source, requests: run.state.summon_site ? []
      : casterRequestOutcomes(input.requests, run.state, side, context.globals.version),
    refusals: input.refusals.map(refusal => ({ ...refusal, side })), ...run,
    modifierTraces: options.trace && !run.state.summon_site
      ? casterStatChains(run.log, k + 1, run.state.Units[k], context.globals.version) : {} };
}

// One card's unit as a matrix worker returns it to the page (casterNativePreparedUnit), from the
// same preparation as casterPrepareUnit's untraced one, reading of the engine state it leaves only
// the members that reads and the request outcomes' (casterRequestOutcomes), whose halts it keeps.
function casterMatrixUnit(state, side, context) {
  const { unsupported, input, run } = casterPreparationRun(state, side, context,
    { decode: false });
  if (unsupported) return { supported: false, unsupported, invalid: [] };
  const k = CASTER_CARD_UNIT[side];
  const read = casterEngineStateReader(run.stateBytes);
  const summonSite = read('summon_site');
  const invalid = casterPreparationInvalid({ summonSite, terrainRefusal: read('terrain_refusal'),
    auraRefusal: read('aura_refusal'), dead: read('BaseUnits', k, 'dead') }, side,
  input.source.damage);
  if (!summonSite) {
    casterRequestOutcomes(input.requests, { outcome: read('outcome'),
      outcome_caster: read('outcome_caster'), outcome_overland: read('outcome_overland'),
      outcome_site: read('outcome_site') }, side, context.globals.version);
  }
  if (invalid.length) return { supported: false, unsupported: [], invalid };
  return casterPackedUnit(run.stateBytes, read('Units', k, 'rangedtype'), read('Units', k, 'ranged'),
    run.inputBytes);
}

// --- The hover chains: the write log, read back per displayed stat ---
//
// Each chain is one displayed stat of one side's calculated record (`Units`), as the modern card
// shows it (updateModifiedDisplay, `ui_card.js`): the fields it is read from and how it is read; a
// chance per die is shown in percent (`unit`); `read` takes the record and the version. Its base is a chance's fixed base (`fixedBase`), or
// else the engine's starting value, the unit template's
// (`baseLabel`): the stat read from the persistent record as the last whole-template copy left it
// (CASTER_TEMPLATE_COPY_SITES), which the card's controls state for a custom card through its
// `UNITS.INI` section, and `UNITS.INI` for a roster card. The chain is every logged write to
// those fields of the calculated record, or of the persistent record for a field the stat's
// `persistent` names, in execution order, each with its write site, routine
// stack, call serials (each `RecalculateUnits` call its own), cause, and the value the stat held
// before and after it; a write that leaves the stat where it was is not a change and is left out,
// and the next change after a reset that left it so is marked `afterReset` (chainStepsByCause,
// `ui_card.js`). It ends on the value the record holds at the click, the displayed result. A
// write of the experience level bonus (`levelBonus`, `ApplyLevelBonus`) carries the record's
// `level` as the log has it when the write is made, named on the normal units' ladder from
// Recruit, level 1, and its contributors: the causes of the writes that moved it in that
// `RecalculateUnits` call after its reset, of which Heroism's is a floor (chainCauseLabel).
const CASTER_STAT_CHAINS = (() => {
  const strength = field => ({ fields: [field], read: r => r[field] });
  // An attack's chance per die to hit: the common `hitchance` plus the attack's own modifier, as
  // `ApplyAttack` sums them ($005B1A56..$005B1EBF, native/caster/apply_attack.c), the ranged one
  // before its distance penalty. It starts from the game's fixed 30% (`fixedBase`), the
  // `UNITS.INI` loader's default `hitchance` ($00629009, native/caster/init.c), and the unit's
  // own To hit enters at the first write of `hitchance` (`entering`), the recalculation's copy of
  // the persistent unit. A chance no attack of the record at the click reads (`shown`) has no
  // chain: ranged without a ranged type (`Rangedattackvalid`, $005BB63D), thrown and breath
  // without their strength (`PerformMeleeAttack`, native/caster/click.c).
  const toHit = (field, shown) => ({ fields: ['hitchance', field],
    read: r => r.hitchance + r[field], unit: 'percent', fixedBase: 30,
    entering: { field: 'hitchance', label: "Unit's To hit" }, ...(shown ? { shown } : {}) });
  // The chance per defense die to block, likewise from the fixed 30%, the loader's default
  // `defendchance` ($00629052), with the unit's own To block entering at its first write.
  const toBlock = { fields: ['defendchance'], read: r => r.defendchance, unit: 'percent',
    fixedBase: 30, entering: { field: 'defendchance', label: "Unit's To block" } };
  return Object.freeze({
    // The race, which is the realm of a Fantastic unit, named as the card's base races name it.
    race: { fields: ['race'], read: (r, version) => casterRaceName(version, r.race) },
    fantastic: { fields: ['Fantastic'], read: r => !!r.Fantastic },
    figures: strength('figures'),
    melee: strength('attack'),
    defense: strength('defense'),
    resistance: strength('resistance'),
    // The stat view's hit points: `hp` with the extra hits `bonushp` (casterPreparedStatView).
    // The calculated `bonushp` is only ever the recalculation's whole-record copy of the
    // persistent one ($00599B2E, native/caster/recalculate.c), so its writes are read off the
    // persistent record (`persistent`), where the heal that banks it makes them (`Combatheal`'s
    // overheal arm, $005B1522, native/caster/frontier_state.c).
    hits: { fields: ['hp', 'bonushp'], persistent: ['bonushp'], read: r => r.hp + r.bonushp },
    toHitMelee: toHit('hitchancemelee'),
    toHitRanged: toHit('hitchanceranged', r => r.rangedtype > 0),
    toHitThrown: toHit('hitchancethrown', r => r.thrown > 0),
    toHitBreath: toHit('hitchancebreath', r => r.firebreath > 0 || r.lightningbreath > 0),
    toBlock,
    // The ranged strength, which the stat view zeroes for a `rangedtype` of 0 or less.
    'modernAttacks.ranged': { fields: ['ranged', 'rangedtype'],
      read: r => (r.rangedtype > 0 ? r.ranged : 0) },
    'modernAttacks.thrown': strength('thrown'),
    'modernAttacks.fireBreath': strength('firebreath'),
    'modernAttacks.lightningBreath': strength('lightningbreath'),
  });
})();

// The sites that copy a whole unit template into the persistent record: `NewUnit`'s
// (`BaseUnits[Maxunits] := Templates^[t]`) and `WereWolfEffect`'s (`BaseUnits[u] :=
// Unittable[168]`) (native/caster/units.c, native/caster/spells.c).
const CASTER_TEMPLATE_COPY_SITES = Object.freeze(['NewUnit@com2:0x005968CC',
  'WereWolfEffect@com2:0x005C46D1']);

// The level causes that are floors: the level Heroism sets replaces what the causes before it
// raised it to (`RecalculateUnits`, $0059A082).
const CASTER_LEVEL_FLOOR_CAUSES = new Set(['heroism']);

// Every displayed stat's chain (CASTER_STAT_CHAINS) for the calculated record `record` of unit
// `unit`, from the log `log` of its preparation in `version`; the modern attacks' under
// `modernAttacks`. A chain whose `shown` the record refuses is not published.
function casterStatChains(log, unit, record, version) {
  const key = nativeRecordKey('Units', unit);
  const persistent = nativeRecordKey('BaseUnits', unit);
  const specs = Object.entries(CASTER_STAT_CHAINS);
  const positions = new Map(specs.map(([name]) => [name, []]));
  const template = {};
  const levels = new Map();
  let level = null;
  log.forEach((entry, position) => {
    if (entry.record === persistent && CASTER_TEMPLATE_COPY_SITES.includes(entry.site)) {
      template[entry.field] = entry.after;
    }
    if (entry.record === persistent) {
      for (const [name, spec] of specs) {
        if ((spec.persistent || []).includes(entry.field)) positions.get(name).push(position);
      }
    }
    if (entry.record !== key) return;
    if (entry.field === 'level') {
      let contributors = [];
      if (entry.causeKind === 'change') {
        const contributor = { cause: entry.cause };
        const before = level ? level.contributors : [];
        contributors = CASTER_LEVEL_FLOOR_CAUSES.has(entry.cause) ? [contributor]
          : before.some(other => other.cause === entry.cause) ? before : [...before, contributor];
      }
      level = { value: entry.after, contributors };
    }
    if (entry.cause === 'levelBonus') {
      if (!level) {
        throw new Error('casterStatChains: a level-bonus write precedes every logged write to the '
          + 'level.');
      }
      levels.set(position, level);
    }
    for (const [name, spec] of specs) {
      if (spec.fields.includes(entry.field) && !(spec.persistent || []).includes(entry.field)) {
        positions.get(name).push(position);
      }
    }
  });
  const chains = { modernAttacks: {} };
  for (const [name, spec] of specs) {
    if (!spec.fields.every(field => Object.hasOwn(template, field))) {
      throw new Error(`casterStatChains: no template copy states ${spec.fields.join(', ')}.`);
    }
    if (spec.shown && !spec.shown(record)) continue;
    const chain = casterStatChain(log, positions.get(name), record, spec,
      spec.fixedBase ?? spec.read(template, version), levels, version);
    if (name.startsWith('modernAttacks.')) chains.modernAttacks[name.slice(14)] = chain;
    else chains[name] = chain;
  }
  return chains;
}

// One stat's chain from `writes`, the positions in `log` of the logged writes to its fields of
// `record`, in execution order, from the template's value `base`; `levels` holds the record's
// level at each level-bonus write (casterStatChains). A fixed-base chain runs from its base; the
// writes before its `entering` write leave no entry, and that write, where the unit's own value
// enters, is a change from the base named by the entry's label. A chain whose log does not end on
// the record's value halts: a write reached the record outside the recorder. It is modified where
// its result is not its base or a change other than a reset or the entering write moved it.
function casterStatChain(log, writes, record, spec, base, levels, version) {
  const held = {};
  for (const field of spec.fields) {
    const first = writes.find(position => log[position].field === field);
    held[field] = first === undefined ? record[field] : log[first].before;
  }
  let running = spec.fixedBase === undefined ? spec.read(held, version) : base;
  let entered = !spec.entering;
  const entries = [];
  let afterReset = false;
  for (const position of writes) {
    const entry = log[position];
    if (entry.index !== undefined) {
      throw new Error(`casterStatChain: ${entry.family}.${entry.field} is an array field.`);
    }
    held[entry.field] = entry.after;
    const entering = !entered && entry.field === spec.entering.field;
    if (!entered && !entering) continue;
    entered = true;
    const value = spec.read(held, version);
    if (value === running) {
      if (entry.causeKind === 'reset') afterReset = true;
      continue;
    }
    const level = levels.get(position);
    entries.push({ site: entry.site, stack: entry.stack, calls: entry.calls, cause: entry.cause,
      causeKind: entry.causeKind, ...(entering ? { entering: spec.entering.label } : {}),
      ...(level ? { level: { value: level.value - 1, hero: false, open: true,
        contributors: level.contributors } } : {}),
      ...(afterReset && entry.causeKind !== 'reset' ? { afterReset } : {}), from: running, to: value });
    afterReset = false;
    running = value;
  }
  if (!entered) {
    throw new Error(`casterStatChain: no write of ${spec.entering.field} enters the unit's value.`);
  }
  const result = spec.read(record, version);
  if (running !== result) {
    throw new Error(`casterStatChain: the write log of ${spec.fields.join(', ')} ends on `
      + `${running}, and the record holds ${result}: a write reached the record outside the `
      + 'recorder.');
  }
  return { version, fields: spec.fields, ...(spec.unit ? { unit: spec.unit } : {}),
    baseLabel: spec.fixedBase === undefined ? 'Unit template' : 'Base', base,
    entries, result,
    modified: result !== base
      || entries.some(entry => entry.causeKind !== 'reset' && !entry.entering) };
}

// The outcomes of the requests `keys` (casterPreparationInput's `requests`, in the order the
// preparation input packs them) on the card `side`, from the engine state `state` its
// preparation left (native/caster/requests.c): each request's key and side (null for a marked
// global), its caster player, whether it ran as an overland cast, and either `stored: true` or
// `refused`, the address of the admission test that refused it, or `ruledOut`, refused by the
// Combat Summoned Ruling (CASTER_REQUEST_OUTCOMES). A request not run halts: every
// request the module is given runs in a stage. The request rows are `version`'s
// (CASTER_VERSION_DATA).
function casterRequestOutcomes(keys, state, side, version) {
  const { requests } = casterVersionData(version);
  const OUTCOME = Object.fromEntries(CASTER_REQUEST_OUTCOMES.map((name, code) => [name, code]));
  const outcomes = keys.map((key, i) => {
    const row = requests.find(entry => entry.key === key);
    // A `sideGlobal` request is its caster's card's, whichever card's preparation ran it.
    const owner = row.addresses === SIDE_GLOBAL_ADDRESSES
      ? Object.keys(CASTER_CARD_UNIT)
        .find(card => CASTER_CARD_UNIT[card] === state.outcome_caster[i])
      : side;
    const head = { key, side: COM2_GLOBAL_ADDRESSES.includes(row.addresses) ? null : owner,
      caster: state.outcome_caster[i], overland: !!state.outcome_overland[i] };
    const code = state.outcome[i];
    if (code === OUTCOME.STORED) return { ...head, stored: true };
    if (code === OUTCOME.REFUSED) return { ...head, stored: false, refused: state.outcome_site[i] };
    if (code === OUTCOME.RULED_OUT) return { ...head, stored: false, ruledOut: true };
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
  // `SpellInvalidConditions`' combat tests of a combat global (native/caster/spelltargeting.c):
  // Darkness under any wizard's Eternal Night (C6), and one its caster's army already holds (C9).
  0x00659340: name => `${name} cannot be cast while a wizard holds Eternal Night`,
  0x006593EE: name => `its caster's army already holds ${name}`,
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
  // `ValidCombatSpellTarget`'s direct-damage arm, which Frozen's Ice Bolt reaches.
  0x0053CD14: name => `${name} cannot be cast on a unit with Cold Immunity`,
  0x0053CF91: name => `${name} cannot be cast on a unit with Magic Immunity`,
  // `ApplyDamageSpell`'s Frozen gate, which Ice Bolt's store passes only on a unit that is neither
  // Non-Corporeal nor under Immolation (F933.evidence.md).
  0x005C1B78: () => 'Ice Bolt does not freeze a Non-Corporeal unit',
  0x005C1BA6: () => 'Ice Bolt does not freeze a unit with Immolation',
  // `CombatSpellEffect`'s resistance roll, as the Rulings take it (native/caster/combat_spells.c).
  0x005CA0EC: () => "no roll of the die can let this curse land: the unit's resistance to it, "
    + "with the spell's modifier, is 10 or more",
  // Warlord's `COSpell.CAS` roll of Hierophany, as the Rulings take it (CoSpell_CAS,
  // native/caster/scripts_warlord.c), and Conjuring Pact's refusal on a Fantastic unit (user,
  // 2026-11-20; run_combat_request, native/caster/requests.c).
  0xCA500001: name => `no roll of the die can let ${name} land: half this unit's resistance, a `
    + 'third for an Undead unit, exceeds every face',
  0xCA500003: name => `${name} on a Fantastic unit binds it to the other side, which the cards `
    + 'state by where the unit is placed',
  // Warlord's statements, refused where the draw's own tests skip the unit (run_statement,
  // native/caster/requests.c), and on a unit that takes no part in the combat, as Buried's Cracks
  // Call is (run_combat_request); Buried's Cracks Call, refused where `SpellCracksCall.CAS` leaves
  // the unit unburied (SpellCracksCall_CAS, native/caster/scripts_com2.c and scripts_warlord.c),
  // and its target screen.
  0xCA500004: name => `${name} states a state left on a unit in the combat, and this unit takes `
    + 'no part in it',
  0xCA500005: () => 'no freeze reaches a unit with Cold Immunity',
  0xCA500006: () => 'no freeze reaches a Non-Corporeal unit',
  0xCA500007: () => 'no freeze reaches a unit with Immolation',
  0xCA50000D: () => 'Cracks Call does not bury a unit that merges, flies or is Non-Corporeal',
  0xCA50000E: () => 'Cracks Call buries a unit only by its defense, and this unit\'s is below 1',
  0x0053D165: () => 'Cracks Call cannot be cast on a sea or floating square',
  // CoM2's Cracks Call script buries only a hero or a base Fantastic unit (SpellCracksCall_CAS,
  // native/caster/scripts_com2.c); in both versions Buried's cast on an intact wall segment breaks
  // it (run_combat_request, native/caster/requests.c).
  0xCA50000F: () => 'Cracks Call buries only a hero or a Fantastic unit',
  0xCA500010: name => `${name} on a wall square needs City walls Damaged: the Cracks Call that `
    + 'buried the unit broke the segment under it',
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
  // `GetReviveTargets`' Animate Dead tests, which Animate Dead and Animated earlier's Animate Dead
  // way pass.
  0x005BF2EC: () => 'the unit is a hero, which Animate Dead does not return',
  0x005BF31E: () => 'the unit is Combat Summoned, which Animate Dead does not return',
  0x005BF350: () => 'the unit is Undead, which Animate Dead does not return',
  0x005BF3B0: () => "the unit has Magic Immunity, and Animate Dead returns no such unit of a "
    + "player other than the human's",
  // The rest of `GetReviveTargets`' tests, which a return's list reads (combat_return), and its
  // Raise Dead test.
  0x005BF1E3: name => `${name} returns a unit that took part in the combat, and this unit does not`,
  0x005BF247: name => `${name} cannot return a unit whose death was irrecoverable`,
  0x005BF27C: name => `${name} cannot return a Fantastic unit`,
  // `ValidCombatSpellTarget`'s placement arm, which refuses every square of the caster's side for
  // a return (placement_square).
  0x0053C9C3: name => `${name} has no square of its caster's side to return the unit on: every `
    + 'square of its side is an intact city wall corner',
  0x0053CAF8: name => `${name} has no square of its caster's side to return the unit on: every `
    + 'square of its side is a mountain',
  0x0053CB3A: name => `${name} has no square of its caster's side to return the unit on: every `
    + "square of its side is the battlefield's central structure",
});

// The no-effect marks of the prepared cards `prepared` (casterPrepareCards), each `{ side, control,
// message }`: each control a supported card's translation refused (casterCardSummon,
// casterCityBuild), and each request its preparation refused, explained by the test that refused it
// (CASTER_REQUEST_REFUSALS) or by the Ruling that refused it: the Combat Summoned Ruling, or, after
// a return stored on the card (Raise Dead or Animate Dead), the Ruling that a return cleared a
// stored overland unit enchantment that cannot be cast in combat, which names the stores the
// return leaves where its cast made any (CASTER_RETURN_KEPT_STORES). The cards and globals are not
// read again: the click, which would judge the other marked controls, is not ported. A marked
// global runs in both cards' preparations, and is marked once (side null); so does a `sideGlobal`
// request, marked once on its caster's card.
function casterNoEffectMarks(stateA, stateB, globals, prepared) {
  const labels = controlTable(globals.version);
  const supported = ['a', 'b'].filter(side => prepared[side].supported);
  const refused = supported.flatMap(side => prepared[side].refusals).map(refusal => ({
    side: refusal.side, control: refusal.key,
    ...noEffectExplanation(`No effect: ${refusal.reason}.`) }));
  const marks = [...refused, ...supported.flatMap(side => prepared[side].requests)
    .filter(outcome => !outcome.stored).map(outcome => {
      const row = labels.panel.get(outcome.key) || labels.globals.get(outcome.key);
      const returned = outcome.side !== null && prepared[outcome.side].requests.some(other =>
        CASTER_RETURN_KEYS.includes(other.key) && other.stored);
      if (outcome.ruledOut && returned) {
        const kept = (CASTER_RETURN_KEPT_STORES[globals.version] || []).includes(outcome.key);
        return { side: outcome.side, control: outcome.key, ...noEffectExplanation(
          `No effect: the return cleared ${row.label}, which cannot be cast in combat`
          + (kept ? '; the unit keeps the permanent changes its cast made.' : '.')) };
      }
      if (outcome.ruledOut) {
        const conversion = casterVersionData(globals.version).requests
          .find(entry => entry.key === outcome.key).conversion;
        return { side: outcome.side, control: outcome.key, ...noEffectExplanation(conversion
          ? `No effect: ${row.label} states the unit before the combat, and a unit summoned `
            + 'during the combat did not exist before it.'
          : `No effect: ${row.label} cannot be cast in combat, and a unit summoned during the `
            + 'combat has no overland existence.') };
      }
      const reason = CASTER_REQUEST_REFUSALS[outcome.refused];
      if (!reason) {
        throw new Error(`casterNoEffectMarks: request '${outcome.key}' was refused at `
          + `$${outcome.refused.toString(16).toUpperCase()}, which the table does not explain.`);
      }
      return { side: outcome.side, control: outcome.key,
        ...noEffectExplanation(`No effect: ${reason(row.label)}.`) };
    })];
  const globalMarks = new Map();
  const { requests } = casterVersionData(globals.version);
  const sideGlobal = control => requests.some(entry => entry.key === control
    && entry.addresses === SIDE_GLOBAL_ADDRESSES);
  return marks.filter(mark => {
    if (mark.side !== null && !sideGlobal(mark.control)) return true;
    const key = `${mark.side}|${mark.control}`;
    const earlier = globalMarks.get(key);
    if (!earlier) {
      globalMarks.set(key, mark);
      return true;
    }
    if (JSON.stringify(earlier) !== JSON.stringify(mark)) {
      throw new Error(`casterNoEffectMarks: the two preparations refuse the global '${mark.control}' `
        + 'differently.');
    }
    return false;
  });
}

// The request list's rows of the combat stage's returns (COM2_REQUESTS): Raise Dead and Animate
// Dead.
const CASTER_RETURN_KEYS = Object.freeze(['raiseDead', 'animated']);
// By version, the requests a return clears (the Ruling after a return) whose cast also made stores
// on the unit's persistent record that the return leaves: in Warlord, the `OLSpell.CAS` blocks of
// Spirit Link (`OLSpell.CAS!NOTAIRSUPPORT!` to `OLSpell.CAS!NOTSENTIENTGRANTING!`: resistance,
// and a Fantastic unit's Fantastic and level), Rebuild (to `OLSpell.CAS!NOTREBUILD!`: attack,
// defense, Armor Piercing, Illusion and Death Immunity), Transmute Equipment (to
// `OLSpell.CAS!NOTTRANSMUTEEQUIPMENT!`: the magic, Adamantium and Orihalcon weapon flags) and
// Vampirism (to `OLSpell.CAS!NOTVAMPIRISM!`: base `EncUndead`).
const CASTER_RETURN_KEPT_STORES = Object.freeze({
  'com2_warlord_1.5.12.9': Object.freeze(['spiritLink', 'rebuild', 'transmuteEquipment',
    'vampirism']),
});

// Both cards' units, prepared (casterPrepareUnit), under the context the globals state.
function casterPrepareCards(stateA, stateB, globals, options = {}) {
  const context = casterCreatePreparationContext(stateA, stateB, globals);
  return { a: casterPrepareUnit(stateA, 'a', context, options),
    b: casterPrepareUnit(stateB, 'b', context, options) };
}
