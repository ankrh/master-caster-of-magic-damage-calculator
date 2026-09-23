// Attempted-cast orchestration. Source records and qualified programs are separate from the
// current flat calculator. No routine here calls deriveUnitStats or replays an earlier request.

function copyCastRecord(value) {
  if (Array.isArray(value)) return value.map(copyCastRecord);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value)
    .map(([key, item]) => [key, copyCastRecord(item)]));
  return value;
}

function requiredCastField(record, field, owner) {
  if (!record || !Object.prototype.hasOwnProperty.call(record, field)) {
    throw new Error(`cast execution: ${owner}.${field} is required; no initialization default is established`);
  }
  return record[field];
}

function createCastState(version, records) {
  if (!ENGINE_VERSIONS.includes(version)) throw new Error(`cast execution: unknown version ${version}`);
  const state = { version, execution: createStatExecutionRun(), trace: [],
    executionTrace: createStatExecutionTraceLedger(), events: [], attempted: new Set(), initialized: false };
  for (const name of ['template', 'persistent', 'calculated', 'external']) {
    const value = requiredCastField(records, name, 'records');
    state[name] = name === 'template' ? copyStatInvocationValue(value) : copyCastRecord(value);
  }
  return state;
}

// Routines own their source steps; the scheduler owns when those steps are called. A segment
// name identifies an interval inside a routine, not a newly recovered binary function.
function invokeCastRoutine(state, routines, name, args = {}, request = null) {
  const routine = routines[name];
  if (!routine || typeof routine.steps !== 'function' || typeof routine.record !== 'function') {
    throw new Error(`cast execution: missing implemented routine ${name}`);
  }
  const record = routine.record(state, args);
  const destination = typeof routine.destination === 'function' ? routine.destination(state, args) : routine.destination;
  if (typeof destination !== 'string' || !destination) throw new Error(`cast routine ${name} has no destination record`);
  const id = `call:${state.execution.invocations.length}:${name}`;
  const context = { ...(routine.context ? routine.context(state, args) : {}),
    version: state.version, state, request,
    trace: state.trace, executionTrace: state.executionTrace, assertExecutionTraceOrder: true };
  return runStatInvocation(state.execution, { id, routine: name, label: routine.label || name,
    requestId: request ? request.id : null, arguments: args,
    records: { persistent: state.persistent, calculated: state.calculated, external: state.external, destination: record },
    recordReads: routine.recordReads ? routine.recordReads(state, args) : {},
  }, routine.steps(state, args, request).map((step, sourceOrder) => {
    const stepDestination = step.destination || destination;
    // One routine may write more than one engine record. Each atomic source write
    // identifies its destination; it remains in the same invocation and source order.
    const nativeUnit = /^(BaseUnits|Units)\[(\d+)\]$/.exec(stepDestination);
    const target = stepDestination === destination ? record
      : nativeUnit ? requiredCastField(state[nativeUnit[1] === 'BaseUnits' ? 'persistent' : 'calculated'].units,
        nativeUnit[2], nativeUnit[1])
      : requiredCastField(state, stepDestination, 'state');
    return { sourceOrder, ...step, destination: stepDestination,
      record: () => target, recordValues: true };
  }), record, context);
}

// The trace a native run publishes for the hover chains. The permanent-record events are left out,
// except the modern creation writes `pilot.prepare` makes into `BaseUnits[0]` before the first
// recalculation copies that record: without them the chain showed a creation grant's whole effect
// as the copy (T05). The copy's first write to such a field is an allocation with no `from`, which
// the projections would count again from the seed; the running value it copies is the one those
// writes left, so it is restated as that value, a write of no change. A request's permanent
// package between later passes (Rebuild's) and the DOS `persistent` record stay left out, and
// their effect still shows as the next copy.
function modernCreationHoverTrace(trace) {
  const touched = new Set();
  let copied = false;
  const out = [];
  for (const event of trace) {
    if (event.destination === 'persistent') continue;
    if (event.destination === 'BaseUnits[0]') {
      if (copied) continue;
      for (const field of Object.keys(event.changes || {})) touched.add(field);
      out.push(event);
      continue;
    }
    if (!copied && event.id === 'modern.recalculate.baseCopyAndMerge' && event.destination === 'Units[0]') {
      copied = true;
      const changes = { ...event.changes };
      for (const field of touched) {
        const change = changes[field];
        if (change && change.from === undefined) changes[field] = { ...change, from: change.to, delta: 0 };
      }
      out.push({ ...event, changes });
      continue;
    }
    out.push(event);
  }
  return out;
}

function castRecordOperation(state, name, phase, record, fields, apply, request = null, destination = 'calculated', stepOptions = {}) {
  const { boundary, ...metadata } = stepOptions;
  const operation = { [name]: { record: () => record, destination, steps: () => [statStep({
    id: name, sourceId: name, sourceLabel: name, phase, writes: fields,
    apply, ...metadata,
  }), ...(boundary ? [statStep({ id: metadata.sourceId || name, sourceId: metadata.sourceId || name,
    sourceLabel: metadata.sourceLabel || name, phase, writes: [], boundary: true,
    projectionOf: `${phase}:${metadata.sourceId || name}`, apply: () => {} })] : [])] } };
  // A nonwriting hover boundary belongs to the same invocation as its actual record copy;
  // it must not turn the copy into a boundary step that declares engine writes.
  return invokeCastRoutine(state, operation, name, {}, request);
}

function executeCastRequests(state, program, requests) {
  if (state.initialized) throw new Error('cast execution: initial preparation cannot be replayed');
  program.initialize(state);
  state.initialized = true;
  for (const request of requests) {
    if (state.attempted.has(request.id)) throw new Error(`cast execution: request ${request.id} was already attempted`);
    state.attempted.add(request.id);
    if (program.beforeRequest) program.beforeRequest(state, request);
    const handler = program.handlers[request.key];
    if (!handler) throw new Error(`cast execution: missing handler ${request.key}`);
    const admissionReads = [];
    const readAdmission = (recordName, field) => {
      const value = requiredCastField(state[recordName], field, recordName);
      const snapshot = copyStatInvocationValue(value);
      admissionReads.push({ record: recordName, field, value: snapshot });
      return snapshot;
    };
    const admission = handler.admit(state, request, readAdmission);
    if (!admission || typeof admission.admitted !== 'boolean' || typeof admission.reason !== 'string') {
      throw new Error(`cast execution: ${request.key} returned no explicit admission result/reason`);
    }
    state.events.push(Object.freeze({ kind: 'admission', requestId: request.id,
      executionIndex: state.execution.nextExecutionIndex++, reads: Object.freeze(admissionReads),
      admitted: admission.admitted, reason: admission.reason }));
    if (!admission.admitted) {
      if (handler.refused) handler.refused(state, request, admission);
      continue;
    }
    if (handler.resolve) {
      const resolutionReads = [];
      const readResolution = (recordName, field) => {
        const value = requiredCastField(state[recordName], field, recordName);
        const snapshot = copyStatInvocationValue(value);
        resolutionReads.push({ record: recordName, field, value: snapshot });
        return snapshot;
      };
      const resolution = handler.resolve(state, request, readResolution, admission);
      if (!resolution || typeof resolution.stage !== 'string' || !resolution.stage
          || typeof resolution.succeeded !== 'boolean' || typeof resolution.reason !== 'string') {
        throw new Error(`cast execution: ${request.key} returned no explicit resolution stage/result/reason`);
      }
      state.events.push(Object.freeze({ kind: 'resolution', stage: resolution.stage,
        requestId: request.id, executionIndex: state.execution.nextExecutionIndex++,
        reads: Object.freeze(resolutionReads), succeeded: resolution.succeeded,
        reason: resolution.reason }));
      if (!resolution.succeeded) continue;
    }
    // Store/no-op status comes from the executed writes. An unchanged store does not suppress
    // its continuation, and a rejected request does not enter an admitted continuation.
    if (handler.enter) handler.enter(state, request, admission);
    const beforeWrite = state.trace.length;
    invokeCastRoutine(state, program.routines, handler.writeRoutine, request.parameters || {}, request);
    state.events.push(Object.freeze({ kind: 'application', requestId: request.id,
      executionIndex: state.execution.nextExecutionIndex++,
      changed: state.trace.slice(beforeWrite).some(event => event.changes && Object.keys(event.changes).length > 0) }));
    handler.continue(state, request, admission);
  }
  if (program.finalize) program.finalize(state);
  return state;
}

// Modelled projection of Load_Battle_Unit's import/clears, not a whole-record zeroing operation.
// unitcalc.c D41: 8EAEA type copy and the listed subset of 8EAF5..8EC11 clears (CoM
// 8EAFB..8EC53). This does NOT model the intervening Gold/Grey caches, status/picture/target
// sentinels, CoM-only writes, upkeep or poison setup. Unlisted fields are untouched here,
// not claimed retained by the engine; a domain depending on them needs their source writes.
// B01.D keeps the identity portion explicit at this boundary. These are fields of the DOS
// battle-unit record, not a side identity object: later constructor and combat steps read the
// copy they receive here.
const DOS_CAST_IDENTITY_FIELDS = Object.freeze(['race', 'fantastic', 'unittype', 'herotype', 'ishero']);
// B01.M: modern BaseUnits[]/Units[] share the same five native identity members. The first
// recalculation copy carries them from the permanent record to the calculated record; keep the
// required group explicit at the cast boundary so a missing roster/custom field cannot silently
// become an invented default.
const MODERN_CAST_IDENTITY_FIELDS = DOS_CAST_IDENTITY_FIELDS;
// B02.M: modern BaseUnits[] and Units[] carry the native base stat words, figure count and damage
// cache that the recalculation copy/reset must preserve.
const MODERN_CAST_BASE_RECORD_FIELDS = Object.freeze([
  'atk', 'def', 'res', 'hp', 'figures', 'Totaldamage', 'Irrecoverabledamage',
  'Undeaddamage', 'Overdamage', 'bonushp', 'combatsummoned',
]);
// B04.M: Caster's UnitT keeps the four independent attack fields, their ranged selector, the
// common/per-channel To-Hit fields and the current To-Defend threshold on the native record.
const MODERN_CAST_ATTACK_RECORD_FIELDS = Object.freeze([
  'ranged', 'rangedtype', 'thrown', 'firebreath', 'lightningbreath',
  'hitchance', 'hitchancemelee', 'hitchanceranged', 'hitchancethrown', 'hitchancebreath',
  'defendchance',
]);
// N01.a.M: modern UnitT keeps each gaze as an independent native field. DOS continues to
// represent these through its shared ranged slot and its existing selector admission.
const MODERN_CAST_GAZE_RECORD_FIELDS = Object.freeze(['deathgaze', 'stoninggaze', 'doomgaze']);
// N01.b.M: UnitT stores the general and channel attack flags as three AttackFlagsT records.
const MODERN_CAST_RIDER_RECORD_FIELDS = Object.freeze(['attackflags', 'meleeflags', 'rangedflags']);
const MODERN_CAST_RIDER_KEYS = Object.freeze([
  'deathTouch', 'destruction', 'exorcise', 'lifeSteal', 'poison', 'stoningTouch',
]);
// C10.a.M: the two modern gazes whose card value is a to-resist modifier rather than a strength,
// and whose native fields the prepared record cannot round-trip. `doomGaze` is deliberately not
// one of them — it is a non-negative strength and does round-trip. The refusal and the measurement
// behind it are at the qualification clause in `unitCastQualificationReasons`.
const MODERN_CAST_KILL_GAZE_KEYS = Object.freeze(['stoningGaze', 'deathGaze']);
// All three gaze card keys. Kept separate from the pair above because the two lists answer
// different questions and only one of them is about absence: `doomGaze` is `+$040; 0 = absent`,
// so a stated 0 really is no gaze and it must **not** join the zero-exemption the kill gazes take.
// Qualification and coverage, on the other hand, are the same question for all three.
const MODERN_CAST_GAZE_KEYS = Object.freeze([...MODERN_CAST_KILL_GAZE_KEYS, 'doomGaze']);
// N02/N03/N04/N05: the remaining UnitT ability members used by the native consumers.  The
// spelling on the right is the field spelling in CAS Typedec.pas; the calculator keeps its
// public camel-case names on the stat record and projects them at the native record boundary.
const MODERN_CAST_NATIVE_ABILITY_FIELDS = Object.freeze({
  holyBonus: 'HolyBonus', resistanceToAll: 'ResistToAll', caster: 'Spellability',
  longRange: 'longrange', lightningResist: 'lightningresist',
  negateFirstStrike: 'negatefirststrike', firstStrike: 'firststrike',
  largeShield: 'LargeShield', fear: 'fear', lucky: 'Lucky', nonCorporeal: 'noncorporeal',
  immolation: 'immolation', invisibility: 'invisible',
  magicImmunity: 'magicimmunity', coldImmunity: 'coldimmunity',
  missileImmunity: 'missileImmunity', deathImmunity: 'deathimmunity',
  fireImmunity: 'Fireimmunity', poisonImmunity: 'poisonimmunity',
  stoningImmunity: 'stoningimmunity', illusionImmunity: 'illusionimmunity',
  weaponImmunity: 'weaponimmunity', teleporting: 'teleporting',
});
const MODERN_CAST_NATIVE_RECORD_FIELDS = Object.freeze(Object.values(MODERN_CAST_NATIVE_ABILITY_FIELDS));
function modernCastAttackFlags() {
  return {
    doom: false, illusion: false, supernatural: false, armorpiercing: false, mysticsurge: false,
    lifesteal: false, poison: false, destruction: false, stoningtouch: false, deathtouch: false,
    exorcise: false, lifestealvalue: 0, poisonvalue: 0, destructionvalue: 0,
    stoningtouchvalue: 0, deathtouchvalue: 0, exorcisevalue: 0,
  };
}
function modernCastRiderIsActive(value) {
  return value !== false && value !== '' && value !== 'none' && value != null;
}
function modernCastRiderRecords(seed, input) {
  const innate = input.innateAbilities || {};
  const values = {
    lifesteal: innate.lifeSteal ?? seed.lifeSteal,
    poison: innate.poison ?? seed.poison,
    destruction: innate.destruction ?? seed.destruction,
    stoningtouch: innate.stoningTouch ?? seed.stoningTouch,
    deathtouch: innate.deathTouch ?? seed.deathTouch,
    exorcise: innate.exorcise ?? seed.exorcise,
  };
  const flags = modernCastAttackFlags();
  for (const [key, flag] of [['armorPiercing', 'armorpiercing'], ['doom', 'doom'],
    ['illusion', 'illusion'], ['supernatural', 'supernatural']]) {
    if (modernCastRiderIsActive(innate[key] ?? seed[key])) flags[flag] = true;
  }
  for (const [flag, value] of Object.entries(values)) {
    if (!modernCastRiderIsActive(value)) continue;
    flags[flag] = true;
    flags[`${flag}value`] = Number(value) || 0;
  }
  return { attackflags: flags, meleeflags: modernCastAttackFlags(), rangedflags: modernCastAttackFlags() };
}
// B02.D: the DOS constructor receives the base stat fields and figure/damage storage from the
// persistent unit record. These are record members, not values reconstructed by the combat load.
const DOS_CAST_BASE_RECORD_FIELDS = Object.freeze([
  'atk', 'def', 'res', 'hp', 'gaze', 'doomGaze', 'Max_Figures', 'Damage',
]);
// B03.D: DOS stores one shared attack magnitude with its ranged/thrown type selectors, while the
// template carries one To-Hit byte consumed by the constructor reset.
const DOS_CAST_SHARED_ATTACK_FIELDS = Object.freeze(['rtb', 'rangedType', 'thrownType']);
// B04.D: DOS carries one block threshold on the persistent unit record; the constructor owns the
// calculated-record reset before later combat writes.
const DOS_CAST_BLOCK_FIELDS = Object.freeze(['toBlk']);
// N01.b.D: DOS keeps touch/rider presence in the native attack-attribute word, the shared
// Gaze/Poison magnitude in Spec_Att_Attrib, and the load-derived poison loop count separately.
const DOS_CAST_RIDER_RECORD_FIELDS = Object.freeze([
  'attack_attributes', 'Spec_Att_Attrib', 'Poison_Strength',
]);
const DOS_CAST_RIDER_ATTRIBUTE_BITS = Object.freeze({
  poison: 0x0004,
  lifeSteal: 0x0008,
  destruction: 0x0020,
  stoningTouch: 0x0080,
  deathTouch: 0x0200,
  dispelEvil: 0x0800,
});
const DOS_CAST_RIDER_KEYS = Object.freeze(Object.keys(DOS_CAST_RIDER_ATTRIBUTE_BITS));
// DOS native battle-unit fields.  Attribs_1 carries typed immunities, Lucky and Caster;
// Attribs_2 carries the two status flags and the provided-aura selectors; Abilities carries
// Long Range, Large Shield, Non-Corporeal and Negate First Strike.  Attack properties share
// the general attack-attribute word with the N01 riders.
const DOS_CAST_NATIVE_RECORD_FIELDS = Object.freeze(['Attribs_1', 'Attribs_2', 'Abilities']);
const DOS_CAST_NATIVE_ATTRIBS_1_BITS = Object.freeze({
  fireImmunity: 0x0001, stoningImmunity: 0x0002, missileImmunity: 0x0004,
  illusionImmunity: 0x0008, coldImmunity: 0x0010, magicImmunity: 0x0020,
  deathImmunity: 0x0040, poisonImmunity: 0x0080, weaponImmunity: 0x0100,
  lucky: 0x0400, caster: 0x6000,
});
const DOS_CAST_NATIVE_ATTRIBS_2_BITS = Object.freeze({
  resistanceToAll: 0x40, holyBonus: 0x80, immolation: 0x08, fear: 0x20,
});
// C07.b.D: **DOS Cause Fear needs no cast carrier, and the absence is the finding.** Same shape of
// answer as G01.D below (:320): no step, no request, no clear.
//
// No DOS build compiles a Cloak of Fear *stat* block. In `unitcalc.c` the enchantment symbol
// occurs twice and neither occurrence derives an ability field: the `#define` (:31), and
// `BU_Apply_Item_Powers`' accumulator (:1387, 131:0x8E077 160:= com1:0x8E06B), which ORs
// `UE_CLOAK_OF_FEAR` into the *item* mask it is building rather than onto the battle unit. There is
// no `if (ench & UE_CLOAK_OF_FEAR)` anywhere in the file, which is what a carrier conversion would
// need — contrast `UE_IMMOLATION` at :835-836 and :1065, which is exactly that shape.
//
// `USA2_CAUSE_FEAR` is written on DOS all the same, by two routes that are both loads, not casts.
// The innate bit arrives with `Load_Battle_Unit`'s 0x24-byte type copy (:2003-2004, 131:0x8EAC1
// 160:= com1:=), identical in all three builds; CP 1.60 and CoM 1 then *re-copy* it — with
// `USA2_IMMOLATION`, the two bits of `USA2_TYPE_IMPORT_MASK` — at :2357-2358 (160:0x8EED8,
// com1:0x8EEE6), a block 1.31 lacks. 1.31 differs in the re-copy alone, not in the origin of the
// innate bit. The consumer, `BU_CauseFear`, then keeps four disjuncts apart and ORs them itself:
// `ability_gating.js`:134-139 owns that finding with its addresses (F252.2 shape 2) and it is not
// restated here. So `fear` takes no `buffs:fear:cast` step, no request and no `castMarks` clear on
// the three DOS builds — the clear at :1748 is `modern`-gated for exactly this reason.
//
// **The reason is not that there is nowhere to write.** `UE_CLOAK_OF_FEAR` 0x08 (:26-34) sits in
// the same three-carrier word as Immolation, Berserk and Black Channels, siblings of which already
// carry `dos:` masks in `UNIT_ENCHANTMENT_FIELDS` (`stats_identity.js` `ironSkin`:1527,
// `lionheart`:1533), and the DOS admission below (:2962-2966) already tests exactly the three
// carriers `BU_CauseFear` reads besides `Attribs_2`. A step writing `enchantments |= 0x08` would
// assert no merge at all — it would set one of the reader's own disjuncts. What is missing is a
// *consumer*: no DOS recalculation derives an ability field from the cast, so there is no `c:fear`
// for such a write to feed (`stats_origins.js`:515-523 scopes `c:fear:enchantment` to modern
// alone). The carrier is declined because building one is C07.d.D-shaped work — a new
// `UNIT_ENCHANTMENT_FIELDS` entry, a new consumer, chain rows — not because the record offers
// nowhere to write it.
//
// Meanwhile unitCastDomain's rejection is what keeps the model consistent: the
// MODERN_C07_CAST_INPUT_KEYS skip is `!dos`-gated, so on DOS both keys are rejected by name and a card
// marking Cloak of Fear runs the temporary whole-run flat path. The two keys are indistinguishable
// at that line, so C07.d.D meets both at once. **If the rejection is ever lifted without a carrier,
// a marked Cloak of Fear is silently dropped rather than merely unmodelled**: in cast mode
// `grantedAbilities.fear` is assigned unconditionally from `Attribs_2 & 0x20` (`stats.js`
// :3126-3129), and that bit is seeded from the innate half alone (`dosCastNativeFieldValues` :800-810,
// `:1902-1906`), so the merged ability-map value never reaches it.
const DOS_CAST_NATIVE_ABILITY_BITS = Object.freeze({
  largeShield: 0x0002, invisibility: 0x0040, nonCorporeal: 0x0800,
  longRange: 0x0100, negateFirstStrike: 0x8000,
});
const DOS_CAST_NATIVE_ATTACK_BITS = Object.freeze({
  armorPiercing: 0x0001, firstStrike: 0x0002, doom: 0x0010,
  illusion: 0x0040, supernatural: 0x2000,
});
const NATIVE_INNATE_KEYS = Object.freeze([
  'holyBonus', 'resistanceToAll', 'caster', 'longRange', 'armorPiercing', 'lightningResist',
  'negateFirstStrike', 'doom', 'firstStrike', 'illusion', 'supernatural', 'largeShield',
  'fear', 'lucky', 'nonCorporeal',
  'immolation', 'invisibility',
  'magicImmunity', 'coldImmunity', 'missileImmunity', 'deathImmunity', 'fireImmunity',
  'poisonImmunity', 'stoningImmunity', 'illusionImmunity', 'weaponImmunity',
  'undead',
]);
// Warlord's Custom19 scalar and SMultiLabel fields. These are template record fields, not
// cast requests, but they still require the native preparation path when stated on a card.
const MODERN_CUSTOM_ATTRIBUTE_KEYS = Object.freeze(['clergy', 'mechanical', 'sapiens']);
const MODERN_CAST_CUSTOM_RECORD_FIELDS = Object.freeze(['clergy', 'mechanical', 'sapiens']);
// N06.b: these UnitT movement/combat properties are template fields in the modern engines.
// Merging is offered by CoM2 and Warlord; the others are Warlord-only controls. The record
// deliberately keeps the calculator's camel-case names for these fields because the
// existing positioned writers/readers use those names; the source-native IDs are covered below.
// F343 adds the three terrain flags `LoadUnitsINI` reads from `Forester`, `Mountainwalk` and
// `Waterwalking` (`F273.1e.reconstruction.md`, offsets BE, BF and BB).
const MODERN_MOVEMENT_COMBAT_KEYS = Object.freeze([
  'amplifier', 'bloodSucker', 'flying', 'merging', 'sailing',
  'forester', 'mountaineer', 'waterWalking',
]);
const MODERN_CAST_MOVEMENT_COMBAT_RECORD_FIELDS = Object.freeze([
  'amplifier', 'bloodSucker', 'flying', 'merging', 'sailing',
  'forester', 'mountaineer', 'waterWalking',
]);
// N06.c: Warlord's permanent Rage selector is read by NORAGE in the pre-combat calculation,
// while the per-attack casualty count is supplied by the resolution pass.
const MODERN_RAGE_RECORD_FIELDS = Object.freeze(['rage']);
// G02.D: DOS external side and wizard context read by the scheduled battlefield pass. Node aura
// and the received Holy Bonus / Resistance to All side maxima (unitcalc.c holy_bonus[] and
// resistance_to_all[] per controller) are present in all DOS builds; the received pair is a
// marked input only, since the innate pair is the unit's own native Attribs_2 field. The three
// side-maximum auras and the Guardian/Tactician player retort bytes exist only in CoM 1.
const DOS_AURA_CONTEXT_KEYS = Object.freeze(['nodeAura']);
const DOS_G04_CONTEXT_KEYS = Object.freeze(['cityWalls', 'rangedDist', 'warpReality']);
const MODERN_G04_CONTEXT_KEYS = Object.freeze(['cityWalls', 'nodeAura', 'rangedDist', 'warpReality']);
function dosG04AbilityKeyInScope(version, source, key) {
  return isCoM1Version(version) && source === 'markedAbilities' && key === 'realmWard';
}
function modernG04AbilityKeyInScope(version, source, key) {
  return isModernVersion(version) && source === 'markedAbilities' && key === 'spellWard';
}
const DOS_RECEIVED_AURA_KEYS = Object.freeze(['holyBonus', 'resistanceToAll']);
const DOS_AURA_ABILITY_KEYS = Object.freeze([
  'guidingBeaconAura', 'divineBarrierAura', 'soulLinkerAura',
]);
const DOS_WIZARD_RETORT_KEYS = Object.freeze(['guardian', 'tactician']);
function dosAuraContextKeyInScope(version, key) {
  return !isModernVersion(version) && key === 'nodeAura';
}
function dosAuraAbilityKeyInScope(version, source, key) {
  if (isModernVersion(version)) return false;
  if (source === 'markedAbilities' && DOS_RECEIVED_AURA_KEYS.includes(key)) return true;
  // The retorts are owning-wizard facts: only the marked wizard context carries them.
  if (DOS_WIZARD_RETORT_KEYS.includes(key)) {
    return isCoM1Version(version) && source === 'markedAbilities';
  }
  return isCoM1Version(version) && DOS_AURA_ABILITY_KEYS.includes(key);
}
// G01.D: the DOS light/darkness/prayer battlefield effects and the side context they read.
// Every one is a *battlefield* or side fact rather than a unit cast — `stats_origins.js` files
// all seven as `nonRecord` producers — and each already has a writer the DOS schedule positions
// (`c:prayer`, `c:highPrayer`, `c:blackPrayer`, `c:trueLight`, `c:darkness`, `c:supremeLight` and
// `c:eternalNight:enemyResistance`, `dos_stat_schedule.js`). None of them is cleared in
// `castMarks` below, for C08.D's Metal Fires reason: they have no carrier of their own, and the
// gate each step reads is built from that very map, so clearing a mark would delete the write
// instead of positioning it.
//
// Marked source only, on G02.D's argument: a battlefield global is a side fact the executor may
// not read off a unit record, so an innate-stated one stays outside the qualified domain.
const DOS_G01_MARKED_KEYS = Object.freeze(['prayer', 'highPrayer', 'blackPrayer', 'eternalNight']);
// Supreme Light is CoM 1's alone among the DOS builds — it reuses True Light's combat-enchantment
// slot (`unitcalc.c`, `CE_SUPREME_LIGHT_ATTACKER = CE_TRUE_LIGHT_ATTACKER`) — and True Light is
// correspondingly the two MoM builds'. `ability_gating.js` hides each control the same way.
const DOS_G01_CONTEXT_KEYS = Object.freeze(['trueLight', 'darkness', 'enemyEternalNight']);
function dosG01AbilityKeyInScope(version, source, key) {
  if (isModernVersion(version) || source !== 'markedAbilities') return false;
  if (key === 'supremeLight') return isCoM1Version(version);
  return DOS_G01_MARKED_KEYS.includes(key);
}
function dosG01ContextKeyInScope(version, key) {
  if (isModernVersion(version) || !DOS_G01_CONTEXT_KEYS.includes(key)) return false;
  // CoM 1 has no True Light block left to run; Darkness and the cross-side Eternal Night
  // projection are compiled into all three DOS builds.
  return key === 'trueLight' ? !isCoM1Version(version) : true;
}
// G03.D: the DOS battlefield damage global, the side Blur context, CoM 1's Blazing March and the
// Chaos Surge count. None of the four is a unit cast and none has a unit-record carrier: every one
// is read from a *side-* or *battlefield-indexed* global. That is what this row's "preserve side
// ownership" means, and it is why `castMarks` below clears none of them — the same reason G01.D
// and C08.D's Metal Fires give. No carrier is invented here, so nothing of the kind C02.D built
// for `BATTLE_UNIT.Combat_Effects` appears in this row.
//
// - **Blur.** `combat.c`'s `BU_ProcessAttack` reads `combat_enchantments[BLUR_ATTKR]` (0x1C) or
//   `[BLUR_DFNDR]` (0x1D) by the attacked unit's side, and reads no unit field for the Blur term at
//   all. The two families select differently and this row does not merge them: CoM 1 is one
//   if/else on `controller_idx == _combat_attacker_player` (com1:0x9A22E..0x9A254), while the MoM
//   builds are two *positive* controller tests, against the attacker player at 131:0x9A223 160:=
//   and against the defender player at 131:0x9A25B 160:=, whose fall-through applies no Blur at
//   all. Nothing in `BU_Construct`, `BU_Apply_Specials` or
//   `BU_Apply_Battlefield_Effects` touches either word, which is why the key has no `c:` step on
//   any build and why the DOS half of the Blur tooltip calling it a "unit-owned enchantment" was
//   factually wrong (U3; corrected in `enchantments.js` and in `getBlurChance`'s header comment).
//   The version-specific immunity reader is left exactly as it stands: 1.31 tests the *attacked*
//   unit's `USA_IMMUNITY_ILLUSION` (131:0x9A239) while 1.60 and CoM 1 test the attacker's
//   (160:0x9A239, com1:0x9A26A), and CoM 1 alone stacks the target's Invisibility. That split is
//   `getBlurChance`'s (`combat_effects.js`) and this row does not unify it.
// - **Blazing March.** CoM 1's name for Metal Fires, in the same combat-enchantment slot pair
//   (`CE_BLAZING_MARCH_ATTACKER` 0x0A / `_DEFENDER` 0x0B aliasing `CE_METAL_FIRES_*`,
//   `unitcalc.c`:237-238). Its block is com1:0x903C4..0x90490 inside the battlefield recompute, and
//   `dos_stat_schedule.js` already positions `c:blazingMarch` there. The key is CoM 1's alone among
//   the DOS builds because the two MoM builds compile that slot as Metal Fires, which is C08.D's
//   cell, not this row's.
// - **Wall of Fire.** `battlefield->wall_of_fire`. **No DOS unit-stat routine reads it on any
//   build**, which is the whole test this group applies, and the word has exactly three readers in
//   the reconstructed corpus. `unitcalc.c` contains none of them.
//
//   | Reader | Builds | What it is |
//   |---|---|---|
//   | `Check_Wall_Of_Fire_Attack` (131:0x9EDB1, 160:=, com1:=) | all three | the crossing damage, which the calculator builds as its own combat phase |
//   | the AI movement restriction (131:0x8A99D, 160:=, com1:—) | 131, 160 | `Update_Move_Map_City_Area_Restrictions`' caller; movement is out of scope |
//   | `Calc_Battlefield_Bonuses`' city gate (160:0x9A995, com1:=) | 160, CoM 1 | the strategic-combat siege bonus, out of scope |
//
//   **CP 1.60 and CoM 1 were refused here until F312, and the refusal is now lifted.** It rested on
//   the third reader: those builds' gate became `combat_structure == CITY && (walled ||
//   wall_of_fire) && defender` with `bu->defense += 2`, against 1.31's unconditional city-side `+3`
//   (`R6.5d.evidence.md`, finding 2), so a stated Wall of Fire looked like a term of an in-scope
//   unit-stat write the executor does not make. F312 identified that write as Insecticide IW084's
//   **strategic-combat** siege bonus — "Defending units now get Defense +2 during sieges in
//   strategic combat if the City has either City Walls", followed by Wall of Fire, which CP inherits
//   through Unofficial Patch 1.50 — and strategic combat is the auto-resolved path. See the
//   `card:CityWalls` comment below, and `Engine verification evidence.md` A34 for the assumption
//   that identification rests on and what would overturn it.
//
//   With that reader out of scope the three builds no longer differ in anything this group tests,
//   so the version narrowing went with the refusal: `dosG03ContextKeyInScope` admits `wallOfFire`
//   on all three. The lift is G03.D's own closure, not F312's — F312 supplied the evidence and
//   flagged it rather than flipping another row's cell.
// - **Chaos Surge.** Already qualified on every DOS build before this row, through the shared DOS
//   globals list in `unitCastDomain`. It moves here so the cell has one home and its own evidence
//   — the constructor blocks at 131:0x8F113/0x8F138, 160:= and CoM 1's relocated one, which
//   `dos_stat_schedule.js` positions as `constructorMask` in MoM and `constructorAfter` in CoM 1 —
//   and its qualified extent is unchanged by the move.
//
// Marked source only, on G01.D's and G02.D's argument: a side fact is not a unit record field, so
// an innate-stated Blur or Blazing March stays outside the qualified domain.
const DOS_G03_MARKED_KEYS = Object.freeze(['blur', 'blazingMarch']);
const DOS_G03_CONTEXT_KEYS = Object.freeze(['wallOfFire', 'chaosSurge']);
function dosG03AbilityKeyInScope(version, source, key) {
  if (isModernVersion(version) || source !== 'markedAbilities') return false;
  if (key === 'blazingMarch') return isCoM1Version(version);
  return DOS_G03_MARKED_KEYS.includes(key);
}
function dosG03ContextKeyInScope(version, key) {
  // Both keys, all three DOS builds. `wallOfFire` was 1.31's alone until F312 settled the third
  // reader above; nothing this group tests distinguishes the builds now.
  return !isModernVersion(version) && DOS_G03_CONTEXT_KEYS.includes(key);
}
// F312: `card:CityWalls`. **Two engine blocks read a city wall, and only one of them is tactical
// combat.** The row that filed this cell described the calculator as applying "a per-attack
// `+3`/`+1` with an attacker-outside condition the engine does not have, at a value the engine does
// not use". The engine has both, in a different routine from the one the row was reading.
//
// 1. `BU_ProcessAttack`'s defence-special city block (`combat.c`, the `overlay_03E0_0052` pair at
//    131:0x99EFA..0x99F52, 160:=, com1:=) tests the attacked unit inside the wall box **and the
//    attacking unit outside it**, then adds `+3` where the defender's own cell carries an intact
//    wall segment and `+1` otherwise, into `defense_special` — a per-attack quantity, never a
//    record field. That is what `computeDefenseProfile` (`combat_effects.js`) applies and what
//    `cityWallBonus` (`stats.js`) publishes on all three DOS builds, and the `3`/`1` option values
//    of the control *are* that block's two arms.
//
//    Three independent confirmations, none of them from this codebase. The Fandom Defense article's
//    order of operations lists it once, at step 13, as "Behind City Walls (Damaged): Add Defense +3
//    (+1)", and its City Walls section says the bonus applies "against nearly all attacks
//    originating from outside the walled area" and that "this protection is not exclusive to the
//    defending side" — the attacker term, from the other direction. The same article records 1.31's
//    bug that "In nearly every battle that does not take place at a Town, units standing in the 4×4
//    area where the town proper would be actually gain the benefit of a destroyed City Wall
//    section", fixed by Unofficial Patch 1.50: that is exactly 1.31's `walled != 0` gate becoming
//    `walled == 1` in CP and CoM. And Insecticide IW082, "Units standing on the central tiles of a
//    Town with City Walls in combat now receive Defense +3 as though there were intact walls there",
//    is exactly the CP/CoM island at 160:0x99F7C..0x99F8E sending the inner 2x2 patch (x 6-7,
//    y 11-12, inside the 4x4 box at x 5-8 / y 10-13) to the `+3` arm. The control's tooltip states
//    that split and is right.
//
// 2. `Calc_Battlefield_Bonuses`' city term (`combat.c`, 131:0x9A98F..0x9A9CF, 160:=,
//    com1:0x9A98F..0x9A9CA; `R6.5d.evidence.md` finding 2) writes `bu->defense` itself, once per
//    active battle unit, gated on `combat_structure == CITY && controller_idx ==
//    _combat_defender_player` — `+3` on 1.31, and on CP 1.60 and CoM 1 `+2` with an added
//    `(battlefield->walled || battlefield->wall_of_fire)` disjunct. No wall-position test, no
//    attacker term.
//
//    **This is the strategic-combat siege bonus, and it is out of scope.** Insecticide IW084:
//    "Defending units now get Defense +2 during sieges in strategic combat if the City has
//    either City Walls" — the source then names Wall of Fire as the alternative. It supplies the
//    value, side and disjunct; CP 1.60 inherits Insecticide through Unofficial Patch 1.50.
//    1.31's unconditional `+3` is the
//    same term before that patch. Strategic combat is the auto-resolved battle path, with its own
//    power ratings (`CoM1manual.HTML`, the strategic-combat entries); the calculator models one
//    tactical click and nothing else. So this is **not a second tactical bonus stacking on block 1**
//    — an earlier reading of this cell said it was, which is why no wiki or manual documents such a
//    stack, and why that reading is struck rather than left standing.
//
//    **This is an adopted assumption, not a proof, and it is closed rather than open.** The user
//    ruled on 2026-09-19 that the branch is taken to be strategic combat and therefore out of
//    scope, on IW084's strength, without waiting for the binary to say so. Do not reopen it as a
//    gap: `Reference docs/Engine verification evidence.md` A34 is its dossier, and it names what
//    would overturn it — a located writer of `DS:0xC520` setting the word to 1 on the tactical
//    path. That word has no located writer at all today, and R6.5d named it the combat-structure
//    selector from this very branch, which is circular; no caller of the routine is located in MoM
//    1.31 or CP 1.60 either, the only two being CoM 1's at the cast exit (com1:0x82AA0) and on a
//    unit's death (com1:0x8753C).
//
//    What is *not* assumed: the routine is live, not an AI-only simulator. It produces the
//    `combat_enchantments[]` Darkness and True Light imports and the Leadership / Holy Bonus /
//    Resist-Prayer side maxima at dseg 0xC896 / 0xC89A / 0xC89E, which `BU_Apply_Battlefield_Effects`
//    reads in the live recompute (`unitcalc.c`:3361-3403, com1:0x900C5..0x9019E). The assumption is
//    about this one branch's reach.
//
// **`cityWalls` therefore needs no admission guard, on any build.** A stated wall position reaches
// block 1, which is modelled, and block 2 is out of scope rather than unmodelled-in-scope. The
// same argument bears on G03.D's Wall of Fire qualification on CP 1.60 and CoM 1.
function dosG03Evidence(key) {
  // Blur and the Wall of Fire crossing check are `combat.c` bodies; Blazing March and Chaos Surge
  // are `unitcalc.c` recompute blocks. R6.5d is not cited here even now that every build reaches
  // this function: it documents the strategic-combat arm, which is out of scope, while what a
  // qualified `wallOfFire` run actually reaches is the crossing check in `combat.c`.
  return key === 'blur' || key === 'wallOfFire'
    ? 'Reference docs/DOS reconstructed/combat.c'
    : 'Reference docs/DOS reconstructed/unitcalc.c';
}
// G01.M: the same group on the modern engines, and the same shape of answer. Every key here is a
// *combat global* or a *wizard global*, never a bit on the unit: `Units.RecalculateUnits.pas`
// reads `inferred_CombatGlobals[ownCG][CGHighPrayer|CGPrayer]` (:2034/:2047),
// `[3 - ownCG][CGBlackPrayer]` (:2143), either side's `[CGDarkness]` (:2171), `[CGSupremeLight]`
// (:2620), and `Wizards[n].GlobalEnchantments[GEEternalNight]` (:1927/:2168); Warlord's script
// arms ask `HASCOMBATGLOBAL(W,CGPrayer,1)`, `HASCOMBATGLOBAL(W,CGTrueLight,1|2)` and
// `ETERNALNIGHTCOUNT` / `HASGLOBAL(W,GEEternalNight)` (`UnitCalcPre.CAS`). `stats_origins.js`
// files all of them as `nonRecord` producers accordingly.
//
// So the marks are NOT cleared in `castMarks` below, exactly as G01.D leaves the DOS half and for
// C08.D's Metal Fires reason: they have no carrier of their own, and the gate each writer reads is
// built from that very map (`hasDarkness`, `hasTrueLight`, `ownEternalNight` in `stats.js` are
// prepare-time closure constants over it), so clearing a mark would delete the write instead of
// positioning it. Every writer already exists and is already positioned by the modern chain —
// `c:highPrayer`, `c:prayer`, `c:blackPrayer`, `c:darkness`, `c:eternalNight:enemyResistance`,
// `e:supremeLight` in both builds, and Warlord's `b:prayer`, `b:trueLight`,
// `b:eternalNight:poorVision` — so this subtask adds no writer and no cast request: none of these
// is a unit cast, which is why `CAST_REQUEST_CHAINS` gains nothing here.
//
// One native write in the modern source has no modelled consumer:
// `U.EnchantmentFlags[EncSupremeLightRegen] := True` (`Units.RecalculateUnits.pas:2641`) inside
// the Supreme Light arm. Regeneration is out of the calculator's scope, nothing reads the flag on
// either execution path, and no modelled result depends on it, so it is a stated gap rather than a
// carrier this row must convert.
//
// Marked source only, on G02.D/G02.M's argument: a battlefield or wizard global stated as an
// innate unit flag is a side fact the executor may not read off a unit record.
const MODERN_G01_MARKED_KEYS = Object.freeze(['prayer', 'highPrayer', 'blackPrayer',
  'eternalNight', 'supremeLight']);
const MODERN_G01_CONTEXT_KEYS = Object.freeze(['trueLight', 'darkness', 'enemyEternalNight']);
function modernG01AbilityKeyInScope(version, source, key) {
  if (!isModernVersion(version) || source !== 'markedAbilities') return false;
  return MODERN_G01_MARKED_KEYS.includes(key);
}
function modernG01ContextKeyInScope(version, key) {
  if (!isModernVersion(version) || !MODERN_G01_CONTEXT_KEYS.includes(key)) return false;
  // True Light is Warlord's alone among the modern builds: base CoM2 inherits CoM 1's removal and
  // `ability_gating.js` hides the control there, while Warlord re-introduces it as a combat
  // enchantment with its own `!NOTRUELIGHT!` script block. The migration plan leaves base CoM2's
  // matrix-only True Light to U02/.5a, so a stated one keeps rejecting here.
  return key === 'trueLight' ? isWarlordVersion(version) : true;
}
// The compiled blocks are the whole source for the base CoM2 arm; Warlord's script set adds the
// `!NOPRAYER!`, `!NOTRUELIGHT!` and `!NOETERNALNIGHT!` arms on top of them, and outranks the
// compiled behaviour it overwrites.
function modernG01Evidence(version) {
  return 'Reference docs/Caster binary/Units.RecalculateUnits.pas'
    + (isWarlordVersion(version)
      ? '; Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS' : '');
}
// G03.M: the modern half of the battlefield damage / Blur / surge-and-fire group. The shape is
// G03.D's and the reason is the same one: **not one of these five keys is a unit cast, and not one
// has a unit-record carrier.** Each is a side-indexed combat global, a wizard global or a city
// enchantment, so this subtask builds no carrier, no handler and no cast request, clears nothing in
// `castMarks`, and adds admission, selection and evidence. Every writer they have is already a
// positioned step.
//
// - **Blur** (C2,W). `inferred_CombatGlobals[i][CGBlur]` (`CGBlur = 3`,
//   `Combat.ApplyAttack.pas`:88, read at :568 with `$190` side stride and `CGBlur +$08`), selected
//   through `@Combat@CGADEnemy`. `Units.RecalculateUnits.pas` never mentions `CGBlur`, so no
//   unit-stat routine reads it on either modern build and the key has no `c:` step — exactly as on
//   the DOS side, where the word is `combat_enchantments[BLUR_ATTKR/BLUR_DFNDR]`. The Warlord
//   scripts that touch it are combat-time producers and decays (`COSpell.CAS!NOTFORCEOFNATURE!+4 "SETCOMBATGLOBAL(W,CGBlur,1,1);"`,
//   `EnterCombat.CAS!NOTSOULNATURENODE!+6 "SETCOMBATGLOBAL(D,CGBlur,1,1);"`, `CombatEndTurn.CAS!NODAMAGECONTROL!+27..+43 "IF (HASCOMBATGLOBAL(W,CGBlur,2)>0) THEN {" "IF (HASCOMBATGLOBAL(W,CGBlur,2)=0)"`), not stat readers. The **version-specific
//   immunity reader stays untouched**, as the group scope requires: `getBlurChance`
//   (`combat_effects.js`) keeps the modern tactical-defender projection and the CoM 1/CoM2/Warlord
//   Invisibility stacking, and this row changes nothing there.
// - **Blazing March** (C2,W). `inferred_CombatGlobals[ownCG][CGBlazingMarch]`
//   (`Units.RecalculateUnits.pas`:126 for the slot, :2059-2076 for the block) — a combat global,
//   never a bit on the unit. The block is `c:blazingMarch`, already positioned, and this row adds
//   its one missing record write: `U.EnchantmentFlags[EncMagic] := True` (:2075). See the step's
//   own comment for why that write is what the qualification needed.
// - **Wall of Fire** (C2,W). `City.Enchantments[CEWallOfFire] >= 0` through
//   `@Combat@HasWallOfFire` (`Combat.AttackAndWallHelpers.pas`:230-240,
//   `$005B403C..$005B40AC`), whose one modelled caller is `Combat.PerformAttacks.pas`:141 — the
//   firewall crossing damage, which the calculator builds as its own combat phase. **No modern
//   unit-stat routine reads it**, which is what separates this from G03.D's CP 1.60 / CoM 1
//   refusal: those builds grew a `Calc_Battlefield_Bonuses` city-defense term
//   `(battlefield->walled || battlefield->wall_of_fire)` (`R6.5d.evidence.md`, finding 2), and the
//   modern recompute has no wall read of any kind.
//
//   Warlord alone reads the same city enchantment inside a **stat** routine —
//   `IF (CITYENCHANT(C,CEWallofFire)<0) THEN { GOTO "NOWALLOFFIRE"; }` (`UnitCalcPre.CAS`, the
//   `!NOWALLOFFIRE!` block) — and a stated global does **not** switch that block on: the two
//   controls are not joined, so a Warlord card stating `wallOfFire` alone qualifies and computes as
//   if the block did not exist. **What makes that faithful rather than the hazard G03.D refused is
//   which predicates stand above the block.** It sits inside `IF (C<1) THEN { GOTO "NOTCITY"; }`
//   and `IF (W=A) THEN { GOTO "NOTDEFENDER"; }` (`UnitCalcPre.CAS`, the two guards opening the
//   city arm), a city predicate and a defender predicate that **no card input states at all** — the
//   calculator has no "this unit garrisons the combat city" field. `enchantment:wallOfFireBoost` is
//   the input that carries them, which is why the package is keyed on it and not on the global.
//   G03.D's CP 1.60 / CoM 1 refusal is the opposite case: there the extra predicate is
//   `card:CityWalls`, a control the card *does* state, so the combination was expressible and
//   unmodelled. Here it is inexpressible except through the boost control.
//
//   The cost is that two controls stand for one engine fact and can be set to a state the engine
//   cannot hold (`wallOfFireBoost` without `wallOfFire`). That is a deviation of the same shape as
//   the listed Rust one, it predates this row, and G03.M proposes it for `CLAUDE.md`'s list rather
//   than changing it here — merging the controls would delete an offered input.
// - **Wall of Fire: garrison** (W). The `!NOWALLOFFIRE!` block above, already positioned as
//   `b:wallOfFire:garrison`, and its record write added by this row.
// - **Chaos Surge** (C2,W). `Wizards[j].GlobalEnchantments[GEChaosSurge]` counted over the
//   configured wizard slots (`Units.RecalculateUnits.pas`:1817-1843) — a wizard global, and the
//   calculator takes the count itself as the input. `c:chaosSurge` is the block and carries all
//   five builds' provenance already; this row only lets a modern card stating the count reach it
//   natively, as G03.D did for the DOS builds.
//
// **`global:chaosConjunction` (C2,W) is the sixth appendix cell and needs no admission**, because
// it never enters this domain: `cardStateToDerivationInput` does not read it (`card_state.js`:31
// says so of the key it nonetheless persists), and the engine agrees — its only reads are
// `inferred_ChaosConjunction_State` in `Spells.DamageSpells.pas`:119-124, the spell-damage scaling
// the calculator applies at the combat layer through `immolationStr` (`combat_special_attacks.js`),
// and no unit-stat routine or shipped unit-calc script mentions it at all. There is consequently no
// `unitCastDomain` reason to exempt and no coverage cell to stamp; a card stating it is already
// qualified on both modern builds today.
//
// Marked source only, on G01.M's and G02.M's argument: a side, wizard or city fact stated as an
// innate unit flag is not a unit record field the executor may read.
const MODERN_G03_MARKED_KEYS = Object.freeze(['blur', 'blazingMarch', 'wallOfFireBoost']);
const MODERN_G03_CONTEXT_KEYS = Object.freeze(['wallOfFire', 'chaosSurge']);
function modernG03AbilityKeyInScope(version, source, key) {
  if (!isModernVersion(version) || source !== 'markedAbilities') return false;
  // The garrison package is Warlord's alone: it is a script block, base CoM2 ships no
  // `!NOWALLOFFIRE!` arm and `ability_gating.js` hides the control outside Warlord.
  if (key === 'wallOfFireBoost') return isWarlordVersion(version);
  return MODERN_G03_MARKED_KEYS.includes(key);
}
function modernG03ContextKeyInScope(version, key) {
  if (!isModernVersion(version) || !MODERN_G03_CONTEXT_KEYS.includes(key)) return false;
  // Both keys on both modern builds. Unlike the DOS half, no build is narrowed out: neither
  // modern recompute reads a wall word at all.
  return true;
}
function modernG03Evidence(version, key) {
  // Blur is an `ApplyAttack` body and Wall of Fire an attack/wall helper; Blazing March and Chaos
  // Surge are recompute blocks. The garrison package is script-only, and Warlord's script is the
  // whole source for it — the compiled recompute has no such block to overwrite.
  if (key === 'wallOfFireBoost') {
    return 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS';
  }
  if (key === 'blur') return 'Reference docs/Caster binary/Combat.ApplyAttack.pas';
  if (key === 'wallOfFire') {
    return 'Reference docs/Caster binary/Combat.AttackAndWallHelpers.pas'
      + (isWarlordVersion(version)
        ? '; Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS' : '');
  }
  return 'Reference docs/Caster binary/Units.RecalculateUnits.pas';
}
// G08: Breakthrough, Inner Power, Blazing Eyes (Warlord's Chaos Embrace, the same calc key) and
// Reinforce Magic, on both modern builds. **None of the four is a unit cast.** Three are wizard
// globals and one is a combat global, so, as in G01.M and G03.M, this adds no carrier, handler,
// cast request or `castMarks` clear. The marks stay on the ability map, which every stat pass
// reads at the block's own position, so a repeated recalculation re-makes each package with
// nothing replayed.
//
// | Key | Engine producer | Reader, `Units.RecalculateUnits.pas` region c |
// |---|---|---|
// | `innerPower` | `Wizards[U.owner].GlobalEnchantments[GEInnerPower]`, [228] | $005A1957..$005A1E16, gated on current Fire Immunity or Lightning Resist |
// | `blazingEyes` | `Wizards[j].GlobalEnchantments[GEBlazingEyes]` for every wizard j, [227] | $005A1E16..$005A1F12, `IsChaosUnit(i)` |
// | `reinforceMagic` | `Wizards[U.owner].GlobalEnchantments[GEReinforceMagic]`, [224] | $005A1F12..$005A212B |
// | `breakthrough` | `inferred_CombatGlobals[ownCG][CGBreakthrough]`, [236] | $005A376D..$005A3DDE, three packages |
//
// The spells.ini records are `SpellTypeGroup=9` with `EnchantmentID` 33/32/29 for the three
// globals, and `SpellTypeGroup=10`, `ACGlobalEffect=1`, `EnchantmentID=16` for Breakthrough, the
// same in both builds. The MASTER.CAS constants agree in both builds (`GEInnerPower = 33`,
// `GEBlazingEyes = 32`, `GEReinforceMagic = 29`, `CGBreakthrough = 16`).
//
// What this row adds beyond admission:
// - `b:innerPower:mountaineer` (Warlord). The `!NOINNERPOWER!` script arm writes AMountaineer in
//   the combat section of `UnitCalcPre.CAS`.
// - Breakthrough's normal package now makes its `U.wallcrusher := True` write.
// - The Noncorporeal package reads the running record in cast mode.
// - All three packages honour the combat-section guard, `if not B.incombat then goto R5_1b_End`.
// The three wizard-global blocks lie before that guard, so they run on overland passes too.
//
// Warlord's other scripted Breakthrough producers state the same global and need no input of
// their own: the Conduit of Chaos combat spell (`COSpell.CAS`), the Nodeborne Souls chaos-node
// roll (`EnterCombat.CAS`), and item power 84's Chaos Conduit (`UnitCalcPre.CAS`, hero equipment,
// deferred). Chaos Embrace's other Warlord effects (`OverlandEndTurn.CAS` garrison damage,
// `EcoPower.CAS` power) are overland and outside a single attack.
//
// Marked source only, on G01.M's argument: a wizard or battlefield global stated as an innate
// unit flag is not a record field the executor may read.
const MODERN_G08_MARKED_KEYS = Object.freeze(['breakthrough', 'innerPower', 'blazingEyes',
  'reinforceMagic']);
function modernG08AbilityKeyInScope(version, source, key) {
  if (!isModernVersion(version) || source !== 'markedAbilities') return false;
  return MODERN_G08_MARKED_KEYS.includes(key);
}
function modernG08Evidence(version, key) {
  return 'Reference docs/Caster binary/Units.RecalculateUnits.pas'
    + (key === 'innerPower' && isWarlordVersion(version)
      ? '; Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS' : '');
}
// C08.D: the DOS blade/wind casts and the Metal Fires global. Each version's SPELLDAT.LBX
// record area (start 0x224, stride 0x24, class byte +0x15, effect words +0x20/+0x22, the layout
// P1 and F272.3-source establish) was re-read for this subtask and gives three different answers,
// which is why the three controls are not one scope:
//
// | Record | Name | class | mask | builds |
// |---|---|---|---|---|
// | 44 | Guardian Wind | 1 | 0x00000002 | 131, 160, CoM 1 |
// | 94 / 86 | Flame Blade | 15 | 0x00100000 | 94 in 131/160, 86 in CoM 1 |
// | 102 | Metal Fires | 10 | — | 131, 160 only |
//
// Class 1 is the friendly target-type-0x14 entry F272.3-source bound, so Guardian Wind takes the
// elemental package's gate: controller plus the three-carrier collision test, with no race/type
// predicate. Class 15 is Holy Weapon's own entry — the dispatcher reads the class byte alone
// (`0x85C29..0x85C47`) and the class-15 table word writes target type 21 in every build (P1.3) —
// so Flame Blade inherits Holy Weapon's kind gate as well: MoM's signed battle race `< 0x0F`,
// CoM 1's permanent type byte `< 0x97`. Both share the class-1/15 resolver at `0x8262D`, whose
// special-index branches are 0x46 (70) and CoM 1's 0x4D (77) plus its `#if COM1` near-call index
// 0x5E (94); records 44, 94 and 86 each avoid the branch their own build tests, so all three take
// the ordinary store that ORs the record's own mask into the battle carrier.
//
// Metal Fires is class 10 and has no unit target at all, matching its `nonRecord` origin row: it
// is a battlefield global the MoM schedule already positions (`c:metalFires`, `SCOPE_MOM`), read
// from the ability map rather than from any carrier. It joins this scope so that stating it stops
// forcing flat execution; it gets no request, no handler and no record write.
// F309.2: the refusal wording that goes with `com1NormalCeilingAdmits` (`stats_identity.js`,
// which owns the predicate and its fail-loud half). Two strings rather than one, because they
// name two different facts: a card that states no type byte cannot be told its byte is too high.
function com1NormalCeilingRefusal(type) {
  return type === null
    ? 'the permanent record is Fantastic, the derived form of the 0x97 ceiling'
    : 'permanent type byte is at least 0x97';
}
const DOS_BLADE_WIND_CAST_KEYS = Object.freeze(['guardianWind', 'flameBlade']);
const DOS_GLOBAL_ENCHANTMENT_KEYS = Object.freeze(['metalFires']);
function dosBladeWindKeyInScope(version, source, key) {
  if (isModernVersion(version)) return false;
  // Both are enchantment-drawer controls with no innate half, so only the marked context states
  // a cast. Innate Missile Immunity is its own ability field and is not Guardian Wind.
  if (source !== 'markedAbilities') return false;
  return DOS_BLADE_WIND_CAST_KEYS.includes(key);
}
function dosGlobalEnchantmentKeyInScope(version, source, key) {
  if (source !== 'markedAbilities') return false;
  // The block is compiled into MoM 1.31 and CP 1.60 alone, which is what `SCOPE_MOM` states for
  // the step; CoM 1 has no Metal Fires record either.
  return ['mom_1.31', 'mom_cp_1.60.00'].includes(version)
    && DOS_GLOBAL_ENCHANTMENT_KEYS.includes(key);
}
function dosC08KeyInScope(version, source, key) {
  return dosBladeWindKeyInScope(version, source, key)
    || dosGlobalEnchantmentKeyInScope(version, source, key);
}
// C09.a.D / C09.a.M: the physical armor/strength casts — Iron Skin, Stone Skin, Giant Strength.
//
// **No SPELLDAT class and no SI is recorded for any of the three**, so C08.D's class-keyed
// admission cannot be mirrored here. P1.3's method recovers a class from a spell's live SPELLDAT
// entry, and nothing in this project's evidence records one for these; asserting a class would be
// inventing the gate rather than reading it. What the DOS side does have is the evidenced
// non-class form `holyWeapon` and the elemental pair already use: controller-is-caster plus the
// three-carrier presence test over the permanent, item and battle masks.
//
// The modern half is the better evidenced of the two for once. `spells.ini` [24] Iron Skin is
// `SpellTypeGroup=1`, `CastingLocation=0`, `EnchantmentID=21` in **both** modern builds, so it is
// the ordinary friendly unit buff with no target predicate: Guardian Wind's admission rather than
// Flame Blade's group-15 shape, and a permanently Fantastic target does not refuse it.
//
// Stone Skin and Giant Strength are MoM's alone. CoM 1 reused both slots — `UE_FOCUS_MAGIC =
// UE_STONE_SKIN` and `UE_ORIHALCON = UE_GIANT_STRENGTH` (`unitcalc.c`:42, :58) — and the modern
// engine compiles neither block, which is why this key list needs a narrower version test than
// the family's own DOS/modern split.
const DOS_C09_PHYSICAL_CAST_KEYS = Object.freeze(['ironSkin', 'stoneSkin', 'giantStrength']);
const MOM_ONLY_C09_CAST_KEYS = Object.freeze(['stoneSkin', 'giantStrength']);
const MODERN_C09_PHYSICAL_CAST_KEYS = Object.freeze(['ironSkin']);
function dosC09KeyInScope(version, source, key) {
  if (isModernVersion(version)) return false;
  // Enchantment-drawer controls with no innate half, so only the marked context states a cast.
  if (source !== 'markedAbilities') return false;
  if (MOM_ONLY_C09_CAST_KEYS.includes(key)) {
    return ['mom_1.31', 'mom_cp_1.60.00'].includes(version);
  }
  return DOS_C09_PHYSICAL_CAST_KEYS.includes(key);
}
function modernC09KeyInScope(version, source, key) {
  if (!isModernVersion(version) || source !== 'markedAbilities') return false;
  return MODERN_C09_PHYSICAL_CAST_KEYS.includes(key);
}
// The spell record is the whole source for the modern admission; the writes the key's steps make
// are cited at those steps.
function modernC09Evidence(version) {
  const source = isWarlordVersion(version) ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  return `Reference docs/Script source/${source}/spells.ini; `
    + 'Reference docs/Caster binary/F264.1.evidence.md';
}
// C09.b.D / C09.b.M: the figure-dependent life buffs — Endurance and Lionheart.
//
// The DOS half hits C09.a.D's blocking fact again: **no SPELLDAT class and no SI is recorded for
// either spell on any DOS build**, and MoM ships no spell table this project has transcribed at
// all, so C08.D's class-keyed admission cannot be mirrored without inventing a gate. The DOS arm
// therefore takes the evidenced non-class form `holyWeapon`, the elemental pair and C09.a already
// use: controller-is-caster plus the three-carrier presence test over the permanent, item and
// battle masks. There is deliberately no kind/race predicate — that term belongs to class 15, and
// claiming it would assert a class no source records. This is the whole of Lionheart's MoM-side
// answer, and it is a recorded gap rather than a derivation.
//
// The modern half is the better evidenced, and the two records differ in a way that decides their
// handlers. Both rows are byte-identical in `CoM2 1.05.11 base/spells.ini` and
// `Warlord 1.5.12.9/spells.ini`:
//
// | Spell | Record | SpellTypeGroup | CastingLocation | EnchantmentID |
// |---|---|---|---|---|
// | Endurance | [123] | 1 | 1 (overland only) | 37 |
// | Lionheart | [141] | 1 | 0 (overland and combat) | 43 |
//
// Group 1 is the ordinary friendly unit buff, so neither carries group 15's permanent-Fantastic
// refusal — Iron Skin's admission shape, not Flame Blade's. `CastingLocation` is what splits them:
// Lionheart's 0 admits either arm and the combat one is modelled, exactly as `ironSkin:cast` and
// `insulation:cast` model theirs, while Endurance's 1 admits the overland arm alone. Endurance is
// therefore an overland request, and its handler is installed with the other overland casts inside
// the modern branch rather than here.
//
// The version scopes differ too, and not in the same direction as C09.a's. Lionheart is all five
// builds. Endurance is CoM 1 and the two modern builds — but for a different reason than Stone
// Skin and Giant Strength, whose slots CoM 1 reused. Every DOS build carries the Endurance bit
// (`UE_ENDURANCE` 0x00002000, `unitcalc.c`:44, granted by items on MoM at 131:0x8E201); what CoM
// 1 *introduced* is the stat block, `defense += 2` at com1:0x8F439. MoM reads the same bit only
// for movement, `moves2 += 2` at 131:0x9860E, which is out of this calculator's scope, and CP
// 1.60's to-block line at 160:0x8F02D is `NOT EXECUTED`. So this key list needs a narrower
// version test than the family's DOS/modern split, and the narrowing is a scope fact about the
// compiled block rather than about who owns the slot.
const DOS_C09B_LIFE_CAST_KEYS = Object.freeze(['lionheart', 'endurance']);
const COM1_ONLY_C09B_CAST_KEYS = Object.freeze(['endurance']);
// Both modern builds compile both blocks; only their casting arms differ.
const MODERN_C09B_LIFE_CAST_KEYS = Object.freeze(['lionheart', 'endurance']);
// Both modern builds ship identical [123] and [141] rows, so the runtime pair is shared by the
// two arms of the spell table rather than restated inside the Warlord one.
const C09B_MODERN_SPELLS = Object.freeze({
  endurance: { slot: 123, group: 1, enchantment: 37, location: 1 },
  lionheart: { slot: 141, group: 1, enchantment: 43, location: 0 },
});
function dosC09bKeyInScope(version, source, key) {
  if (isModernVersion(version)) return false;
  // Enchantment-drawer controls with no innate half, so only the marked context states a cast.
  if (source !== 'markedAbilities') return false;
  if (COM1_ONLY_C09B_CAST_KEYS.includes(key)) return isCoM1Version(version);
  return DOS_C09B_LIFE_CAST_KEYS.includes(key);
}
function modernC09bKeyInScope(version, source, key) {
  if (!isModernVersion(version) || source !== 'markedAbilities') return false;
  return MODERN_C09B_LIFE_CAST_KEYS.includes(key);
}
// The spell record is the whole source for the modern admission; the writes the key's steps make
// are cited at those steps.
function modernC09bEvidence(version) {
  const source = isWarlordVersion(version) ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  return `Reference docs/Script source/${source}/spells.ini; `
    + 'Reference docs/Caster binary/F264.1.evidence.md';
}
// C09.c.D / C09.c.M: the terrain-link cast — Land Linking, and Warlord's rename of it.
//
// The DOS half hits the same blocking fact its two predecessors did: **no SPELLDAT class and no SI
// is recorded for Land Linking on any DOS build**, so C08.D's class-keyed admission cannot be
// mirrored without inventing a gate. The DOS arm therefore takes the evidenced non-class form
// `holyWeapon`, the elemental pair, C09.a and C09.b already use: controller-is-caster plus the
// three-carrier presence test over the permanent, item and battle masks, with deliberately no
// kind/race predicate — that term belongs to class 15, and claiming it would assert a class no
// source records.
//
// **The version scope is a slot-ownership fact, and this is the strongest case of it in C09.**
// CoM 1 renamed nine enchantment slots and 0x80 is one: `UE_LAND_LINK` is a `#define` alias of
// `UE_PATH_FINDING` (`unitcalc.c`:36-37), so MoM holds a *different effect* in the bit rather than
// merely compiling no block for this one — the distinction from Endurance, whose bit every DOS
// build owns. MoM also compiles no Land Link block at all, and the evidence is a **branch scan,
// not an address annotation**: `unitcalc.c` splits `BU_Apply_Specials` by the preprocessor, with
// `#if BUILD == MOM131 || BUILD == CP160` covering `:736-968` and `#elif BUILD == COM1` beginning
// at `:970`, and a scan of `:736-968` for `UE_PATH_FINDING|UE_LAND_LINK|0x00000080` returns
// nothing — the MoM/CP branch tests the bit at no point. Outside `:736-968` the symbols appear
// only at `:36-37` (the `#define`s), `:1105` (CoM 1's block), and `:1397`/`:1400` (item
// accumulation). Address annotations cannot carry this argument: the CoM 1 branch header at
// `:970-972` states that every statement in it is `131:— 160:—` and carries the com1 address
// alone, so the absence of a MoM address on the Land Link block at com1:0x8F75C proves nothing.
// So CoM 1 is the one DOS build with this cast.
//
// **The modern half is the first in C09 whose two builds disagree about the arm.** Both ship
// `spells.ini` [16] as group 1, `EnchantmentID=19`, but the casting location differs:
//
// | Build | Record | Name | SpellTypeGroup | CastingLocation | EnchantmentID |
// |---|---|---|---|---|---|
// | CoM2 base | [16] | Land Linking | 1 | **1** (overland only) | 19 |
// | Warlord | [16] | Nature Link | 1 | **2** (overland and combat, "same as 0") | 19 |
//
// Group 1 is the ordinary friendly unit buff, so neither carries group 15's permanent-Fantastic
// refusal. The location byte is what splits them, by the file's own legend: base CoM2's `1` admits
// the overland arm alone, so its request leads the chain with Endurance's; Warlord's `2` admits
// either, and the combat arm is modelled exactly as `lionheart:cast` and `insulation:cast` model
// theirs. The same calc key therefore takes a different chain position and a different store layer
// per build, which no earlier C09 row needed.
const DOS_C09C_TERRAIN_CAST_KEYS = Object.freeze(['landLinking']);
const MODERN_C09C_TERRAIN_CAST_KEYS = Object.freeze(['landLinking']);
// Each build's own [16] row, re-asserted by the handler before it admits, so a re-tuned record
// halts rather than silently taking a gate it no longer matches.
const C09C_MODERN_SPELLS = Object.freeze({
  'com2_1.05.11': Object.freeze({ landLinking: { slot: 16, group: 1, enchantment: 19, location: 1 } }),
  'com2_warlord_1.5.12.9': Object.freeze({ landLinking: { slot: 16, group: 1, enchantment: 19, location: 2 } }),
});
function dosC09cKeyInScope(version, source, key) {
  if (isModernVersion(version)) return false;
  // An enchantment-drawer control with no innate half, so only the marked context states a cast.
  if (source !== 'markedAbilities') return false;
  // CoM 1 alone among the DOS builds holds the carrier; MoM's 0x80 is Path Finding.
  return isCoM1Version(version) && DOS_C09C_TERRAIN_CAST_KEYS.includes(key);
}
function modernC09cKeyInScope(version, source, key) {
  if (!isModernVersion(version) || source !== 'markedAbilities') return false;
  return MODERN_C09C_TERRAIN_CAST_KEYS.includes(key);
}
// C05.a.D: Animate Dead's cast, CoM 1's alone.
//
// **This scope has a DOS arm and no modern one, and the asymmetry is the whole finding of the
// pair.** The two halves are separate rows for that reason: C05.a.D migrates a cast, C05.a.M
// migrates a carrier and its consumers, and the modern *admission* is C05.c.M, which is blocked.
//
// The version narrowing on the DOS side is a slot-ownership fact, the strongest kind in this file
// after Land Linking's: MoM does not merely compile no Animated block, it holds a *different*
// effect in bit 0x10, so C05.b.D is blocked on finding where MoM's Animate Dead cast actually
// stores itself. That is a fact about the enchantment slot, so the branch-boundary argument and
// the census instruction behind it have one home - the `UNIT_ENCHANTMENT_FIELDS.animated` entry in
// `stats_identity.js` - and are not restated here.
//
// **There is no modern arm because no source states the modern admission.** `spells.ini` [195] is
// `SpellTypeGroup=5` - the legend's bare "Other" - `Category=0`, `ACSummon=10`, and it carries no
// `EnchantmentID`, so C09's group-1 admission shape has nothing to read. No shipped script writes
// `EncAnimated` as an Animate Dead cast either: across both script sets the only occurrences are
// the `EncAnimated = 50` constant in `MASTER.CAS`/`SharedConstants.pas` and base CoM2's
// `Reference docs/Script source/CoM2 1.05.11 base/SpellMysticSurge.CAS~"SETCOMBATENCHANTMENTFLAG TU,EncAnimated,ABase,1;"` random grant, which Warlord's own copy of that script does not carry
// (its R=30 is Colossal Strength). A modern card marking the key therefore keeps selecting flat
// execution, which is the honest outcome rather than a guessed gate.
//
// The DOS admission itself is the evidenced non-class form `holyWeapon`, the elemental pair and
// the three C09 rows already use: controller-is-caster plus the three-carrier presence test over
// the permanent, item and battle masks. There is deliberately no kind/race predicate - that term
// belongs to SPELLDAT class 15, and no SPELLDAT class or SI is recorded for Animate Dead on any
// DOS build, so claiming one would assert a class no source records.
const DOS_C05A_ANIMATE_CAST_KEYS = Object.freeze(['animated']);
function dosC05aKeyInScope(version, source, key) {
  if (isModernVersion(version)) return false;
  // An enchantment-drawer control with no innate half, so only the marked context states a cast.
  if (source !== 'markedAbilities') return false;
  // CoM 1 alone among the DOS builds holds the carrier; MoM's 0x10 is Black Channels.
  return isCoM1Version(version) && DOS_C05A_ANIMATE_CAST_KEYS.includes(key);
}
// C01.D: Righteousness, the two MoM builds' alone.
//
// The version narrowing is the slot-ownership kind, Stone Skin's and Animate Dead's rather than
// Endurance's: CoM 1 reuses the slot for a different enchantment. The mask and the alias are a
// fact about the enchantment slot, so they have one home — the
// `UNIT_ENCHANTMENT_FIELDS.righteousness` entry in `stats_identity.js`.
//
// The admission is the evidenced non-class form `holyWeapon`, the elemental pair and the C09/C05
// rows already use: controller-is-caster plus the three-carrier presence test over the permanent,
// item and battle masks. There is deliberately no kind/race predicate — that term belongs to
// SPELLDAT class 15, and no SPELLDAT class or SI is recorded for Righteousness on any DOS build,
// so claiming one would assert a class no source records.
const DOS_C01_CONCEALMENT_CAST_KEYS = Object.freeze(['righteousness']);
function dosC01KeyInScope(version, source, key) {
  if (isModernVersion(version)) return false;
  // An enchantment-drawer control with no innate half, so only the marked context states a cast.
  if (source !== 'markedAbilities') return false;
  return isMoMVersion(version)
    && DOS_C01_CONCEALMENT_CAST_KEYS.includes(key);
}
// C02.D: Shatter, Weakness and Black Sleep, every DOS build's. These migrated **battle curses**
// and the first DOS cast whose store is not the enchantment word: `BATTLE_UNIT.Combat_Effects`
// has one home, `DOS_COMBAT_EFFECT_FIELDS` in `stats_identity.js`, and this helper repeats none of
// it.
//
// There is no version narrowing, unlike C01.D's and C04.D's neighbours above: all three builds
// allocate the same `Combat_Effects` bit for the same spell, so no build reuses the slot.
//
// The admissions are neither the non-class form those rows take nor C08.D's class-15 form.
// Shatter is class 16 / target type 11 and adds the normal-race term held in
// `dosShatterTargetClassAdmitted`. Weakness and Black Sleep are class 13 / target type 10;
// F322/F323 bind their repeat and Death-Immunity terms. The enemy-controller term is satisfied by
// construction for all three because the calculator is deriving the curse target's card.
const DOS_C02_BATTLE_CURSE_CAST_KEYS = Object.freeze(['shatter', 'weakness', 'blackSleep']);
function dosC02KeyInScope(version, source, key) {
  if (isModernVersion(version)) return false;
  // An enchantment-drawer control with no innate half, so only the marked context states a cast.
  if (source !== 'markedAbilities') return false;
  return DOS_C02_BATTLE_CURSE_CAST_KEYS.includes(key);
}
// C03.D: Warp Creature, every DOS build's. The store is the same `BATTLE_UNIT.Combat_Effects`
// C02.D's Shatter uses and `DOS_COMBAT_EFFECT_FIELDS` (`stats_identity.js`) remains its one home.
//
// There is no version narrowing here either: F250.3 reconstructs the same writer at `0xAE020` in
// all three builds, reached by the same class-5 routing from the same SPELLDAT record 89, and the
// three masks it ORs are the same three every build's recompute consumes.
//
// Three keys, one spell. The engine's writer chooses **one** of the three masks per cast - 1.31 by
// a retrying 1/2/3 map, CP 1.60 and CoM 1 by a bounded cascade whose every path ends in one
// OR-store - so a card marking two of them states two casts, not one cast with two outcomes.
// `dosWarpCastBody` (`stats_identity.js`) is the one home for that reading; nothing about it is a
// term of admission, because the choice happens after the id-89 caller's resistance gate at
// `0x82D91` has already admitted the cast.
//
// The admission is therefore the immunity refusal alone: no target-class predicate of the kind
// Shatter's class 16 carries appears in the reconstructed class-5 extent, so there is no
// counterpart to `dosShatterTargetClassAdmitted` here and none is invented. Nor is one claimed
// absent - F250.3 puts the class-5 prefix's opaque `0418:0043` and the excluded sibling bodies
// outside its unit, so full admission is open rather than settled.
const DOS_C03_WARP_CAST_KEYS = Object.freeze(['warpAttack', 'warpDefense', 'warpResist']);
// C03.D.b: Vertigo shares the DOS Combat_Effects destination with Warp Creature, but its
// SPELLDAT class is 13 rather than 5, so its admission remains a separate handler below.
const DOS_C03_VERTIGO_CAST_KEYS = Object.freeze(['vertigo']);
const DOS_C03_MIND_STORM_CAST_KEYS = Object.freeze(['mindStorm']);
function dosC03MindStormKeyInScope(version, source, key) {
  return !isModernVersion(version) && source === 'markedAbilities'
    && DOS_C03_MIND_STORM_CAST_KEYS.includes(key);
}
function dosC03VertigoKeyInScope(version, source, key) {
  return !isModernVersion(version) && source === 'markedAbilities'
    && DOS_C03_VERTIGO_CAST_KEYS.includes(key);
}
function dosC03KeyInScope(version, source, key) {
  if (isModernVersion(version)) return false;
  // Enchantment-drawer controls with no innate half, so only the marked context states a cast.
  if (source !== 'markedAbilities') return false;
  return DOS_C03_WARP_CAST_KEYS.includes(key);
}
// C10.a.D: Haste, every DOS build's. The store is the same `BATTLE_UNIT.Combat_Effects` C02.D and
// C03.D use, and `DOS_COMBAT_EFFECT_FIELDS` (`stats_identity.js`) remains its one home; it is the
// first **beneficial** effect to take that word, which is the engine's arrangement and not a
// reclassification here.
//
// There is no version narrowing. `unitcalc.c`:107-118 is one bit list for all three DOS builds and
// no build reuses `0x0800`; three of the four consumers are present in every build, and the fourth
// — the defender's counter repeat — is the MoM-only arm CLAUDE.md already records as a deliberate
// version difference, not a slot difference.
//
// **The admission is the weakest of any DOS row so far, and that is stated rather than papered
// over.** C02.D had a located class-16 target predicate and C03.D had a located class-5 writer;
// Haste has neither. The census keeps the cell at `G-C` — no validator, no cast-time grant write
// and no caller-to-recalc boundary located — so what stands below is the *evidenced non-class DOS
// form* C01.D introduced for Righteousness and C04.D reused: controller-is-caster plus a
// carrier-occupancy test. It is inherited convention, not Haste evidence, and the handler says so
// again at the point of use.
//
// One term that would otherwise be invented is deliberately absent: there is **no immunity
// refusal**. `curseRefusedByImmunity` gates curses; no reconstructed source says a DOS Magic
// Immunity refuses a friendly Haste, and the two DOS buff handlers already built carry no such
// term either. Absence here is the flat placement's own gate preserved, not a claim.
const DOS_C10A_HASTE_CAST_KEYS = Object.freeze(['haste']);
function dosC10aKeyInScope(version, source, key) {
  if (isModernVersion(version)) return false;
  // An enchantment-drawer control with no innate half, so only the marked context states a cast.
  // `training:temporalDrive` writes the same key, but it is Warlord's and so never reaches here.
  if (source !== 'markedAbilities') return false;
  return DOS_C10A_HASTE_CAST_KEYS.includes(key);
}
// C10.b.D is intentionally narrower than Haste's DOS scope. CoM 1 record 47 is Focus Magic and
// F326 binds its player selector and class-1 resolver; the two MoM builds reuse enchantment bit
// 0x0800 for Stone Skin and therefore cannot enter this handler.
function dosC10bKeyInScope(version, source, key) {
  return isCoM1Version(version) && source === 'markedAbilities' && key === 'focusMagic';
}
// C10.c.D has the same CoM 1-only family boundary, but a different literal slot. F327 binds
// SPELLDAT record 54 to the class-1 selector, UE_SPELL_LOCK 0x4000 and the battle enchantment
// writer. The MoM builds do not offer Spell Lock and must not enter this handler.
function dosC10cKeyInScope(version, source, key) {
  return isCoM1Version(version) && source === 'markedAbilities' && key === 'spellLock';
}
// C10.d.D is the fourth CoM 1-only class-1 route. F328 binds SPELLDAT record 94 to Mystic Surge,
// its three-carrier 0x00200000 duplicate test, opaque random-grant helper and fixed battle writer.
function dosC10dKeyInScope(version, source, key) {
  return isCoM1Version(version) && source === 'markedAbilities' && key === 'mysticSurge';
}
// C06.D. CoM 1's SPELLDAT record 179 is the literal Blood Lust spell. F329 binds its
// class-1 player admission, three-carrier 0x0004 collision, battle-layer write and the
// constructor-before-battlefield continuation. MoM reuses the same bit for Berserk.
function dosC06KeyInScope(version, source, key) {
  return isCoM1Version(version) && source === 'markedAbilities' && key === 'bloodLust';
}
// C10.a.M: the modern half of the same cell, and it is the **better evidenced of the two**, which
// is the row's finding. Its DOS sibling has no located record at all and inherits its admission as
// convention; here `spells.ini` [77] Haste is present in both shipped files and supplies the four
// fields an admission reads:
//
// | Build | Record | SpellTypeGroup | CastingLocation | EnchantmentID |
// |---|---|---|---|---|
// | CoM2 1.05.11 | [77] | 1 | 255 (combat only) | 15 |
// | Warlord 1.5.12.9 | [77] | 1 | 6 (overland and combat) | 15 |
//
// So the record is **per build** and takes `C02_MODERN_SPELLS`' one-row-per-build shape rather
// than `C01_MODERN_SPELLS`' shared object - not because the spell moved, as Shatter's did, but
// because the two files tune its casting location differently. Both values admit the combat arm
// (the `spells.ini` legend's own block: 255 is "Combat only", 6 is "Overland and combat"), so
// neither build takes `modernOverlandCastKey`'s route and one handler serves both.
//
// The group is 1 in both: the ordinary friendly unit buff with no target predicate, Iron Skin's
// and Resist Magic's admission shape rather than Flame Blade's group-15 one. So there is
// deliberately **no permanent-Fantastic refusal** here - that term belongs to group 15
// (`@Spelltargeting@ValidUnitSpellTarget` $0053DC9A, `F264.1.evidence.md`) - and no immunity term
// either, for the reason `modernHasteCastBody` gives: `curseRefusedByImmunity` gates curses and
// this is a buff.
//
// **What is still not located is the cast's own store**, exactly as on the DOS side: no
// reconstructed source shows the Haste cast writing `BaseUnits[].CombatEnchantmentFlags`. The
// located modern writers of `EncHaste` are a hero item's power
// (`Units.RecalculateUnits.pas`:1127, `ItemEnchantmentFlags`, equipment and out of scope),
// Warlord's Anti-Gravity Drive training line (`CreateUnit.CAS!HASEVILPRESENCE!+75 "SETENCHANTMENTFLAG(U,EncHaste,ABase,1);"`, the permanent layer, which is
// `training:temporalDrive`), and two script casts that are not this one - Power of Sorcery
// (`COSpell.CAS!POWEROFNATURE!+4 "SETCOMBATENCHANTMENTFLAG(TU,EncHaste,1,1);"`) and Mystic Surge (`SpellMysticSurge.CAS`, both builds), which C10.d owns.
// Those last two do corroborate the *layer*: each writes `SETCOMBATENCHANTMENTFLAG(TU,EncHaste,
// ...)`, the combat layer this handler's write routine targets. Corroboration, not the source.
const MODERN_C10A_HASTE_CAST_KEYS = Object.freeze(['haste']);
// Each build's own [77] row, re-asserted by the handler before it admits. Tautological today for
// the reason C01.M/C02.M/C09.b/c.M each record at their own table: the runtime spells object is
// built by spreading this same frozen constant, so the comparison cannot fail until that table
// comes from a parsed `spells.ini`. Kept for consistency with those call sites, not load-bearing.
const C10A_MODERN_SPELLS = Object.freeze({
  'com2_1.05.11': Object.freeze({
    haste: Object.freeze({ slot: 77, group: 1, enchantment: 15, location: 255 }),
  }),
  'com2_warlord_1.5.12.9': Object.freeze({
    haste: Object.freeze({ slot: 77, group: 1, enchantment: 15, location: 6 }),
  }),
});
// C10.b.M: [47] is the same group-1/index-49 spell in both builds, but its
// location changes from overland-only (base CoM2) to combat-capable (Warlord).
const C10B_MODERN_SPELLS = Object.freeze({
  'com2_1.05.11': Object.freeze({ focusMagic: Object.freeze({ slot: 47, group: 1, enchantment: 49, location: 1 }) }),
  'com2_warlord_1.5.12.9': Object.freeze({ focusMagic: Object.freeze({ slot: 47, group: 1, enchantment: 49, location: 0 }) }),
});
const C10C_MODERN_SPELLS = Object.freeze({
  'com2_1.05.11': Object.freeze({ spellLock: Object.freeze({ slot: 54, group: 1, enchantment: 26, location: 1 }) }),
  'com2_warlord_1.5.12.9': Object.freeze({ spellLock: Object.freeze({ slot: 54, group: 1, enchantment: 26, location: 1 }) }),
});
function modernC10cKeyInScope(version, source, key) {
  return source === 'markedAbilities' && !!C10C_MODERN_SPELLS[version]?.[key];
}
// C10.d.M: Mystic Surge. `spells.ini` [94] is `SpellTypeGroup=1`, `CastingLocation=255` (combat
// only) and `EnchantmentID=32` in both builds, so one row serves both. The compiled combat store
// is the generic group-1 one (`F250.2.combat.reconstruction.md`, store $5C9FD3), followed for
// `sp = 94` alone by `RunScript` on the Mystic Surge script ($5C9FDB..$5CA001) and then the shared
// dispatch to the common combat tail. `ValidUnitSpellTarget` compares `sp` against no 94 anywhere
// (F347 packet, extent A), so the group-1 terms are the whole admission.
const C10D_MODERN_SPELLS = Object.freeze({
  mysticSurge: Object.freeze({ slot: 94, group: 1, enchantment: 32, location: 255 }),
});
function modernC10dKeyInScope(version, source, key) {
  return isModernVersion(version) && source === 'markedAbilities' && !!C10D_MODERN_SPELLS[key];
}
function modernC10dEvidence(version) {
  const source = isWarlordVersion(version) ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  return [`Reference docs/Script source/${source}/spells.ini`,
    `Reference docs/Script source/${source}/SpellMysticSurge.CAS`,
    'Reference docs/Caster binary/F250.2.combat.reconstruction.md',
    'Reference docs/Caster binary/F250.2.truesight-continuation.evidence.md',
    'Reference docs/Caster binary/Units.RecalculateUnits.pas',
    'Reference docs/E02.b.mystic-surge-starting-input.md'].join('; ');
}
// C10.d.M. Warlord's script tail completes the three Chaos Channels flags when the owner has Doom
// Mastery and the target already carries a generic `EncCC*` flag
// (`SpellMysticSurge.CAS~",GEDoomMastery)>0)"`). No input states the owner's Doom Mastery, and the
// generic layer that tail reads is the one C04.M left unmodelled (Warlord's OLSpell Chaos Channels
// arm, `.reviews/C04.M/REPORT.C04.M.md` item 6). A card marking an outcome beside Mystic Surge is
// the one place both reach the tail, so it stays on the flat path.
function modernC10dRefusals(input) {
  if (!isWarlordVersion(input.version)) return [];
  if (!contextValueIsActive(input.markedAbilities?.mysticSurge)) return [];
  return C04M_CC_KEYS.some(key => contextValueIsActive(input.markedAbilities?.[key]))
    ? ['C10.d.M: SpellMysticSurge.CAS Doom Mastery tail reads GEDoomMastery (no input) and the '
      + 'generic EncCC* layer (C04.M OLSpell arm unmodelled) beside a Chaos Channels outcome']
    : [];
}
function modernC10bKeyInScope(version, source, key) {
  return source === 'markedAbilities' && !!C10B_MODERN_SPELLS[version]?.[key];
}
function modernC10bEvidence(version) {
  const source = isWarlordVersion(version) ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  return `Reference docs/Script source/${source}/spells.ini; `
    + 'Reference docs/Caster binary/F250.2.overland-store.evidence.md; '
    + 'Reference docs/Caster binary/F250.2.combat.evidence.md; '
    + 'Reference docs/Caster binary/Units.RecalculateUnits.pas';
}
function modernC10aKeyInScope(version, source, key) {
  if (!isModernVersion(version) || source !== 'markedAbilities') return false;
  if (!MODERN_C10A_HASTE_CAST_KEYS.includes(key)) return false;
  // The record is what says this build casts this key, rather than a second list beside it.
  return !!C10A_MODERN_SPELLS[version]?.[key];
}
// The spell record is the whole source for the modern admission; the repeat the flag then buys is
// cited at its consumer, the combat resolver's Haste gates.
function modernC10aEvidence(version) {
  const source = isWarlordVersion(version) ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  return `Reference docs/Script source/${source}/spells.ini; `
    + 'Reference docs/Caster binary/Combat.PerformAttacks.pas; '
    + 'Reference docs/Caster binary/F264.1.evidence.md';
}
// C04.D: Black Channels, the two MoM builds' alone.
//
// The version narrowing is the slot-ownership kind again, and it is the exact complement of
// C05.a.D's directly above: the 0x10 slot is Black Channels on MoM and Animated on CoM 1, so
// between them the two helpers cover all three DOS builds and neither can answer for the other.
// The alias and the evidence behind it have one home, the `UNIT_ENCHANTMENT_FIELDS.animated`
// entry in `stats_identity.js`.
//
// The admission is the evidenced non-class form the C09, C05 and C01 rows use: controller-is-
// caster plus the three-carrier presence test. The cast's *writes* are located here, unlike
// those rows (`blackChannelsCastSteps`), but its admission is not — the eligibility and target
// tests sit outside the traced overland unit — so no kind/race predicate is claimed.
const DOS_C04_CHANNELS_CAST_KEYS = Object.freeze(['blackChannels']);
function dosC04KeyInScope(version, source, key) {
  if (isModernVersion(version)) return false;
  // An enchantment-drawer control with no innate half, so only the marked context states a cast.
  if (source !== 'markedAbilities') return false;
  return isMoMVersion(version)
    && DOS_C04_CHANNELS_CAST_KEYS.includes(key);
}
// C01.M: the modern half of the same family, Resist Magic (C01.M) and Invisibility (C01.M.b).
// Magic Immunity, the third cell, has its own per-build table below (C01.M.c).
//
// **There is no version narrowing and that is the finding, not an omission.** Both modern builds
// ship the same `spells.ini` row - `[41] Resist Magic`, `SpellTypeGroup=1`, `CastingLocation=2`,
// `EnchantmentID=23` - the four fields the admission reads, identical in both files (the records
// differ elsewhere: `ResearchCost` is 320 base against Warlord's 280) - and both allocate `EncResistMagic`
// = 23. Nothing here is per-build, unlike C09.c.M's Land Linking, whose `CastingLocation` differs
// between them.
//
// The admission is the [41] row's own group 1: the friendly unit buff with no target predicate,
// so the only tests are ownership and cast-source occupancy. There is deliberately no
// permanent-Fantastic refusal - that term belongs to group 15
// (`@Spelltargeting@ValidUnitSpellTarget` $0053DC9A, `Reference docs/Caster binary/F254.1
// Discipline eligibility.md`) and this row is group 1, exactly as Iron Skin [24] is.
// C01.M.b adds Invisibility, the same shape on a different row: both builds ship `[62]
// Invisibility` with `SpellTypeGroup=1`, `CastingLocation=0` and `EnchantmentID=28`, identical in
// the four fields the admission reads, so it is one shared record as well. Location 0 admits the
// combat arm, which is the one modelled, exactly as Lionheart's does. The key is dual-source: this
// scope is the marked half alone, and the innate half is the template's `invisible` field.
const MODERN_C01_CONCEALMENT_CAST_KEYS = Object.freeze(['resistMagic', 'invisibility']);
// The [41] row, re-asserted by the handler before it admits, so a re-tuned record halts rather
// than silently taking a gate it no longer matches. One object rather than one per build, as
// `C09B_MODERN_SPELLS` is and `C09C_MODERN_SPELLS` deliberately is not: the two files agree field
// for field here.
const C01_MODERN_SPELLS = Object.freeze({
  resistMagic: Object.freeze({ slot: 41, group: 1, enchantment: 23, location: 2 }),
  invisibility: Object.freeze({ slot: 62, group: 1, enchantment: 28, location: 0 }),
});
function modernC01KeyInScope(version, source, key) {
  if (!isModernVersion(version) || source !== 'markedAbilities') return false;
  return MODERN_C01_CONCEALMENT_CAST_KEYS.includes(key);
}
// The spell record is the whole source for the modern admission; what the flag then buys is
// cited at its own consumer step, and the magnitude at the build's own `MODDING.INI`. Resist
// Magic's consumer is the +5 in `Combat.ResolutionHelpers.pas`; Invisibility's is the region-c
// derivation of `U.invisible` in `Units.RecalculateUnits.pas`, read by `Combat.ApplyAttack.pas`.
function modernC01Evidence(version, key) {
  const source = isWarlordVersion(version) ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  const consumer = {
    resistMagic: ['Reference docs/Caster binary/Combat.ResolutionHelpers.pas'],
    invisibility: ['Reference docs/Caster binary/Units.RecalculateUnits.pas',
      'Reference docs/Caster binary/Combat.ApplyAttack.pas'],
  }[key];
  if (!consumer) {
    throw new Error(`modernC01Evidence: '${key}' is not one of `
      + `${MODERN_C01_CONCEALMENT_CAST_KEYS.join(', ')} (Calculator/cast_execution.js)`);
  }
  return [`Reference docs/Script source/${source}/spells.ini`,
    `Reference docs/Script source/${source}/MODDING.INI`, ...consumer,
    'Reference docs/Caster binary/F264.1.evidence.md'].join('; ');
}
// C01.M.c: Magic Immunity, the C01 family's third modern cell. Its record differs between the
// builds in the one field the arm reads - `spells.ini` [69] is `SpellTypeGroup=1`,
// `EnchantmentID=30` in both, but `CastingLocation=2` in base CoM2 and 6 in Warlord - so the table
// is one row per build, `C10A_MODERN_SPELLS`' shape rather than `C01_MODERN_SPELLS`'. Both
// locations admit the combat arm (2 is the legend's "same as 0", 6 is "Overland and combat"),
// which is the one modelled. Its writer is not a `buffs` step but `immunities:magicImmunity:marked`,
// the immunity rank the phase table gives a cast-origin immunity, so it has its own handler block.
// Tautological re-assertion, for the reason `C10A_MODERN_SPELLS` gives.
const MODERN_C01C_MAGIC_IMMUNITY_CAST_KEYS = Object.freeze(['magicImmunity']);
const C01C_MODERN_SPELLS = Object.freeze({
  'com2_1.05.11': Object.freeze({
    magicImmunity: Object.freeze({ slot: 69, group: 1, enchantment: 30, location: 2 }),
  }),
  'com2_warlord_1.5.12.9': Object.freeze({
    magicImmunity: Object.freeze({ slot: 69, group: 1, enchantment: 30, location: 6 }),
  }),
});
function modernC01cKeyInScope(version, source, key) {
  if (!isModernVersion(version) || source !== 'markedAbilities') return false;
  if (!MODERN_C01C_MAGIC_IMMUNITY_CAST_KEYS.includes(key)) return false;
  return !!C01C_MODERN_SPELLS[version]?.[key];
}
// The spell record, the region-c consumer that turns the flag into the field, and the group-1
// gate's reads. `ValidUnitSpellTarget`'s own arm for slot 69 is not among them: it is unreconstructed
// (`qualifyUnitCastInputs`, the `markedAbilities:magicImmunity` cell).
function modernC01cEvidence(version) {
  const source = isWarlordVersion(version) ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  return [`Reference docs/Script source/${source}/spells.ini`,
    'Reference docs/Caster binary/Units.RecalculateUnits.pas',
    'Reference docs/Caster binary/F264.1.evidence.md'].join('; ');
}
// C01.M.c. `CombatSpellEffect`'s two immunity guards, asked of the **calculated** record - the
// read modern curse admission makes and the one `curseRefusedByImmunity`, the flat-path gate,
// does not model. Quoting the reconstruction (`F250.2.combat.reconstruction.md`:288-312): the
// guards sit inside `if (SF32(sp, $2C) in [4,12,13,14,16]) or else (sp in [5,68,89])`, and
// within it the Illusion guard is `(SF32(sp, $2C) <> 4) and then (SF8(sp, $50) <> 0) and then
// (M8[UnitAddress(TargetIndex, $642695C)] <> 0)` (`RejectAt($5C9C43)`, calculated `+$C4`
// `illusionimmunity`), and the Magic Immunity guard is `(SF32(sp, $2C) <> 14) and then
// (SF8(sp, $5B) = 0) and then (M8[UnitAddress(TargetIndex, $642695E)] <> 0)` (`RejectAt($5C9D2D)`,
// calculated `+$C6` `magicimmunity`). Each reject jumps to the cleanup, so the first that fires is
// the answer; the Stoning guard ($5C9BBB) precedes the Illusion one and the Death guard ($5C9CA5)
// sits between the two, and neither of those, nor the four after Magic Immunity, is modelled here.
//
// `spell` is the build's own `spells.ini` row: `slot`, `group` (`SpellTypeGroup`, `+$2C`),
// `illusion` (`Illusion=True`, `+$50`) and `nonmagic` (`NonMagic=True`, `+$5B`). Both flags must be
// stated booleans; a record that omits one halts rather than taking a default.
//
// What this does **not** answer, and a consumer must keep out of its qualified domain: a group-14
// spell on a Magic-Immune target, and any target `ValidUnitSpellTarget`'s tail would refuse. F347
// (`Reference docs/Caster binary/F347.evidence.md`) shows the tail refuses calculated Magic and
// Illusion Immunity for groups {4,13,14,16} and slots {5,68,89}, but runs only under
// `Immunitycheck(w)`, and which side of that the calculator models is a pending user decision.
function modernCombatSpellEffectImmunityRefusal(current, spell) {
  for (const field of ['illusion', 'nonmagic']) {
    if (typeof spell?.[field] !== 'boolean') {
      throw new Error(`modernCombatSpellEffectImmunityRefusal: spell ${spell?.slot} states `
        + `${field} = ${spell?.[field]}; expected a boolean read off its spells.ini row`);
    }
  }
  const guarded = [4, 12, 13, 14, 16].includes(spell.group) || [5, 68, 89].includes(spell.slot);
  if (!guarded) return { refused: false, reason: 'outside the $5C9B3B group/slot gate' };
  if (spell.group !== 4 && spell.illusion && current.illusionImmunity) {
    return { refused: true, reason: 'calculated Illusion Immunity ($5C9C43)' };
  }
  if (spell.group !== 14 && !spell.nonmagic && current.magicImmunity) {
    return { refused: true, reason: 'calculated Magic Immunity ($5C9D2D)' };
  }
  return { refused: false, reason: 'no calculated Illusion or Magic Immunity guard fires' };
}
// C02.M/C02.M.b/C02.M.c: modern Shatter, Weakness and Black Sleep use native
// combat-layer curse records.
//
// **The record is per build, and that is the finding rather than a scope convenience.** The two
// files do not ship the same Shatter: base CoM2 keeps it at `[88]` with `SpellTypeGroup=16`, while
// Warlord moves the spell to `[272]` with `SpellTypeGroup=13` and gives `[88]` to Rust instead.
// F264.1 states that difference outright - "Warlord moves Shatter to id 272";
// the same passage says its group is 13, so it never reaches the group-16 arm. Base-CoM2 Shatter does
// (`Reference docs/Caster binary/F264.1.evidence.md`, *The group-16 spell set*) - and it also
// records that the F264 item body's wider claim was wrong for Warlord Shatter. So this is
// `C09C_MODERN_SPELLS`' shape, one record per build, and deliberately not `C01_MODERN_SPELLS`'
// single shared object: writing one row for both builds here would silently give Warlord base
// CoM2's slot and group.
//
// What the group decides is the **normal-unit** term, and F308.4 put that term in the admission
// below, where the engine makes it. It reads the calculated `Units[u].Fantastic` (F264.1's
// group-16 row), and on this path that record exists: `initialize` runs a complete
// `runModernRecalculation` before any request is attempted. The rest of the ladder is what the
// admission carries beside it: the enemy half, satisfied by construction for a curse, and the
// cast-source occupancy test, whose two permanent reads are
// `OverlandEnchantmentFlags[enchantflag]` and `CombatEnchantmentFlags[enchantflag]`
// (`$0053E050`, `$0053E090`, both permanent in F264.1's read table).
const MODERN_C02_BATTLE_CURSE_CAST_KEYS = Object.freeze(['weakness', 'blackSleep', 'shatter']);
// Each build's own row. The handler re-reads it from `template.spells` and compares it back to this
// object before admitting - which is `C01_MODERN_SPELLS`' and `C09B/C_MODERN_SPELLS`' shape, and is
// **tautological as long as the runtime table is built from this same constant**: the spells table
// at `prepare` spreads `C02_MODERN_SPELLS[version]`, so the comparison cannot fail. It is kept for
// consistency with those four call sites and because it becomes a real guard the moment the table
// is built from a parsed `spells.ini` instead. It is not load-bearing today and should not be
// counted as one.
const C02_MODERN_SPELLS = Object.freeze({
  'com2_1.05.11': Object.freeze({
    weakness: Object.freeze({ slot: 162, group: 13, enchantment: 13, location: 255,
      illusion: false, nonmagic: false }),
    blackSleep: Object.freeze({ slot: 165, group: 13, enchantment: 46, location: 255,
      illusion: false, nonmagic: false }),
    shatter: Object.freeze({ slot: 88, group: 16, enchantment: 11, location: 255,
      illusion: false, nonmagic: false }),
  }),
  'com2_warlord_1.5.12.9': Object.freeze({
    weakness: Object.freeze({ slot: 162, group: 14, enchantment: 13, location: 255,
      illusion: false, nonmagic: false }),
    blackSleep: Object.freeze({ slot: 165, group: 13, enchantment: 46, location: 255,
      illusion: false, nonmagic: false }),
    shatter: Object.freeze({ slot: 272, group: 13, enchantment: 11, location: 255,
      illusion: false, nonmagic: false }),
  }),
});
function modernC02KeyInScope(version, source, key) {
  if (!isModernVersion(version) || source !== 'markedAbilities') return false;
  if (!MODERN_C02_BATTLE_CURSE_CAST_KEYS.includes(key)) return false;
  // The record is what says this build casts this key, rather than a second list beside it.
  return !!C02_MODERN_SPELLS[version]?.[key];
}
// F348. The marked C02 keys whose admission on this input would turn on the pending
// `Immunitycheck` decision: a group-14, non-NonMagic row meeting a calculated-Magic-Immune target.
// `$5C9D2D` skips group 14, and only `ValidUnitSpellTarget`'s tail T9 refuses it, when the tail
// runs (`F347.evidence.md`). Today that row is Warlord's Weakness [162] alone, read off the record
// rather than a version test.
//
// The calculated byte's modelled sources are the innate control, the marked Magic Immunity cast
// (region c, and flat anyway until C01.M.c's [69] arm is reconstructed) and Sancta Basilica's
// Paladin grant (`training:sanctaBasilica:paladinsMagicImmunity`), taken here on its mark alone,
// without the unit-type and race terms the step applies, so the exclusion can only over-reach
// onto the flat path. A marked Hierophany clears the byte (`d:hierophany:immunities`) in the
// recalculation after its own request, which `CAST_REQUEST_CHAINS` places ahead of every C02
// curse on Warlord, so the admission then reads it clear and the cell is decided. The handler
// halts if a calculated-Magic-Immune group-14 target reaches it anyway.
function modernC02ImmunityCheckDependent(input) {
  const records = C02_MODERN_SPELLS[input.version];
  if (!records) return [];
  if (!modernCalculatedMagicImmunityMayStand(input)) return [];
  const marked = input.markedAbilities || {};
  return MODERN_C02_BATTLE_CURSE_CAST_KEYS.filter(key => records[key]
    && records[key].group === 14 && !records[key].nonmagic && contextValueIsActive(marked[key]));
}
// F348 / C03.M. Whether calculated Magic Immunity may stand when the modern curses are attempted:
// one of its modelled sources is stated and no Hierophany request clears it first. The sources and
// the over-reach are the ones `modernC02ImmunityCheckDependent`'s comment names; C03.M's Mind
// Storm asks the same question, so it has one home.
function modernCalculatedMagicImmunityMayStand(input) {
  const marked = input.markedAbilities || {};
  const innate = input.innateAbilities || {};
  const magicImmunitySource = nativeAbilityIsActive(innate.magicImmunity)
    || nativeAbilityIsActive(marked.magicImmunity)
    || contextValueIsActive(marked.sanctaBasilica) || contextValueIsActive(innate.sanctaBasilica);
  return magicImmunitySource && !contextValueIsActive(marked.hierophany);
}
// Whether this build's Shatter record reaches the group-16 normal-unit arm. Its callers are the
// C02.M admission below and `modernShatterCastBody` (`stats_identity.js`), the flat path's cast
// step: the term is read at the cast on both, and *whether the build asks the question at all* is
// a property of the spell record and belongs here, with the record.
//
// This is what the step's `isWarlord` disjunct used to spell, and the spelling mattered: a version
// boolean says "Warlord differs" without saying what makes it differ, and the two modern builds
// differ here only because Warlord's `spells.ini` regroups the spell. A mod that regrouped it back
// would leave a version test answering the old question.
//
// Group 16 is `SGUnitCurseNormalUnit`; group 15 is its buff mirror and reads the permanent record
// instead (`F264.1.evidence.md`). No other group carries the term, so anything but 16 is "no gate".
function modernShatterNormalUnitGated(version) {
  const record = C02_MODERN_SPELLS[version]?.shatter;
  if (!record) {
    throw new Error(`modernShatterNormalUnitGated: ${version} ships no Shatter record in `
      + 'C02_MODERN_SPELLS (Calculator/cast_execution.js); only the two modern builds do.');
  }
  return record.group === 16;
}
// The spell record supplies the admission; the stat cap the flag then buys is cited at its own
// consumer step, `c:shatter`.
function modernC02Evidence(version) {
  const source = isWarlordVersion(version) ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  return `Reference docs/Script source/${source}/spells.ini; `
    + 'Reference docs/Caster binary/Units.RecalculateUnits.pas; '
    + 'Reference docs/Caster binary/F264.1.evidence.md';
}
// C03.M: modern Vertigo [53], Mind Storm [67] and Warp Creature [89]. The three rows are identical
// field for field in the two builds (base `spells.ini`:1214-1229, :1419-1433, :1749-1762; Warlord
// :1516-1531, :1726-1740, :2062-2075), so one table serves both, as `C01_MODERN_SPELLS` does. No
// row carries a `NonMagic`, `Stoning`, `Death`, `Fire`, `Cold`, `Poison` or `Corporeal` key, so
// under F347's loader condition (an absent key reads as `'False'`) every `CombatSpellEffect`
// guard but Illusion and Magic Immunity is inert for them, and those two are
// `modernCombatSpellEffectImmunityRefusal`. Warp has no `EnchantmentID`; its three outcome keys
// share the one row, as C04.M's Chaos Channels outcomes share [93].
//
// Admission, re-derived per spell (F347 `ValidUnitSpellTarget`; `F250.2.combat.reconstruction.md`
// `CombatSpellEffect`):
// - no elided single-spell arm runs for 53, 67 or 89 (F347: every elided body sits behind a
//   `cmp [ebp-$C],imm; jne` whose immediate is outside {53, 67, 89, 162});
// - the occupancy arm A6 reads the permanent overland and combat flags at the row's
//   `EnchantmentID` (Vertigo, Mind Storm); Warp's helper index is -1 there, and its own arm A8
//   refuses when calculated `EnchantmentFlags[6]`, `[7]` and `[8]` all stand;
// - the tail, when `Immunitycheck` runs it, refuses on calculated Illusion (T8) and Magic (T9)
//   Immunity. For Vertigo (group 13) and Warp (slot 89) `CombatSpellEffect`'s guards refuse
//   exactly the same targets, so the pending decision moves nothing; Mind Storm is group 14, whose
//   Magic Immunity refusal only the tail makes (`modernC03ImmunityCheckDependent`);
// - the enemy arm A2 is satisfied by construction, as C02.M states for its curses, and the
//   resistance call (`$5CA0E5`, skipped for group 14) is assumed passed, the calculator's curse
//   convention.
const MODERN_C03_CURSE_CAST_KEYS = Object.freeze(['vertigo', 'mindStorm',
  'warpAttack', 'warpDefense', 'warpResist']);
const C03M_WARP_SPELL = Object.freeze({ slot: 89, group: 5, location: 255,
  illusion: false, nonmagic: false });
const C03M_MODERN_SPELLS = Object.freeze({
  vertigo: Object.freeze({ slot: 53, group: 13, enchantment: 25, location: 255,
    illusion: true, nonmagic: false }),
  mindStorm: Object.freeze({ slot: 67, group: 14, enchantment: 14, location: 255,
    illusion: true, nonmagic: false }),
  warpAttack: C03M_WARP_SPELL, warpDefense: C03M_WARP_SPELL, warpResist: C03M_WARP_SPELL,
});
function modernC03KeyInScope(version, source, key) {
  return isModernVersion(version) && source === 'markedAbilities'
    && MODERN_C03_CURSE_CAST_KEYS.includes(key);
}
// The marked C03 keys whose admission on this input turns on the pending `Immunitycheck` decision:
// Mind Storm, group 14, on a target whose calculated Magic Immunity may stand. An Illusion-Immune
// target is refused by `$5C9C43` either way, but whether calculated Illusion Immunity stands is not
// predicted here, so the exclusion can only over-reach onto the flat path.
function modernC03ImmunityCheckDependent(input) {
  if (!isModernVersion(input.version) || !modernCalculatedMagicImmunityMayStand(input)) return [];
  const marked = input.markedAbilities || {};
  return MODERN_C03_CURSE_CAST_KEYS.filter(key => C03M_MODERN_SPELLS[key].group === 14
    && !C03M_MODERN_SPELLS[key].nonmagic && contextValueIsActive(marked[key]));
}
function modernC03Evidence(version) {
  const source = isWarlordVersion(version) ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  return `Reference docs/Script source/${source}/spells.ini; `
    + 'Reference docs/Caster binary/F347.evidence.md; '
    + 'Reference docs/Caster binary/F250.2.combat.reconstruction.md; '
    + 'Reference docs/Caster binary/Units.RecalculateUnits.pas';
}
// Whether this build casts this key on the overland arm. C09.c.M is why this is a function of the
// version as well as the key: base CoM2's Land Linking is overland-only while Warlord's Nature
// Link, the same calc key, admits the combat arm.
//
// F332. The answer is the build's own record in `modernSpellTable` — `CastingLocation=1`, the
// value `installOverlandHandler` re-asserts — and no key list restates it. A key the build ships
// no record for is not an overland cast of that build.
function modernOverlandCastKey(version, key) {
  if (!isModernVersion(version)) return false;
  return modernSpellTable(version)[key]?.location === 1;
}
// CoM2's shipped [179] is the overland group-1 EncBloodLust spell. Warlord disables that row
// and casts [237] Frenzy instead; keep the records separate because their native flags differ.
const C06_BASE_BLOOD_LUST_SPELL = Object.freeze({
  slot: 179, group: 1, enchantment: 48, location: 1,
});
const C06_WARLORD_FRENZY_SPELL = Object.freeze({
  slot: 237, group: 1, enchantment: 71, location: 3,
});
function baseBloodLustCastInScope(version, source, key) {
  return version === 'com2_1.05.11' && source === 'markedAbilities' && key === 'bloodLust';
}
function warlordFrenzyCastInScope(version, source, key) {
  return isWarlordVersion(version) && source === 'markedAbilities' && key === 'bloodLust';
}
// C06.M.c. Warlord [256] Revenant: combat-only group 1 (`CastingLocation=255`) storing
// `EncRevenant = 79`. Base CoM2 ships no such spell, so the key is Warlord's alone.
const C06_WARLORD_REVENANT_SPELL = Object.freeze({
  slot: 256, group: 1, enchantment: 79, location: 255,
});
function warlordRevenantCastInScope(version, source, key) {
  return isWarlordVersion(version) && source === 'markedAbilities' && key === 'revenant';
}
// C06.M.d. Warlord [257] Vampirism: overland-only group 15 (`CastingLocation=1`) storing
// `EncVampirism = 80`. Base CoM2 ships no such spell, so the key is Warlord's alone.
const C06_WARLORD_VAMPIRISM_SPELL = Object.freeze({
  slot: 257, group: 15, enchantment: 80, location: 1,
});
function warlordVampirismCastInScope(version, source, key) {
  return isWarlordVersion(version) && source === 'markedAbilities' && key === 'vampirism';
}
// C12.M. The modern identity and conversion casts, one record per build. [229] is the same row
// in both builds' `spells.ini` apart from its name (Destiny in base CoM2, Apotheosis in
// Warlord): `SpellTypeGroup=15`, `CastingLocation=1`, `EnchantmentID=57`. Both builds run the
// one shared `Caster.exe`, so the slot-229 overland arm (`F276-source.evidence.md`) and the
// region-c EncDestiny block (`Units.RecalculateUnits.pas` $0059A35E) are the same code for both.
// Base CoM2's scripts name EncDestiny nowhere but `MASTER.CAS`, so its cast has no script arm.
// Warlord [338] Rebuild is `SpellTypeGroup=1`, `CastingLocation=1`, `EnchantmentID=70`, the
// same row shape as [344] Spirit Link; base CoM2 ships no such record.
const C12_MODERN_SPELLS = Object.freeze({
  'com2_1.05.11': Object.freeze({
    destiny: Object.freeze({ slot: 229, group: 15, enchantment: 57, location: 1 }),
  }),
  'com2_warlord_1.5.12.9': Object.freeze({
    destiny: Object.freeze({ slot: 229, group: 15, enchantment: 57, location: 1 }),
    rebuild: Object.freeze({ slot: 338, group: 1, enchantment: 70, location: 1 }),
  }),
});
function modernC12KeyInScope(version, source, key) {
  return source === 'markedAbilities' && !!C12_MODERN_SPELLS[version]?.[key];
}
// T01: Warlord's Lava Smelter mineral-pair grants and Hillfort. **None of the six is a cast**, so
// none makes a request, takes an admission or is cleared from the source-step environment: each
// mark is a city fact the positioned step reads.
//
// - The five Lava Smelter controls are the five `CreateUnit.CAS` writes of the
//   `ISBUILT(C,BLavaSmelter)` block, each with selector `ABase` (`MASTER.CAS` `ABase=1;`), made
//   once when the city builds the unit. `pilot.prepare` runs their `training:lavaSmelter:*` steps
//   into `BaseUnits[0]` before the first recalculation copies it, so every later pass inherits
//   them from the copy and none replays them.
// - Hillfort is `UnitCalc.CAS`'s tactical-siege block, `SETSTAT(U,AMissileImmunity,0,1)` with
//   selector 0: a calculated write the late hook repeats on every recalculation, at `d:hillfort`.
const WARLORD_T01_LAVA_KEYS = Object.freeze(['lavaSmelterWeaponImmunity',
  'lavaSmelterMissileImmunity', 'lavaSmelterResistElements', 'lavaSmelterElementalArmor',
  'lavaSmelterFieryBlade']);
const WARLORD_T01_KEYS = Object.freeze([...WARLORD_T01_LAVA_KEYS, 'hillfort']);
function warlordT01KeyInScope(version, source, key) {
  return isWarlordVersion(version) && source === 'markedAbilities' && WARLORD_T01_KEYS.includes(key);
}
function warlordT01Evidence(key) {
  return key === 'hillfort'
    ? 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS'
    : 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS';
}
// The three Lava Smelter training producers whose rows are single-producer rows of
// `ABILITY_KEY_ORIGINS`, keyed by the control that admits them. The two elemental producers share
// a row with other sources and keep their F272.3 coverage.
const WARLORD_T01_LAVA_PRODUCERS = Object.freeze({
  'step:training:lavaSmelter:weaponImmunity': 'lavaSmelterWeaponImmunity',
  'step:training:lavaSmelter:missileImmunity': 'lavaSmelterMissileImmunity',
  'step:training:lavaSmelter:flameBlade': 'lavaSmelterFieryBlade',
});
// T02: Warlord's Military Workshop, the six race-exclusive unique buildings and Pillar of Faith.
// Like T01, **none is a cast**: each mark states a fact about the city that built the unit, and the
// writes are the `CreateUnit.CAS` blocks that fact opens — Military Workshop's
// `ISBUILT(C,BMilitaryWorkshop)`, the unique-building chain's `ISBUILT(C,B…)` arms and the
// `CITYENCHANT(C,CEPillarOfFaith)` block — each made once, at creation, with selector 1/`ABase`
// (the base record). `pilot.prepare` runs their positioned `training:*` steps into `BaseUnits[0]`
// before the first recalculation copies it, so later passes inherit them and none replays them.
//
// What the calculator reads in place of the city is not the script's own test, and `unitCastDomain`
// qualifies only where the two agree or the user has ruled (`warlordT02Refusals`). The race each
// building is keyed on is the one `races.ini` leaves it allowed for (Engine verification
// evidence.md, D38). By the user's ruling (CLAUDE.md, *Damage calculator purpose and non-goals*)
// such a building cannot reach a unit of another race, a generic unit benefits from it, and a
// script `STypeID` test matches a custom card by type id; `stats.js` reads all three that way.
const WARLORD_T02_RACIAL_BUILDINGS = Object.freeze({
  poolOfRepentance: 'Rakhshasa', dragonMound: 'Draconian', ludusAgoge: 'Orc',
  altarOfTheMoon: 'Gnoll', sanctaBasilica: 'High Men', motherFungus: 'Goblin',
});
const WARLORD_T02_KEYS = Object.freeze(['militaryWorkshop',
  ...Object.keys(WARLORD_T02_RACIAL_BUILDINGS), 'pillarOfFaithRes', 'pillarOfFaithLucky']);
function warlordT02KeyInScope(version, source, key) {
  return isWarlordVersion(version) && source === 'markedAbilities' && WARLORD_T02_KEYS.includes(key);
}
// `pillarOfFaithRes` is a count and reaches the input as a number or its string; zero is no faith.
function warlordT02ValueStated(key, value) {
  return key === 'pillarOfFaithRes' ? contextValueStated(value) && Number(value) !== 0
    : contextValueIsActive(value);
}
// The ten single-family producer rows of `ABILITY_KEY_ORIGINS` these steps write, keyed by the
// control that opens their block. Every row that names one of them names only T02 producers.
const WARLORD_T02_PRODUCERS = Object.freeze({
  'step:training:militaryWorkshop': 'militaryWorkshop',
  'step:training:altarOfTheMoon': 'altarOfTheMoon',
  'step:training:motherFungus': 'motherFungus',
  'step:training:pillarOfFaith:lucky': 'pillarOfFaithLucky',
  'step:training:sanctaBasilica:monksSanctify': 'sanctaBasilica',
  'step:training:sanctaBasilica:monksExorcise': 'sanctaBasilica',
  'step:training:sanctaBasilica:inquisitorsSanctify': 'sanctaBasilica',
  'step:training:sanctaBasilica:inquisitorsExorcise': 'sanctaBasilica',
  'step:training:sanctaBasilica:crusadersLucky': 'sanctaBasilica',
  'step:training:sanctaBasilica:paladinsMagicImmunity': 'sanctaBasilica',
});
// The Pillar block's `FAITH` accumulator has eleven `FAITH=FAITH+1` terms, so no creation writes
// a larger `SPowerOfFaith`.
const WARLORD_T02_FAITH_TERMS = 11;
// The reasons a Warlord card stating a T02 key stays on the flat path. Each is a predicate the
// calculator reads in place of the script's own and that is not shown to agree with it here; an
// empty list is the qualified domain. Heroes are refused earlier ("hero constructor and
// equipment"), which leaves their building terms to B02.Mh.
function warlordT02Refusals(input, identity) {
  if (!isWarlordVersion(input.version)) return [];
  const marked = input.markedAbilities || {};
  const stated = WARLORD_T02_KEYS.filter(key => warlordT02ValueStated(key, marked[key]));
  if (!stated.length) return [];
  const reasons = [];
  // "Fantastic units cannot be built in a city" (CLAUDE.md, F341): no block of `CreateUnit.CAS`
  // reaches a permanently Fantastic unit, so none of these controls writes on one and the card
  // runs native. `stats.js` carries the term on every T02 gate (`racialBuildingReaches`,
  // `baseNormalTrainingUnit`, `pillarOfFaithCountAt`, and the Lucky step's own `when`), and the
  // refusals below that depend on a block being reached — the generic conversion, the chain's GOTO
  // and the Pillar's faith count — do not arise.
  const cityBuilt = !identity.fantastic;
  // `IF (GETSTAT(U,SRace,1)<>RCGeneric) … GOTO "NOTGENERIC"`: a generic unit takes the city's
  // race, and its conversion writes, before any building block reads it. The card has no city race,
  // and the conversion is not modelled. The user's ruling admits a generic unit to the racial
  // buildings; it does not reach Military Workshop, whose block reads the converted ranged type
  // (the Dark Elf arm's `SETSTAT(U,SRangedType,1,30)`), or the Pillar of Faith.
  const generic = identity.race === 'Special';
  if (generic && cityBuilt) {
    const unruled = stated.filter(key => !(key in WARLORD_T02_RACIAL_BUILDINGS));
    if (unruled.length) {
      reasons.push(`T02: generic unit converted to the training city race first (${unruled.join(', ')})`);
    }
  }
  const reaching = Object.entries(WARLORD_T02_RACIAL_BUILDINGS)
    .filter(([key, race]) => cityBuilt && stated.includes(key) && (generic || identity.race === race))
    .map(([key]) => key);
  // A building on another race's unit writes nothing, by the ruling, and needs no refusal. Every
  // arm of the unique-building chain ends `GOTO "ENDOFUNIQUEBUILDING"`, so only the first open
  // arm writes; the calculator applies every reaching building, and a generic card is the one
  // that can reach two.
  if (reaching.length > 1) {
    reasons.push(`T02: ${reaching.join(' and ')} together (the chain's GOTO applies only the first)`);
  }
  // The same GOTO skips the Lava Smelter block below the chain; the calculator's Lava steps have
  // no such exclusion.
  for (const key of reaching) {
    if (WARLORD_T01_LAVA_KEYS.some(lava => contextValueIsActive(marked[lava]))) {
      reasons.push(`T02: ${key} with a Lava Smelter grant (the chain's GOTO skips the Lava block)`);
    }
  }
  if (stated.includes('pillarOfFaithRes')) {
    const faith = Number(marked.pillarOfFaithRes);
    if (!Number.isInteger(faith) || faith < 0 || faith > WARLORD_T02_FAITH_TERMS) {
      reasons.push(`T02: pillarOfFaithRes ${marked.pillarOfFaithRes} outside the Pillar block's 0..${WARLORD_T02_FAITH_TERMS} FAITH`);
    }
  }
  // The Pillar block counts `ISBUILT(C,BAltarOfTheMoon)` and `ISBUILT(C,BBasilica)` into `FAITH`,
  // so a Pillar city holding either building has at least one faith.
  const pillar = stated.includes('pillarOfFaithRes') || stated.includes('pillarOfFaithLucky');
  if (cityBuilt && pillar && ['altarOfTheMoon', 'sanctaBasilica'].some(key => stated.includes(key))
      && !(Number(marked.pillarOfFaithRes) >= 1)) {
    reasons.push('T02: Pillar of Faith with Altar of the Moon or Sancta Basilica but no faith counted');
  }
  return reasons;
}
// T03: Warlord's terrain and resource modifiers. **None of the eight is a cast**; each mark states
// a fact about the unit's city or battle, and the writes are script blocks that fact opens.
//
// - Natural Selection's five resource controls and Malnourished are `CreateUnit.CAS` creation
//   writes with selector `ABase`: the `HASGLOBAL(W,GENaturalSelection)` block's `OREINRANGE`
//   arms and the famine block `IF (BASETURN()>0) %AND ( GETCITYDATA(C,CDFOOD) < 2*(POPUNITS(C)) )`.
//   `pilot.prepare` runs their positioned `training:*` steps into `BaseUnits[0]` once, and later
//   passes inherit them from the copy without replaying them.
// - Uphill Battle is `UnitCalcPre.CAS`'s `SCORINGOPTION(SUphillBattle)` block and Favored Terrain
//   `UnitCalc.CAS`'s Terrain bonus block, both selector 0: calculated writes each recalculation
//   repeats, at `b:uphillBattle` and `d:favoredTerrain`.
const WARLORD_T03_NATURAL_SELECTION_KEYS = Object.freeze(['powerMinerals', 'nightshade',
  'wildGame', 'coal', 'iron']);
const WARLORD_T03_COUNT_KEYS = Object.freeze(['powerMinerals', 'nightshade']);
const WARLORD_T03_EVIDENCE = Object.freeze({
  ...Object.fromEntries(WARLORD_T03_NATURAL_SELECTION_KEYS.map(key =>
    [key, 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS'])),
  malnourished: 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS',
  uphillBattle: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS',
  favoredTerrain: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS',
});
const WARLORD_T03_KEYS = Object.freeze(Object.keys(WARLORD_T03_EVIDENCE));
function warlordT03KeyInScope(version, source, key) {
  return isWarlordVersion(version) && source === 'markedAbilities' && WARLORD_T03_KEYS.includes(key);
}
// The two resource counts reach the input as a number or its string; zero is no resource.
function warlordT03ValueStated(key, value) {
  return WARLORD_T03_COUNT_KEYS.includes(key) ? contextValueStated(value) && Number(value) !== 0
    : contextValueIsActive(value);
}
// The reasons a Warlord card stating a T03 key stays on the flat path, each a predicate the
// calculator reads in place of the script's own and that is not shown to agree with it. Heroes are
// refused earlier ("hero constructor and equipment"). Uphill Battle carries no calculator gate the
// script lacks, and Malnourished's one (its Fantastic term) is the user's ruling, so none of these
// applies to them. Favored Terrain's gate is the script's own terrain-ability test (F343).
function warlordT03Refusals(input, identity) {
  if (!isWarlordVersion(input.version)) return [];
  const marked = input.markedAbilities || {};
  const stated = WARLORD_T03_NATURAL_SELECTION_KEYS.filter(key =>
    warlordT03ValueStated(key, marked[key]));
  const reasons = [];
  // F343. Favored Terrain fires only on a unit whose calculated record carries AForester,
  // AMountaineer or AWaterwalking (`UnitCalc.CAS!NOTANGLINGROOT!`). A non-Fantastic generic unit
  // takes the training city's race first, and four arms of that conversion write Forester or
  // Mountaineer (`CreateUnit.CAS`, `NOTGENERIC`: Barbarian, Dwarf, High Elf, Rakhshasa, Hawkmen).
  // The card states no city race, so on a generic card stating none of the three flags the
  // premise is not determined. Settlers (`STypeID=44`) skip the conversion but take
  // `settler.CAS`'s race writes, whose entrance is not established; the roster omits them.
  const terrainFlagStated = ['forester', 'mountaineer', 'waterWalking']
    .some(key => nativeAbilityIsActive(input.innateAbilities?.[key]));
  if (contextValueIsActive(marked.favoredTerrain) && identity.race === 'Special'
      && !identity.fantastic && !terrainFlagStated) {
    reasons.push('T03: Favored Terrain on a generic unit whose training city race may grant Forester or Mountaineer');
  }
  if (!stated.length) return reasons;
  // A permanently Fantastic unit is never built in a city (CLAUDE.md, F341), so the
  // `GENaturalSelection` block and the famine block never reach it: `naturalSelectionEligibleAt`
  // (`stats.js`) and `training:malnourished`'s own `when` write nothing on one, and the card runs
  // native. Nor is a Fantastic generic unit converted to a city race first.
  // `RNG=GETSTAT(U,SRanged,ABase)` is read after the generic-unit conversion, whose Dark Elf arm
  // rewrites `SRanged`; the card states no city race, so the Wild game test is not determined.
  if (stated.includes('wildGame') && identity.race === 'Special' && !identity.fantastic) {
    reasons.push('T03: Wild game RNG>0 read after the generic unit takes the training city race');
  }
  // `OREINRANGE` is a count of tiles. The calculator truncates or floors any other value.
  for (const key of WARLORD_T03_COUNT_KEYS) {
    if (!stated.includes(key)) continue;
    const count = Number(marked[key]);
    if (!Number.isInteger(count) || count < 0) {
      reasons.push(`T03: ${key} ${marked[key]} is not a non-negative integer count`);
    }
  }
  return reasons;
}
// T04: Warlord's Artificer retort, the Outlander owner and five Outlander research states.
// **None of the seven is a cast**; each mark states a fact about the owning wizard, and the writes
// are the script blocks that fact opens.
//
// - Artificer is `CreateUnit.CAS`'s `IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1)`
//   block, and Armorclad, Heat Power Engine and Magitek Science are its `NOMECHUPGRADE` block's
//   `SPELLSTATE(W,…)=2` arms: creation writes with selector `ABase`/1. `pilot.prepare` runs their
//   positioned `training:*` steps into `BaseUnits[0]` once, and later passes inherit them.
// - Battle Armor and Magitek Engineering are `UnitCalcPre.CAS`'s Outlander combat block and Pneuma
//   Reactor `UnitCalc.CAS`'s `!COMBATOVERRIDE!` soldier block, all selector 0 behind
//   `GETWIZARDDATA(W,WDMuggleWizard)`: calculated writes each recalculation repeats, at
//   `b:battleArmor`, `b:magitekEngine` and `d:pneumaField`.
// - `outlanderWizard` is that `WDMuggleWizard` term. It writes nothing alone; every research read
//   carries it (`deriveOutlanderReformRecord`, `stats_identity.js`).
const WARLORD_T04_RESEARCH_KEYS = Object.freeze(['armorcladReform', 'heatPowerEngine',
  'magitekEngineering', 'magitekScience', 'pneumaReactor']);
const WARLORD_T04_KEYS = Object.freeze(['outlanderWizard', 'artificer', ...WARLORD_T04_RESEARCH_KEYS]);
const WARLORD_T04_EVIDENCE = Object.freeze({
  outlanderWizard: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS',
  artificer: 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS',
  armorcladReform: 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS',
  heatPowerEngine: 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS',
  magitekScience: 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS',
  magitekEngineering: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS',
  pneumaReactor: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS',
});
function warlordT04KeyInScope(version, source, key) {
  return isWarlordVersion(version) && source === 'markedAbilities' && WARLORD_T04_KEYS.includes(key);
}
// The five positioned producers the research states open, each keyed by the research marks that
// must all be stated, under an Outlander owner, for its step to be composed or its `when` to pass.
// A row naming one is live when those marks are, and inert otherwise; the unit-side terms
// (Mechanical, Armorclad, Fantastic) are the step's own reads on either path.
const WARLORD_T04_PRODUCERS = Object.freeze({
  'step:training:armorclad': ['armorcladReform'],
  'step:training:powerEngine': ['heatPowerEngine'],
  'step:training:magitekScience': ['armorcladReform', 'magitekScience'],
  'step:b:magitekEngine': ['heatPowerEngine', 'magitekEngineering'],
  'step:d:pneumaField': ['pneumaReactor'],
});
function warlordT04ProducerLive(input, producer) {
  const marked = input.markedAbilities || {};
  return isWarlordVersion(input.version) && contextValueIsActive(marked.outlanderWizard)
    && WARLORD_T04_PRODUCERS[producer].every(key => contextValueIsActive(marked[key]));
}
// The reasons a Warlord card stating a T04 key stays on the flat path, each a predicate the
// calculator reads in place of the script's own and that is not shown to agree with it. Heroes are
// refused earlier ("hero constructor and equipment"), which leaves the Wanderer's Artificer rank
// and the hero Rebuild branch to H01/B01.Mh.
function warlordT04Refusals(input, identity) {
  if (!isWarlordVersion(input.version)) return [];
  const marked = input.markedAbilities || {};
  const innate = input.innateAbilities || {};
  const owner = contextValueIsActive(marked.outlanderWizard);
  const reasons = [];
  // Armorclad and Power Engine each have a second entrance, the `OverlandEndTurn.CAS` upgrade pass,
  // which runs only under `SPELLSTATE(W,STObsolescenceRearmament)=2` and has no Fantastic test.
  // The creation entrance cannot reach a permanently Fantastic unit (CLAUDE.md, F341) or a unit
  // Rebuild made Mechanical after it was built, so for those cards the grant lands only if that
  // research is held. No control states it, and the calculator's gates
  // (`deriveOutlanderReformRecord`'s `permanentMechanical`) apply the grant regardless.
  const mechanicalInnate = nativeAbilityIsActive(innate.mechanical);
  const rebuildMechanical = contextValueIsActive(marked.rebuild) && !mechanicalInnate;
  const upgraded = ['armorcladReform', 'heatPowerEngine'].filter(key =>
    owner && contextValueIsActive(marked[key]));
  if (upgraded.length && mechanicalInnate && identity.fantastic) {
    reasons.push(`T04: ${upgraded.join(', ')} on a permanently Fantastic Mechanical unit (reached only by the Obsolescence Rearmament upgrade pass)`);
  }
  if (upgraded.length && rebuildMechanical) {
    reasons.push(`T04: ${upgraded.join(', ')} on a unit Rebuild made Mechanical (reached only by the Obsolescence Rearmament upgrade pass)`);
  }
  // The same pass writes a permanent `EncFrenzy` on a permanently Undead unit under Pneuma Reactor
  // (`OverlandEndTurn.CAS`, `!NOPNEUMA!`); the calculator writes none. The stated Undead sources.
  const undead = nativeAbilityIsActive(innate.undead)
    || ['undead', 'revenant', 'vampirism'].some(key => contextValueIsActive(marked[key]));
  if (owner && contextValueIsActive(marked.pneumaReactor) && undead) {
    reasons.push('T04: pneumaReactor on an Undead unit (the Obsolescence Rearmament upgrade pass may add permanent Frenzy)');
  }
  // `IF RETORT(W,Artificer) …` runs before the generic-unit conversion (`NOTGENERIC`), whose Goblin
  // arm scales `SAttack` and `SRanged` by `%I(…/5)` and whose Dark Elf arm tests `SRanged>0`, both
  // reading the retort's writes. The card states no city race. A Fantastic generic unit is never
  // city-built, so neither block reaches it.
  if (contextValueIsActive(marked.artificer) && identity.race === 'Special' && !identity.fantastic
      && mechanicalInnate) {
    reasons.push('T04: Artificer on a generic unit converted to the training city race after the retort block');
  }
  return reasons;
}
// T05: Warlord's weapon and military training. **None of the seven is a cast**; each mark states a
// fact about the owning wizard, the training city or the friendly side, and the writes are the
// script blocks that fact opens.
//
// - Military Drilling, Rocketry and Energy Beam Weapons' Beam conversion are `CreateUnit.CAS`
//   creation writes with selector `ABase`/1: the `SPELLSTATE(W,STMilitaryDrilling)=2` Discipline
//   block, the `IF (ISBUILT(C,BMilitaryWorkshop)=0) %AND (SPELLSTATE(W,STRocketry)<>2)` block that
//   Military Workshop (T02) also opens, and the `STMagitekBeamWeapon` arm inside the Heat Power
//   Engine arm of `NOMECHUPGRADE`. Lightning Blade is the Altar of Storm arm of the unique-building
//   chain. `pilot.prepare` runs their positioned `training:*` steps into `BaseUnits[0]` once, and
//   later passes inherit them.
// - Explosive and Ballistics Training are `UnitCalcPre.CAS`'s `NOTSAPIENS` tail, Energy Beam
//   Weapons' melee Doom and its Destruction threshold `UnitCalc.CAS`'s `!COMBATOVERRIDE!` blocks, and
//   Mechanical Expert `UnitCalc.CAS`'s engineer block, all selector 0: calculated writes each
//   recalculation repeats, at `b:bombsGrenades`, `b:upgradedExplosive:*`,
//   `b:outlanderBallisticsTraining`, `d:energyWeaponry`, `d:energyCannonThreshold` and
//   `d:mechanicalExpert`.
// The five research marks are owned by the Outlander wizard (`deriveOutlanderReformRecord`), which
// is T04's `outlanderWizard` term.
const WARLORD_T05_EVIDENCE = Object.freeze({
  militaryDrilling: 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS',
  rocketry: 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS',
  lightningBlade: 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS',
  energyBeamWeapons: 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS; '
    + 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS',
  explosive: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS',
  ballisticsTraining: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS',
  mechanicalExpert: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS',
});
const WARLORD_T05_KEYS = Object.freeze(Object.keys(WARLORD_T05_EVIDENCE));
function warlordT05KeyInScope(version, source, key) {
  return isWarlordVersion(version) && source === 'markedAbilities' && WARLORD_T05_KEYS.includes(key);
}
// The positioned producers the T05 marks open, each keyed by the marks that must all be stated,
// under an Outlander owner, for its step to be composed or its `when` to pass. The unit-side terms
// (Mechanical, Power Engine, attack shape, Fantastic) are the step's own reads on either path.
// Military Workshop's step is T02's; Rocketry is the second control that opens its block.
const WARLORD_T05_PRODUCERS = Object.freeze({
  'step:training:militaryDrilling': ['militaryDrilling'],
  'step:training:militaryWorkshop': ['rocketry'],
  'step:training:energyCannon': ['heatPowerEngine', 'energyBeamWeapons'],
  'step:d:energyWeaponry': ['energyBeamWeapons'],
  'step:b:bombsGrenades': ['explosive'],
});
function warlordT05ProducerLive(input, producer) {
  const marked = input.markedAbilities || {};
  return isWarlordVersion(input.version) && contextValueIsActive(marked.outlanderWizard)
    && WARLORD_T05_PRODUCERS[producer].every(key => contextValueIsActive(marked[key]));
}
// The Altar of Storm is Barbarian's unique building: `races.ini` disallows building 59 in every
// other race section (Engine verification evidence.md, D38). By the user's ruling it cannot reach a
// unit of another race and a generic unit benefits from it (`stats.js`, `lightningBladeAbil`).
const WARLORD_T05_ALTAR_OF_STORM_RACE = 'Barbarian';
// The reasons a Warlord card stating a T05 key stays on the flat path, each a predicate the
// calculator reads in place of the script's own and that is not shown to agree with it. Heroes are
// refused earlier ("hero constructor and equipment"), which leaves the overland Rocketry and
// Military Drilling upgrades a hero can take to B02.Mh/H01.
function warlordT05Refusals(input, identity) {
  if (!isWarlordVersion(input.version)) return [];
  const marked = input.markedAbilities || {};
  const innate = input.innateAbilities || {};
  const owner = contextValueIsActive(marked.outlanderWizard);
  const reasons = [];
  // A non-Fantastic generic unit takes the training city's race, and its conversion writes, before
  // any creation block reads it (`CreateUnit.CAS`, `NOTGENERIC`). The card states no city race, and
  // the conversion is not modelled. A Fantastic generic unit is never city-built (CLAUDE.md, F341),
  // and the user's ruling admits a generic unit to a racial building, so neither is refused here.
  const convertedGeneric = identity.race === 'Special' && !identity.fantastic;
  if (convertedGeneric && owner) {
    // The Military Workshop / Rocketry block tests `SRanged`, `SRangedType<30`, `SThrown` and
    // `SFireBreath`; the Dark Elf arm retypes a ranged attack to 30 first, as T02 refuses for the
    // Workshop itself.
    if (contextValueIsActive(marked.rocketry)) {
      reasons.push('T05: Rocketry on a generic unit converted to the training city race first');
    }
    // The Beam conversion reads `SMaxAmmo` and adds `%I(SRanged/2)`; the Dark Elf arm zeroes both
    // on the Catapult, the Goblin arm takes `%I(SRanged/5)` off and the Nomad arm adds ammo.
    if (contextValueIsActive(marked.energyBeamWeapons) && contextValueIsActive(marked.heatPowerEngine)
        && nativeAbilityIsActive(innate.mechanical)) {
      reasons.push('T05: Energy Beam Weapons Beam conversion on a generic unit converted to the training city race first');
    }
    // Bombs & Grenades reads `GETSTAT(U,SAttack,1)` and `GETSTAT(U,SFigures,1)` off the permanent
    // record, which the Beastmen, Gnoll, Halfling, Troll and Goblin arms rewrite.
    if (contextValueIsActive(marked.explosive)) {
      reasons.push('T05: Explosive on a generic unit whose training city race rewrites melee and figures');
    }
  }
  // The Altar of Storm is the first arm of the unique-building chain, and every arm ends
  // `GOTO "ENDOFUNIQUEBUILDING"`, which also skips the Lava Smelter block below the chain. The
  // calculator applies every reaching building and every Lava grant.
  const altarReaches = contextValueIsActive(marked.lightningBlade) && !identity.fantastic
    && (identity.race === 'Special' || identity.race === WARLORD_T05_ALTAR_OF_STORM_RACE);
  if (altarReaches) {
    const others = Object.entries(WARLORD_T02_RACIAL_BUILDINGS)
      .filter(([key, race]) => contextValueIsActive(marked[key])
        && (identity.race === 'Special' || identity.race === race))
      .map(([key]) => key);
    if (others.length) {
      reasons.push(`T05: lightningBlade and ${others.join(', ')} together (the chain's GOTO applies only the Altar of Storm)`);
    }
    if (WARLORD_T01_LAVA_KEYS.some(lava => contextValueIsActive(marked[lava]))) {
      reasons.push("T05: lightningBlade with a Lava Smelter grant (the chain's GOTO skips the Lava block)");
    }
    // The arm's `SETSTAT(U,SMultiLabel,1,1)` overwrites a template Sapiens label 14, which the
    // `NOTSAPIENS` gate reads once the unit is permanently Fantastic; the `sapiens` field keeps it.
    if (nativeAbilityIsActive(innate.sapiens) || contextValueIsActive(marked.sapiens)) {
      reasons.push('T05: lightningBlade over a stated Sapiens label (the Altar of Storm arm overwrites SMultiLabel)');
    }
  }
  return reasons;
}
// T06: Warlord's late engineering and support grants. **None of the six is a cast**; each mark
// states a fact about the owning wizard or the city being fought over, and the writes are the
// script blocks that fact opens.
//
// - Temporal Engineering is the `SPELLSTATE(W,STMagitekAntiGravityDrive)=2` arm nested inside the
//   Heat Power Engine arm of `CreateUnit.CAS`'s `NOMECHUPGRADE`: a creation write with selector
//   `ABase`/1 at `training:temporalDrive`, which `pilot.prepare` runs into `BaseUnits[0]` once.
//   Its other three entrances (the Obsolescence Rearmament pass in `OverlandEndTurn.CAS` and the
//   `OLSpell.CAS`/`COSpell.CAS` summon handlers) make the same idempotent write behind the same
//   permanent `EncPowerEngine` read, so where T04 qualifies the Power Engine they agree.
//   `UnitCalcPre.CAS`'s `NOTEMPORALDRIVE` block exits on `INCOMBAT(U)` and writes nothing here.
// - Xenoveterinary, Xenopsychology and Radio are `UnitCalcPre.CAS`'s Outlander combat block,
//   Psycho Converter `UnitCalc.CAS`'s `!COMBATOVERRIDE!` soldier block and Fortification
//   `UnitCalc.CAS`'s `ISBUILT(C,BMoats)` block, all selector 0: calculated writes each
//   recalculation repeats, at `b:outlanderXenoveterinary`, `b:outlanderXenopsychology`,
//   `b:outlanderRadio`, `d:psychoForce` and `d:fortification`. None reads the producing city, so
//   none is a creation grant.
const WARLORD_T06_EVIDENCE = Object.freeze({
  temporalEngineering: 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS',
  xenoveterinary: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS',
  xenopsychology: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS',
  radio: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS',
  psychoConverter: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS',
  fortification: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS',
});
const WARLORD_T06_KEYS = Object.freeze(Object.keys(WARLORD_T06_EVIDENCE));
function warlordT06KeyInScope(version, source, key) {
  return isWarlordVersion(version) && source === 'markedAbilities' && WARLORD_T06_KEYS.includes(key);
}
// The positioned producer the T06 marks open, keyed by the marks that must all be stated, under an
// Outlander owner, for its step to be composed or its `when` to pass. The Power Engine flag and
// the Sailing label are the step's own reads on either path.
const WARLORD_T06_PRODUCERS = Object.freeze({
  'step:training:temporalDrive': ['heatPowerEngine', 'temporalEngineering'],
});
function warlordT06ProducerLive(input, producer) {
  const marked = input.markedAbilities || {};
  return isWarlordVersion(input.version) && contextValueIsActive(marked.outlanderWizard)
    && WARLORD_T06_PRODUCERS[producer].every(key => contextValueIsActive(marked[key]));
}
// The reasons a Warlord card stating a T06 key stays on the flat path, each a predicate the
// calculator reads in place of the script's own and that is not shown to agree with it. Heroes are
// refused earlier ("hero constructor and equipment").
function warlordT06Refusals(input, identity) {
  if (!isWarlordVersion(input.version)) return [];
  const marked = input.markedAbilities || {};
  const owner = contextValueIsActive(marked.outlanderWizard);
  const reasons = [];
  // The Obsolescence Rearmament pass's `!NOXENOVET!` arm (`OverlandEndTurn.CAS`) writes a permanent
  // `EncArmorClad` and `SDefense +6` on a `BASEFANTASTIC(U)` unit under Xenoveterinary and
  // Armorclad. No control states that research, and the calculator writes neither, so the card's
  // Defense and Armorclad flag depend on an unstated fact (T04's refusals 1-3 are the same gap).
  if (owner && identity.fantastic && contextValueIsActive(marked.xenoveterinary)
      && contextValueIsActive(marked.armorcladReform)) {
    reasons.push('T06: xenoveterinary and armorcladReform on a permanently Fantastic unit (the Obsolescence Rearmament upgrade pass may add permanent Armorclad)');
  }
  return reasons;
}
// G07.a: Warlord's three army grants. **None is a unit cast**; each mark states that the unit's
// own side holds a global the scripts read for every friendly unit, and the write is the block
// that read opens. All three are selector-0 writes each recalculation repeats, inside the file's
// combat section, with no test of the producing city, so none is a creation grant.
//
// - Angelic Guardians is `HASGLOBAL(W,GEAngelicGuardians)` (`W` the owner), `UnitCalc.CAS`'s
//   `!NOANGELICGUARDIAN!` block between combat Flame Blade and the Night Goblin block, at
//   `d:angelicGuardians`. It reads and writes the calculated Global `AFExorcise` record and reads
//   the calculated `SRace` and `BASEFANTASTIC`.
// - Beat of Swiftness is `HASCOMBATGLOBAL(W,CGBeatOfSwiftness,1)`, `UnitCalc.CAS`'s
//   `!COMBATOVERRIDE!` block after Blaze of Glory, at `d:beatOfSwiftness`.
// - Rally is `HASCOMBATGLOBAL(W,CGRally,1)`, `UnitCalcPre.CAS`'s `!NOUPLIFTSPEECH!` block after
//   Prayer, at `b:rally`.
//
// `I=1` is the wizard's own side ("their current opponent's when I=2", `CAS reference/Scripts.TXT`),
// so no cross-side read is involved. The other producers of the two combat globals (Conduit of
// Chaos in `COSpell.CAS`, item power 84 in `UnitCalcPre.CAS`) state the same "global is up" fact.
const WARLORD_G07A_EVIDENCE = Object.freeze({
  angelicGuardians: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS',
  beatOfSwiftness: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS',
  rally: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS',
});
const WARLORD_G07A_KEYS = Object.freeze(Object.keys(WARLORD_G07A_EVIDENCE));
function warlordG07aKeyInScope(version, source, key) {
  return isWarlordVersion(version) && source === 'markedAbilities' && WARLORD_G07A_KEYS.includes(key);
}
// G07.b: Great Unbinding and Temporal Twist. **Neither is a unit cast**; each mark states that the
// unit's *opponent* holds a global the scripts read for every enemy unit, and the write is the
// block that read opens. Both are selector-0 writes each recalculation repeats, with no test of a
// producing city, so neither is a creation grant.
//
// - Great Unbinding is `HASGLOBAL(OPPONENT,GEGreatUnbinding)`, `UnitCalcPre.CAS`'s `!NOTUNBINDING!`
//   block after Eternal Night, at `b:greatUnbinding`. Its eligibility reads the live `FANTASTIC(U)`
//   and the calculated `EncUndead`, Chaos Channels, `EncNecromancy`, `EncRevenant` and
//   `EncVampirism` aggregates; its exemption reads the calculated `EncSpiritLink` aggregate.
// - Temporal Twist is `HASCOMBATGLOBAL(W,CGTemporalTwist,2)` (the opponent's side,
//   `CAS reference/Scripts.TXT`), `UnitCalc.CAS`'s `!NOTEMPORALTWIST!` block after Hurricane. It
//   clears the calculated First Strike, Negate First Strike and Teleporting, which no step between
//   its rank and the published record reads; its strip runs in `normalizeCombatUnit`, before the
//   Tactician block that follows it in the script (`applyTemporalTwistEffects`, `combat_effects.js`).
const WARLORD_G07B_EVIDENCE = Object.freeze({
  greatUnbinding: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS',
  temporalTwist: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS',
});
const WARLORD_G07B_KEYS = Object.freeze(Object.keys(WARLORD_G07B_EVIDENCE));
function warlordG07bKeyInScope(version, source, key) {
  return isWarlordVersion(version) && source === 'markedAbilities' && WARLORD_G07B_KEYS.includes(key);
}
// G07.c: Plague, Hurricane and Goblin Pox. **None is a unit cast**: `spells.ini` [282] Plague and
// [295] Goblin Pox are `Disabled=True` combat-global records, and Hurricane [247]'s cast only sets
// the caster's side global (`COSpell.CAS`). Each input states that a combat global is up, and the
// write is the block that global opens, a selector-0 write each recalculation repeats with no test
// of a producing city.
//
// - Plague is a unit mark: `HASCOMBATGLOBAL(W,CGPlague,1)`, the unit's own side, at the
//   `UnitCalcPre.CAS!NOPLAGUE!` block after True Light, `b:plague`. The block reads nothing else.
// - Hurricane and Pox host are globals-frame inputs (`card_state.js`), because each block opens
//   on either side's global: `UnitCalc.CAS!NOHURRICANE!` (`d:hurricane`) and
//   `UnitCalcPre.CAS!NOGOBLINPOX!` (`b:goblinPox`). They are `input:` roots, not marked keys, so
//   they take the context-key form G01.M and G03.M use.
//
// Refusals, each a read the calculator does not make (`warlordG07cRefusals`).
const WARLORD_G07C_EVIDENCE = Object.freeze({
  plague: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS',
  hurricane: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS',
  poxHost: 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS',
});
const WARLORD_G07C_MARKED_KEYS = Object.freeze(['plague']);
const WARLORD_G07C_CONTEXT_KEYS = Object.freeze(['hurricane', 'poxHost']);
function warlordG07cKeyInScope(version, source, key) {
  return isWarlordVersion(version) && source === 'markedAbilities'
    && WARLORD_G07C_MARKED_KEYS.includes(key);
}
function warlordG07cContextKeyInScope(version, key) {
  return isWarlordVersion(version) && WARLORD_G07C_CONTEXT_KEYS.includes(key);
}
// The Warlord templates whose `UNITS.INI` section states `Custom2=1`: Storm Giant [193], Air
// Elemental [194] and Thunderbird [279]. `MASTER.CAS~"SLordOfStorm=101;"` names Custom2 as the
// Lord of Storm stat, and the Hurricane block skips a unit carrying it
// (`UnitCalc.CAS!NOAETHERSURGE!+7 "IF (GETSTAT(U,SLordOfStorm,0)>0) THEN { GOTO"`). The roster
// build carries no Custom2 field and no step reads one, so on these three both paths apply
// Hurricane where the script does not. This list is a second copy of those three INI lines and
// goes when the roster carries the field.
const WARLORD_LORD_OF_STORM_TEMPLATES = Object.freeze([193, 194, 279]);
// Goblin Poxbearers, `STypeID` 358. Its own recalculation raises its side's Goblin Pox global
// (`UnitCalc.CAS~": Goblin Pox :"`), and `CombatEndTurn.CAS~": Poxbearer counter :"` keeps it up
// every turn a Poxbearer lives, so a Poxbearer card is always under Goblin Pox.
const WARLORD_POXBEARER_TEMPLATE = 358;
function warlordG07cRefusals(input, identity) {
  if (!isWarlordVersion(input.version)) return [];
  const reasons = [];
  const pox = contextValueIsActive(input.poxHost);
  // Hurricane's Lord of Storm exemption, above.
  if (contextValueIsActive(input.hurricane)
      && WARLORD_LORD_OF_STORM_TEMPLATES.includes(identity.unittype)) {
    reasons.push('G07.c: Hurricane on a Custom2 Lord of Storm template, whose exemption is not read');
  }
  // The Goblin Pox block picks its branch on `GETSTAT(U,SRace,1)`, the permanent race. A
  // non-Fantastic generic unit takes the training city's race there first
  // (`CreateUnit.CAS!NOTGENERIC!`, whose Goblin arm is one of them); the card states no city race.
  if (pox && identity.race === 'Special' && !identity.fantastic) {
    reasons.push('G07.c: Goblin Pox on a generic unit whose permanent race is the training city race');
  }
  // A Poxbearer raises the global its recalculation then reads; a card that does not state it has
  // a recalculation-produced write no step makes. Stating it makes that write idempotent.
  if (!pox && identity.unittype === WARLORD_POXBEARER_TEMPLATE) {
    reasons.push('G07.c: Goblin Poxbearers raise the Goblin Pox global the card does not state');
  }
  return reasons;
}
// C14.a: Warlord's three offensive unit enchantments. Each is an ordinary group-1 record with no
// script arm of its own (`COSpell.CAS` and `OLSpell.CAS` test none of `SP=SShadowStrike`,
// `SBlazeOfGlory` or `SBerserk`), so the cast is the compiled generic store alone - the
// `SpellGroup` 1 arm of F250.2's combat store, `CombatEnchantmentFlags[e] := 1` - and the spell's
// effect is the one script block that reads the flag back through selector 0 every pass:
//
// | Key | Record | Location | Enchantment | Reader |
// |---|---|---|---|---|
// | `shadowStrike` | [255] | 0 (overland and combat) | 78 | `d:shadowStrike:thrown` |
// | `blazeOfGlory` | [253] | 255 (combat only), `NonHero=True` | 77 | `d:blazeOfGlory` |
// | `berserkWarlord` | [280] | 255 (combat only), `Disabled=True` | 85 | `b:berserkWarlord` |
//
// Shadow Strike's combat arm is modelled, as Insulation's is. Berserk is disabled for wizards and
// reaches a unit through the Troll Medicineman's `Spellability=280` charge (`UNITS.INI` [150]);
// that the charge takes the same targeting ladder and store is inferred, not read (F254.1
// section 7). No reader writes a permanent field, so a later pass recomputes each block from the
// retained combat flag without replaying the request. Heroes stay outside the domain (the hero
// constructor), so Blaze of Glory's `NonHero` refusal is never reached here.
const C14A_WARLORD_SPELLS = Object.freeze({
  shadowStrike: Object.freeze({ slot: 255, group: 1, enchantment: 78, location: 0 }),
  blazeOfGlory: Object.freeze({ slot: 253, group: 1, enchantment: 77, location: 255 }),
  berserkWarlord: Object.freeze({ slot: 280, group: 1, enchantment: 85, location: 255 }),
});
const C14A_WARLORD_FLAGS = Object.freeze({
  shadowStrike: 'EncShadowStrike', blazeOfGlory: 'EncBlazeOfGlory', berserkWarlord: 'EncBerserk',
});
const C14A_WARLORD_KEYS = Object.freeze(Object.keys(C14A_WARLORD_SPELLS));
function warlordC14aKeyInScope(version, source, key) {
  // Enchantment-drawer controls with no innate half: no `units_warlord.js` row carries any of the
  // three, so only the marked context states a cast.
  return isWarlordVersion(version) && source === 'markedAbilities' && C14A_WARLORD_KEYS.includes(key);
}
// The record supplies the admission and F250.2 the store; each reader is cited at its step.
function warlordC14aEvidence(key) {
  return 'Reference docs/Script source/Warlord 1.5.12.9/spells.ini; '
    + 'Reference docs/Caster binary/F250.2.combat.reconstruction.md; '
    + 'Reference docs/Caster binary/F264.1.evidence.md'
    + (key === 'berserkWarlord' ? '; Reference docs/Caster binary/F254.1 Discipline eligibility.md' : '');
}
// C14.b: three more Warlord unit enchantments of C14.a's shape, and Dishearten Prophesy.
//
// | Key | Record | Location | Enchantment | Reader |
// |---|---|---|---|---|
// | `zeal` | [240] | 255 (combat only), `Disabled=True` | 73 | `d:zeal` |
// | `venom` | [244] | 0 (overland and combat) | 74 | `d:venom` |
// | `colossalStrength` | [246] | 0 (overland and combat) | 75 | `d:colossalStrength` |
//
// None has a script arm of its own (`COSpell.CAS` and `OLSpell.CAS` test no `SP=SZeal`, `SVenom`
// or `SColossalStrength`), so each cast is the compiled generic group-1 store and each effect the
// one `UnitCalc.CAS` block that reads the flag back through selector 0 every pass, writing only
// selector-0 fields. Venom's and Colossal Strength's combat arm is modelled, as Shadow Strike's is.
// Zeal is disabled for wizards and reaches a unit through the Inquisitors' `Spellability=240`
// charge (`UNITS.INI` [231], [276]); the charge route is Berserk's inferred one (F254.1 section 7).
//
// Dishearten Prophesy is **not a unit cast**: it is `spells.ini` [342], a group-3 city enchantment,
// and the mark states that the unit defends a city it curses. The write is `UnitCalcPre.CAS`'s
// `!NOLUCKYSTAR!` block, `b:disheartenProphecy`, a selector-0 write each recalculation repeats.
// Its gate `CITYENCHANT(C,CEDisheartenProphesy)>0` reads the caster's player id, which is 0 for the
// human player (`CAS reference/Scripts.TXT`), so the mark states a computer wizard's curse; the
// calculator holds no player id, so the mark is taken as that statement and refuses nothing.
const C14B_WARLORD_SPELLS = Object.freeze({
  zeal: Object.freeze({ slot: 240, group: 1, enchantment: 73, location: 255 }),
  venom: Object.freeze({ slot: 244, group: 1, enchantment: 74, location: 0 }),
  colossalStrength: Object.freeze({ slot: 246, group: 1, enchantment: 75, location: 0 }),
});
const C14B_WARLORD_FLAGS = Object.freeze({
  zeal: 'EncZeal', venom: 'EncVenom', colossalStrength: 'EncColossalStrength',
});
// C14.a's and C14.b's casts share one admission, store and publication.
const C14_WARLORD_SPELLS = Object.freeze({ ...C14A_WARLORD_SPELLS, ...C14B_WARLORD_SPELLS });
const C14_WARLORD_FLAGS = Object.freeze({ ...C14A_WARLORD_FLAGS, ...C14B_WARLORD_FLAGS });
const C14_WARLORD_CAST_KEYS = Object.freeze(Object.keys(C14_WARLORD_SPELLS));
const C14B_WARLORD_KEYS = Object.freeze([...Object.keys(C14B_WARLORD_SPELLS), 'disheartenProphecy']);
function warlordC14bKeyInScope(version, source, key) {
  // Enchantment-drawer controls with no innate half: no `units_warlord.js` row carries any of the
  // four, so only the marked context states them.
  return isWarlordVersion(version) && source === 'markedAbilities' && C14B_WARLORD_KEYS.includes(key);
}
function warlordC14bEvidence(key) {
  if (key === 'disheartenProphecy') return 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS';
  return 'Reference docs/Script source/Warlord 1.5.12.9/spells.ini; '
    + 'Reference docs/Caster binary/F250.2.combat.reconstruction.md; '
    + 'Reference docs/Caster binary/F264.1.evidence.md'
    + (key === 'zeal' ? '; Reference docs/Caster binary/F254.1 Discipline eligibility.md' : '');
}
// C15: Warlord's Divine Protection, `spells.ini` [278]: `SpellTypeGroup=15`,
// `CastingLocation=0` (overland and combat), `EnchantmentID=86` (`MASTER.CAS` `EncDivineProtection
// = 86`). Neither `COSpell.CAS` nor `OLSpell.CAS` tests `SP=SDivineProtection`, so the cast is the
// compiled generic store, whose group-15 arm is the group-1 arm's `CombatEnchantmentFlags[e] := 1`
// (`F250.2.combat.reconstruction.md`, "Two ordered, separately checked group reads: 15, then 1"),
// and the effect is `UnitCalcPre.CAS`'s `!NOKHAN!` block, `b:divineProtection`, reading the flag
// back through selector 0 every pass. Group 15 is `SGUnitBuffNormalUnit`, whose gate reads the
// **permanent** `Fantastic` (`F264.1.evidence.md`, `$0053DC9A`/`$0053DCC5`), so a permanently
// Fantastic target refuses the cast, as Flame Blade's [281] does; the help text's "Target:
// friendly regular unit" (`HELP.TXT`, `#Spell DIVINE PROTECTION`) says the same. The combat arm
// is modelled, as Insulation's is. The other writers of `EncDivineProtection` are not this
// control's: Righteous Ward level 7 (hero, H01.e), item power 52 (no item control), Power of
// Life's `COSpell.CAS` arm, the neutral-lair Cosmic Chessboard buff (`EnterCombat.CAS`) and a
// Mystic Surge draw (`SpellMysticSurge.CAS`, C10.d.M).
const C15_WARLORD_DIVINE_PROTECTION = Object.freeze({ slot: 278, group: 15, enchantment: 86, location: 0 });
// One build's `spells.ini` rows for the modern casts this file executes: the native program's
// `template.spells`, and the one home of each key's `CastingLocation` (`modernOverlandCastKey`
// reads the arm off it). A fresh object per call, as the program literal it replaced was.
function modernSpellTable(version) {
  if (!isModernVersion(version)) {
    throw new Error(`modernSpellTable: ${version} is not a modern build; only CoM2 1.05.11 and `
      + 'Warlord 1.5.12.9 ship a spells.ini (Calculator/cast_execution.js)');
  }
  return isWarlordVersion(version)
    // C09.b.M. Endurance [123] and Lionheart [141] are shipped identically by both modern
    // builds, so the pair joins each arm rather than being restated in the Warlord one.
    ? { ...C09B_MODERN_SPELLS, ...C01_MODERN_SPELLS, ...(C09C_MODERN_SPELLS[version] || {}), ...(C10B_MODERN_SPELLS[version] || {}), ...(C10C_MODERN_SPELLS[version] || {}),
      // C01.M.c. Per build, because the two files tune [69]'s CastingLocation apart.
      ...(C01C_MODERN_SPELLS[version] || {}),
      // C02.M. Per build, because the two files ship different Shatter records.
      ...(C02_MODERN_SPELLS[version] || {}),
      // C10.a.M. Per build too, because the two files tune [77]'s CastingLocation apart.
      ...(C10A_MODERN_SPELLS[version] || {}),
      bloodLust: C06_WARLORD_FRENZY_SPELL,
      revenant: C06_WARLORD_REVENANT_SPELL,
      vampirism: C06_WARLORD_VAMPIRISM_SPELL,
      sanctify: { slot: 138, group: 1, enchantment: 42, location: 1 },
      spiritLink: { slot: 344, group: 1, enchantment: 95, location: 1 },
      // C12.M. Apotheosis [229] and Rebuild [338].
      ...C12_MODERN_SPELLS[version],
      rust: { slot: 88, group: 16, enchantment: 83, location: 255 },
      // C11.M. Both rows are read straight off the shipped `spells.ini`, and each handler
      // re-asserts them before admitting, so a re-tuned record halts rather than silently
      // taking a gate it no longer matches.
      insulation: { slot: 252, group: 1, enchantment: 76, location: 0 },
      transmuteEquipment: { slot: 264, group: 15, enchantment: 69, location: 1 },
      // C14.a. [255], [253] and [280], read off the shipped `spells.ini`.
      ...C14A_WARLORD_SPELLS,
      // C14.b. [240], [244] and [246], likewise.
      ...C14B_WARLORD_SPELLS,
      // C15. [278], likewise.
      divineProtection: C15_WARLORD_DIVINE_PROTECTION,
      // C04.M. [93], one record behind three outcome keys.
      ...Object.fromEntries(C04M_CC_KEYS.map(key => [key, C04M_CHAOS_CHANNELS_SPELL])),
      // C03.M. [53], [67] and [89], shipped identically by both builds.
      ...C03M_MODERN_SPELLS,
      // C10.d.M. [94], shipped identically by both builds.
      ...C10D_MODERN_SPELLS }
    // C09.c.M. The [16] row is not shared between the arms as [123]/[141] are: the two
    // builds ship different names and different casting locations for it.
    : { ...C09B_MODERN_SPELLS, ...C01_MODERN_SPELLS, ...(C09C_MODERN_SPELLS[version] || {}), ...(C10B_MODERN_SPELLS[version] || {}), ...(C10C_MODERN_SPELLS[version] || {}),
      bloodLust: C06_BASE_BLOOD_LUST_SPELL,
      // C12.M. Destiny [229].
      ...C12_MODERN_SPELLS[version],
      ...(C02_MODERN_SPELLS[version] || {}),
      ...(C10A_MODERN_SPELLS[version] || {}),
      ...(C01C_MODERN_SPELLS[version] || {}),
      // C04.M. [93], shipped with the same group and location as Warlord's.
      ...Object.fromEntries(C04M_CC_KEYS.map(key => [key, C04M_CHAOS_CHANNELS_SPELL])),
      ...C03M_MODERN_SPELLS, ...C10D_MODERN_SPELLS };
}
function warlordC15KeyInScope(version, source, key) {
  // An enchantment-drawer control with no innate half: no `units_warlord.js` row carries it.
  return isWarlordVersion(version) && source === 'markedAbilities' && key === 'divineProtection';
}
function warlordC15Evidence() {
  return 'Reference docs/Script source/Warlord 1.5.12.9/spells.ini; '
    + 'Reference docs/Caster binary/F250.2.combat.reconstruction.md; '
    + 'Reference docs/Caster binary/F264.1.evidence.md';
}
// C04.M: the three modern Chaos Channels marks. Each is one outcome of the same [93] cast, which
// both builds ship as `SpellTypeGroup=5`, `CastingLocation=1` with no `EnchantmentID` (CoM2
// `spells.ini` [93], Warlord `spells.ini` [93]); the one `Caster.exe` both builds share supplies
// the writer, the admission and the hook order (`Reference docs/Caster binary/F346.evidence.md`).
// A mark states which outcome `@Spells@ChaosChannelsEffect` drew (D39, *E02.a decision*, which
// still awaits the user).
const C04M_CHAOS_CHANNELS_SPELL = Object.freeze({ slot: 93, group: 5, location: 1 });
const C04M_CC_FLAGS = Object.freeze({
  ccDefense: 'EncCCArmor', ccFireBreath: 'EncCCBreath', ccFlight: 'EncCCFlight',
});
const C04M_CC_KEYS = Object.freeze(Object.keys(C04M_CC_FLAGS));
// `@Vars@CCRangedFBAllowed`, stored at $006341D5 from `[Spells] CCRangedFBAllowed` (default 0).
// Both builds' `MODDING.INI`:439 ship `CCRangedFBAllowed=0`.
const C04M_CC_RANGED_FB_ALLOWED = 0;
function modernC04KeyInScope(version, source, key) {
  return isModernVersion(version) && source === 'markedAbilities' && key in C04M_CC_FLAGS;
}
function modernC04Evidence(version) {
  const source = isWarlordVersion(version) ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  return `Reference docs/Script source/${source}/spells.ini; `
    + `Reference docs/Script source/${source}/MODDING.INI; `
    + 'Reference docs/Caster binary/F346.evidence.md; '
    + 'Reference docs/Caster binary/Units.RecalculateUnits.pas';
}
// What keeps a stated Chaos Channels mark off the native path. Each is a predicate the helper or
// its neighbours read that the calculator cannot settle, not a refusal the engine makes (those are
// the handler's admission).
// - Base CoM2's unit record carries no `flying` field (the Flying control is Warlord's), but the
//   helper excludes Flight on base `flying` (F346 $005C41C7). A roster template whose `UNITS.INI`
//   row flies is therefore an unstated input to a Flight request. A custom card states no flight.
// - Destiny/Apotheosis beside any mark: `ValidUnitSpellTarget` has a slot-229 arm
//   `$0053DF82 cmp sp,$E5` whose 13-instruction body `$0053DF8B..$0053DFC0` is unreconstructed
//   (elided in the F346 and F347 packets), so whether a Chaos-Channelled unit is still a Destiny
//   target is unknown. Admitted, slot 229's `RemoveNormalUniteffects` clears all three overland CC
//   flags (`F276-source.evidence.md`, $5C4403/$5C442F/$5C445B); refused, the mutation stands.
function modernC04Refusals(input, identity) {
  if (!isModernVersion(input.version)) return [];
  const marked = C04M_CC_KEYS.filter(key => contextValueIsActive(input.markedAbilities?.[key]));
  if (!marked.length) return [];
  const reasons = [];
  if (isBaseCoM2Version(input.version) && marked.includes('ccFlight')) {
    const templateId = input.identity?.templateId;
    if (templateId != null) {
      const template = Object.values(VERSION_DATA[input.version] || {})
        .find(row => row.templateId === templateId);
      if (!template) {
        throw new Error(`C04.M: ${input.version} roster has no template ${templateId}; expected `
          + 'a templateId of Calculator/units_com2.js');
      }
      if ((template.abilities || []).includes('Flight')) {
        reasons.push('C04.M: base CoM2 record carries no flying field for the Chaos Channels Flight exclusion');
      }
    }
  }
  if (contextValueIsActive(input.markedAbilities?.destiny)) {
    reasons.push('C04.M: ValidUnitSpellTarget slot-229 arm $0053DF8B..$0053DFC0 unreconstructed beside Chaos Channels');
  }
  return reasons;
}
function modernC12Evidence(version, key) {
  const source = isWarlordVersion(version) ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  return `Reference docs/Script source/${source}/spells.ini; ` + (key === 'rebuild'
    ? 'Reference docs/Caster binary/F250.2.overland-store.reconstruction.md; '
      + 'Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS'
    : 'Reference docs/Caster binary/F276-source.evidence.md; '
      + 'Reference docs/Caster binary/Units.RecalculateUnits.pas');
}
// The spell record is the whole source for the modern admission; the writes the key's steps make
// are cited at those steps.
function modernC09cEvidence(version) {
  const source = isWarlordVersion(version) ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  return `Reference docs/Script source/${source}/spells.ini; `
    + 'Reference docs/Caster binary/F264.1.evidence.md';
}
// C08.M: the modern half. Each build's `spells.ini` names the record, and the three answers are
// not the same shape as the DOS ones:
//
// | Build | Record | SpellTypeGroup | CastingLocation | EnchantmentID |
// |---|---|---|---|---|
// | CoM2 / Warlord | [44] Guardian Wind | 1 | 2 (overland and combat) | 24 |
// | CoM2 | [86] Flame Blade | 15 | 0 (overland and combat) | 31 |
// | Warlord | [281] Flame Blade | 15 | 255 (combat only) | 31 |
// | Warlord | [86] Fiery Fury | 1 | 0 (overland and combat) | 84 |
//
// The location legend is the file's own (`spells.ini`, the `Casting Location` block), so all four
// records are castable in combat and each is a unit-target group the combat head admits
// (`F264.1.evidence.md`, `SpellGroup ∈ {1, 15, 13, 16, 14}`).
//
// Group decides the admission, exactly as the SPELLDAT class does on DOS. Group 1 is the ordinary
// friendly unit buff the elemental and protection packages already use here. Group 15 is
// `SGUnitBuffNormalUnit`, whose gate reads the **permanent** `BaseUnits[].Fantastic` at
// `$0053DC9A`/`$0053DCC5` and writes `SPTMustBeNormal` (`F264.1.evidence.md`) — the same
// predicate the migrated Holy Weapon handler below already applies, and Flame Blade inherits it in
// both modern builds because it is a property of the group, not of the record.
//
// Warlord's set differs from base CoM2's twice over, and both differences are the mod's own:
// Flame Blade moves to the custom record [281] while [86] becomes Fiery Fury, a separate
// enchantment (84) with its own group-1 record. Base CoM2 has no Fiery Fury at all, which is why
// the key is Warlord-only here and its control is too (`enchantments.js`).
// F282 admits Fiery Fury here, gated to Warlord. [86] is an ordinary group-1 buff whose admission
// is Guardian Wind's, and C08.M held it out only for the combat-summon record question, which
// **F281 settled**: `CombatSummonUnit` writes permanent `Fantastic` at $005CBFF2 unconditionally,
// before its `RecalculateUnits` call at $005CC061, and the recalculation re-asserts the same flag
// on the calculated record at $00599FA8. Both records agree, and none leaves a combat summon
// non-Fantastic. The permanent write is modelled at `template` rank by
// `combatSummonPermanentFantastic` (`stats_identity.js`) and `abilities.baseFantastic` follows it,
// so a combat-summoned card takes the THEN arm of the one `IF (BASEFANTASTIC(U))` — First Strike
// and the Chaos realm — rather than neither arm. Base CoM2 keeps rejecting it for a different
// reason, stated at `WARLORD_ONLY_C08_CAST_KEYS`: that build ships no Fiery Fury record.
// Its carrier conversion stands either way: `buffs:fieryFury:cast` writes the flag both paths
// read, and cast and flat agree on every Fiery Fury card that is not combat-summoned.
const MODERN_C08_CAST_KEYS = Object.freeze(['guardianWind', 'flameBlade', 'fieryFury']);
// F282: Fiery Fury is Warlord's alone. Its two siblings are records both modern builds ship, but
// base CoM2's `spells.ini` has no Fiery Fury at all — [86] is Flame Blade there — and its control
// is Warlord-only in `enchantments.js`. So this key needs a narrower version test than the scope's
// own `com2` prefix, or a base CoM2 card would state a cast against a record that does not exist.
const WARLORD_ONLY_C08_CAST_KEYS = Object.freeze(['fieryFury']);
function modernC08KeyInScope(version, source, key) {
  if (!isModernVersion(version)) return false;
  // Enchantment-drawer controls with no innate half: only the marked context states a cast.
  // Innate Missile Immunity is its own ability field and is not Guardian Wind, and Warlord's
  // Lava Smelter Fiery Blade is a training grant with its own key.
  if (source !== 'markedAbilities') return false;
  if (WARLORD_ONLY_C08_CAST_KEYS.includes(key)) return isWarlordVersion(version);
  return MODERN_C08_CAST_KEYS.includes(key);
}
// The spell record is the whole source for the admission; the writes each key's steps make are
// cited at those steps.
function modernC08Evidence(version) {
  const source = isWarlordVersion(version) ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  return `Reference docs/Script source/${source}/spells.ini; `
    + 'Reference docs/Caster binary/F264.1.evidence.md';
}
// F282: Fiery Fury's admission source is `modernC08Evidence`'s, and deliberately so. `spells.ini`
// [86] is group 1, `CastingLocation=0`, `EnchantmentID=84` — an ordinary friendly unit buff with no
// target predicate, so its admission is Guardian Wind's rather than Flame Blade's, and it takes no
// group-15 permanent-Fantastic refusal. The combat cast is the **engine's own**: `COSpell.CAS` has
// no `SP=SFieryFury` branch at all, and its one `EncFieryFury` write (`COSpell.CAS!POWEROFSORCERY!+7 "SETCOMBATENCHANTMENTFLAG(TU,EncFieryFury,1,1);"`) is inside the
// Power of Chaos mass-grant between `IF (SP<>SPowerOfChaos)` and `!POWEROFCHAOS!`, not this spell's
// cast. The only scripted handler is overland (`OLSpell.CAS~"IF (SP=SFieryFury) THEN {"`), which
// writes the permanent and overland layers and never the combat one. So the record plus F264.1 is
// the whole evidence, which is exactly what `modernC08Evidence` already returns for Warlord.
// C11.M: the modern material/elemental/Rust closure. Three of C11's five keys are Warlord's own
// and two of those three are what this row migrates; the other three cells were already closed:
//
// | Key | Record | Group | Location | Enchantment | State before C11.M |
// |---|---|---|---|---|---|
// | `resistElements` | [7] / [8] | 1 | — | 2 / 3 | migrated by F272.3, all five builds |
// | `elementalArmor` | — | 1 | — | — | migrated by F272.3, all five builds |
// | `rust` | [88] | 16 | 255 (combat only) | 83 | migrated: handler, nine permanent clears |
// | `insulation` | [252] | 1 | 0 (overland and combat) | 76 | **forced the run flat** |
// | `transmuteEquipment` | [264] | 15 | 1 (overland only) | 69 | **forced the run flat** |
//
// Both new keys are Warlord's alone: base CoM2's `spells.ini` has neither record and its script
// set names neither `EncInsulation` nor `EncTransmuteEquipment`. `MASTER.CAS` gives the two
// enchantment ids, 76 and 69, and the two spell slots, `SInsulation = 252` and
// `STransmuteEquipment = 264`.
//
// The two take different routes, and the difference is the `CastingLocation` byte rather than
// anything about their effects. Insulation's 0 is the file legend's "overland and combat", so it
// is castable either way and the combat arm is a **modelling choice, not a record consequence**:
// the card carries one boolean and cannot say which arm made the write, and the two are
// indistinguishable downstream because both layers merge into the selector-0 aggregate that
// `b:insulation` reads. `discipline` is the precedent for the stronger form — it carries an
// `overland`/`combat` control for exactly this record shape — and is available if the
// distinction is ever wanted. What the overland half would change is the layer the duplicate
// test sees, which is why the choice is named at the step's provenance gap too. Transmute
// Equipment is `CastingLocation=1` — overland only, by the same legend — so it takes the overland
// route Sanctify, Spirit Link and Apotheosis already use: the generic overland store at
// `$005C4D79`, whose fragment admits precisely the two groups whose `SpellGroup - 1` is 0 or
// $0E, that is groups 1 and 15 (`F250.2.overland-store.reconstruction.md`), and then the OLSpell
// arm that does the spell's own writing. Group 15 is `SGUnitBuffNormalUnit`, whose gate reads
// the **permanent** `BaseUnits[].Fantastic` ($0053DC9A/$0053DCC5, `F264.1.evidence.md`), so a
// permanently Fantastic target refuses the cast and reaches neither of its arms.
const MODERN_C11_CAST_KEYS = Object.freeze(['insulation', 'transmuteEquipment']);
function modernC11KeyInScope(version, source, key) {
  if (!isWarlordVersion(version)) return false;
  // Both are enchantment-drawer controls with no innate half and no roster row: no unit in
  // `units_warlord.js` carries either ability, so only the marked context states a cast.
  if (source !== 'markedAbilities') return false;
  return MODERN_C11_CAST_KEYS.includes(key);
}
// The spell record supplies the admission; each key's writes are cited at its own steps.
function modernC11Evidence(key) {
  return 'Reference docs/Script source/Warlord 1.5.12.9/spells.ini; '
    + (key === 'transmuteEquipment'
      ? 'Reference docs/Caster binary/F250.2.overland-store.reconstruction.md; '
        + 'Reference docs/Caster binary/F264.1.evidence.md'
      : 'Reference docs/Caster binary/F250.2.combat.reconstruction.md; '
        + 'Reference docs/Caster binary/F264.1.evidence.md');
}
// G02.M: modern received/provided aura and owning-wizard context. CoM2/Warlord run Holy Bonus,
// Resistance to All / Prayermaster, Guiding Beacon, Divine Barrier, Soul Linker and Leadership as
// the region-e aura pass, and read the Guardian/Tactician player retorts in region c. Warlord adds
// the region-b Gods Play Dices combat-enchantment roll and the Lucky Star friendly-side aura.
// Every key here reaches the unit as a battlefield or wizard fact carried by the marked card
// context. Nine of them have no record bit at all; Holy Bonus and Resistance to All do, but that
// bit is the unit's OWN value on its native UnitT field, covered by NATIVE_INNATE_KEYS, so only
// the marked (received) half joins this scope. The scope is marked-only for that reason: a wizard
// fact stated as an innate flag is not a unit flag this executor may invent.
const MODERN_RECEIVED_AURA_KEYS = Object.freeze(['holyBonus', 'resistanceToAll']);
const MODERN_AURA_ABILITY_KEYS = Object.freeze([
  'guidingBeaconAura', 'divineBarrierAura', 'soulLinkerAura', 'prayermasterAura', 'leadershipAura',
]);
// Named deviation: Warlord's Tactician also grants First Strike / Negate First Strike through the
// post-chain applyTacticianWarlordEffects, and stats_origins.js carries no producer row for that
// half. The grant runs outside the stat chain and is reached identically by both execution paths,
// so qualifying the retort cannot move it; the missing census row is reported, not repaired here.
const MODERN_WIZARD_RETORT_KEYS = Object.freeze(['guardian', 'tactician']);
// Gods Play Dices is the per-unit EncDICE roll and Lucky Star the friendly-side enchantment scan;
// both exist only in the Warlord script set.
const MODERN_WIZARD_CONTEXT_KEYS = Object.freeze(['godsPlayDices', 'luckyStar']);
function modernAuraAbilityKeyInScope(version, source, key) {
  if (!isModernVersion(version)) return false;
  // These are side/wizard facts: only the marked context carries them.
  if (source !== 'markedAbilities') return false;
  if (MODERN_RECEIVED_AURA_KEYS.includes(key) || MODERN_AURA_ABILITY_KEYS.includes(key)
    || MODERN_WIZARD_RETORT_KEYS.includes(key)) return true;
  return isWarlordVersion(version) && MODERN_WIZARD_CONTEXT_KEYS.includes(key);
}
// Warlord's tactician PROVENANCE also names UnitCalcPre.CAS, but that span is the hero clawback,
// which this domain excludes; the binary locator is the whole qualified source for the nonhero arm.
function modernAuraAbilityEvidence(key) {
  return MODERN_WIZARD_CONTEXT_KEYS.includes(key)
    ? 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS'
    : 'Reference docs/Caster binary/Units.RecalculateUnits.pas';
}
function contextValueIsActive(value) {
  return value !== false && value !== '' && value !== 'none' && value != null
    && (typeof value !== 'number' || value !== 0);
}
// The stricter half, for a context key whose value is a **count**. Such a key reaches the
// derivation input as a string, so `'0'` is what a card with no Chaos Surge, no Node Aura and no
// stated ranged distance carries, and `contextValueIsActive` — written for the boolean globals —
// answers true for it. `unitCastDomain`'s `input:` loop has always applied this test before pushing
// a reason; `selectUnitCastExecution` must apply the same one, because the two answering
// differently is how a run selects a program whose closure it then fails to qualify. G03.D found
// that the hard way: selecting Chaos Surge on `contextValueIsActive` pulled 16 fixture sides onto
// the executor instead of the 2 that state the cell, with every suite green.
function contextValueStated(value) {
  return !!value && value !== 'none' && value !== '0';
}
function modernMovementCombatKeyInScope(version, key) {
  return isModernVersion(version)
    && (key === 'merging' || isWarlordVersion(version));
}
function modernMovementCombatEvidence(version, key) {
  const source = isWarlordVersion(version)
    ? 'Warlord 1.5.12.9' : 'CoM2 1.05.11 base';
  if (key === 'amplifier') {
    return 'Reference docs/Script source/CAS reference/Typedec.pas; '
      + 'Reference docs/Caster binary/Combat.AmplifiedDamage.pas';
  }
  if (['forester', 'mountaineer', 'waterWalking'].includes(key)) {
    return `Reference docs/Caster binary/F273.1e.reconstruction.md; Reference docs/Script source/${source}/MASTER.CAS`;
  }
  return `Reference docs/Script source/CAS reference/Typedec.pas; Reference docs/Script source/${source}/MASTER.CAS`;
}
function modernRageKeyInScope(version, key) {
  return isWarlordVersion(version) && key === 'rage';
}
function dosCastNativeFieldValues(seed, input) {
  const value = key => !!seed[key] || !!input.innateAbilities?.[key];
  let Attribs_1 = 0;
  for (const [key, bit] of Object.entries(DOS_CAST_NATIVE_ATTRIBS_1_BITS)) {
    if (value(key)) Attribs_1 |= bit;
  }
  let Attribs_2 = 0;
  for (const [key, bit] of Object.entries(DOS_CAST_NATIVE_ATTRIBS_2_BITS)) {
    if (key === 'holyBonus' || key === 'resistanceToAll'
      ? Number(seed[key] ?? input.innateAbilities?.[key] ?? 0) > 0 : value(key)) Attribs_2 |= bit;
  }
  let Abilities = 0;
  for (const [key, bit] of Object.entries(DOS_CAST_NATIVE_ABILITY_BITS)) {
    if (value(key)) Abilities |= bit;
  }
  return { Attribs_1, Attribs_2, Abilities };
}
// N01.a.D: these DOS selector values are views of the shared ranged-type byte. Doom Gaze's
// magnitude is the shared `doomGaze` record field; the two kill-gaze selectors are innate flags
// derived from the same type and are therefore admitted as one source group.
const DOS_CAST_GAZE_SELECTOR_KEYS = Object.freeze(['stoningGaze', 'deathGaze', 'doomGaze']);
function dosGazeSelectorMatchesSharedType(input, key) {
  // Doom Gaze is also a native stat field when the record has no type-104 byte; the DOS
  // derivation reads that field directly. The two kill-gaze selectors, however, are flags of the
  // shared ranged type and cannot coexist with a conventional or nonmatching type.
  if (key === 'doomGaze') return true;
  const type = input.rtbType;
  return key === 'stoningGaze'
    ? type === 'gaze_stoning' || type === 'gaze_multiple'
    : type === 'gaze_death' || type === 'gaze_multiple';
}
function dosCastAbilityIsActive(value) {
  return value !== false && value !== '' && value !== 'none' && value != null;
}
// F310: the native kill-gaze field a card value becomes. 100 is the engine's absence sentinel
// for `deathgaze` and `stoninggaze` (`Combat.AttackAndWallHelpers.pas`), and everything else -
// including 0 and the ordinary negatives - is a stated save modifier. An unticked `numcheck`
// reaches here as `null` and is the absence; anything else must be a number, because the field
// is an argument to `ResistanceRoll` and a non-number there is not an engine state
// (CLAUDE.md, *Fail-loud on out-of-range values*).
const MODERN_CAST_GAZE_ABSENT = 100;
function nativeKillGazeField(value) {
  if (value === null || value === undefined) return MODERN_CAST_GAZE_ABSENT;
  const number = Number(value);
  if (!Number.isInteger(number)) {
    throw new Error(`modern cast: kill-gaze card value ${JSON.stringify(value)} is not an integer `
      + 'save modifier; state an integer or leave the control unticked');
  }
  return number;
}

function nativeAbilityIsActive(value) {
  return typeof value === 'number' ? value !== 0 : dosCastAbilityIsActive(value);
}
function dosCastRiderMagnitude(seed, input) {
  const innate = input.innateAbilities || {};
  const candidates = [
    innate.spec_att_attrib, innate.Spec_Att_Attrib,
    innate.stoningTouch, innate.deathTouch, innate.lifeSteal, innate.poison,
    innate.stoningGaze, innate.deathGaze, innate.doomGaze,
    innate.holyBonus, innate.resistanceToAll,
    seed.spec_att_attrib, seed.Spec_Att_Attrib,
    seed.stoningTouch, seed.deathTouch, seed.lifeSteal, seed.poison,
    seed.stoningGaze, seed.deathGaze, seed.doomGaze,
    seed.holyBonus, seed.resistanceToAll,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate !== 0) {
      return Math.abs(candidate);
    }
  }
  if (['gaze_stoning', 'gaze_death', 'gaze_multiple'].includes(input.rtbType)) {
    return Math.abs(Number(input.rtb) || 0);
  }
  return 0;
}
function dosCastRiderRecord(seed, input) {
  const innate = input.innateAbilities || {};
  let attack_attributes = 0;
  for (const [key, bit] of Object.entries(DOS_CAST_RIDER_ATTRIBUTE_BITS)) {
    if (nativeAbilityIsActive(innate[key]) || nativeAbilityIsActive(seed[key])) {
      attack_attributes |= bit;
    }
  }
  return {
    attack_attributes,
    Spec_Att_Attrib: dosCastRiderMagnitude(seed, input),
    Poison_Strength: 0,
  };
}
function castInnateAbilities(input) {
  const innate = { ...(input.innateAbilities || {}) };
  const race = unitIdentityRecordSeed(input).race;
  if (race === 'Death' && isMoM131Version(input.version)) {
    innate.deathImmunity = true;
  } else if (race === 'Death' && isMoMCPVersion(input.version)) {
    innate.deathImmunity = true;
    innate.coldImmunity = true;
    innate.illusionImmunity = true;
    innate.poisonImmunity = true;
  }
  return innate;
}
function projectDosNativeAbilityFields(state) {
  const record = state.calculated;
  const setBits = (current, bits, values) => Object.entries(bits).reduce(
    (result, [key, bit]) => values[key] ? result | bit : result & ~bit, current);
  record.Attribs_1 = setBits(requiredCastField(record, 'Attribs_1', 'calculated'),
    DOS_CAST_NATIVE_ATTRIBS_1_BITS, record);
  record.Attribs_2 = setBits(requiredCastField(record, 'Attribs_2', 'calculated'),
    DOS_CAST_NATIVE_ATTRIBS_2_BITS, record);
  record.Abilities = setBits(requiredCastField(record, 'Abilities', 'calculated'),
    DOS_CAST_NATIVE_ABILITY_BITS, record);
  record.attack_attributes = setBits(requiredCastField(record, 'attack_attributes', 'calculated'),
    DOS_CAST_NATIVE_ATTACK_BITS, record);
}
// T07.D: the DOS loadout's native carriers. One training-site write supplies both — Create_Unit
// stores `City_Best_Weapon`'s 0..3 result straight into `_UNITS[].mutations`, and CoM 1 alone
// additionally sets `UE_ORIHALCON` from that same call's high byte. Everything downstream reads
// those carriers rather than a material name: the constructor re-reads
// `mutations & UM_WEAPON_QUALITY_MASK` for its `Weapon_Plus1 = quality + 1`, and
// `BU_Apply_Specials` consumes the enchantment bit for Orihalcon's Resistance and magic-ranged
// writes. The quality is taken from the material the positioned training steps left on the
// record, so `weaponEligibleAt` and `armorTrainingInputAt` remain the only eligibility tests;
// no gate is introduced here. MoM has no armour material at all, which is why the enchantment
// half is CoM 1's alone (`UE_ORIHALCON` is its alias for MoM's Giant Strength slot).
const DOS_CAST_WEAPON_QUALITY = Object.freeze({ magic: 1, mithril: 2, adamantium: 3 });
const DOS_CAST_ORIHALCON_ENCHANTMENT = 0x08000000;
// The three T07 card inputs. Level and weapon material are persistent record fields in all five
// builds; the armour material exists only where the engine has a block to read it, which is every
// build but MoM — `UE_ORIHALCON` is CoM 1's alias for the slot MoM spends on Giant Strength, and
// `Caster.exe` reads `U.EnchantmentFlags[EncOrihalcon]` ($005A0E4B). That is the same rule
// `versionHasArmorQuality` states for the control, and this is its cast-scope reader (T07.D/T07.M).
//
// T07.M adds the modern half. Where the DOS builds needed carriers written for them, the modern
// record already carries all three values in the fields its own steps read: `Units[i].level`,
// which `a:baseCopy` copies out of `B.level` for `c:level`, and the `weaponMaterial` /
// `armorMaterial` scalars that are the calculator's single representation of the permanent
// `EncMagic`/`EncMithril`/`EncAdamant` triple at $00598D91 and of `EncOrihalcon` at $005A0E4B
// (`training:weaponQuality`, `training:armorQuality`, `stats_sequence.js`). `pilot.prepare` runs
// those three positioned training steps into the permanent record before recalculation copies it,
// so the modern half needs no projection step of its own — no second carrier is introduced beside
// the scalar the whole chain already reads.
const LOADOUT_KEYS = Object.freeze(['level', 'weapon', 'armor']);
function loadoutKeyInScope(version, key) {
  if (!LOADOUT_KEYS.includes(key)) return false;
  return key === 'armor' ? !isMoMVersion(version) : true;
}
// `normal` is each control's "no material / unpromoted" member, which is the value a unit ships
// with rather than a stated loadout, so it does not itself open the domain.
function loadoutValueStated(value) {
  return contextValueIsActive(value) && value !== 'normal';
}
function projectDosTrainingLoadoutFields(state) {
  const record = state.persistent;
  const material = requiredCastField(record, 'weaponMaterial', 'persistent DOS loadout record');
  const quality = material === 'normal' ? 0 : DOS_CAST_WEAPON_QUALITY[material];
  if (quality === undefined) {
    throw new Error(`cast execution: DOS weapon material ${JSON.stringify(material)} is not one of `
      + `normal/${Object.keys(DOS_CAST_WEAPON_QUALITY).join('/')}`);
  }
  const armor = requiredCastField(record, 'armorMaterial', 'persistent DOS loadout record');
  if (armor !== 'normal' && armor !== 'orihalcon') {
    throw new Error(`cast execution: DOS armor material ${JSON.stringify(armor)} is not one of `
      + 'normal/orihalcon');
  }
  // Both carriers are read before the write rather than inside it: a record missing either one
  // would otherwise read as 0 through the bit arithmetic and silently drop the flags already
  // standing there, which is the defaulting the fail-loud rule exists to prevent.
  const priorMutations = requiredCastField(record, 'mutations', 'persistent DOS loadout record');
  const priorEnchantments = requiredCastField(record, 'enchantments', 'persistent DOS loadout record');
  // STAT-FORMULA[dos.training.loadoutRecord]
  // PROVENANCE[dos.training.loadoutRecord]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; gap=the training-site Create_Unit/City_Best_Weapon loadout write has no reviewed anchor manifest entry; pointer=Reference docs/DOS reconstructed/unitcalc.c
  castRecordOperation(state, 'dos.training.loadoutRecord', 'training', record,
    ['mutations', 'enchantments'], u => {
      // The reconstruction assigns the whole byte (`mutations = (uint8_t)best_weapon`) because
      // its write is at unit creation, where the byte is still zero. Here it is not: the cast
      // seed can already carry UM_UNDEAD, and the Chaos Channels bits arrive later, so only the
      // quality field is replaced. Restoring the assignment would clear a stated Undead unit's
      // mutation the moment it also stated a weapon material.
      u.mutations = ((priorMutations & ~0x03) | quality) >>> 0;
      if (isCoM1Version(state.version) && armor === 'orihalcon') {
        u.enchantments = (priorEnchantments | DOS_CAST_ORIHALCON_ENCHANTMENT) >>> 0;
      }
    }, null, 'persistent');
}
// PROVENANCE[castDosLoadProjection]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; gap=larger record and input projections remain with the F279.4 migration census; pointer=Reference docs/DOS reconstructed/unitcalc.c
function prepareDosBattleProjection(state) {
  if (isModernVersion(state.version)) throw new Error('DOS load requested for modern records');
  const prefix = requiredCastField(state.template, 'battlePrefix', 'template');
  const identity = {};
  const projectedPrefix = copyCastRecord(prefix);
  for (const field of DOS_CAST_IDENTITY_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(projectedPrefix, field)) {
      identity[field] = copyCastRecord(projectedPrefix[field]);
      delete projectedPrefix[field];
    }
  }
  const clears = ['Combat_Effects', 'toHitMelee', 'toHitRtb', 'toHit', 'toBlk',
    'Weapon_Plus1', 'melee_attack_attributes', 'ranged_attack_attributes', 'item_enchantments',
    'Extra_Hits', 'Web_HP', 'enchantments', 'Suppression', 'mana_max', 'Item_Charges', 'Poison_Strength'];
  const fields = [...new Set([...Object.keys(prefix), ...clears, 'damage', 'unit_idx', 'controller_idx'])];
  // STAT-FORMULA[dos.load.typeImportAndClears]
  // PROVENANCE[dos.load.typeImportAndClears]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:35:3a36ea116663d45030e994b2 | Reference docs/DOS reconstructed/unitcalc.c@span:35:8b6660e9e9beb002edce5037 | Reference docs/DOS reconstructed/unitcalc.c@span:35:e88bafc90de1a9aa7fda5845 | Reference docs/DOS reconstructed/unitcalc.c@span:35:17c7d66eebb40847aa258d3d | Reference docs/DOS reconstructed/unitcalc.c@span:35:6d578794244e9d701dfb72b4
  castRecordOperation(state, 'dos.load.typeImportAndClears', 'template', state.calculated, fields, () => {
    Object.assign(state.calculated, identity, projectedPrefix);
    for (const field of clears) state.calculated[field] = 0;
    // To Block is a percentage projection of the native zero offset.
    state.calculated.toBlk = 30;
    state.calculated.damage = [0, 0, 0];
    state.calculated.unit_idx = requiredCastField(state.persistent, 'unit_idx', 'persistent');
    state.calculated.controller_idx = requiredCastField(state.persistent, 'owner_idx', 'persistent');
  });
}

// D41 imports regular damage AFTER the constructor. Damage-dependent figure/HP work belongs
// to the load suffix implementation; it must not be replaced by a second constructor.
// PROVENANCE[castDosRegularDamage]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; gap=larger record and input projections remain with the F279.4 migration census; pointer=Reference docs/DOS reconstructed/unitcalc.c
function importDosRegularDamage(state) {
  // STAT-FORMULA[dos.load.regularDamage]
  // PROVENANCE[dos.load.regularDamage]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:35:9bd0881b716049baa02c6cbe | Reference docs/DOS reconstructed/unitcalc.c@span:35:f921d08cb5c1ffe7cd0d3b97
  castRecordOperation(state, 'dos.load.regularDamage', 'template', state.calculated, ['damage'], () => {
    state.calculated.damage = [requiredCastField(state.persistent, 'Damage', 'persistent'),
      state.calculated.damage[1], state.calculated.damage[2]];
  });
}

// P8.1 / F277.1: mutation and enchantment arguments are saved at different source positions.
// The supplied intervals must include their complete qualified writes. Holy Weapon is inline
// before Specials in 1.31; its later-build consumer belongs inside the shared Specials routine.
// PROVENANCE[castDosConstructorArguments]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; gap=larger record and input projections remain with the F279.4 migration census; pointer=Reference docs/DOS reconstructed/unitcalc.c
function runDosConstructor(state, routines, request = null) {
  const mutations = requiredCastField(state.persistent, 'mutations', 'persistent');
  invokeCastRoutine(state, routines, 'dos.constructor.toMask', { mutations }, request);
  // The constructor's mutation argument is the native source for c:undead. Keep it on the
  // calculated record as well as the persistent record so the positioned classifier reads the
  // same UM_UNDEAD bit that DOS Specials received.
  // PROVENANCE[dos.constructor.mutationRead]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; gap=the constructor carries its mutation argument into the battle-unit record; pointer=Reference docs/DOS reconstructed/unitcalc.c
  castRecordOperation(state, 'dos.constructor.mutationRead', 'a', state.calculated,
    ['mutations'], () => { state.calculated.mutations = mutations; }, request);
  // STAT-FORMULA[dos.constructor.itemLandLinkClear]
  // PROVENANCE[dos.constructor.itemLandLinkClear]: VERIFIED versions=com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:29:1def85f7c183f5384e6d014b
  if (isCoM1Version(state.version)) castRecordOperation(state, 'dos.constructor.itemLandLinkClear', 'a',
    state.calculated, ['item_enchantments'], () => { state.calculated.item_enchantments &= ~0x80; }, request);
  const enchantments = (requiredCastField(state.persistent, 'enchantments', 'persistent')
    | requiredCastField(state.calculated, 'item_enchantments', 'calculated')) >>> 0;
  const args = { enchantments, mutations };
  invokeCastRoutine(state, routines, 'dos.constructor.maskToSpecials', args, request);
  invokeCastRoutine(state, routines, 'dos.specials', args, request);
  invokeCastRoutine(state, routines, 'dos.constructor.afterSpecials', args, request);
  if (routines['dos.constructor.hp']) invokeCastRoutine(state, routines, 'dos.constructor.hp', {
    enchantments: requiredCastField(state.persistent, 'enchantments', 'persistent'),
  }, request);
}

// PROVENANCE[castDosBattlefieldArguments]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; gap=larger record and input projections remain with the F279.4 migration census; pointer=Reference docs/DOS reconstructed/unitcalc.c
function runDosBattlefield(state, routines, request = null) {
  invokeCastRoutine(state, routines, 'dos.battlefield.toMutationRead', {}, request);
  const savedMutations = requiredCastField(state.persistent, 'mutations', 'persistent');
  invokeCastRoutine(state, routines, 'dos.battlefield.toMask', { mutations: savedMutations }, request);
  const enchantments = (requiredCastField(state.calculated, 'enchantments', 'calculated')
    & ~requiredCastField(state.persistent, 'enchantments', 'persistent')) >>> 0;
  invokeCastRoutine(state, routines, 'dos.specials', {
    enchantments, mutations: isMoM131Version(state.version) ? savedMutations : 0,
  }, request);
  invokeCastRoutine(state, routines, 'dos.battlefield.afterSpecials', {}, request);
  if (routines['dos.battlefield.hp']) invokeCastRoutine(state, routines, 'dos.battlefield.hp', {
    enchantments: (state.persistent.enchantments | state.calculated.enchantments
      | state.calculated.item_enchantments) >>> 0,
  }, request);
  if (Object.prototype.hasOwnProperty.call(state.calculated, 'Attribs_1')) {
    projectDosNativeAbilityFields(state);
  }
}

function initializeDosCastState(state, routines) {
  // The low-level routine harness supplies a deliberately partial battle prefix. Production DOS
  // records always carry the identity group from the pilot seed, which is the boundary that opts
  // into this complete base-record contract.
  const productionRecord = state.template.battlePrefix
    && Object.prototype.hasOwnProperty.call(state.template.battlePrefix, 'race');
  if (productionRecord) {
    for (const field of DOS_CAST_BASE_RECORD_FIELDS) {
      requiredCastField(state.persistent, field, 'persistent DOS base record');
    }
    for (const field of DOS_CAST_SHARED_ATTACK_FIELDS) {
      requiredCastField(state.persistent, field, 'persistent DOS shared attack record');
    }
    for (const field of DOS_CAST_BLOCK_FIELDS) {
      requiredCastField(state.persistent, field, 'persistent DOS block record');
    }
    for (const field of DOS_CAST_RIDER_RECORD_FIELDS) {
      requiredCastField(state.persistent, field, 'persistent DOS rider record');
    }
    requiredCastField(state.template, 'toHit', 'template DOS To-Hit byte');
  }
  prepareDosBattleProjection(state);
  // D41's poison extraction is part of Load_Battle_Unit's suffix and precedes construction:
  // preserve the native shared magnitude for touch readers while copying the loop count to its
  // dedicated battle-unit field.
  // PROVENANCE[dos.load.poisonRiderFields]: UNVERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; gap=no reviewed anchor manifest entry; pointer=Reference docs/DOS reconstructed/unitcalc.c
  if (productionRecord) castRecordOperation(state, 'dos.load.poisonRiderFields', 'template',
    state.calculated, DOS_CAST_RIDER_RECORD_FIELDS, () => {
      const attributes = requiredCastField(state.calculated, 'attack_attributes', 'calculated');
      const magnitude = requiredCastField(state.calculated, 'Spec_Att_Attrib', 'calculated');
      state.calculated.Poison_Strength = (attributes & DOS_CAST_RIDER_ATTRIBUTE_BITS.poison)
        ? magnitude : 0;
    });
  invokeCastRoutine(state, routines, 'dos.load.beforeConstructor');
  runDosConstructor(state, routines);
  // STAT-FORMULA[dos.load.currentMana]
  // PROVENANCE[dos.load.currentMana]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:7:5d659d7c4cfb6468ad57a977
  castRecordOperation(state, 'dos.load.currentMana', 'template', state.calculated, ['mana'], () => {
    state.calculated.mana = requiredCastField(state.calculated, 'mana_max', 'calculated');
  });
  importDosRegularDamage(state);
  invokeCastRoutine(state, routines, 'dos.load.afterDamage');
  // Fresh combat composition approved in F279.2, not claimed as 1.31's load-wrapper sequence.
  invokeCastRoutine(state, routines, 'dos.initial.externalContext');
  runDosBattlefield(state, routines);
}

// P1/P1.1 class-1/15 continuation, and independently F325's Mind Storm continuation: CoM
// aggregation precedes its rebuild; MoM/CP run the local constructor and battlefield calls
// directly. The opaque calls around the evidenced Mind Storm store establish no additional
// calculator-modelled write and therefore add no invented step here.
function continueDosCombatCast(state, routines, request) {
  if (isCoM1Version(state.version)) invokeCastRoutine(state, routines, 'dos.cast.aggregation',
    { slots: state.external.modeledUnitCount }, request);
  runDosConstructor(state, routines, request);
  runDosBattlefield(state, routines, request);
}

// F323's Black Sleep continuation differs from the common DOS cast continuation. MoM 1.31 and
// CP 1.60 locally reconstruct the battle unit and apply battlefield effects after the successful
// store; CoM 1 exits the reconstructed local extent after three opaque calls and performs neither
// local pass. The direct status=4 and movement=0 writes, the post-pass movement preservation, and
// CP/CoM's later movement-flag clear are outside the calculator's combat-stat/output domain. The
// opaque calls have no established calculator-modelled write, so this function does not invent
// one. The Combat_Effects bit itself remains live for every out-of-chain reader without a rebuild.
function continueDosBlackSleepCast(state, routines, request) {
  if (isCoM1Version(state.version)) return;
  runDosConstructor(state, routines, request);
  runDosBattlefield(state, routines, request);
}

// F324's successful Vertigo tail has the same visible version split as Black Sleep, but it is
// independently evidenced: the three calls common to every build remain opaque and establish no
// calculator-modelled write. MoM 1.31 and CP 1.60 then call BU_Construct and
// BU_Apply_Battlefield_Effects; CoM 1 exits the local extent without aggregation or either pass.
// Byte +0x07 preservation surrounds the MoM calls in the binary, but movement is outside the
// calculator's model, so there is no state here to snapshot or restore.
function continueDosVertigoCast(state, routines, request) {
  if (isCoM1Version(state.version)) return;
  runDosConstructor(state, routines, request);
  runDosBattlefield(state, routines, request);
}

// R5.1a $59997D..$599C2D: eligibility, incoming movement, complete projected-record copy,
// then clear EncMagic and self-inclusively merge base/item/combat/overland flag layers.
// PROVENANCE[castModernUnitFilter]: UNVERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; gap=larger record and input projections remain with the F279.4 migration census; pointer=Reference docs/Caster binary/Units.RecalculateUnits.pas
function modernUnitInRecalculation(base, args) {
  if (requiredCastField(base, 'dead', 'BaseUnits')) return false;
  if (args.com && !requiredCastField(base, 'incombat', 'BaseUnits')) return false;
  return args.tax === -1 || (requiredCastField(base, 'plane', 'BaseUnits') === args.tap
    && requiredCastField(base, 'overlandx', 'BaseUnits') === args.tax
    && requiredCastField(base, 'overlandy', 'BaseUnits') === args.tay);
}

// PROVENANCE[castModernResetMerge]: UNVERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; gap=larger record and input projections remain with the F279.4 migration census; pointer=Reference docs/Caster binary/Units.RecalculateUnits.pas
function resetModernUnitProjection(base, calculated) {
  // Movement can be opaque only if no qualified modeled reader needs it. Preserve that
  // absence explicitly, rather than inventing zero before the engine's read-before-copy.
  const savedMovement = Object.prototype.hasOwnProperty.call(calculated, 'combatmaxmoves')
    ? { known: true, value: calculated.combatmaxmoves } : { known: false };
  for (const field of Object.keys(calculated)) delete calculated[field];
  Object.assign(calculated, copyCastRecord(base));
  mergeModernEnchantmentFlags(calculated);
  return savedMovement;
}

// Shared merge implementation; both callers identify their own source position.
function mergeModernEnchantmentFlags(record) {
  const aggregate = requiredCastField(record, 'EnchantmentFlags', 'Units');
  aggregate.EncMagic = false;
  mergeModernEnchantmentSources(record);
}

// The later equipment merge repeats the four-source OR without the entry's EncMagic clear.
function mergeModernEnchantmentSources(record) {
  const aggregate = requiredCastField(record, 'EnchantmentFlags', 'Units');
  const layers = ['ItemEnchantmentFlags', 'CombatEnchantmentFlags', 'OverlandEnchantmentFlags']
    .map(field => requiredCastField(record, field, 'Units'));
  // The qualified field projection includes every modeled flag in any supplied layer.
  const flags = new Set([Object.keys(aggregate), ...layers.map(Object.keys)].flat());
  for (const flag of flags) aggregate[flag] = !!(aggregate[flag] || layers.some(layer => layer[flag]));
}

function runModernRecalculation(state, routines, args, request = null) {
  const bases = requiredCastField(state.persistent, 'units', 'persistent');
  const units = requiredCastField(state.calculated, 'units', 'calculated');
  const previousMovement = [];
  invokeCastRoutine(state, routines, 'modern.recalculate.entry', args, request);
  for (let slot = 0; slot < bases.length; slot++) {
    if (!modernUnitInRecalculation(bases[slot], args)) continue;
    if (!units[slot]) throw new Error(`cast execution: missing calculated unit slot ${slot}`);
    const fields = [...new Set([...Object.keys(units[slot]), ...Object.keys(bases[slot])])];
  // STAT-FORMULA[modern.recalculate.baseCopyAndMerge]
  // PROVENANCE[modern.recalculate.baseCopyAndMerge]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:35:3ec46b9d955eaba67e943769 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:35:3297b91de9254d6ef10e39a8
    castRecordOperation(state, 'modern.recalculate.baseCopyAndMerge', 'a', units[slot], fields,
      () => { previousMovement[slot] = resetModernUnitProjection(bases[slot], units[slot]); }, request, `Units[${slot}]`,
      { boundary: true, sourceId: 'baseCopy', sourceLabel: 'Calculated record seeded from the permanent record' });
    invokeCastRoutine(state, routines, 'modern.recalculate.firstLoop',
      { ...args, slot }, request);
  }
  invokeCastRoutine(state, routines, 'modern.recalculate.auraBoundary', args, request);
  // The later loop owns its own versioned eligibility/read rules. Do not reuse the first
  // loop filter or manufacture an army to satisfy its aura dependencies.
  invokeCastRoutine(state, routines, 'modern.recalculate.secondLoop', { ...args, previousMovement }, request);
}

// P2's known combat store tail ($5CBBCD, $5CBBDC). This is entered only after
// a qualified handler admits and writes the cast; script effects remain version-specific.
function continueModernCombatCast(state, routines, request) {
  invokeCastRoutine(state, routines, 'modern.cast.script', {}, request);
  runModernRecalculation(state, routines, { com: true, tap: -1, tax: -1, tay: -1 }, request);
}

// F333: the modern group-1 unit-cast admission, for every handler whose test is exactly this one.
// `ValidUnitSpellTarget` reads `owner` from the calculated record ($0053DBEA, $0053DC67) and the
// two cast-source layers from the permanent record ($0053E050, $0053E090)
// (`Reference docs/Caster binary/F264.1.evidence.md`, field table). The caller reads `current` and
// `permanent` itself, so each handler keeps its own recorded admission-read order; the caster is
// read here, after both, where every caller already read it. A handler whose test adds any other
// term - a group-15 or group-16 target predicate, an immunity, a slot test, a different carrier -
// does not call this, and no such term is to be added here.
function modernGroup1Admission(read, current, permanent, flag, occupiedReason,
  admittedReason = 'friendly group-1 target with an empty cast source') {
  if (typeof flag !== 'string' || !flag) {
    throw new Error(`modern group-1 admission: enchantment flag ${flag}; expected a flag name`);
  }
  if (current.owner !== read('external', 'caster')) {
    return { admitted: false, reason: 'current owner is not the caster' };
  }
  const present = permanent.OverlandEnchantmentFlags[flag] || permanent.CombatEnchantmentFlags[flag];
  return { admitted: !present, reason: present ? occupiedReason : admittedReason };
}

// COSpell's SRust arm clears the permanent aggregate after its own resistance test. The
// calculator's one marked Rust control represents both successful resistance tests: the cast
// application that stores combat EncRust and this script-local roll. Keep each source store as a
// separate step so the native order and the material projections remain visible in the trace.
//
// The nine clears are consecutive lines of the same `SRust` arm, and each carries its own
// citation to it — the span `PROVENANCE[rust:material]` (`stats_sequence.js`) already cites for
// the weapon-material half of the same block. They are written out rather than built by a loop
// because a citation binds to a literal step id, which is the shape the Apotheosis clears below
// already have. They carried no citation of their own until T07.M, which is when they first
// reached the canonical version-scope registry: the sweep states a loadout on every unit it
// visits, and a stated loadout forced whole-run flat fallback until that row admitted it.
function rustPermanentClearSteps(request) {
  if (!request || request.key !== 'rust') return [];
  // The four material flags clear the matching scalar with them, and only where that scalar still
  // holds the material this flag stands for: the clear is per flag in the script too.
  const material = (flag, scalar, value) => ({
    sourceId: 'rust', sourceLabel: 'Rust', phase: 'debuffs', destination: 'BaseUnits[0]',
    writes: ['EnchantmentFlags', scalar], recordValues: true,
    apply: u => {
      u.EnchantmentFlags[flag] = false;
      if (u[scalar] === value) u[scalar] = 'normal';
    },
  });
  const flagOnly = flag => ({
    sourceId: 'rust', sourceLabel: 'Rust', phase: 'debuffs', destination: 'BaseUnits[0]',
    writes: ['EnchantmentFlags'], recordValues: true,
    apply: u => { u.EnchantmentFlags[flag] = false; },
  });
  return [
    // STAT-FORMULA[rust:clear:EncMagic]
    // PROVENANCE[rust:clear:EncMagic]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the nine SRust-arm permanent clears have no reviewed anchor manifest entry of their own. The COSpell.CAS span cited by PROVENANCE[rust:material] covers the same arm but was reviewed for the weapon-material projection rather than for these nine writes; pointer=Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS
    statStep({ id: 'rust:clear:EncMagic', ...material('EncMagic', 'weaponMaterial', 'magic') }),
    // STAT-FORMULA[rust:clear:EncMithril]
    // PROVENANCE[rust:clear:EncMithril]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the nine SRust-arm permanent clears have no reviewed anchor manifest entry of their own. The COSpell.CAS span cited by PROVENANCE[rust:material] covers the same arm but was reviewed for the weapon-material projection rather than for these nine writes; pointer=Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS
    statStep({ id: 'rust:clear:EncMithril', ...material('EncMithril', 'weaponMaterial', 'mithril') }),
    // STAT-FORMULA[rust:clear:EncAdamant]
    // PROVENANCE[rust:clear:EncAdamant]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the nine SRust-arm permanent clears have no reviewed anchor manifest entry of their own. The COSpell.CAS span cited by PROVENANCE[rust:material] covers the same arm but was reviewed for the weapon-material projection rather than for these nine writes; pointer=Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS
    statStep({ id: 'rust:clear:EncAdamant', ...material('EncAdamant', 'weaponMaterial', 'adamantium') }),
    // STAT-FORMULA[rust:clear:EncOrihalcon]
    // PROVENANCE[rust:clear:EncOrihalcon]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the nine SRust-arm permanent clears have no reviewed anchor manifest entry of their own. The COSpell.CAS span cited by PROVENANCE[rust:material] covers the same arm but was reviewed for the weapon-material projection rather than for these nine writes; pointer=Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS
    statStep({ id: 'rust:clear:EncOrihalcon', ...material('EncOrihalcon', 'armorMaterial', 'orihalcon') }),
    // STAT-FORMULA[rust:clear:EncTransmuteEquipment]
    // PROVENANCE[rust:clear:EncTransmuteEquipment]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the nine SRust-arm permanent clears have no reviewed anchor manifest entry of their own. The COSpell.CAS span cited by PROVENANCE[rust:material] covers the same arm but was reviewed for the weapon-material projection rather than for these nine writes; pointer=Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS
    statStep({ id: 'rust:clear:EncTransmuteEquipment', ...flagOnly('EncTransmuteEquipment') }),
    // STAT-FORMULA[rust:clear:EncResistElements]
    // PROVENANCE[rust:clear:EncResistElements]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the nine SRust-arm permanent clears have no reviewed anchor manifest entry of their own. The COSpell.CAS span cited by PROVENANCE[rust:material] covers the same arm but was reviewed for the weapon-material projection rather than for these nine writes; pointer=Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS
    statStep({ id: 'rust:clear:EncResistElements', ...flagOnly('EncResistElements') }),
    // STAT-FORMULA[rust:clear:EncElementalArmor]
    // PROVENANCE[rust:clear:EncElementalArmor]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the nine SRust-arm permanent clears have no reviewed anchor manifest entry of their own. The COSpell.CAS span cited by PROVENANCE[rust:material] covers the same arm but was reviewed for the weapon-material projection rather than for these nine writes; pointer=Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS
    statStep({ id: 'rust:clear:EncElementalArmor', ...flagOnly('EncElementalArmor') }),
    // STAT-FORMULA[rust:clear:EncFlameBlade]
    // PROVENANCE[rust:clear:EncFlameBlade]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the nine SRust-arm permanent clears have no reviewed anchor manifest entry of their own. The COSpell.CAS span cited by PROVENANCE[rust:material] covers the same arm but was reviewed for the weapon-material projection rather than for these nine writes; pointer=Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS
    statStep({ id: 'rust:clear:EncFlameBlade', ...flagOnly('EncFlameBlade') }),
    // STAT-FORMULA[rust:clear:EncGuardianWind]
    // PROVENANCE[rust:clear:EncGuardianWind]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the nine SRust-arm permanent clears have no reviewed anchor manifest entry of their own. The COSpell.CAS span cited by PROVENANCE[rust:material] covers the same arm but was reviewed for the weapon-material projection rather than for these nine writes; pointer=Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS
    statStep({ id: 'rust:clear:EncGuardianWind', ...flagOnly('EncGuardianWind') }),
  ];
}

// C06.M.c. `COSpell.CAS`'s `SRevenant` arm, run by the combat common tail after the generic
// store and before its recalculation: `SETENCHANTMENTFLAG(TU,EncUndead,1,1)` is the permanent
// record's generic layer (selector 1). The write is the one the flat path already positions as
// `revenant:undeadCast`, so this reuses that step rather than spelling the store a second time.
function revenantScriptSteps(version, request) {
  if (!request || request.key !== 'revenant') return [];
  const step = permanentCastFlagSteps(version, { revenant: true }, true)
    .find(candidate => candidate.id === 'revenant:undeadCast');
  if (!step) throw new Error(`revenant: no permanent EncUndead store step in ${version}`);
  return [{ ...step, destination: 'BaseUnits[0]' }];
}

// C06.M.d. `OLSpell.CAS`'s `SVampirism` arm, run by the overland continuation after the local
// recalculation: permanent generic EncUndead, then the overland EncVampirism the generic store set
// is cleared and the permanent generic EncVampirism set. Every write is selector 1, the base unit
// (`CAS reference/Scripts.TXT`, `SETENCHANTMENTFLAG U,F,B,X`), so the three land on
// `BaseUnits[0]` and the calculated record sees them only through the next pass's copy and merge.
function vampirismOverlandScriptSteps(version) {
  const undead = permanentCastFlagSteps(version, { vampirism: true }, true)
    .find(candidate => candidate.id === 'vampirism:undeadCast');
  if (!undead) throw new Error(`vampirism: no permanent EncUndead store step in ${version}`);
  return [
    { ...undead, destination: 'BaseUnits[0]' },
    // STAT-FORMULA[vampirism:script:clearOverlandSource]
    // PROVENANCE[vampirism:script:clearOverlandSource]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:8:ae3d8dc66781e869d83acbaa
    statStep({ id: 'vampirism:script:clearOverlandSource', sourceId: 'vampirism',
      sourceLabel: 'Vampirism', phase: 'buffs', destination: 'BaseUnits[0]',
      writes: ['OverlandEnchantmentFlags'], recordValues: true,
      apply: u => { u.OverlandEnchantmentFlags.EncVampirism = false; } }),
    // STAT-FORMULA[vampirism:script:persistentSource]
    // PROVENANCE[vampirism:script:persistentSource]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:8:ae3d8dc66781e869d83acbaa
    statStep({ id: 'vampirism:script:persistentSource', sourceId: 'vampirism',
      sourceLabel: 'Vampirism', phase: 'buffs', destination: 'BaseUnits[0]',
      writes: ['EnchantmentFlags'], recordValues: true,
      apply: u => { u.EnchantmentFlags.EncVampirism = true; } }),
  ];
}

// C12.M: Rebuild's OLSpell arm, `TU` the target, every write selector 1 (the permanent record,
// `Scripts.TXT` SETSTAT: "when B=1, this sets the base stat"). The first two lines are the same
// clear-then-set pair Spirit Link's and Vampirism's arms make; the six below run only for a
// non-hero (`IF (ISHERO(TU)=0)`), and the hero half is `UnitCalcPre.CAS!NOHEROAUGMENT!`'s
// per-pass calculated re-application, which B01.Mh/H01 own. One step per engine write.
// `SCustomAttribute` is one Custom19 scalar (Warlord `MASTER.CAS`: 1 = Mechanical, 2 = Clergy,
// 3 = Tangling Root), so storing 1 into it also ends a permanent Clergy value; the record keeps
// the scalar as two booleans, and the step writes both.
// The logical field names (`deathImmunity`, `illusionImmunity`, `armorPiercing`) are the ones
// the record's other writers use and the native projection (`stats.js`) reads first.
function rebuildOverlandScriptSteps() {
  const nonHero = u => !u.ishero;
  const common = { sourceId: 'rebuild', sourceLabel: 'Rebuild', phase: 'buffs',
    destination: 'BaseUnits[0]', recordValues: true };
  return [
    // STAT-FORMULA[rebuild:script:clearOverlandSource]
    // PROVENANCE[rebuild:script:clearOverlandSource]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:13:cd5b95676a7928d0fa134508
    statStep({ id: 'rebuild:script:clearOverlandSource', ...common, writes: ['OverlandEnchantmentFlags'],
      apply: u => { u.OverlandEnchantmentFlags.EncRebuild = false; } }),
    // STAT-FORMULA[rebuild:script:persistentSource]
    // PROVENANCE[rebuild:script:persistentSource]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:13:cd5b95676a7928d0fa134508
    statStep({ id: 'rebuild:script:persistentSource', ...common, writes: ['EnchantmentFlags'],
      apply: u => { u.EnchantmentFlags.EncRebuild = true; } }),
    // STAT-FORMULA[rebuild:script:mechanical]
    // PROVENANCE[rebuild:script:mechanical]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:13:cd5b95676a7928d0fa134508 | TABLE=Reference docs/Script source/Warlord 1.5.12.9/MASTER.CAS@span:1:91aeee371fd040043b4773e6
    statStep({ id: 'rebuild:script:mechanical', ...common, writes: ['mechanical', 'clergy'], when: nonHero,
      apply: u => { u.mechanical = true; u.clergy = false; } }),
    // STAT-FORMULA[rebuild:script:attack]
    // PROVENANCE[rebuild:script:attack]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:13:cd5b95676a7928d0fa134508
    statStep({ id: 'rebuild:script:attack', ...common, writes: ['atk'], when: nonHero,
      apply: u => { u.atk += 2; } }),
    // STAT-FORMULA[rebuild:script:defense]
    // PROVENANCE[rebuild:script:defense]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:13:cd5b95676a7928d0fa134508
    statStep({ id: 'rebuild:script:defense', ...common, writes: ['def'], when: nonHero,
      apply: u => { u.def += 2; } }),
    // `SETSTAT(TU,AFArmorPiercing,1,1,1)`: the fifth argument 1 is the global attack flag record.
    // STAT-FORMULA[rebuild:script:armorPiercing]
    // PROVENANCE[rebuild:script:armorPiercing]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:13:cd5b95676a7928d0fa134508
    statStep({ id: 'rebuild:script:armorPiercing', ...common, writes: ['armorPiercing'], when: nonHero,
      apply: u => { u.armorPiercing = true; } }),
    // STAT-FORMULA[rebuild:script:illusionImmunity]
    // PROVENANCE[rebuild:script:illusionImmunity]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:13:cd5b95676a7928d0fa134508
    statStep({ id: 'rebuild:script:illusionImmunity', ...common, writes: ['illusionImmunity'], when: nonHero,
      apply: u => { u.illusionImmunity = true; } }),
    // STAT-FORMULA[rebuild:script:deathImmunity]
    // PROVENANCE[rebuild:script:deathImmunity]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:13:cd5b95676a7928d0fa134508
    statStep({ id: 'rebuild:script:deathImmunity', ...common, writes: ['deathImmunity'], when: nonHero,
      apply: u => { u.deathImmunity = true; } }),
  ];
}

// Overland requests precede combat requests in the approved fresh-combat composition.
// Only implemented cast handlers are constructed; other marked casts remain unresolved cells.
// One native store implementation, shared by the executor and F279.5's temporary flat
// cast-source phase. The latter assumes admission/timing and does not claim qualification.
function sanctifySourceStep(when = () => true) {
      // F250.2.overland-store $5C4D79: group 1 stores into the OVERLAND layer.
      // STAT-FORMULA[sanctify:overlandSource]
      // PROVENANCE[sanctify:overlandSource]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F250.2.overland-store.reconstruction.md@span:25:a2f2e4e39294350d4cf34f65
  return statStep({ id: 'sanctify:overlandSource', sourceId: 'sanctify', sourceLabel: 'Sanctify',
    phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true, when,
    apply: u => { u.OverlandEnchantmentFlags.EncSanctify = true; } });
}

function unitCastRequests(input) {
  const keys = CAST_REQUEST_CHAINS[input.version];
  if (!keys) throw new Error(`No cast request chain for ${input.version}`);
  return keys.filter(key => input.markedAbilities?.[key]).map((key, index) => {
    const definition = ENCHANTMENT_DEFS.find(def => def.key === key || def.calcKey === key);
    const origin = ABILITY_KEY_ORIGINS[key].find(row => row.versions.includes(input.version)
      && ['immunities', 'buffs', 'debuffs'].includes(row.origin));
    if (!definition || !origin) throw new Error(`Cast ${key} has no definition/origin for ${input.version}`);
    return Object.freeze({ id: `${input.prefix || 'unit'}:${key}:${index}`, key,
      label: definition.label, phase: ORIGIN_PHASE[origin.origin],
      // C11.M: Transmute Equipment joins the overland group, `spells.ini` [264]
      // `CastingLocation=1`. Insulation is `CastingLocation=0` and stays a combat request.
      // C09.b.M: Endurance joins it too, `spells.ini` [123] `CastingLocation=1` in *both* modern
      // builds — the first overland cast base CoM2 has. Lionheart is [141] `CastingLocation=0`
      // and stays a combat request, as Insulation does.
      // The overland arm is modern-only. The first four keys are Warlord's and could not reach a
      // DOS chain anyway, but `endurance` is on CoM 1 too, where this calculator models the
      // battle enchantment mask and no overland store at all — so labelling CoM 1's request
      // `overland` would name an arm the DOS program does not have. `beforeRequest` is defined
      // for modern programs only, which is what makes the label inert rather than wrong there.
      // C09.c.M: the arm is a function of the build as well as the key now — base CoM2's Land
      // Linking is overland-only while Warlord's Nature Link, the same calc key, is castable in
      // combat — so the list became `modernOverlandCastKey`.
      context: modernOverlandCastKey(input.version, key) ? 'overland' : 'combat',
      source: 'markedAbilities', parameters: copyStatInvocationValue({ value: input.markedAbilities[key],
        caster: key === 'rust' ? 1 : 0 }) });
  });
}

function castInputCells(input) {
  const modern = isModernVersion(input.version);
  const cells = [{ key: 'initialization', category: 'initialization' },
    { key: 'records', category: 'record ownership' },
    { key: 'externalScope', category: 'external scope' },
    { key: 'publication', category: 'output readers' }];
  const addInput = (key, value) => {
    if (value && typeof value === 'object' && Object.keys(value).length) {
      for (const [field, item] of Object.entries(value)) addInput(`${key}.${field}`, item);
    } else cells.push({ key: `input:${key}`, category: 'input', value });
  };
  for (const [key, value] of Object.entries(input)) {
    if (key !== 'innateAbilities' && key !== 'markedAbilities') {
      addInput(key, value);
    }
  }
  for (const source of ['innateAbilities', 'markedAbilities']) {
    for (const [key, value] of Object.entries(input[source] || {})) {
      if (value === false || value === '' || value === 'none' || value == null
        || (value === 0 && !(modern && source === 'innateAbilities'
          && MODERN_CAST_RIDER_KEYS.includes(key)))) continue;
      const origins = (ABILITY_KEY_ORIGINS[key] || []).filter(row => row.versions.includes(input.version));
      cells.push({ key: `${source}:${key}`, category: source, value,
        origins: origins.map(row => row.origin) });
    }
  }
  // Potential grant/read dependencies include hidden producers. Absence of a selected spell
  // does not prove they are inactive. A program must cover each cell or provide an evidenced
  // exclusion for this input; the origin table alone is not evidence of its predicate.
  for (const [key, rows] of Object.entries(ABILITY_KEY_ORIGINS)) {
    rows.forEach((row, index) => {
      if (!row.versions.includes(input.version) || !['training', 'regionA', 'regionB', 'regionC', 'regionD'].includes(row.origin)) return;
      cells.push({ key: `producer:${key}:${index}`, category: row.origin,
        producers: row.producers.slice(), admits: row.admits });
    });
  }
  return cells;
}

function qualifyCastProgram(input, program) {
  const cells = castInputCells(input).map(cell => {
    const coverage = program.coverage[cell.key];
    if (!coverage) return { ...cell, status: 'unresolved', owner: 'existing control-census owner',
      reason: 'No implemented coverage or evidenced input exclusion' };
    if (typeof coverage.evidence !== 'string' || !coverage.evidence) {
      throw new Error(`cast coverage ${cell.key} has no evidence locator`);
    }
    if (coverage.excludes && coverage.excludes(input)) return { ...cell, status: 'inapplicable', evidence: coverage.evidence };
    if (coverage.implemented === true) return { ...cell, status: 'qualified', evidence: coverage.evidence,
      ...(coverage.scope ? { scope: coverage.scope } : {}) };
    return { ...cell, status: 'unresolved', owner: coverage.owner,
      reason: coverage.reason, evidence: coverage.evidence };
  });
  const missing = [];
  for (const cell of cells) {
    if (cell.category === 'markedAbilities' && cell.origins.some(origin =>
      ['immunities', 'buffs', 'debuffs'].includes(origin)) && !unitCastRequests(input).some(request => cell.key === `markedAbilities:${request.key}`)) {
      missing.push(`request-construction:${cell.key}`);
    }
  }
  for (const name of ['prepare', 'initialize', 'publish']) {
    if (typeof program[name] !== 'function') missing.push(name);
  }
  for (const request of unitCastRequests(input)) {
    const handler = program.handlers[request.key];
    if (!handler || ['admit', 'continue'].some(key => typeof handler[key] !== 'function')
        || typeof handler.writeRoutine !== 'string' || !castRoutineImplemented(program.routines[handler.writeRoutine])) {
      missing.push(`handler:${request.key}`);
    }
  }
  for (const routine of program.requiredRoutines) {
    if (!castRoutineImplemented(program.routines[routine])) missing.push(`routine:${routine}`);
  }
  return { mode: missing.length || cells.some(cell => cell.status === 'unresolved') ? 'flat' : 'cast',
    cells, missing };
}

function castRoutineImplemented(routine) {
  return !!(routine && typeof routine.record === 'function' && typeof routine.steps === 'function'
    && (typeof routine.destination === 'string' || typeof routine.destination === 'function'));
}

const DOS_CAST_ROUTINES = Object.freeze(['dos.load.beforeConstructor', 'dos.load.afterDamage',
  'dos.initial.externalContext', 'dos.constructor.toMask', 'dos.constructor.maskToSpecials',
  'dos.specials', 'dos.constructor.afterSpecials', 'dos.battlefield.toMutationRead',
  'dos.battlefield.toMask', 'dos.battlefield.afterSpecials']);
const MODERN_CAST_ROUTINES = Object.freeze(['modern.recalculate.entry', 'modern.recalculate.firstLoop',
  'modern.recalculate.auraBoundary', 'modern.recalculate.secondLoop']);
// The currently migrated modern C07 input cells. This is execution coverage, not the
// inventory of abilities that can have both innate and granted sources.
const MODERN_C07_CAST_INPUT_KEYS = Object.freeze(['fear', 'immolation']);

// Unmigrated request domains retain a capability manifest so their lazy ledger names
// missing preparation/publication and source coverage.
function unimplementedCastProgram(version) {
  const modern = isModernVersion(version);
  const routines = {};
  return { version, routines, handlers: {}, coverage: {}, prepare: null, publish: null,
    requiredRoutines: modern ? MODERN_CAST_ROUTINES : DOS_CAST_ROUTINES,
    initialize: state => modern
      ? runModernRecalculation(state, routines, { com: true, tap: -1, tax: -1, tay: -1 })
      : initializeDosCastState(state, routines) };
}

function selectUnitCastExecution(input) {
  const modernC07 = isModernVersion(input.version) && MODERN_C07_CAST_INPUT_KEYS.some(key =>
    input.markedAbilities?.[key] || input.innateAbilities?.[key]);
  const elemental = ['resistElements', 'elementalArmor'].some(key => input.markedAbilities?.[key]);
  // T01: a marked Lava Smelter grant or Hillfort selects native execution on its own.
  const warlordT01Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    warlordT01KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // T02: a marked Military Workshop, unique building or Pillar of Faith selects on its own too.
  const warlordT02Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    warlordT02KeyInScope(input.version, 'markedAbilities', key) && warlordT02ValueStated(key, value));
  // T03: a marked Natural Selection resource, Malnourished, Uphill Battle or Favored Terrain.
  const warlordT03Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    warlordT03KeyInScope(input.version, 'markedAbilities', key) && warlordT03ValueStated(key, value));
  // T04: a marked Artificer retort, Outlander owner or one of its five research states.
  const warlordT04Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    warlordT04KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // T05: a marked weapon or military training fact selects on its own too.
  const warlordT05Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    warlordT05KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // T06: a marked late engineering or support fact selects on its own too.
  const warlordT06Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    warlordT06KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // G07.a: a marked army grant selects on its own too.
  const warlordG07aDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    warlordG07aKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // G07.b: a marked opponent global (Great Unbinding, Temporal Twist) selects on its own too.
  const warlordG07bDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    warlordG07bKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // G07.c: a marked Plague, or a stated Hurricane or Pox host global, selects on its own too. The
  // two globals are `input:` roots, which no other term selected.
  // C14.a: a marked Shadow Strike, Blaze of Glory or Berserk selects on its own too.
  const warlordC14aDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    warlordC14aKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C14.b: a marked Zeal, Venom, Colossal Strength or Dishearten Prophesy selects on its own too.
  const warlordC14bDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    warlordC14bKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C15: a marked Divine Protection selects on its own too.
  const warlordC15Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    warlordC15KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C04.M: a marked Chaos Channels outcome selects on its own too, on both modern builds.
  const modernC04Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC04KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const warlordG07cDomain = WARLORD_G07C_CONTEXT_KEYS.some(key =>
    warlordG07cContextKeyInScope(input.version, key) && contextValueIsActive(input[key]))
    || Object.entries(input.markedAbilities || {}).some(([key, value]) =>
      warlordG07cKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const protection = ['trueSight', 'bless', 'holyArmor', 'invulnerability']
    .some(key => input.markedAbilities?.[key]);
  const eyeOfHeaven = isWarlordVersion(input.version)
    && !!input.markedAbilities?.eyeOfHeaven;
  const conditionCast = !!input.markedAbilities?.undead
    || (isWarlordVersion(input.version) && !!input.markedAbilities?.teleporting);
  // F320: the `mislead` term was the one unscoped term in this whole block, and with the empty
  // base race retired it became reachable: a DOS run whose race now resolves has no other
  // unresolved dependency, so marking a control DOS does not have decided the execution mode and
  // flipped the run from flat to cast. `mislead`'s own carrier entry is
  // `versions: ['com2_1.05.11', 'com2_warlord_1.5.12.9']` below, so the scope here is that entry's,
  // not a new ruling. No stat moved either way — what moved was the mode, and with it the trace
  // flags and `dosRiderRecord` the cast path publishes — but a control a version hides must not
  // choose that version's execution path (INV-2).
  const migratedCurseCast = (isModernVersion(input.version) && !!input.markedAbilities?.mislead)
    || (isWarlordVersion(input.version)
      && ['hierophany', 'soulFlay'].some(key => !!input.markedAbilities?.[key]));
  const identity = unitIdentityRecordSeed(input);
  const golem = unittypeIs(input.version, identity.unittype, 'golem');
  const dosDeathRace = ['mom_1.31', 'mom_cp_1.60.00'].includes(input.version)
    && identity.race === 'Death';
  const warlordRustSequence = isWarlordVersion(input.version)
    && ['spiritLink', 'rust'].some(key => input.markedAbilities?.[key]);
  // C12.M: a marked Destiny/Apotheosis (both modern builds) or Warlord Rebuild selects native
  // execution on its own. Each is an overland request with an admitted native store.
  const modernC12Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC12KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const nativeAbilityDomain = Object.entries(input.innateAbilities || {}).some(([key, value]) =>
    NATIVE_INNATE_KEYS.includes(key) && nativeAbilityIsActive(value)
      && !(key === 'lightningResist' && !isModernVersion(input.version)))
    // C01.M.c re-cut this clause: it now names the three DOS builds alone, whose marked Magic
    // Immunity C01.D owns. The modern half selects through `modernC01cDomain` below.
    || (!isModernVersion(input.version)
      && nativeAbilityIsActive(input.markedAbilities?.magicImmunity));
  const customAttributeDomain = isWarlordVersion(input.version)
    && MODERN_CUSTOM_ATTRIBUTE_KEYS.some(key => nativeAbilityIsActive(input.innateAbilities?.[key]));
  const movementCombatDomain = MODERN_MOVEMENT_COMBAT_KEYS.some(key =>
    modernMovementCombatKeyInScope(input.version, key)
      && nativeAbilityIsActive(input.innateAbilities?.[key]));
  const rageDomain = modernRageKeyInScope(input.version, 'rage')
    && nativeAbilityIsActive(input.innateAbilities?.rage);
  const combatSummonedDomain = !!(input.markedAbilities?.combatSummoned
    || input.innateAbilities?.combatSummoned);
  const dosAuraDomain = DOS_AURA_CONTEXT_KEYS.some(key => dosAuraContextKeyInScope(input.version, key)
    && contextValueIsActive(input[key]))
    || ['markedAbilities', 'innateAbilities'].some(source =>
      Object.entries(input[source] || {}).some(([key, value]) =>
        dosAuraAbilityKeyInScope(input.version, source, key) && contextValueIsActive(value)));
  // G01.D: a stated DOS battlefield global or a marked prayer/light effect selects native
  // execution on its own. The three context keys reach the domain already (`unitCastDomain`
  // accepts them for every DOS build); what this adds is the selection that actually runs them.
  const dosG01Domain = DOS_G01_CONTEXT_KEYS.some(key =>
    dosG01ContextKeyInScope(input.version, key) && contextValueIsActive(input[key]))
    || Object.entries(input.markedAbilities || {}).some(([key, value]) =>
      dosG01AbilityKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // G03.D: a stated DOS Wall of Fire or Chaos Surge, a marked side Blur or CoM 1's Blazing March
  // selects native execution on its own. Chaos Surge reached the domain before this row but never
  // selected the program, so a card stating it alone stayed flat; it does not any more.
  const dosG03Domain = DOS_G03_CONTEXT_KEYS.some(key =>
    dosG03ContextKeyInScope(input.version, key) && contextValueStated(input[key]))
    || Object.entries(input.markedAbilities || {}).some(([key, value]) =>
      dosG03AbilityKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // G04.D: the wall position and range are external attack context; Warp Reality is a combat
  // global, and CoM 1 Realm Ward is a defending-city fact. None is a unit cast request.
  const dosG04Domain = !isModernVersion(input.version) && (
    DOS_G04_CONTEXT_KEYS.some(key => key === 'rangedDist'
      ? Number(input.rangedDist) > 1 && !!input.rangedCheck
      : contextValueStated(input[key]))
    || Object.entries(input.markedAbilities || {}).some(([key, value]) =>
      dosG04AbilityKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value)));
  // G04.M: the ward is a city fact; the other four are external battlefield or attack context.
  // None creates a unit cast request. Range matters only to an actual ranged attack.
  const modernG04Domain = isModernVersion(input.version) && (
    MODERN_G04_CONTEXT_KEYS.some(key => key === 'rangedDist'
      ? Number(input.rangedDist) > 1 && !!input.rangedCheck
      : contextValueStated(input[key]))
    || Object.entries(input.markedAbilities || {}).some(([key, value]) =>
      modernG04AbilityKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value)));
  // G03.M: the same on the modern builds. `contextValueStated` for the context keys, on G03.D's
  // finding — `chaosSurge` reaches here as a string and `'0'` is what a card with no Chaos Surge
  // states, which `contextValueIsActive` answers true for.
  const modernG03Domain = MODERN_G03_CONTEXT_KEYS.some(key =>
    modernG03ContextKeyInScope(input.version, key) && contextValueStated(input[key]))
    || Object.entries(input.markedAbilities || {}).some(([key, value]) =>
      modernG03AbilityKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const loadoutDomain = LOADOUT_KEYS.some(key =>
    loadoutKeyInScope(input.version, key) && loadoutValueStated(input[key]));
  const modernAuraDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernAuraAbilityKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const dosC08Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    dosC08KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const modernC08Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC08KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const modernC11Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC11KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C09.a.D / C09.a.M: a marked physical armor/strength cast selects native execution on its own.
  const dosC09Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    dosC09KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const modernC09Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC09KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C09.b.D / C09.b.M: a marked figure-dependent life buff selects native execution on its own.
  const dosC09bDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    dosC09bKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const modernC09bDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC09bKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C09.c.D / C09.c.M: a marked terrain-link cast selects native execution on its own.
  const dosC09cDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    dosC09cKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const modernC09cDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC09cKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C05.a.D: a marked Animate Dead selects native execution on its own. There is no modern
  // counterpart: the modern admission is unlocated (C05.c.M), so a modern card stating the key
  // still falls to the flat path.
  const dosC05aDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    dosC05aKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C01.D / C01.M: a marked Righteousness or Resist Magic selects native execution on its own.
  const dosC01Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    dosC01KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C02.D: a marked Shatter selects native execution on its own, on every DOS build.
  const dosC02Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    dosC02KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C03.D / C03.D.b: marked Warp Creature or Vertigo selects native execution on DOS.
  // The modern counterpart is `modernC03Domain` (C03.M).
  const dosC03Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    (dosC03KeyInScope(input.version, 'markedAbilities', key)
      || dosC03VertigoKeyInScope(input.version, 'markedAbilities', key)
      || dosC03MindStormKeyInScope(input.version, 'markedAbilities', key))
    && contextValueIsActive(value));
  // C10.a.D: a marked Haste selects native execution on its own, on every DOS build. The control
  // is a plain boolean (`enchantments.js`), so `contextValueIsActive` is the right reader here —
  // `contextValueStated` is for the numeric-string globals, where `'0'` is an active-looking
  // absence.
  const dosC10aDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    dosC10aKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const dosC10bDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    dosC10bKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const dosC10cDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    dosC10cKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const dosC10dDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    dosC10dKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const dosC06Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    dosC06KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C10.a.M: the modern counterpart, the same key off each build's own [77] record. The control is
  // the same plain boolean, so `contextValueIsActive` is again the right reader.
  const modernC10aDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC10aKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const modernC10bDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC10bKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const modernC10cDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC10cKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C10.d.M: a marked modern Mystic Surge selects native execution on its own.
  const modernC10dDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC10dKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const baseBloodLustDomain = !!input.markedAbilities?.bloodLust
    && input.version === 'com2_1.05.11';
  const warlordFrenzyDomain = !!input.markedAbilities?.bloodLust
    && isWarlordVersion(input.version);
  const warlordRevenantDomain = !!input.markedAbilities?.revenant
    && isWarlordVersion(input.version);
  const warlordVampirismDomain = !!input.markedAbilities?.vampirism
    && isWarlordVersion(input.version);
  // The three modern C02 curses each have shipped records in both builds.
  const modernC02Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC02KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C03.M: marked Vertigo, Mind Storm or a Warp outcome on the two modern builds.
  const modernC03Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC03KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // C04.D: a marked Black Channels selects native execution on its own. There is no modern
  // counterpart: the modern engines allocate no Black Channels carrier at all.
  const dosC04Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    dosC04KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const modernC01Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC01KeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const modernC01cDomain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernC01cKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // G01.M: a stated modern battlefield global or a marked prayer/light effect selects native
  // execution on its own. Unlike the DOS half, the three context keys do not reach the domain
  // already — `unitCastDomain`'s `input:` loop admitted them for DOS builds only — so both the
  // selection and that admission are added here.
  const modernG01Domain = MODERN_G01_CONTEXT_KEYS.some(key =>
    modernG01ContextKeyInScope(input.version, key) && contextValueIsActive(input[key]))
    || Object.entries(input.markedAbilities || {}).some(([key, value]) =>
      modernG01AbilityKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  // G08: the four modern wizard/combat globals. Each selects on its own and creates no request.
  const modernG08Domain = Object.entries(input.markedAbilities || {}).some(([key, value]) =>
    modernG08AbilityKeyInScope(input.version, 'markedAbilities', key) && contextValueIsActive(value));
  const program = input.markedAbilities?.holyArms || input.innateAbilities?.createUndead || conditionCast || migratedCurseCast || golem || elemental || protection || eyeOfHeaven || modernC07 || warlordRustSequence || dosDeathRace || nativeAbilityDomain || customAttributeDomain || movementCombatDomain || rageDomain || (input.markedAbilities && (input.markedAbilities.holyWeapon
    || (isWarlordVersion(input.version) && input.markedAbilities.sanctify)))
    || combatSummonedDomain || dosAuraDomain || dosG01Domain || dosG03Domain || modernG03Domain || modernAuraDomain || loadoutDomain || dosC08Domain || dosC09Domain || modernC09Domain || dosC09bDomain || modernC09bDomain
    || dosC09cDomain || modernC09cDomain || dosC05aDomain || dosC01Domain || modernC01Domain || modernC01cDomain
    || dosC04Domain || dosC02Domain || dosC03Domain || dosC10aDomain || dosC10bDomain || dosC10cDomain || dosC10dDomain || dosC06Domain || modernC10aDomain || modernC10bDomain || modernC10cDomain || modernC10dDomain || modernC02Domain || modernC03Domain
    || modernC08Domain || modernC11Domain || modernG01Domain || baseBloodLustDomain || warlordFrenzyDomain || warlordRevenantDomain || warlordVampirismDomain || dosG04Domain || modernG04Domain || modernG08Domain || modernC12Domain || warlordT01Domain || warlordT02Domain || warlordT03Domain || warlordT04Domain || warlordT05Domain || warlordT06Domain || warlordG07aDomain || warlordG07bDomain || warlordG07cDomain || warlordC14aDomain || warlordC14bDomain || warlordC15Domain || modernC04Domain
    ? buildUnitCastProgram(input.version) : unimplementedCastProgram(input.version);
  if (program.prepare) qualifyUnitCastInputs(input, program);
  const capturedInput = copyStatInvocationValue(input);
  // Unmigrated domains enumerate diagnostic cells lazily; implemented programs qualify
  // their complete dependency closure before execution.
  if (!program.prepare || !program.publish) return { mode: 'flat', program,
    qualification: () => qualifyCastProgram(capturedInput, program) };
  const qualification = qualifyCastProgram(capturedInput, program);
  return { mode: qualification.mode, program, qualification: () => qualification };
}

function executeQualifiedUnitCasts(input, selection) {
  const qualification = selection.qualification();
  if (qualification.mode !== 'cast') throw new Error('cast execution: input domain is not qualified');
  const program = selection.program;
  const state = createCastState(input.version, program.prepare(input));
  executeCastRequests(state, program, unitCastRequests(input));
  const result = program.publish(state, input);
  // Publishers own numeric output and its field projections. Invocation/full execution
  // properties are supplied here so every cast-mode result retains the F279.3a interface.
  // publish must not define statInvocations or statExecutionTrace on its returned object.
  Object.defineProperties(result, {
    statInvocations: { enumerable: false, get: () => Object.freeze(state.execution.invocations.slice()) },
    statExecutionTrace: { enumerable: false, get: () => state.executionTrace.materialize() },
  });
  Object.defineProperty(result, 'castExecution', { enumerable: false,
    get: () => ({ mode: 'cast', qualification, invocations: Object.freeze(state.execution.invocations.slice()),
      admissions: Object.freeze(state.events.slice()), trace: state.trace,
      executionTrace: state.executionTrace.materialize() }) });
  return result;
}
// Restricted dependency closure for the first cast-to-consumer migration. Additional
// controls keep the explicit whole-run fallback until their assigned migrations land.
// Bounded static template projection audited in Reference docs/F251.3.golem-protection.md.
// These are qualification capabilities, not another roster or grant writer.
const GOLEM_CAST_INNATE_KEYS = Object.freeze(['deathImmunity', 'poisonImmunity',
  'fireImmunity', 'coldImmunity', 'stoningImmunity']);
function golemCastInnateCovered(version, key) {
  return GOLEM_CAST_INNATE_KEYS.includes(key)
    || (isWarlordVersion(version) && key === 'mechanical');
}

function unitCastDomain(input) {
  const identity = unitIdentityRecordSeed(input);
  const reasons = [];
  const golem = unittypeIs(input.version, identity.unittype, 'golem');
  // F308.3: this is the seed race - the race as stated on the card, before any conversion - and
  // every card can state one. The DOS engine has no raceless record: a CoM 1 city build writes
  // the city's race byte into the unit at creation (`unitcalc.c`:624-627, com1:0x97D9D), and
  // `DOS_RACE_BYTES` encodes no "unset" value. A blank race was therefore an unfilled card field
  // rather than a modelled property, and a conversion such as `a:constructCatapult` overwrites a
  // byte the record already has rather than supplying its first one - so this gate needs no
  // exemption for a combat-summoned unit whose conversion establishes a race, and racelessness
  // does not survive anywhere. What the refusal still guards is a genuinely unnamed race, which
  // the two MoM cast admissions below fail loud on (`dosRaceByte(read('calculated', 'race'))`).
  if (!isModernVersion(input.version) && dosRaceByte(identity.race) === null) {
    reasons.push('DOS current race has no established source byte');
  }
  if (identity.ishero) reasons.push('hero constructor and equipment');
  const dos = !isModernVersion(input.version);
  const combatSummoned = !!(input.markedAbilities?.combatSummoned
    || input.innateAbilities?.combatSummoned);
  const summon = isCoM1Version(input.version) && combatSummoned;
  const dosCombatSummonSourceRecognized = dosCombatSummonPredicateMatches(input.version,
    identity.unittype);
  const modernBaseSummon = isBaseCoM2Version(input.version) && combatSummoned
    && [37, 113].includes(identity.unittype);
  if (combatSummoned && dos && !dosCombatSummonSourceRecognized
      && ['mom_1.31', 'mom_cp_1.60.00'].includes(input.version)) {
    reasons.push('DOS combat summon source type is not recognized by Battle_Unit_Is_Summoned_Creature');
  }
  if (Object.values(unittypeIdsForVersion(input.version)).includes(identity.unittype)
      && !golem && !(summon && identity.unittype === 37)
      && !(modernBaseSummon && [37, 113].includes(identity.unittype))) {
    reasons.push('special unit constructor or conversion');
  }
  // F309.2 narrows this rather than deleting it. A custom CoM 1 card naming no special unit has
  // no type id — `baseUnittypeId` (`stats_identity.js`) returns `null` — and shape (b) is the
  // choice not to give it one, so the absent byte is admitted and every CoM 1 site that read the
  // byte reads the fact the card states instead. What the clause still guards is a *stated* value
  // that is not a byte; the `outside byte domain` clause beside it cannot carry that load, because
  // `null`, `NaN` and `undefined` all compare false against both bounds, so deleting the integer
  // test outright would leave no fail-loud guard here at all.
  if (isCoM1Version(input.version) && identity.unittype !== null
      && !Number.isInteger(identity.unittype)) {
    reasons.push('CoM direct admission requires the permanent unit type byte');
  }
  if (isCoM1Version(input.version) && (identity.unittype < 0 || identity.unittype > 255)) {
    reasons.push('CoM permanent unit type outside byte domain');
  }
  // MASTER.CAS SCustomAttribute is one Custom19 scalar: Mechanical=1, Clergy=2.
  // Separate input flags cannot establish both values on the same native record.
  if (isWarlordVersion(input.version)
      && input.innateAbilities?.mechanical && input.innateAbilities?.clergy) {
    reasons.push('conflicting Warlord Custom19 projections: Mechanical=1 and Clergy=2');
  }
  for (const source of ['innateAbilities', 'markedAbilities']) {
    for (const [key, value] of Object.entries(input[source] || {})) {
      // C10.a.M adds the two modern kill gazes to the zero-exemption beside the rider keys, and
      // for the same kind of reason: `stoningGaze: 0` is a *stated* gaze at modifier 0, not an
      // absent one, so skipping it here would hide the very cell the clause below has to refuse.
      // This is the numeric sibling of the `contextValueIsActive('0')` hazard G03.D recorded.
      if (value === false || value === '' || value === 'none' || value == null
        || (value === 0 && !(isModernVersion(input.version) && source === 'innateAbilities'
          && (MODERN_CAST_RIDER_KEYS.includes(key)
            || MODERN_CAST_KILL_GAZE_KEYS.includes(key))))) continue;
      if (source === 'markedAbilities' && key === 'marionettePrimary'
        && !input.markedAbilities.channeler && !(input.innateAbilities || {}).channeler) continue;
      if (source === 'innateAbilities' && key === 'createUndead') continue;
      if (golem && source === 'innateAbilities' && golemCastInnateCovered(input.version, key)) continue;
      if (!dos && MODERN_C07_CAST_INPUT_KEYS.includes(key)) continue;
      if ((!dos && key === 'combatSummoned')
          || (dos && ['combatSummoned', 'survivalInstinct', 'charmOfLife'].includes(key))) continue;
      if (isWarlordVersion(input.version)
        && ((source === 'markedAbilities' && ['sanctify', 'spiritLink', 'rust'].includes(key))
          || (source === 'innateAbilities' && MODERN_CUSTOM_ATTRIBUTE_KEYS.includes(key)))) continue;
      if (!dos && source === 'innateAbilities'
          && MODERN_MOVEMENT_COMBAT_KEYS.includes(key)
          && modernMovementCombatKeyInScope(input.version, key)) continue;
      if (!dos && source === 'innateAbilities' && modernRageKeyInScope(input.version, key)) continue;
      if (source === 'markedAbilities' && ['resistElements', 'elementalArmor'].includes(key)) continue;
      if (source === 'markedAbilities' && ['bless', 'holyArmor', 'invulnerability'].includes(key)) continue;
      if (source === 'markedAbilities' && key === 'trueSight') continue;
      if (source === 'markedAbilities' && ['undead', 'teleporting'].includes(key)) continue;
      if (source === 'markedAbilities' && (key === 'mislead'
          || (isWarlordVersion(input.version) && ['hierophany', 'soulFlay'].includes(key)))) continue;
      if (source === 'markedAbilities' && key === 'eyeOfHeaven'
          && isWarlordVersion(input.version)) continue;
      // T01: the five Lava Smelter grants and Hillfort, Warlord's alone.
      if (warlordT01KeyInScope(input.version, source, key)) continue;
      // T02: Military Workshop, the six unique buildings and Pillar of Faith. What still refuses a
      // stated one is `warlordT02Refusals`, below the loop.
      if (warlordT02KeyInScope(input.version, source, key)) continue;
      // T03: Natural Selection, Malnourished, Uphill Battle and Favored Terrain. What still refuses
      // a stated one is `warlordT03Refusals`, below the loop.
      if (warlordT03KeyInScope(input.version, source, key)) continue;
      // T04: Artificer, the Outlander owner and five research states. What still refuses a stated
      // one is `warlordT04Refusals`, below the loop.
      if (warlordT04KeyInScope(input.version, source, key)) continue;
      // T05: the seven weapon and military training facts. What still refuses a stated one is
      // `warlordT05Refusals`, below the loop.
      if (warlordT05KeyInScope(input.version, source, key)) continue;
      // T06: the six late engineering and support facts. What still refuses a stated one is
      // `warlordT06Refusals`, below the loop.
      if (warlordT06KeyInScope(input.version, source, key)) continue;
      // G07.a: the three army grants. None has a refusal.
      if (warlordG07aKeyInScope(input.version, source, key)) continue;
      // G07.b: the two opponent globals. Neither has a refusal.
      if (warlordG07bKeyInScope(input.version, source, key)) continue;
      // G07.c: Plague. Its refusals, and the two globals', are `warlordG07cRefusals`.
      if (warlordG07cKeyInScope(input.version, source, key)) continue;
      // C14.a: the three offensive casts. None has a refusal in the qualified domain.
      if (warlordC14aKeyInScope(input.version, source, key)) continue;
      // C14.b: the three casts and Dishearten Prophesy. None has a refusal in the qualified domain.
      if (warlordC14bKeyInScope(input.version, source, key)) continue;
      // C15: Divine Protection. Its group-15 refusal of a permanently Fantastic target is the
      // handler's admission, not a domain refusal.
      if (warlordC15KeyInScope(input.version, source, key)) continue;
      // C04.M: the three Chaos Channels outcomes. The spell-93 refusals and the helper's
      // exclusions are the handler's admission; what still refuses a stated one is
      // `modernC04Refusals`, below the loop.
      if (modernC04KeyInScope(input.version, source, key)) continue;
      if (source === 'markedAbilities' && key === 'holyArms') continue;
      if (dos && dosAuraAbilityKeyInScope(input.version, source, key)) continue;
      // G01.D: the marked prayers, Eternal Night and CoM 1's Supreme Light. Their three sibling
      // battlefield globals are inputs, admitted by the `input:` loop below.
      if (dos && dosG01AbilityKeyInScope(input.version, source, key)) continue;
      // C08.D: the DOS Guardian Wind / Flame Blade casts and the MoM Metal Fires global.
      if (dos && dosC08KeyInScope(input.version, source, key)) continue;
      // C09.a.D: the DOS physical armor/strength casts.
      if (dos && dosC09KeyInScope(input.version, source, key)) continue;
      // C09.a.M: the modern half, Iron Skin alone — the modern engine compiles no Stone Skin or
      // Giant Strength block, so no modern row of this scope names them.
      if (!dos && modernC09KeyInScope(input.version, source, key)) continue;
      // C09.b.D: the DOS figure-dependent life buffs. Lionheart is every DOS build's; the
      // Endurance stat block is CoM 1's alone, MoM reading the same bit for movement only.
      if (dos && dosC09bKeyInScope(input.version, source, key)) continue;
      // C09.b.M: the modern half. Both builds compile both blocks, so both keys are named here.
      if (!dos && modernC09bKeyInScope(input.version, source, key)) continue;
      // C09.c.D: the DOS terrain-link cast, CoM 1's alone — MoM holds Path Finding in 0x80.
      if (dos && dosC09cKeyInScope(input.version, source, key)) continue;
      // C09.c.M: the modern half. Both builds ship the [16] record; only its arm differs.
      if (!dos && modernC09cKeyInScope(input.version, source, key)) continue;
      // C05.a.D: Animate Dead, CoM 1's alone - MoM holds Black Channels in 0x10. No modern clause
      // stands beside this one on purpose: the modern admission is unlocated (C05.c.M), so a
      // modern card stating the key must keep rejecting here rather than be admitted on a guess.
      if (dos && dosC05aKeyInScope(input.version, source, key)) continue;
      // C01.D: Righteousness, the two MoM builds' alone — CoM 1 holds Shadow Attack in
      // 0x40000000.
      if (dos && dosC01KeyInScope(input.version, source, key)) continue;
      // C04.D: Black Channels, the two MoM builds' alone — CoM 1 holds Animated in 0x10, and the
      // modern engines allocate no such flag, so no modern clause stands beside this one.
      if (dos && dosC04KeyInScope(input.version, source, key)) continue;
      // C02.D: Shatter, every DOS build's - all three allocate the same `Combat_Effects` bit.
      if (dos && dosC02KeyInScope(input.version, source, key)) continue;
      // C03.D: Warp Creature's three, every DOS build's - all three allocate the same
      // `Combat_Effects` bits. The modern cells are C03.M's clause further down.
      if (dos && dosC03KeyInScope(input.version, source, key)) continue;
      if (dos && dosC03VertigoKeyInScope(input.version, source, key)) continue;
      if (dos && dosC03MindStormKeyInScope(input.version, source, key)) continue;
      // C10.a.D: Haste, every DOS build's - all three allocate the same `Combat_Effects` bit. No
      // modern clause stands beside this one: C10.a.M owns the modern cell, so a modern card
      // marking the key keeps falling through to the reasons list below.
      if (dos && dosC10aKeyInScope(input.version, source, key)) continue;
      // C10.b.D: the narrower CoM 1-only Focus Magic path proven by F326. The MoM builds must
      // fall through because the same enchantment slot is Stone Skin there.
      if (dos && dosC10bKeyInScope(input.version, source, key)) continue;
      // C10.c.D: CoM 1 Spell Lock's named class-1 route. MoM has no offered cell.
      if (dos && dosC10cKeyInScope(input.version, source, key)) continue;
      // C10.d.D: CoM 1 Mystic Surge's named class-1 route. Its random helper is kept opaque.
      if (dos && dosC10dKeyInScope(input.version, source, key)) continue;
      // C06.D: CoM 1's named Blood Lust route. MoM's numeric alias remains Berserk.
      if (dos && dosC06KeyInScope(input.version, source, key)) continue;
      // C10.a.M: the same key on the two modern builds, each off its own `spells.ini` [77] row.
      if (!dos && modernC10aKeyInScope(input.version, source, key)) continue;
      if (!dos && modernC10bKeyInScope(input.version, source, key)) continue;
      if (!dos && modernC10cKeyInScope(input.version, source, key)) continue;
      // C10.d.M: modern Mystic Surge. What still refuses a stated one is `modernC10dRefusals`.
      if (!dos && modernC10dKeyInScope(input.version, source, key)) continue;
      if (baseBloodLustCastInScope(input.version, source, key)) continue;
      if (warlordFrenzyCastInScope(input.version, source, key)) continue;
      if (warlordRevenantCastInScope(input.version, source, key)) continue;
      if (warlordVampirismCastInScope(input.version, source, key)) continue;
      // C12.M: Destiny/Apotheosis on both modern builds and Warlord's Rebuild.
      if (!dos && modernC12KeyInScope(input.version, source, key)) continue;
      // G03.D: the side Blur context on every DOS build, and CoM 1's Blazing March. Neither is a
      // cast and neither writes a record, so no clause stands beside this one for the modern
      // builds: G03.M owns the modern halves of both cells.
      if (dos && dosG03AbilityKeyInScope(input.version, source, key)) continue;
      if (dos && dosG04AbilityKeyInScope(input.version, source, key)) continue;
      if (!dos && modernG04AbilityKeyInScope(input.version, source, key)) continue;
      // G03.M: the modern halves of both, plus Warlord's Wall of Fire garrison package. Same
      // shape as the DOS clause above — three side/city facts, no carrier, no cast.
      if (!dos && modernG03AbilityKeyInScope(input.version, source, key)) continue;
      // C02.M: the same key on the two modern builds, each off its own `spells.ini` record.
      // All three modern battle curses have native combat flag stores.
      if (!dos && modernC02KeyInScope(input.version, source, key)) continue;
      // C03.M: Vertigo, Mind Storm and Warp Creature's three, off the shared modern rows.
      if (!dos && modernC03KeyInScope(input.version, source, key)) continue;
      // C01.M / C01.M.b: the modern half, Resist Magic and Invisibility. Magic Immunity, the
      // third cell, has its own scope (C01.M.c) in the clause further down.
      if (!dos && modernC01KeyInScope(input.version, source, key)) continue;
      // C08.M: the modern blade/wind pair and Warlord's Fiery Fury. Metal Fires has no modern
      // half to admit — it is compiled into the two MoM builds alone, and its control is hidden
      // outside them (`enchantments.js`), so no modern row of this scope names it.
      if (!dos && modernC08KeyInScope(input.version, source, key)) continue;
      // C11.M: Warlord's Insulation and Transmute Equipment casts. The elemental pair and Rust,
      // C11's other three keys, are admitted by their own clauses above.
      if (!dos && modernC11KeyInScope(input.version, source, key)) continue;
      if (!dos && modernAuraAbilityKeyInScope(input.version, source, key)) continue;
      // G01.M: the marked modern prayers, Eternal Night and Supreme Light. Their three sibling
      // battlefield globals are inputs, admitted by the `input:` loop below.
      if (!dos && modernG01AbilityKeyInScope(input.version, source, key)) continue;
      // G08: Breakthrough, Inner Power, Blazing Eyes/Chaos Embrace and Reinforce Magic.
      if (!dos && modernG08AbilityKeyInScope(input.version, source, key)) continue;
      if (dos && source === 'innateAbilities' && DOS_CAST_GAZE_SELECTOR_KEYS.includes(key)) {
        if (['stoningGaze', 'deathGaze'].includes(key)
            && !dosGazeSelectorMatchesSharedType(input, key)) {
          reasons.push(`${source}:${key} without matching DOS gaze ranged type`);
        }
        continue;
      }
      if (dos && source === 'innateAbilities' && DOS_CAST_RIDER_KEYS.includes(key)) continue;
      if (!dos && source === 'innateAbilities' && MODERN_CAST_RIDER_KEYS.includes(key)) continue;
      if (source === 'innateAbilities' && NATIVE_INNATE_KEYS.includes(key)
          && !(dos && key === 'lightningResist')) continue;
      // C01.M.c re-cut: the modern marked Magic Immunity passes through its own scope; the DOS
      // one keeps passing here for C01.D, and is refused as an unresolved cell below.
      if (!dos && modernC01cKeyInScope(input.version, source, key)) continue;
      if (dos && source === 'markedAbilities' && key === 'magicImmunity') continue;
      // C10.a.M narrowed this clause, and the narrowing is a **refusal the row had to add rather
      // than a cell it declined to cover**. `doomGaze` still passes: it is a non-negative strength,
      // `prepare` seeds `doomgaze: max(0, value)` and the projection publishes `statUnit.doomgaze`
      // back unchanged, so the card's value round-trips.
      //
      // The two kill gazes round-trip **only above zero**, and until C10.a.M no card could reach
      // the difference. `prepare` seeds `stoninggaze: max(0, value)` and the modern projection
      // (`stats.js`) republishes it only while it is `> 0` and not the disabled sentinel 100
      // (`stoninggaze := 100`, `stats_sequence.js`). So a positive card value survives - which is
      // what `runModernCastGazeRecordChecks` (`identity.js`, N01.a.M) asserts at 3 and 4 - while a
      // card value of 0 or below is clamped to 0 and then published as `null`, deleting the gaze
      // outright. `stoningGaze: -3` is the corpus's usual shape, so that is the ordinary case.
      //
      // Measured before the narrowing: **no modern side in the corpus reached `mode: 'cast'` with
      // either kill gaze stated** (0 of 28), so this refusal moves no qualified run today. What
      // made it necessary is that a CoM2 card can now state Haste and a Stoning Gaze together, and
      // before the narrowing that card qualified and silently lost its gaze - caught by
      // `phases.js`'s `[HGF-1]`, which is the only check in the tree that pairs the two.
      //
      // Whether the native field is the same quantity as the card's to-resist modifier at all is
      // N01.a.M's cell, not this row's; what this clause refuses is only the range where the
      // existing seeding provably loses the value. **The split is inverted with respect to
      // confidence, and that is stated rather than hidden:** the admitted range is the positive
      // one, which under the card's own reading means "resist at +X" and is the rarer, more
      // doubtful shape, while the refused range is the ordinary one. Widening the refusal to
      // cover positives is not this row's to do either - `runModernCastGazeRecordChecks`
      // (`identity.js`, N01.a.M) asserts both the round-trip at 3 and 4 and that those inputs
      // raise no reason here, so the narrower refusal is forced by the cell that owns the
      // mapping rather than chosen.
      // F310 lifted C10.a.M's refusal here. It existed because the seeding above clamped the
      // ordinary negative card value out of the native field; the field now carries it, so all
      // three gazes pass this half alike.
      if (!dos && source === 'innateAbilities' && MODERN_CAST_GAZE_KEYS.includes(key)) continue;
      if (source !== 'markedAbilities' || key !== 'holyWeapon') reasons.push(`${source}:${key}`);
    }
  }
  // T07.D/T07.M: the selected level and weapon/armor materials are persistent record fields the
  // engine reads back, and `pilot.prepare` already runs their three positioned training steps
  // into that record. The DOS builds additionally need `projectDosTrainingLoadoutFields` for the
  // native carriers their constructor re-reads; the modern builds read the record fields
  // directly. What still rejects here is a stated armour material under MoM, which has no such
  // block at all, and a hero, already outside this domain for the hero-constructor reason above —
  // which is what leaves the stated hero level/material fields to T07.Dh and T07.Mh.
  reasons.push(...warlordT02Refusals(input, identity));
  reasons.push(...warlordT03Refusals(input, identity));
  reasons.push(...warlordT04Refusals(input, identity));
  reasons.push(...warlordT05Refusals(input, identity));
  reasons.push(...warlordT06Refusals(input, identity));
  reasons.push(...warlordG07cRefusals(input, identity));
  reasons.push(...modernC04Refusals(input, identity));
  reasons.push(...modernC10dRefusals(input));
  for (const key of LOADOUT_KEYS) {
    if (!loadoutValueStated(input[key])) continue;
    if (loadoutKeyInScope(input.version, key)) continue;
    reasons.push(`training:${key}`);
  }
  for (const key of ['nodeAura', 'wallOfFire', 'trueLight', 'darkness', 'enemyEternalNight',
    'enemyEyeOfHeaven', 'chaosSurge', 'warpReality', 'hurricane', 'poxHost', 'noHealing',
    'irrecoverableDamage', 'undeadDamage', 'baseBonusHp',
    'hitChance', 'hitMelee', 'hitRanged', 'hitThrown', 'hitBreath', 'chaosChannels']) {
    // B04.M moves the modern native attack/chance fields into the cast record. They are valid
    // source values for both modern builds; the DOS branch still rejects these modern fields.
    if (!dos && ['hitChance', 'hitMelee', 'hitRanged', 'hitThrown', 'hitBreath'].includes(key)) continue;
    if (dos && ['nodeAura', 'enemyEternalNight', 'darkness', 'trueLight'].includes(key)) continue;
    // G03.D: Wall of Fire on 1.31 and the Chaos Surge count on every DOS build. Chaos Surge was
    // one of the keys on the line above until this row; moving it changes no qualified extent and
    // gives the cell a single home with its own evidence. The version narrowing on Wall of Fire is
    // `dosG03ContextKeyInScope`'s to state.
    if (dos && dosG03ContextKeyInScope(input.version, key)) continue;
    if (dos && key === 'warpReality') continue;
    if (!dos && ['nodeAura', 'warpReality'].includes(key)) continue;
    // G03.M: Wall of Fire and the Chaos Surge count on both modern builds. No narrowing here:
    // neither modern recompute reads a wall word, and Warlord's one stat-routine reader of the
    // city enchantment is `b:wallOfFire:garrison`, this row's own cell.
    if (!dos && modernG03ContextKeyInScope(input.version, key)) continue;
    // G01.M: Darkness and the cross-side Eternal Night projection on both modern builds, and True
    // Light on Warlord alone. Base CoM2's True Light stays a rejection (U02/.5a owns it).
    if (!dos && modernG01ContextKeyInScope(input.version, key)) continue;
    // G07.c: Hurricane and Pox host on Warlord. The matrix-only DOS and base CoM2 cells stay
    // rejections (U02/.5a); `warlordG07cRefusals` holds what still refuses a Warlord one.
    if (warlordG07cContextKeyInScope(input.version, key)) continue;
    if (contextValueStated(input[key])) reasons.push(`input:${key}`);
  }
  if (dos && input.toBlkMod && input.toBlkMod !== '0') {
    // Warlord UNITS.INI [81]: Hit=40 and ToDefend=40 are template modifiers +10.
    if (!(golem && isWarlordVersion(input.version) && Number(input.toBlkMod) === 10)) {
      reasons.push('input:toBlkMod');
    }
  }
  for (const key of ['atk', 'rtb', 'def', 'res', 'hp', 'figs', 'dmg']) {
    const value = Number(input[key] == null ? (key === 'hp' || key === 'figs' ? 1 : 0) : input[key]);
    if (!Number.isInteger(value) || value < 0 || value > 127) reasons.push(`native numeric domain:${key}`);
  }
  if (Number(input.figs ?? 1) <= 0 || Number(input.hp ?? 1) <= 0
    || Number(input.dmg || 0) >= Number(input.figs ?? 1) * Number(input.hp ?? 1)) reasons.push('dead or exhausted unit');
  if (!isModernVersion(input.version) && (Number(input.toHitMod || 0) !== Number(input.toHitRtbMod || 0)
    || Number(input.toHitMod || 0) < 0 || Number(input.toHitMod || 0) > 90
    || Number(input.toHitMod || 0) % 10 !== 0)) reasons.push('DOS input thresholds do not describe one template To_Hit byte');
  // Race-dependent scripted terms have separate migration owners. Other supported races are
  // either ordinary (<15) or named DOS realm bytes.
  for (const [channel, attack] of Object.entries(input.modernAttacks || {})) {
    const strength = Number(attack && attack.strength || 0);
    if (!Number.isInteger(strength) || strength < 0 || strength > 127) {
      reasons.push(`native numeric domain:modernAttacks.${channel}.strength`);
    }
  }
  if (summon && ![37, 54, 113].includes(identity.unittype)) reasons.push('summon caller outside the three converted unit types');
  return { identity, reasons };
}

function buildUnitCastProgram(version) {
  const modern = isModernVersion(version);
  const routines = {};
  let plan;
  let input;
  let overlandScriptSteps = () => [];
  let combatScriptSteps = () => [];
  const unit = state => modern ? state.calculated.units[0] : state.calculated;
  const base = state => modern ? state.persistent.units[0] : state.persistent;
  const context = state => ({ ...plan.context, base: base(state) });
  const make = (name, select, record = unit, extra = {}) => {
    routines[name] = { destination: modern ? 'Units[0]' : 'calculated', record,
      context, steps: (state, args, request) => select(state, args, request), ...extra };
  };
  const selected = (predicate) => plan.steps.filter(predicate);
  const noSteps = () => [];
  const initPhases = new Set(['template', 'training']);
  const flag = 0x00800000;
  const nativeStep = (id, phase, writes, apply) => statStep({ id, phase,
    sourceId: 'holyWeapon', sourceLabel: 'Holy Weapon', writes, apply });
  const program = { version, routines, handlers: {}, coverage: {},
    // C09.b.M: the overland routines are required of every modern program now, not just
    // Warlord's. Endurance is an overland cast in both modern builds, and all eight are already
    // `make`d for every modern program, so base CoM2 gains the requirement it can already meet.
    requiredRoutines: modern ? [...MODERN_CAST_ROUTINES, 'modern.overland.initialize',
      'modern.overland.entry', 'modern.overland.script', 'modern.overland.checkForDrowning.entry',
      'modern.overland.checkForDrowning.survivalBoundary', 'modern.overland.refreshUnitsOnMapStatus',
      'modern.overland.recalculateVisibility', 'modern.overland.resetAllCityData'] : DOS_CAST_ROUTINES,
    prepare: value => {
      input = value;
      // The selected cast is a request. It is absent from the source-step environment;
      // admission and the source-layer write are the only route into the record.
      const castMarks = { ...value.markedAbilities, holyWeapon: false,
          resistElements: false, elementalArmor: false,
          bless: false, holyArmor: false, invulnerability: false,
          undead: false, teleporting: false,
          // C08.D: the two DOS blade/wind casts are requests, so they leave the source-step
          // environment the same way every other migrated cast does — the admitted handler's
          // native write is the only route into the battle mask. Metal Fires is deliberately
          // absent: it is a battlefield global with no carrier, and `c:metalFires` is built from
          // this very map, so clearing it here would delete the step instead of positioning it.
          // C08.M clears the same pair on the modern arm, and F282 adds Warlord's Fiery Fury to
          // them below. Once the key is an admitted cast, the clear is what makes the handler's
          // native write its only route into the record: leaving the mark set would let the
          // carrier step `buffs:fieryFury:cast` fire as well and write `EncFieryFury` twice.
          flameBlade: false, guardianWind: false,
          // C09.a.D / C09.a.M: each physical armor/strength key is a request now, so the admitted
          // handler's native write is the only route into the record. Leaving a mark set would
          // let the carrier step `buffs:<key>:cast` fire as well and write the carrier twice.
          // Stone Skin and Giant Strength are cleared only where a build has them.
          ironSkin: false,
          ...(['mom_1.31', 'mom_cp_1.60.00'].includes(version)
            ? { stoneSkin: false, giantStrength: false } : {}),
          // C09.b.D / C09.b.M: the figure-dependent life buffs are requests now, for the same
          // reason — the admitted handler's native write has to be the only route into the
          // record, or the carrier step `buffs:<key>:cast` fires as well and writes it twice.
          // Lionheart is cleared on every build; Endurance only where the build has the block.
          lionheart: false,
          ...(['mom_1.31', 'mom_cp_1.60.00'].includes(version) ? {} : { endurance: false }),
          // C09.c.D / C09.c.M: the terrain-link cast, for the same reason and with one extra
          // consequence. **One mark drives two steps in two regions** — `c:landLinking`'s
          // Fantastic-gated package and Warlord's `b:natureLink` +1 resistance — so both gates
          // were converted to read the carrier before this clear was added. Clearing the mark
          // while `b:natureLink` still read it would have silently deleted the Warlord +1.
          // Cleared only where the build holds the carrier: MoM's 0x80 is Path Finding.
          ...(isCoMPlusVersion(version) ? { landLinking: false } : {}),
          // C05.a.D: Animate Dead, cleared on **CoM 1 alone** - narrower than its carrier scope,
          // and narrower for a reason the earlier rows did not have. The clear exists so the
          // admitted handler's native write is the only route into the record; on a build where
          // the key is *not* an admitted cast, clearing it would delete the effect instead of
          // repositioning it. Both modern builds hold the carrier but have no handler, because
          // C05.c.M - the modern admission - is blocked on an unlocated writer, so their mark has
          // to stay set and keep driving `buffs:animated:cast` from the flat placement. MoM is out
          // for the other reason: it holds no carrier at all.
          ...(isCoM1Version(version) ? { animated: false } : {}),
          // C01.D: Righteousness, cleared on the two MoM builds alone — narrower than a
          // family-wide clear for the reason C05.a.D's is: on a build where the key is not an
          // admitted cast, clearing the mark would delete the effect instead of repositioning it.
          // CoM 1 holds Shadow Attack in 0x40000000 and its control is hidden there, so nothing
          // is left behind by not clearing it.
          ...(isMoMVersion(version) ? { righteousness: false } : {}),
          // C04.D: Black Channels, cleared on the two MoM builds alone and for the same reason.
          // CoM 1 holds Animated in 0x10 and the modern engines hold nothing there, so on those
          // three builds `blackChannelsCastSteps` returns no step for the clear to reposition and
          // the control is hidden anyway (`enchantments.js`, `MoM only`).
          ...(isMoMVersion(version) ? { blackChannels: false } : {}),
          // C02.D / C02.M: Shatter and Weakness, cleared on **every** build. The clear does the
          // same job as its neighbours' - the
          // admitted handler's native write becomes the only route into the carrier, where leaving
          // the mark set would let `debuffs:shatter:cast` fire as well and write it twice - and the
          // narrowings its neighbours carry exist only because some build has the carrier but no
          // handler. Here the two halves of the row's key are both built: the DOS builds write
          // `Combat_Effects`, the modern ones `CombatEnchantmentFlags`, and no build is left
          // driving the flat placement off the mark.
          shatter: false, weakness: false, blackSleep: false,
          // C03.D / C03.D.b / C03.M: Vertigo, Mind Storm and Warp Creature's three, cleared on
          // every build. The clear does the same job Shatter's does - the admitted handlers'
          // native writes become the only route into the carrier (`Combat_Effects` on DOS,
          // `CombatEnchantmentFlags` on the modern builds) - and since C03.M no build is left
          // driving the flat placement off the mark.
          vertigo: false, mindStorm: false,
          warpAttack: false, warpDefense: false, warpResist: false,
          // C10.a.D / C10.a.M: Haste. The clear does the usual job: the admitted handler's native
          // write becomes the only route into the carrier, where a mark left standing would let
          // `buffs:haste:cast` fire as well and write it twice.
          //
          // **It is unfalsifiable, and that is recorded rather than worked around.** Removing it
          // leaves the whole suite green, measured: the second write is an OR of the bit that
          // already stands, and the mark is a card statement rather than a record value, so the
          // prepared word is 0 either way and the handler's occupancy term is unaffected. Its
          // neighbours above are inert for the same reason wherever their store is an OR. The line
          // stays because "the admitted handler is the only writer" is the invariant this whole
          // block exists to hold, not because a check would fail without it.
          //
          // C10.a.M removed the narrowing: both halves of the key are built now, so the clear is
          // unconditional exactly as Shatter's is. The modern builds write
          // `CombatEnchantmentFlags[EncHaste]` and the DOS ones `Combat_Effects`, and no build is
          // left driving the flat placement off the mark.
          haste: false,
          // C10.b.D clears Focus Magic on CoM 1 too: the request is absent from the source-step
          // environment and only the admitted handler may write the battle carrier. MoM remains
          // untouched because its same numeric slot is Stone Skin, not Focus Magic.
          ...(isCoMPlusVersion(version) ? { focusMagic: false } : {}),
          // C10.c.D / C10.c.M: the native handler is now the only request writer on every build
          // that offers Spell Lock. CoM 1 writes the battle word; modern writes the overland flag.
          ...(isCoMPlusVersion(version) ? { spellLock: false } : {}),
          // C10.d.D / C10.d.M: the admitted handler is the only writer of the Mystic Surge
          // carrier on every build that offers it - CoM 1's battle word, the modern combat flag.
          ...(isCoMPlusVersion(version) ? { mysticSurge: false } : {}),
          // C06.D / C06.M.a-b: every implemented route clears the UI request mark. Warlord's
          // `bloodLust` control is an alias for [237] Frenzy/EncFrenzy; its later script write
          // creates the literal EncBloodLust result rather than treating those flags as synonyms.
          ...(['com_6.08', 'com2_1.05.11', 'com2_warlord_1.5.12.9'].includes(version)
            ? { bloodLust: false } : {}),
          // C01.M: Resist Magic, cleared on the two modern builds alone and for the same reason.
          // The DOS builds hold the carrier too, but the key is not an admitted cast there - C01.D
          // owns that cell - so clearing the mark would delete the effect rather than reposition
          // it, exactly as it would for CoM 1 Animate Dead above.
          // C01.M.b adds Invisibility, on the modern builds alone for the same reason. This map is
          // the marked half only, so the clear leaves the innate `invisible` the template seed
          // carries untouched: a unit built Invisible keeps it whether or not the cast is admitted.
          // C01.M.c adds Magic Immunity, modern alone for the same reason, and again the marked
          // half only: the innate `magicimmunity` the template seed carries is untouched.
          ...(modern ? { resistMagic: false, invisibility: false, magicImmunity: false } : {}),
          ...(modern ? Object.fromEntries(MODERN_C07_CAST_INPUT_KEYS.map(key => [key, false])) : {}),
          ...(modern ? { mislead: false, hierophany: false, soulFlay: false } : {}),
          // C12.M: [229] is a request on both modern builds and [338] on Warlord. The overland
          // store and the region-c EncDestiny block, and Rebuild's OLSpell arm, are the only
          // routes into the record, so neither the flat `buffs:destiny*` writes nor
          // `buffs:rebuild:cast` may fire from the card's mark.
          ...(modern ? { destiny: false } : {}),
          // C04.M: each Chaos Channels outcome is a [93] request on both modern builds, and the
          // admitted helper write is the only route into `OverlandEnchantmentFlags`, so the flat
          // carriers `buffs:cc*:cast` must not fire from the card's mark. The DOS builds keep
          // their marks: C04.D owns those cells.
          ...(modern ? { ccDefense: false, ccFireBreath: false, ccFlight: false } : {}),
          ...(isWarlordVersion(version)
            // C11.M clears its two keys for the same reason: each is a request now, and the
            // admitted handler's native write is the only route into the record.
            ? { sanctify: false, spiritLink: false, rust: false, rebuild: false,
              insulation: false, transmuteEquipment: false,
              // F282. Warlord-only, matching `modernC08KeyInScope`'s narrower gate for this key.
              fieryFury: false,
              // C06.M.c. [256] is a request; its combat store and COSpell's permanent EncUndead
              // are the only routes into the record, so the flat `buffs` store must not fire.
              revenant: false,
              // C06.M.d. [257] is a request; the overland store and OLSpell's arm are the only
              // routes into the record, so neither the flat `buffs` Undead store nor the
              // mark-driven region-d package may fire from the card's mark.
              vampirism: false,
              // C14.a. Each is a request; its admitted store is the only route into the record.
              shadowStrike: false, blazeOfGlory: false, berserkWarlord: false,
              // C14.b. Likewise; Dishearten Prophesy is not a cast and keeps its mark.
              zeal: false, venom: false, colossalStrength: false,
              // C15. Likewise.
              divineProtection: false } : {}) };
      plan = prepareUnitStatCalculation({ ...value, innateAbilities: castInnateAbilities(value),
        markedAbilities: castMarks, nativeMarkedAbilities: value.markedAbilities }, true);
      const seed = { ...copyCastRecord(plan.seed), holyWeaponPresent: false,
        holyWeaponConsumed: false };
      if (modern) {
        // Explicit overland/combat starting context; F273.1e does not prove a template
        // incombat zero (NewUnit's noncombat branch retains that byte).
        // Any marked key whose record in this build's table is overland-only opens overland;
        // `modernOverlandCastKey` is the one home for which keys those are (F332).
        const overlandRequested = Object.keys(value.markedAbilities || {})
          .some(key => value.markedAbilities[key] && modernOverlandCastKey(version, key));
        const record = { ...seed,
          atk: Math.max(0, parseInt(value.atk) || 0),
          def: Math.max(0, parseInt(value.def) || 0),
          res: Math.max(0, parseInt(value.res) || 0),
          hp: Math.max(1, parseInt(value.hp) || 1),
          figures: Math.max(1, parseInt(value.figs) || 1),
          dead: false, incombat: !overlandRequested, owner: 0,
          combatsummoned: !!(value.markedAbilities?.combatSummoned
            || value.innateAbilities?.combatSummoned),
          ...(isWarlordVersion(version) ? {
            clergy: !!seed.clergy,
            mechanical: !!seed.mechanical,
            sapiens: !!seed.sapiens,
          } : {}),
          ...Object.fromEntries(MODERN_CAST_MOVEMENT_COMBAT_RECORD_FIELDS
            .filter(field => modernMovementCombatKeyInScope(version, field))
            .map(field => [field, !!(seed[field] ?? value.innateAbilities?.[field])])),
          ...Object.fromEntries(MODERN_RAGE_RECORD_FIELDS
            .filter(field => modernRageKeyInScope(version, field))
            .map(field => [field, !!(seed[field] ?? value.innateAbilities?.[field])])),
          // F273.1e: LoadUnitsINI word +$506 zero survives the nonhero NewUnit copy.
          // Normal RTL/INI ownership and nonaliasing are the source composition boundary.
          Totaldamage: Math.max(0, parseInt(value.dmg) || 0), Irrecoverabledamage: 0,
          Undeaddamage: 0, Overdamage: 0, bonushp: 0, experience: 0,
          // B04.M: source values are carried by UnitT's native attack/chance fields. The
          // calculator's `toBlkMod` remains the card delta from the engine's 30% starting
          // threshold; the record stores the resulting native To-Defend value.
          ranged: Math.max(0, Number(value.modernAttacks?.ranged?.strength) || 0),
          rangedtype: value.modernAttacks?.ranged?.type || 'none',
          thrown: Math.max(0, Number(value.modernAttacks?.thrown?.strength) || 0),
          firebreath: Math.max(0, Number(value.modernAttacks?.fireBreath?.strength) || 0),
          lightningbreath: Math.max(0, Number(value.modernAttacks?.lightningBreath?.strength) || 0),
          hitchance: Number(value.hitChance) || 0,
          hitchancemelee: Number(value.hitMelee) || 0,
          hitchanceranged: Number(value.hitRanged) || 0,
          hitchancethrown: Number(value.hitThrown) || 0,
          hitchancebreath: Number(value.hitBreath) || 0,
          defendchance: 30 + (Number(value.toBlkMod) || 0),
          // N01.a.M: modern gaze strengths are native UnitT fields. Their values are independent
          // of the modern attack channels and are carried through the BaseUnits/Units copy.
          // F310: **the two kill-gaze fields encode absence as 100, not 0.**
          // `deathgaze +$038; 100 = absent` and `stoninggaze +$03C; 100 = absent`
          // (`Combat.AttackAndWallHelpers.pas`), and the engine's own presence test is
          // `Units[u].stoninggaze <> 100` ($005954CD) / `<> 100` ($005954FB), never `> 0`. The
          // value itself is the **save modifier**: `ResistanceRoll(du, realm, Units[au].stoninggaze,
          // ...)` ($005B2738) and `i := GetEffectiveResistance(u, realm, True) + save`
          // ($00595D03/$00595D08), so a negative makes the target likelier to be killed. That is
          // exactly the card's quantity, and `Math.max(0, ...)` destroyed it twice over: it
          // clamped the ordinary negative to 0, and it used 0 for "absent" where the engine reads
          // 0 as *present at no modifier*. An unticked `numcheck` is `null` (`card_state.js`), so
          // `null` is the absence the sentinel stands for.
          // `doomgaze +$040; 0 = absent` is the odd one out and keeps its clamp: it is a
          // non-negative strength, not a modifier.
          deathgaze: nativeKillGazeField(value.innateAbilities?.deathGaze),
          stoninggaze: nativeKillGazeField(value.innateAbilities?.stoningGaze),
          doomgaze: Math.max(0, Number(value.innateAbilities?.doomGaze) || 0),
          // N01.b.M: the six modern touch/rider values live on the global AttackFlagsT record;
          // the channel records are present as independent native storage even when empty.
          ...modernCastRiderRecords(seed, value),
          // N02/N03/N04/N05: UnitT's remaining native ability fields are copied with the
          // permanent record. The calculated projection below refreshes fields written by later
          // positioned steps, while these values provide the actual template source at load.
          ...Object.fromEntries(Object.entries(MODERN_CAST_NATIVE_ABILITY_FIELDS).map(([key, field]) => [
            field, key === 'holyBonus' || key === 'resistanceToAll'
              ? Number(seed[key] ?? value.innateAbilities?.[key] ?? 0)
              : key === 'caster'
                ? ((seed[key] ?? value.innateAbilities?.[key]) ? 1 : 0)
                : !!(seed[key] ?? value.innateAbilities?.[key]),
          ])),
          // F273.1e $629BB7/$629BC4/$629BD1 initialize the template location to 1.
          // Representative valid indices only; no terrain or stack state is inferred.
          plane: 1, overlandx: 1, overlandy: 1,
          EnchantmentFlags: { EncHolyWeapon: false, EncBloodLust: false, EncFrenzy: false,
            // C06.M.c. `EncRevenant = 79` is allocated by Warlord's MASTER.CAS alone.
            // C06.M.d. `EncVampirism = 80` likewise (Warlord `MASTER.CAS`).
            ...(isWarlordVersion(version) ? { EncRevenant: false, EncVampirism: false } : {}), EncSanctify: false, EncSpiritLink: false,
            // C12.M. `EncRebuild = 70` is allocated by Warlord's MASTER.CAS alone.
            ...(isWarlordVersion(version) ? { EncRebuild: false } : {}),
            EncDestiny: false, EncRust: false, EncMagic: false, EncTrueSight: false, EncBless: false,
            EncHolyArmor: false, EncInvulnerability: false,
            EncUndead: !!seed.undead || !!value.innateAbilities?.undead,
            EncMisfortune: false, EncHierophany: false, EncSoulFlay: false },
          ItemEnchantmentFlags: {}, CombatEnchantmentFlags: { EncTrueSight: false, EncBless: false,
            EncHolyArmor: false, EncInvulnerability: false, EncUndead: false,
            EncFrenzy: false, EncNoHeal: false,
            ...(isWarlordVersion(version) ? { EncRevenant: false, EncVampirism: false } : {}),
            EncMisfortune: false, EncHierophany: false, EncSoulFlay: false }, OverlandEnchantmentFlags: {} };
        for (const field of MODERN_CAST_IDENTITY_FIELDS) {
          requiredCastField(record, field, 'persistent modern identity record');
        }
        for (const field of MODERN_CAST_BASE_RECORD_FIELDS) {
          requiredCastField(record, field, 'persistent modern base record');
        }
        for (const field of MODERN_CAST_ATTACK_RECORD_FIELDS) {
          requiredCastField(record, field, 'persistent modern attack record');
        }
        for (const field of MODERN_CAST_GAZE_RECORD_FIELDS) {
          requiredCastField(record, field, 'persistent modern gaze record');
        }
        for (const field of MODERN_CAST_RIDER_RECORD_FIELDS) {
          requiredCastField(record, field, 'persistent modern rider record');
        }
        for (const field of MODERN_CAST_NATIVE_RECORD_FIELDS) {
          requiredCastField(record, field, 'persistent modern native ability record');
        }
        if (isWarlordVersion(version)) {
          for (const field of MODERN_CAST_CUSTOM_RECORD_FIELDS) {
            requiredCastField(record, field, 'persistent modern custom attribute/label record');
          }
        }
        for (const field of MODERN_CAST_MOVEMENT_COMBAT_RECORD_FIELDS) {
          if (modernMovementCombatKeyInScope(version, field)) {
            requiredCastField(record, field, 'persistent modern movement/combat record');
          }
        }
        for (const field of MODERN_RAGE_RECORD_FIELDS) {
          if (modernRageKeyInScope(version, field)) {
            requiredCastField(record, field, 'persistent modern rage record');
          }
        }
        return { template: { seed, spells: modernSpellTable(version) },
          persistent: { units: [record] }, calculated: { units: [{}] },
          external: { modeledUnitCount: 1, holyArms: !!value.markedAbilities?.holyArms,
            isCombat: record.incombat, caster: 0, enemyCaster: 1, target: 1 } };
      }
      const dosInnate = castInnateAbilities(value);
      const dosNativeInput = { ...value, innateAbilities: dosInnate };
      const dosAuraMagnitude = dosCastRiderMagnitude(seed, dosNativeInput);
      for (const key of ['holyBonus', 'resistanceToAll']) {
        if (Number(dosInnate[key]) > 0) dosInnate[key] = dosAuraMagnitude;
      }
      const dosSeed = { ...seed, Max_Figures: Number(value.figs || 1),
        ...Object.fromEntries(NATIVE_INNATE_KEYS.map(key => [key,
          key === 'holyBonus' || key === 'resistanceToAll'
            ? Number(dosInnate[key] ?? seed[key] ?? 0)
            : !!(dosInnate[key] ?? seed[key])])),
        ...dosCastNativeFieldValues(seed, dosNativeInput) };
      const dosRiders = dosCastRiderRecord(seed, dosNativeInput);
      const dosRecord = { ...dosSeed, ...dosRiders };
      return { template: { battlePrefix: dosRecord, toHit: 30 + Number(value.toHitMod || 0) },
        persistent: { ...dosRecord, type: seed.unittype, unit_idx: 0, owner_idx: 0,
          mutations: (dosSeed.undead || dosInnate.undead) ? 0x20 : 0,
          enchantments: 0, Damage: Math.max(0, parseInt(value.dmg) || 0) },
        calculated: {}, external: { modeledUnitCount: 1, holyArms: !!value.markedAbilities?.holyArms } };
    },
    initialize: state => {
      if (modern) {
        const persistentUnits = requiredCastField(state.persistent, 'units', 'persistent');
        const persistentRecord = persistentUnits[0];
        for (const field of MODERN_CAST_IDENTITY_FIELDS) {
          requiredCastField(persistentRecord, field, 'persistent modern identity record');
        }
        for (const field of MODERN_CAST_BASE_RECORD_FIELDS) {
          requiredCastField(persistentRecord, field, 'persistent modern base record');
        }
        for (const field of MODERN_CAST_ATTACK_RECORD_FIELDS) {
          requiredCastField(persistentRecord, field, 'persistent modern attack record');
        }
        for (const field of MODERN_CAST_GAZE_RECORD_FIELDS) {
          requiredCastField(persistentRecord, field, 'persistent modern gaze record');
        }
        for (const field of MODERN_CAST_RIDER_RECORD_FIELDS) {
          requiredCastField(persistentRecord, field, 'persistent modern rider record');
        }
        for (const field of MODERN_CAST_NATIVE_RECORD_FIELDS) {
          requiredCastField(persistentRecord, field, 'persistent modern native ability record');
        }
        if (isWarlordVersion(version)) {
          for (const field of MODERN_CAST_CUSTOM_RECORD_FIELDS) {
            requiredCastField(persistentRecord, field, 'persistent modern custom attribute/label record');
          }
        }
        for (const field of MODERN_CAST_MOVEMENT_COMBAT_RECORD_FIELDS) {
          if (modernMovementCombatKeyInScope(version, field)) {
            requiredCastField(persistentRecord, field, 'persistent modern movement/combat record');
          }
        }
        for (const field of MODERN_RAGE_RECORD_FIELDS) {
          if (modernRageKeyInScope(version, field)) {
            requiredCastField(persistentRecord, field, 'persistent modern rage record');
          }
        }
      }
      invokeCastRoutine(state, routines, 'pilot.prepare');
      if (modern) {
        const summonRealm = modernCombatSummonRealm(version, base(state).unittype);
        if (base(state).combatsummoned) {
          // CombatSummonUnit writes BaseUnits before RecalculateUnits: Fantastic unconditionally
          // ($005CBFF2), race from the spell realm ($005CC050). A unit with no known spell source
          // keeps its stated race. Keep this persistent write separate from the calculated
          // identity step so later gates read the right layer.
          // PROVENANCE[modern.combatSummon.identity]: UNVERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; gap=no anchor manifest entry yet for the Fantastic and realm-race writes; pointer=Reference docs/Caster binary/Spells.CombatSummonUnit.pas
          castRecordOperation(state, 'modern.combatSummon.identity', 'a', base(state),
            summonRealm ? ['race', 'fantastic'] : ['fantastic'], u => {
              if (summonRealm) u.race = summonRealm;
              u.fantastic = true;
            }, null, 'BaseUnits[0]');
        }
        runModernRecalculation(state, routines, { com: base(state).incombat, tap: -1, tax: -1, tay: -1 });
        const calculatedRecord = requiredCastField(state.calculated, 'units', 'calculated')[0];
        for (const field of MODERN_CAST_BASE_RECORD_FIELDS) {
          requiredCastField(calculatedRecord, field, 'calculated modern base record');
        }
        for (const field of MODERN_CAST_ATTACK_RECORD_FIELDS) {
          requiredCastField(calculatedRecord, field, 'calculated modern attack record');
        }
        for (const field of MODERN_CAST_GAZE_RECORD_FIELDS) {
          requiredCastField(calculatedRecord, field, 'calculated modern gaze record');
        }
        for (const field of MODERN_CAST_RIDER_RECORD_FIELDS) {
          requiredCastField(calculatedRecord, field, 'calculated modern rider record');
        }
        for (const field of MODERN_CAST_NATIVE_RECORD_FIELDS) {
          requiredCastField(calculatedRecord, field, 'calculated modern native ability record');
        }
        if (isWarlordVersion(version)) {
          for (const field of MODERN_CAST_CUSTOM_RECORD_FIELDS) {
            requiredCastField(calculatedRecord, field, 'calculated modern custom attribute/label record');
          }
        }
        for (const field of MODERN_CAST_MOVEMENT_COMBAT_RECORD_FIELDS) {
          if (modernMovementCombatKeyInScope(version, field)) {
            requiredCastField(calculatedRecord, field, 'calculated modern movement/combat record');
          }
        }
        for (const field of MODERN_RAGE_RECORD_FIELDS) {
          if (modernRageKeyInScope(version, field)) {
            requiredCastField(calculatedRecord, field, 'calculated modern rage record');
          }
        }
      }
      else {
        for (const field of DOS_CAST_NATIVE_RECORD_FIELDS) {
          requiredCastField(state.persistent, field, 'persistent DOS native ability record');
        }
        // The loadout carriers are written from the record `pilot.prepare` has just left, before
        // the load projection copies it and the constructor reads the quality back.
        projectDosTrainingLoadoutFields(state);
        initializeDosCastState(state, routines);
      }
    },
    publish: state => {
      const current = unit(state);
      const root = { descriptor: state.execution.invocations[0] };
      const statTrace = modernCreationHoverTrace(state.trace);
      const result = plan.publish(current, context(state), statTrace, state.execution, root,
        state.executionTrace, false);
      if (version === 'com2_1.05.11') {
        result.abilities.bloodLust = !!current.EnchantmentFlags.EncBloodLust;
      }
      if (modern) {
        // C12.M: native execution clears the Destiny mark on both modern builds, so the
        // published ability is the finished aggregate EncDestiny, as Warlord's was already.
        result.abilities.destiny = !!current.EnchantmentFlags.EncDestiny;
        // C12.M: Cause Fear's immunity test reads Death Immunity off BaseUnits (0x5B1D1C,
        // `CoM2 binary - combat flow.md`, *Cause Fear uses a base-record immunity gate*), so
        // native execution publishes the permanent record the run left. Before this the value was
        // the card's supplied flag alone; the permanent record differs from it only where a
        // permanent writer ran, which is Rebuild's OLSpell arm (`rebuild:script:deathImmunity`).
        result.baseDeathImmunity = !!base(state).deathImmunity;
        // C04.M: native execution clears the three Chaos Channels marks, so each published
        // ability is the finished aggregate flag its consumers asked.
        for (const key of C04M_CC_KEYS) {
          result.abilities[key] = !!current.EnchantmentFlags[C04M_CC_FLAGS[key]];
        }
      }
      if (isCoM1Version(version)) {
        result.abilities.bloodLust = !!(current.enchantments & 0x0004);
      }
      if (isWarlordVersion(version)) {
        // C06.M.b. The UI key names the displayed Blood Lust ability, but Warlord stores [237]
        // as EncFrenzy and only later writes literal calculated EncBloodLust in UnitCalc.CAS.
        // Publish the latter, while No Healing also observes the combat-origin EncNoHeal write
        // that deliberately lands too late for this pass's earlier compiled conversion block.
        result.abilities.bloodLust = !!current.EnchantmentFlags.EncBloodLust;
        result.noHealing = result.noHealing
          || !!base(state).CombatEnchantmentFlags.EncNoHeal;
        result.abilities.spiritLink = !!current.EnchantmentFlags.EncSpiritLink;
        // C12.M: the published Rebuild ability is the finished aggregate EncRebuild, which
        // OLSpell's permanent generic write keeps on every pass. Its package is already on the
        // permanent record (`rebuild:script:*`), so combat reads those fields rather than
        // re-deriving them from this flag (`applyRebuildEffects` returns early on a native unit).
        result.abilities.rebuild = !!current.EnchantmentFlags.EncRebuild;
        // C12.M: Clergy is the Custom19 scalar's value 2, and Rebuild's `SCustomAttribute := 1`
        // ends it on the permanent record. The flat publication echoes the card's innate value,
        // so native execution publishes the record's instead, where the card stated it or the
        // record holds it (the `POSITIONED_GRANT_WRITES` read-back rule, `stats.js`).
        if (current.clergy || 'clergy' in result.abilities) result.abilities.clergy = !!current.clergy;
        // C08.M: Fiery Fury's base-Fantastic arm grants First Strike after the chain
        // (`applyFieryFuryEffects`, `combat_effects.js`), and that grant reads the *published*
        // ability. Native execution clears the mark, so without this the admitted cast would lose
        // the half of its THEN arm that is not a stat write. The value is the finished record's
        // own aggregate flag, which is the same thing the in-chain arms read.
        result.abilities.fieryFury = !!current.EnchantmentFlags.EncFieryFury;
        // C11.M: native execution clears the mark, so the published boolean comes from the
        // finished record's own aggregate — the same flag `b:insulation` asked. Without this an
        // admitted Insulation would grant its three immunities and still publish `false`.
        result.abilities.insulation = !!current.EnchantmentFlags.EncInsulation;
        // C14.a / C14.b: likewise the six unit-enchantment flags, each the aggregate its own
        // block asked.
        for (const key of C14_WARLORD_CAST_KEYS) {
          result.abilities[key] = !!current.EnchantmentFlags[C14_WARLORD_FLAGS[key]];
        }
        // C15: likewise Divine Protection, the aggregate `b:divineProtection` asked.
        result.abilities.divineProtection = !!current.EnchantmentFlags.EncDivineProtection;
        // C06.M.c: the published Revenant ability is the finished aggregate EncRevenant. Its
        // package is already on the native rider records (`b:revenant:deathTouch`), so combat
        // reads it from there rather than re-deriving it from this flag.
        result.abilities.revenant = !!current.EnchantmentFlags.EncRevenant;
        // C06.M.d: the published Vampirism ability is the finished aggregate EncVampirism, which
        // the permanent generic layer OLSpell set keeps on every pass. Its package (Blood Sucker,
        // Create Undead, the attack transfer and the repeated base EncUndead) is already on the
        // record from region d, so combat reads those rather than re-deriving them from this flag.
        result.abilities.vampirism = !!current.EnchantmentFlags.EncVampirism;
      }
      return result;
    } };
  make('pilot.prepare', () => selected(step => initPhases.has(step.phase)
    && (modern || step.id !== 'constructCatapult:weapon')), base,
    { destination: modern ? 'BaseUnits[0]' : 'persistent' });
  if (modern) {
    const modernReads = () => ({ persistent: ['units'], calculated: ['units'], external: ['isCombat'] });
    // C12.M: [229]'s name per build (`spells.ini` [229] `Name=`), for the steps the cast makes.
    const destinyLabel = isWarlordVersion(version) ? 'Apotheosis' : 'Destiny';
    const requiredSelectedStep = (phase, id) => {
      const step = selected(candidate => candidate.phase === phase && candidate.id === id)[0];
      if (!step) throw new Error(`required ${phase}:${id} template step is missing`);
      return step;
    };
    make('modern.recalculate.entry', noSteps, unit, { recordReads: modernReads });
    make('modern.recalculate.firstLoop', () => selected(step => ['a', 'b', 'c', 'd', 'e'].includes(step.phase)
      && !['baseCopy', 'modernEnchantmentMerge'].includes(step.id)
      && (step.phase !== 'e' || ['modernClampCommon', 'clamp'].includes(step.id)))
  // STAT-FORMULA[holyWeapon:fantasticMagic]
  // PROVENANCE[holyWeapon:fantasticMagic]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:11:b632ecc3e82f6c2d66e78d32
      .flatMap(step => step.id === 'chaosSurge' ? [{ ...nativeStep('holyWeapon:fantasticMagic', 'c',
        ['EnchantmentFlags'], u => { if (u.fantastic) u.EnchantmentFlags.EncMagic = true; }),
        sourceId: 'fantastic', sourceLabel: 'Fantastic magical weapon',
        sourceOrder: step.sourceOrder }, step] : [step])
      // C12.M: the region-c EncDestiny block is the shared binary's, so both modern builds take
      // these four permanent writes at its position; only the display name differs.
      .flatMap(step => step.id === 'destiny' ? [
        // STAT-FORMULA[destiny:permanent:destiny]
        // PROVENANCE[destiny:permanent:destiny]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:19:e90777a680ce0ccd0df5ea87
        statStep({ id: 'destiny:permanent:destiny',
          ...requiredSelectedStep('buffs', 'destiny'),
          id: 'destiny:permanent:destiny', sourceId: 'destiny', phase: 'c', destination: 'BaseUnits[0]' }),
        // STAT-FORMULA[destiny:permanent:destiny:supernatural]
        // PROVENANCE[destiny:permanent:destiny:supernatural]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:19:e90777a680ce0ccd0df5ea87
        statStep({ id: 'destiny:permanent:destiny:supernatural',
          ...requiredSelectedStep('buffs', 'destiny:supernatural'),
          id: 'destiny:permanent:destiny:supernatural', sourceId: 'destiny', phase: 'c', destination: 'BaseUnits[0]' }),
        // STAT-FORMULA[destiny:permanent:experience]
        // PROVENANCE[destiny:permanent:experience]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:8:62eca77040eb653b523e1598
        statStep({ id: 'destiny:permanent:experience', sourceId: 'destiny', sourceLabel: destinyLabel,
          phase: 'c', destination: 'BaseUnits[0]', writes: ['experience'], apply: u => { u.experience = 0; } }),
        // STAT-FORMULA[destiny:permanent:destiny:level]
        // PROVENANCE[destiny:permanent:destiny:level]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:19:e90777a680ce0ccd0df5ea87
        statStep({ id: 'destiny:permanent:destiny:level',
          ...requiredSelectedStep('buffs', 'destiny:level'),
          id: 'destiny:permanent:destiny:level', sourceId: 'destiny', phase: 'c', destination: 'BaseUnits[0]' }),
        step,
      ] : [step])
      .flatMap(step => version === 'com2_1.05.11' && step.id === 'bloodLust' ? [
        // $0059F600: the base flag precedes the current flag and the race write.
        // STAT-FORMULA[bloodLust:baseUndead]
        // PROVENANCE[bloodLust:baseUndead]: VERIFIED versions=com2_1.05.11; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:13:ef98ab4f1bd2277cbd5fb59a
        statStep({ id: 'bloodLust:baseUndead', sourceId: 'bloodLust',
          sourceLabel: 'Blood Lust', phase: 'c', destination: 'BaseUnits[0]',
          writes: ['EnchantmentFlags'], recordValues: true,
          when: (u, ctx) => !!ctx.state.calculated.units[0].EnchantmentFlags.EncBloodLust,
          apply: u => { u.EnchantmentFlags.EncUndead = true; } }),
        // STAT-FORMULA[bloodLust:currentUndead]
        // PROVENANCE[bloodLust:currentUndead]: VERIFIED versions=com2_1.05.11; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:13:ef98ab4f1bd2277cbd5fb59a
        statStep({ id: 'bloodLust:currentUndead', sourceId: 'bloodLust',
          sourceLabel: 'Blood Lust', phase: 'c', writes: ['EnchantmentFlags'], recordValues: true,
          when: u => !!u.EnchantmentFlags.EncBloodLust,
          apply: u => { u.EnchantmentFlags.EncUndead = true; } }),
        { ...step, when: u => !!u.EnchantmentFlags.EncBloodLust },
      ] : [step])
      .flatMap(step => isWarlordVersion(version) && step.id === 'rust' ? [
        step,
        // `UnitCalc.CAS!NOTFOCUSMAGIC!+2..+11 ": Modify Bloodlust spell :" "!NOTFRENZY!"`.
        // EncFrenzy is the source flag; EncBloodLust is a later,
        // calculated-only result and remains a distinct carrier.
        // STAT-FORMULA[bloodLust:frenzyAlias]
        // PROVENANCE[bloodLust:frenzyAlias]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS@span:10:22628deef93aef7a52582f1a
        statStep({ id: 'bloodLust:frenzyAlias', sourceId: 'bloodLust', sourceLabel: 'Blood Lust',
          phase: 'd', writes: ['EnchantmentFlags'], recordValues: true,
          when: u => !!u.EnchantmentFlags.EncFrenzy,
          apply: u => { u.EnchantmentFlags.EncBloodLust = true; } }),
        // The nested combat-source test writes the permanent record's combat layer. Since the
        // compiled No Heal conversion is earlier in region c, this pass publishes No Healing
        // from the carrier but does not retroactively rewrite its race; the next recalculation does.
        // STAT-FORMULA[bloodLust:frenzyNoHeal]
        // PROVENANCE[bloodLust:frenzyNoHeal]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS@span:10:22628deef93aef7a52582f1a
        statStep({ id: 'bloodLust:frenzyNoHeal', sourceId: 'bloodLust', sourceLabel: 'Blood Lust',
          phase: 'd', destination: 'BaseUnits[0]', writes: ['CombatEnchantmentFlags'],
          recordValues: true,
          when: (u, ctx) => !!ctx.state.calculated.units[0].CombatEnchantmentFlags.EncFrenzy,
          apply: u => { u.CombatEnchantmentFlags.EncNoHeal = true; } }),
      ] : [step])
      .map(step => (step.sourceId === 'destiny' || step.id === 'destiny') ? { ...step,
        when: (u, ctx) => !!ctx.state.calculated.units[0].EnchantmentFlags.EncDestiny,
      } : step)
      .map(step => step.id === 'spiritLink' && ['b', 'd'].includes(step.phase) ? { ...step,
        when: (u, ctx) => !!ctx.base.EnchantmentFlags.EncSpiritLink,
      } : step)
      .map(step => step.sourceId === 'rust' && step.phase === 'd' ? { ...step,
        when: u => !!u.EnchantmentFlags.EncRust,
      } : step)
      .flatMap(step => step.id === 'holyWeapon' ? [
        // STAT-FORMULA[holyArms:modernGrant]
        // PROVENANCE[holyArms:modernGrant]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/Units.RecalculateUnits.pas@span:15:e405a407e722dce9ad79aea3
        statStep({ id: 'holyArms:modernGrant', sourceId: 'holyArms', sourceLabel: 'Holy Arms',
          phase: 'c', writes: ['EnchantmentFlags'], when: (u, ctx) => ctx.state.external.holyArms
            && u.owner !== 15 && !ctx.base.fantastic,
          apply: u => { u.EnchantmentFlags.EncHolyWeapon = true; } }), step,
      ] : [step])
      .map(step => step.id === 'holyWeapon' ? { ...step,
        when: u => !!u.EnchantmentFlags.EncHolyWeapon,
        apply: (u, ctx) => {
          u.holyWeaponConsumed = true;
          step.apply(u, ctx);
          u.EnchantmentFlags.EncMagic = true;
          u.holyWeaponPresent = true;
        }, writes: [...step.writes, 'holyWeaponConsumed', 'holyWeaponPresent', 'EnchantmentFlags'],
      } : step).map((step, sourceOrder) => ({ ...step, sourceOrder })), unit, { recordReads: modernReads });
    make('modern.recalculate.auraBoundary', noSteps);
    make('modern.recalculate.secondLoop', () => selected(step => step.phase === 'e'
      && !['modernClampCommon', 'clamp'].includes(step.id)), unit, { recordReads: modernReads });
    for (const sourceStep of modernDualSourceCastSteps()) {
      const key = sourceStep.sourceId;
      const enchantment = key === 'fear' ? 'EncCloakofFear' : 'EncImmolation';
      make(`${key}.write`, () => [sourceStep], base, { destination: 'BaseUnits[0]' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          const permanent = read('persistent', 'units')[0];
          const current = read('calculated', 'units')[0];
          return modernGroup1Admission(read, current, permanent, enchantment,
            'overland or combat cast source already occupied',
            'friendly group-1 target with an empty cast source; innate ability does not refuse the cast');
        }, writeRoutine: `${key}.write`,
        continue: (state, request) => continueModernCombatCast(state, routines, request),
      };
    }
    make('modern.cast.script', (state, args, request) => combatScriptSteps(state, args, request));
    // F273.1a: selected slot 138 skips every OLSpell unit-writing branch. The common
    // script still performs external reads/counter updates; this is only its unit projection.
    make('modern.overland.initialize', noSteps);
    make('modern.overland.entry', noSteps);
    make('modern.overland.script', (state, args, request) => overlandScriptSteps(state, args, request), base,
      { destination: 'BaseUnits[0]' });
    // F273.1f: these source intervals retain their real order. Only their unit-stat
    // projection is empty, conditional on normal surviving preparation without death/report/error calls;
    // actual secondary-coordinate, map, discovery, contact and cache writes are not absent.
    make('modern.overland.checkForDrowning.entry', noSteps, unit,
      { label: 'Checkfordrowning entry: unconditional recalculation follows' });
    make('modern.overland.checkForDrowning.survivalBoundary', noSteps, unit,
      { label: 'Drowning predicates: conditional surviving-participant projection; no terrain/stack default' });
    make('modern.overland.refreshUnitsOnMapStatus', noSteps, unit,
      { label: 'Map refresh: secondary-coordinate/map writes outside qualified unit-stat readers' });
    make('modern.overland.recalculateVisibility', noSteps, unit,
      { label: 'Visibility: discovery/contact writes outside qualified unit-stat readers' });
    make('modern.overland.resetAllCityData', noSteps, unit,
      { label: 'City reset: invalidation writes outside qualified unit-stat readers' });
    const enterCombat = state => {
      if (base(state).incombat) return;
      // The established fresh-combat starting-state convention, not another spell cast.
      // PROVENANCE[modern.enterCombat]: UNVERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; gap=fresh-combat starting-state convention, not a reconstructed combat-entry write; pointer=CLAUDE.md
      castRecordOperation(state, 'modern.enterCombat', 'a', base(state), ['incombat'],
        u => { u.incombat = true; }, null, 'BaseUnits[0]');
      // PROVENANCE[modern.enterCombat.context]: UNVERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; gap=separate global combat context supplied by the fresh-combat starting-state convention, not a reconstructed entry write; pointer=CLAUDE.md
      castRecordOperation(state, 'modern.enterCombat.context', 'a', state.external, ['isCombat'],
        external => { external.isCombat = true; }, null, 'external');
      runModernRecalculation(state, routines, { com: true, tap: -1, tax: -1, tay: -1 });
    };
    program.beforeRequest = (state, request) => {
      if (request.context === 'combat') enterCombat(state);
      else if (request.context === 'overland') {
        if (state.external.isCombat || base(state).incombat) {
          // Named generically since C09.b.M: Sanctify was the only overland cast when this
          // guard was written, and Endurance is now one too — on base CoM2, which has no
          // Sanctify at all, so naming it would misreport every failure of this guard.
          throw new Error(`overland ${request.key} request cannot enter after the combat transition`);
        }
      }
    };
    program.finalize = enterCombat;
    // C09.b.M hoists these three out of the Warlord branch below. They were Warlord-only
    // because Warlord shipped the only overland casts; Endurance is `spells.ini` [123]
    // `CastingLocation=1` in *both* modern builds, so base CoM2 needs them too. Nothing about
    // them was Warlord-specific: each calls `modern.overland.*` routines that are already
    // `make`d for every modern program above, and `program.beforeRequest` / `program.finalize`
    // have always handled the overland-to-combat transition at this same modern level.
    const finishOverlandRequest = (state, request, spell) => {
      invokeCastRoutine(state, routines, 'modern.overland.script', { spell }, request);
      invokeCastRoutine(state, routines, 'modern.overland.checkForDrowning.entry', {}, request);
      runModernRecalculation(state, routines, { com: false, tap: -1, tax: -1, tay: -1 }, request);
      invokeCastRoutine(state, routines, 'modern.overland.checkForDrowning.survivalBoundary', {}, request);
      invokeCastRoutine(state, routines, 'modern.overland.refreshUnitsOnMapStatus', { ownerset: true }, request);
      invokeCastRoutine(state, routines, 'modern.overland.recalculateVisibility', {}, request);
      invokeCastRoutine(state, routines, 'modern.overland.resetAllCityData', {}, request);
    };
    const localOverlandRecalculation = (state, request) => {
      const target = base(state);
      runModernRecalculation(state, routines, { com: false,
        tap: target.plane, tax: target.overlandx, tay: target.overlandy }, request);
    };
    const installOverlandHandler = (key, field, spell, sourceStep, continuation) => {
      make(`${key}.write`, () => [sourceStep],
      base, { destination: 'BaseUnits[0]' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          const permanent = read('persistent', 'units')[0];
          const current = read('calculated', 'units')[0];
          const runtime = read('template', 'spells')[key];
          if (!runtime || runtime.slot !== spell.slot || runtime.group !== spell.group
              || runtime.enchantment !== spell.enchantment || runtime.location !== 1) {
            throw new Error(`${key} runtime definition is outside the qualified source slice`);
          }
          if (current.owner !== read('external', 'caster')) return { admitted: false, reason: 'current owner is not the caster' };
          if (spell.group === 15 && permanent.fantastic) return { admitted: false, reason: 'group 15 rejects permanent Fantastic' };
          const present = permanent.OverlandEnchantmentFlags[field] || permanent.CombatEnchantmentFlags[field];
          return { admitted: !present, reason: present ? 'overland or combat cast source already occupied'
            : `friendly group-${spell.group} target with an empty cast source` };
        }, writeRoutine: `${key}.write`,
        enter: (state, request) => {
          invokeCastRoutine(state, routines, 'modern.overland.initialize', { spell: spell.slot }, request);
          invokeCastRoutine(state, routines, 'modern.overland.entry',
            { spell: spell.slot, target: state.external.target, caster: state.external.caster }, request);
        }, continue: continuation,
      };
    };
    if (version === 'com2_1.05.11') {
      // [179] uses the generic overland group-1 source store. Its two later
      // recalculations make the compiled Blood Lust mutation durable.
      // STAT-FORMULA[bloodLust:overlandSource]
      // PROVENANCE[bloodLust:overlandSource]: VERIFIED versions=com2_1.05.11; sources=Reference docs/Caster binary/F250.2.overland-store.reconstruction.md@span:25:a2f2e4e39294350d4cf34f65
      const sourceStep = statStep({ id: 'bloodLust:overlandSource', sourceId: 'bloodLust',
        sourceLabel: 'Blood Lust', phase: 'buffs', writes: ['OverlandEnchantmentFlags'],
        recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncBloodLust = true; } });
      installOverlandHandler('bloodLust', 'EncBloodLust', C06_BASE_BLOOD_LUST_SPELL,
        sourceStep, (state, request) => {
          localOverlandRecalculation(state, request);
          finishOverlandRequest(state, request, 179);
        });
    }

    // C09.b.M: Endurance, the one modern key of this row whose record is overland-only.
    // `spells.ini` [123] is `CastingLocation=1` in both builds, so unlike Lionheart there is no
    // combat arm to choose between — the cast reaches the unit through the overland store, and
    // the flag merges into the selector-0 aggregate its region-c consumer reads. Slot 123 is not
    // one of the slots the overland continuation tests for specially (229 and 168), so it takes
    // the ordinary single `$5C5032` recalculation, as slots 344 and 264 do.
    for (const key of MODERN_C09B_LIFE_CAST_KEYS) {
      if (!modernOverlandCastKey(version, key)) continue;
      const spell = C09B_MODERN_SPELLS[key];
      const field = unitEnchantmentFieldFor(key, version);
      const sourceStep = lifeBuffCastSteps(version, { [key]: true })
        .find(step => step.sourceId === key);
      installOverlandHandler(key, field.modern, spell, sourceStep, (state, request) => {
        localOverlandRecalculation(state, request); // shared $5C5032 call
        finishOverlandRequest(state, request, spell.slot);
      });
    }
    // C09.c.M: base CoM2's Land Linking, the one modern build whose [16] is overland-only
    // (`CastingLocation=1`). Warlord's Nature Link is the same calc key with `2`, so it is an
    // ordinary combat cast and is installed with the DOS arm below instead. Slot 16 is not one of
    // the slots the overland continuation tests for specially (229 and 168), so it takes the
    // ordinary single `$5C5032` recalculation, as slots 123, 344 and 264 do.
    for (const key of MODERN_C09C_TERRAIN_CAST_KEYS) {
      if (!modernOverlandCastKey(version, key)) continue;
      const spell = C09C_MODERN_SPELLS[version][key];
      const field = unitEnchantmentFieldFor(key, version);
      const sourceStep = terrainLinkCastSteps(version, { [key]: true })
        .find(step => step.sourceId === key);
      installOverlandHandler(key, field.modern, spell, sourceStep, (state, request) => {
        localOverlandRecalculation(state, request); // shared $5C5032 call
        finishOverlandRequest(state, request, spell.slot);
      });
    }
    // Base CoM2 [47] is overland-only. The generic group-1 store writes the
    // overland source before the local full recalculation and common overland tail.
    if (modernOverlandCastKey(version, 'focusMagic')) {
      const key = 'focusMagic';
      const spell = C10B_MODERN_SPELLS[version][key];
      const field = unitEnchantmentFieldFor(key, version);
      const sourceStep = permanentCastFlagSteps(version, { [key]: true }, true)
        .find(step => step.sourceId === key);
      installOverlandHandler(key, field.modern, spell, sourceStep, (state, request) => {
        localOverlandRecalculation(state, request);
        finishOverlandRequest(state, request, spell.slot);
      });
    }
    {
      const key = 'spellLock';
      const spell = C10C_MODERN_SPELLS[version][key];
      const sourceStep = permanentCastFlagSteps(version, { spellLock: true }, true)
        .find(step => step.sourceId === key);
      installOverlandHandler(key, 'EncSpellLock', spell, sourceStep, (state, request) => {
        localOverlandRecalculation(state, request);
        finishOverlandRequest(state, request, spell.slot);
      });
    }
    // C12.M hoists [229]'s overland arm out of the Warlord branch. The slot-229 continuation
    // (`F276-source.evidence.md`, $5C4E57..$5C4F12) and `RemoveNormalUniteffects` ($5C4328) are
    // in the one `Caster.exe` both builds ship, and neither build's OLSpell has a slot-229 arm,
    // so base CoM2's Destiny takes the same sequence Warlord's Apotheosis already took.
    // F276-source.evidence.md reconstructs these fourteen stores in this exact order.
    make('apotheosis.removeNormalUnitEffects', () => {
      return [
      // STAT-FORMULA[apotheosis:clear:EncHeroism]
      // PROVENANCE[apotheosis:clear:EncHeroism]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
      statStep({ id: 'apotheosis:clear:EncHeroism', sourceId: 'destiny', sourceLabel: destinyLabel,
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncHeroism = false; } }),
      // STAT-FORMULA[apotheosis:clear:EncHolyWeapon]
      // PROVENANCE[apotheosis:clear:EncHolyWeapon]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
      statStep({ id: 'apotheosis:clear:EncHolyWeapon', sourceId: 'destiny', sourceLabel: destinyLabel,
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncHolyWeapon = false; } }),
      // STAT-FORMULA[apotheosis:clear:EncHolyArmor]
      // PROVENANCE[apotheosis:clear:EncHolyArmor]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
      statStep({ id: 'apotheosis:clear:EncHolyArmor', sourceId: 'destiny', sourceLabel: destinyLabel,
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncHolyArmor = false; } }),
      // STAT-FORMULA[apotheosis:clear:EncFlameBlade]
      // PROVENANCE[apotheosis:clear:EncFlameBlade]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
      statStep({ id: 'apotheosis:clear:EncFlameBlade', sourceId: 'destiny', sourceLabel: destinyLabel,
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncFlameBlade = false; } }),
      // STAT-FORMULA[apotheosis:clear:EncCCBreath]
      // PROVENANCE[apotheosis:clear:EncCCBreath]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
      statStep({ id: 'apotheosis:clear:EncCCBreath', sourceId: 'destiny', sourceLabel: destinyLabel,
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncCCBreath = false; } }),
      // STAT-FORMULA[apotheosis:clear:EncCCFlight]
      // PROVENANCE[apotheosis:clear:EncCCFlight]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
      statStep({ id: 'apotheosis:clear:EncCCFlight', sourceId: 'destiny', sourceLabel: destinyLabel,
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncCCFlight = false; } }),
      // STAT-FORMULA[apotheosis:clear:EncCCArmor]
      // PROVENANCE[apotheosis:clear:EncCCArmor]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
      statStep({ id: 'apotheosis:clear:EncCCArmor', sourceId: 'destiny', sourceLabel: destinyLabel,
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncCCArmor = false; } }),
      // STAT-FORMULA[apotheosis:clear:EncOrihalcon]
      // PROVENANCE[apotheosis:clear:EncOrihalcon]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
      statStep({ id: 'apotheosis:clear:EncOrihalcon', sourceId: 'destiny', sourceLabel: destinyLabel,
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncOrihalcon = false; } }),
      // STAT-FORMULA[apotheosis:clear:EncAnimated]
      // PROVENANCE[apotheosis:clear:EncAnimated]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
      statStep({ id: 'apotheosis:clear:EncAnimated', sourceId: 'destiny', sourceLabel: destinyLabel,
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncAnimated = false; } }),
      // STAT-FORMULA[apotheosis:clear:EncMithril]
      // PROVENANCE[apotheosis:clear:EncMithril]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
      statStep({ id: 'apotheosis:clear:EncMithril', sourceId: 'destiny', sourceLabel: destinyLabel,
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncMithril = false; } }),
      // STAT-FORMULA[apotheosis:clear:EncAdamant]
      // PROVENANCE[apotheosis:clear:EncAdamant]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
      statStep({ id: 'apotheosis:clear:EncAdamant', sourceId: 'destiny', sourceLabel: destinyLabel,
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncAdamant = false; } }),
      // STAT-FORMULA[apotheosis:clear:EncMagic]
      // PROVENANCE[apotheosis:clear:EncMagic]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
      statStep({ id: 'apotheosis:clear:EncMagic', sourceId: 'destiny', sourceLabel: destinyLabel,
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncMagic = false; } }),
        // STAT-FORMULA[apotheosis:experience]
        // PROVENANCE[apotheosis:experience]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
        statStep({ id: 'apotheosis:experience', sourceId: 'destiny', sourceLabel: destinyLabel,
          phase: 'buffs', writes: ['experience'], apply: u => { u.experience = 0; } }),
        // STAT-FORMULA[apotheosis:level]
        // PROVENANCE[apotheosis:level]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F276-apotheosis.reconstruction.md@span:17:f7ad925e167fcb15d5bac84c
        statStep({ id: 'apotheosis:level', sourceId: 'destiny', sourceLabel: destinyLabel,
          phase: 'buffs', writes: ['level'], apply: u => { u.level = 'normal'; } }),
      ];
    }, base,
    { destination: 'BaseUnits[0]' });
    // STAT-FORMULA[destiny:overlandSource]
    // PROVENANCE[destiny:overlandSource]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F250.2.overland-store.reconstruction.md@span:25:a2f2e4e39294350d4cf34f65
    const destinyOverlandSource = statStep({ id: 'destiny:overlandSource', sourceId: 'destiny',
      sourceLabel: destinyLabel, phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
      apply: u => { u.OverlandEnchantmentFlags.EncDestiny = true; } });
    installOverlandHandler('destiny', 'EncDestiny',
      C12_MODERN_SPELLS[version].destiny, destinyOverlandSource, (state, request) => {
        invokeCastRoutine(state, routines, 'apotheosis.removeNormalUnitEffects', {}, request);
        localOverlandRecalculation(state, request); // slot 229's extra $5C4F00 call
        localOverlandRecalculation(state, request); // shared $5C5032 call
        finishOverlandRequest(state, request, 229);
      });
    // C04.M: Chaos Channels [93], one overland cast behind three outcome keys, on both modern
    // builds (they ship one `Caster.exe`). Everything below is `F346.evidence.md`'s.
    //
    // Admission. Group 5 switches off the ownership, enemy, type-15/16, generic-duplicate and
    // immunity arms of `ValidUnitSpellTarget`, and the shipped [93] has no `NonHero` key, so two
    // refusals are reachable, the later winning: `SPTMustBeNormal` on the **permanent** Fantastic
    // byte ($0053DD65) and `SPTAlreadyHasBuff` on any of the **calculated** `EnchantmentFlags[33..35]`
    // ($0053E408). A group-5 cast has no owner test, so none is made here.
    //
    // The helper. `@Spells@ChaosChannelsEffect` exits without a write when any base overland CC
    // byte is set, and otherwise redraws `Random(3)` until the outcome is admissible: Flight is
    // excluded by base `flying` ($005C41C7), Breath by base `firebreath > 0` ($005C4234) and by base
    // `ranged > 0` while `CCRangedFBAllowed = 0` ($005C4266/$005C4275). The mark states the drawn
    // outcome, so an excluded outcome is one this cast cannot produce and the request is refused
    // with the helper's reason; the calculator does not substitute the outcome the redraw would
    // have found, which the card does not state.
    //
    // Continuation. The `$5D` arm calls the helper at $005C5049, then `RecalculateUnit` at
    // $005C5055, whose body is `RecalculateUnits(False, plane, x, y)` ($005A8C63), then joins the
    // overland common tail at $005C84B5: the `OverlandSpellEffect` script (`OLSpell` in both
    // builds, `MODDING.INI`:1107) and the Checkfordrowning tail, as every other overland cast.
    //
    // The script. Base CoM2's OLSpell has no Chaos Channels arm. Warlord's, the `SChaosChannels`
    // block ending at the `NOTCHAOSCHANNELS` label, branches on `IF (HASGLOBAL(W,GEDoomMastery) THEN {`,
    // a line missing its closing parenthesis: one arm sets all three permanent generic CC flags,
    // the other copies each overland CC flag into the permanent generic layer. Which branch the interpreter takes is unresolved, and no calculator input states Doom
    // Mastery, so no step is made for it. The copy is inert over the qualified domain: the only
    // qualified reader that tells the two layers apart is Apotheosis's overland clear, and a card
    // marking Apotheosis beside Chaos Channels is refused by `modernC04Refusals`.
    for (const key of C04M_CC_KEYS) {
      const spell = C04M_CHAOS_CHANNELS_SPELL;
      make(`${key}.write`, () => permanentCastFlagSteps(version, { [key]: true }, true)
        .filter(step => step.id === `${key}:cast`), base, { destination: 'BaseUnits[0]' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          const permanent = read('persistent', 'units')[0];
          const current = read('calculated', 'units')[0];
          const runtime = read('template', 'spells')[key];
          if (!runtime || runtime.slot !== spell.slot || runtime.group !== spell.group
              || runtime.location !== spell.location) {
            throw new Error(`${key} runtime definition is outside the qualified C04.M source slice`);
          }
          // $0053E3A2/$0053E3D0/$0053E3FE, the later and winning refusal.
          const heldFlag = C04M_CC_KEYS.map(other => C04M_CC_FLAGS[other])
            .find(flag => current.EnchantmentFlags[flag]);
          if (heldFlag) return { admitted: false, reason: `spell 93 refuses a calculated ${heldFlag}` };
          if (permanent.fantastic) return { admitted: false, reason: 'spell 93 refuses permanent Fantastic' };
          const overland = permanent.OverlandEnchantmentFlags;
          if (C04M_CC_KEYS.some(other => overland[C04M_CC_FLAGS[other]])) {
            return { admitted: false, reason: 'ChaosChannelsEffect exits: a base overland CC flag is set' };
          }
          // Base CoM2 carries no `flying` field; `modernC04Refusals` keeps a flying roster template
          // off this path, so a base CoM2 card that reaches here states no flight.
          if (key === 'ccFlight' && isWarlordVersion(version)
              && requiredCastField(permanent, 'flying', 'BaseUnits')) {
            return { admitted: false, reason: 'ChaosChannelsEffect cannot draw Flight: base flying' };
          }
          if (key === 'ccFireBreath') {
            if (requiredCastField(permanent, 'firebreath', 'BaseUnits') > 0) {
              return { admitted: false, reason: 'ChaosChannelsEffect cannot draw Breath: base firebreath > 0' };
            }
            if (requiredCastField(permanent, 'ranged', 'BaseUnits') > 0
                && C04M_CC_RANGED_FB_ALLOWED === 0) {
              return { admitted: false, reason: 'ChaosChannelsEffect cannot draw Breath: base ranged > 0 and CCRangedFBAllowed = 0' };
            }
          }
          return { admitted: true, reason: 'non-Fantastic target with no Chaos Channels flag; the drawn outcome is admissible' };
        }, writeRoutine: `${key}.write`,
        enter: (state, request) => {
          invokeCastRoutine(state, routines, 'modern.overland.initialize', { spell: spell.slot }, request);
          invokeCastRoutine(state, routines, 'modern.overland.entry',
            { spell: spell.slot, target: state.external.target, caster: state.external.caster }, request);
        },
        continue: (state, request) => {
          localOverlandRecalculation(state, request); // RecalculateUnit, $005C5055
          finishOverlandRequest(state, request, spell.slot);
        },
      };
    }
    if (isWarlordVersion(version)) {
      combatScriptSteps = (state, args, request) => [...rustPermanentClearSteps(request),
        ...revenantScriptSteps(version, request)];
      make('sanctify.write', () => [sanctifySourceStep()], base, { destination: 'BaseUnits[0]' });
      program.handlers.sanctify = {
        admit: (state, request, read) => {
          const permanent = read('persistent', 'units')[0];
          const current = read('calculated', 'units')[0];
          const spells = read('template', 'spells');
          const caster = read('external', 'caster');
          if (spells.sanctify.slot !== 138 || spells.sanctify.group !== 1
              || spells.sanctify.enchantment !== 42 || spells.sanctify.location !== 1) {
            throw new Error('Sanctify runtime definition is outside the qualified source slice');
          }
          // F264.1 is a last-result ladder. Group 1 has no Fantastic refusal.
          // Heroes are outside this qualified domain: NonHero runtime loading is unresolved.
          let reason = current.owner === caster ? 'friendly group-1 target with an empty cast source'
            : 'current owner is not the caster';
          let admitted = current.owner === caster;
          if (permanent.OverlandEnchantmentFlags.EncSanctify
              || permanent.CombatEnchantmentFlags.EncSanctify) {
            admitted = false; reason = 'Sanctify already occupies an overland or combat source';
          }
          return { admitted, reason };
        }, writeRoutine: 'sanctify.write',
        enter: (state, request) => {
          invokeCastRoutine(state, routines, 'modern.overland.initialize', { spell: 138 }, request);
          invokeCastRoutine(state, routines, 'modern.overland.entry',
            { spell: 138, target: state.external.target, caster: state.external.caster }, request);
        },
        continue: (state, request) => {
          const target = unit(state);
          // $5C5032 is the local pass before OLSpell. Checkfordrowning subsequently
          // enters another real pass at $5F299C (F273.1f), without a location filter.
          runModernRecalculation(state, routines, { com: false,
            tap: target.plane, tax: target.overlandx, tay: target.overlandy }, request);
          invokeCastRoutine(state, routines, 'modern.overland.script', { spell: 138 }, request);
          invokeCastRoutine(state, routines, 'modern.overland.checkForDrowning.entry', {}, request);
          runModernRecalculation(state, routines, { com: false, tap: -1, tax: -1, tay: -1 }, request);
          invokeCastRoutine(state, routines, 'modern.overland.checkForDrowning.survivalBoundary', {}, request);
          invokeCastRoutine(state, routines, 'modern.overland.refreshUnitsOnMapStatus', { ownerset: true }, request);
          invokeCastRoutine(state, routines, 'modern.overland.recalculateVisibility', {}, request);
          invokeCastRoutine(state, routines, 'modern.overland.resetAllCityData', {}, request);
        },
      };

      overlandScriptSteps = (state, args, request) => {
        // C11.M: Transmute Equipment's OLSpell arm. Unlike Spirit Link, whose binary store and
        // script arm both write, this spell's own writes are entirely the script's — the generic
        // overland store sets the OL flag and
        // `OLSpell.CAS!NOTTRANSMUTEEQUIPMENT!-10..-5 "SETOLENCHANTMENTFLAG(TU,EncTransmuteEquipment,1,0);" "SETENCHANTMENTFLAG(TU,EncOrihalcon,1,1);"`
        // then clears that flag, sets the permanent one, and re-equips a non-hero. Those are exactly
        // the two steps F256.2 already built, so they enter here as writers rather than as a
        // second implementation; their bodies, gates and citations stay where they are
        // (`permanentCastFlagSteps`, `stats_identity.js`).
        if (request && request.key === 'transmuteEquipment') {
          return permanentCastFlagSteps(version, { transmuteEquipment: true }, true)
            .filter(step => step.sourceId === 'transmuteEquipment');
        }
        // C06.M.d: Vampirism's OLSpell arm, three consecutive writes on `TU`, all selector 1
        // (the permanent record). The permanent generic EncUndead is the store the flat path
        // already positions as `vampirism:undeadCast`, so it is reused rather than spelt twice.
        if (request && request.key === 'vampirism') return vampirismOverlandScriptSteps(version);
        // C12.M: Rebuild's OLSpell arm. Its store is the generic one, as Spirit Link's is.
        if (request && request.key === 'rebuild') return rebuildOverlandScriptSteps();
        if (!request || request.key !== 'spiritLink') return [];
        let wasFantastic = false;
        return [
          // STAT-FORMULA[spiritLink:script:clearOverlandSource]
          // PROVENANCE[spiritLink:script:clearOverlandSource]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:11:0779aa5369f878b5c80daf10
          statStep({ id: 'spiritLink:script:clearOverlandSource', sourceId: 'spiritLink',
            sourceLabel: 'Spirit Link', phase: 'buffs', writes: ['OverlandEnchantmentFlags'],
            recordValues: true, apply: u => {
              wasFantastic = !!u.fantastic;
              u.OverlandEnchantmentFlags.EncSpiritLink = false;
            } }),
          // STAT-FORMULA[spiritLink:script:persistentSource]
          // PROVENANCE[spiritLink:script:persistentSource]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:11:0779aa5369f878b5c80daf10
          statStep({ id: 'spiritLink:script:persistentSource', sourceId: 'spiritLink',
            sourceLabel: 'Spirit Link', phase: 'buffs', writes: ['EnchantmentFlags'],
            recordValues: true, apply: u => { u.EnchantmentFlags.EncSpiritLink = true; } }),
          // STAT-FORMULA[spiritLink:script:resistance]
          // PROVENANCE[spiritLink:script:resistance]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:11:0779aa5369f878b5c80daf10
          statStep({ id: 'spiritLink:script:resistance', sourceId: 'spiritLink',
            sourceLabel: 'Spirit Link', phase: 'buffs', writes: ['res'], apply: u => { u.res += 2; } }),
          // STAT-FORMULA[spiritLink:script:sapiens]
          // PROVENANCE[spiritLink:script:sapiens]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:11:0779aa5369f878b5c80daf10
          statStep({ id: 'spiritLink:script:sapiens', sourceId: 'spiritLink', sourceLabel: 'Spirit Link',
            phase: 'buffs', writes: ['sapiens'], when: () => wasFantastic,
            apply: u => { u.sapiens = true; } }),
          // STAT-FORMULA[spiritLink:script:fantastic]
          // PROVENANCE[spiritLink:script:fantastic]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:11:0779aa5369f878b5c80daf10
          statStep({ id: 'spiritLink:script:fantastic', sourceId: 'spiritLink', sourceLabel: 'Spirit Link',
            phase: 'buffs', writes: ['fantastic'], when: () => wasFantastic,
            apply: u => { u.fantastic = false; } }),
          // STAT-FORMULA[spiritLink:script:level]
          // PROVENANCE[spiritLink:script:level]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS@span:11:0779aa5369f878b5c80daf10
          statStep({ id: 'spiritLink:script:level', sourceId: 'spiritLink', sourceLabel: 'Spirit Link',
            phase: 'buffs', writes: ['level'], when: () => wasFantastic,
            apply: u => { u.level = 'normal'; } }),
        ];
      };
      // STAT-FORMULA[spiritLink:overlandSource]
      // PROVENANCE[spiritLink:overlandSource]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F250.2.overland-store.reconstruction.md@span:25:a2f2e4e39294350d4cf34f65
      const spiritLinkOverlandSource = statStep({ id: 'spiritLink:overlandSource', sourceId: 'spiritLink',
        sourceLabel: 'Spirit Link', phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncSpiritLink = true; } });
      installOverlandHandler('spiritLink', 'EncSpiritLink',
        { slot: 344, group: 1, enchantment: 95 }, spiritLinkOverlandSource, (state, request) => {
          localOverlandRecalculation(state, request);
          finishOverlandRequest(state, request, 344);
        });
      // STAT-FORMULA[rust:combatSource]
      // PROVENANCE[rust:combatSource]: VERIFIED versions=com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F250.2.combat.reconstruction.md@span:26:9e097ad3a0b501e61a0fab92
      make('rust.write', () => [statStep({ id: 'rust:combatSource', sourceId: 'rust',
        sourceLabel: 'Rust', phase: 'debuffs', writes: ['CombatEnchantmentFlags'],
        recordValues: true, apply: u => { u.CombatEnchantmentFlags.EncRust = true; } })],
      base, { destination: 'BaseUnits[0]' });
      program.handlers.rust = {
        admit: (state, request, read) => {
          const current = read('calculated', 'units')[0];
          const runtime = read('template', 'spells').rust;
          if (!runtime || runtime.slot !== 88 || runtime.group !== 16
              || runtime.enchantment !== 83 || runtime.location !== 255) {
            throw new Error('Rust runtime definition is outside the qualified source slice');
          }
          if (current.owner === read('external', 'enemyCaster')) {
            return { admitted: false, reason: 'group 16 requires an enemy target' };
          }
          return { admitted: !current.fantastic, reason: current.fantastic
            ? 'group 16 rejects calculated Fantastic' : 'group 16 admits calculated non-Fantastic' };
        }, writeRoutine: 'rust.write',
        continue: (state, request) => continueModernCombatCast(state, routines, request),
      };
      // C11.M: Insulation, admitted as a group-1 cast on the combat arm. `CastingLocation=0`
      // admits the overland arm too; the combat one is modelled (see the scope block above and
      // `PROVENANCE[insulation:cast]`). Its writer is the carrier step
      // `buffs:insulation:cast` (`permanentCastFlagSteps`), the same body the temporary flat
      // placement uses, so the handler supplies admission and continuation only.
      make('insulation.write', () => permanentCastFlagSteps(version, { insulation: true }, true)
        .filter(step => step.id === 'insulation:cast'), base, { destination: 'BaseUnits[0]' });
      program.handlers.insulation = {
        admit: (state, request, read) => {
          const permanent = read('persistent', 'units')[0];
          const current = read('calculated', 'units')[0];
          const runtime = read('template', 'spells').insulation;
          if (!runtime || runtime.slot !== 252 || runtime.group !== 1
              || runtime.enchantment !== 76 || runtime.location !== 0) {
            throw new Error('Insulation runtime definition is outside the qualified source slice');
          }
          // Group 1 has no Fantastic or hero refusal; the duplicate test is the only other gate.
          return modernGroup1Admission(read, current, permanent, 'EncInsulation',
            'Insulation already occupies an overland or combat source');
        }, writeRoutine: 'insulation.write',
        continue: (state, request) => continueModernCombatCast(state, routines, request),
      };
      // C14.a: Shadow Strike, Blaze of Glory and Berserk, admitted as group-1 combat casts the way
      // Insulation is. Each writer is its carrier step `buffs:<key>:cast`
      // (`permanentCastFlagSteps`), the same body the temporary flat placement uses, so the
      // handler supplies admission and continuation only.
      // C14.b's Zeal, Venom and Colossal Strength take the same handler.
      for (const key of C14_WARLORD_CAST_KEYS) {
        const spell = C14_WARLORD_SPELLS[key];
        const flag = C14_WARLORD_FLAGS[key];
        make(`${key}.write`, () => permanentCastFlagSteps(version, { [key]: true }, true)
          .filter(step => step.id === `${key}:cast`), base, { destination: 'BaseUnits[0]' });
        program.handlers[key] = {
          admit: (state, request, read) => {
            const permanent = read('persistent', 'units')[0];
            const current = read('calculated', 'units')[0];
            const runtime = read('template', 'spells')[key];
            if (!runtime || runtime.slot !== spell.slot || runtime.group !== spell.group
                || runtime.enchantment !== spell.enchantment || runtime.location !== spell.location) {
              throw new Error(`${key} runtime definition is outside the qualified C14 source slice`);
            }
            // Group 1 has no Fantastic refusal. Blaze of Glory's `NonHero` refusal reads the
            // permanent `ishero` (F264.1 $0053DF71); heroes are outside this domain, so the
            // duplicate test is the only other gate reached.
            return modernGroup1Admission(read, current, permanent, flag,
              `${key} already occupies an overland or combat source`);
          }, writeRoutine: `${key}.write`,
          continue: (state, request) => continueModernCombatCast(state, routines, request),
        };
      }
      // C15: Divine Protection, a group-15 combat cast. Its writer is the carrier step
      // `buffs:divineProtection:cast` (`permanentCastFlagSteps`), the body the temporary flat
      // placement uses too, so the handler supplies admission and continuation only. The
      // admission is Flame Blade's group-15 one: calculated owner, the permanent-Fantastic refusal,
      // then the overland/combat duplicate test on index 86.
      make('divineProtection.write', () => permanentCastFlagSteps(version, { divineProtection: true }, true)
        .filter(step => step.id === 'divineProtection:cast'), base, { destination: 'BaseUnits[0]' });
      program.handlers.divineProtection = {
        admit: (state, request, read) => {
          const spell = C15_WARLORD_DIVINE_PROTECTION;
          const permanent = read('persistent', 'units')[0];
          const current = read('calculated', 'units')[0];
          const runtime = read('template', 'spells').divineProtection;
          if (!runtime || runtime.slot !== spell.slot || runtime.group !== spell.group
              || runtime.enchantment !== spell.enchantment || runtime.location !== spell.location) {
            throw new Error('divineProtection runtime definition is outside the qualified C15 source slice');
          }
          if (current.owner !== read('external', 'caster')) {
            return { admitted: false, reason: 'current owner is not the caster' };
          }
          if (permanent.fantastic) return { admitted: false, reason: 'group 15 rejects permanent Fantastic' };
          const present = permanent.OverlandEnchantmentFlags.EncDivineProtection
            || permanent.CombatEnchantmentFlags.EncDivineProtection;
          return { admitted: !present, reason: present
            ? 'divineProtection already occupies an overland or combat source'
            : 'friendly non-Fantastic group-15 target with an empty cast source' };
        }, writeRoutine: 'divineProtection.write',
        continue: (state, request) => continueModernCombatCast(state, routines, request),
      };
      // C11.M: Transmute Equipment, an overland group-15 cast. The source store is the generic
      // overland one; the spell's own writes are its OLSpell arm, supplied by
      // `overlandScriptSteps` above. Slot 264 is not one of the slots the overland continuation
      // tests for specially (229 and 168), so it takes the ordinary single `$5C5032`
      // recalculation, as Spirit Link's slot 344 does.
      // STAT-FORMULA[transmuteEquipment:overlandSource]
      // PROVENANCE[transmuteEquipment:overlandSource]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=three separate gaps. (1) The generic overland store is reconstructed and its fragment admits exactly the two groups whose SpellGroup-1 is 0 or $0E, which are groups 1 and 15, so slot 264's group-15 row reaches the same store its sibling casts do. What is missing is an anchor manifest entry binding that span to this formula id, since the reviewed span was read for the Sanctify/Spirit Link/Apotheosis sources and no anchor review was performed for this one. (2) The group-15 permanent-Fantastic predicate is carried to this cast from F264.1, whose enumerated callers are the combat targeting paths, while slot 264 is CastingLocation=1 and reaches the overland targeting routine instead, so the predicate is assumed to be shared rather than evidenced there. Apotheosis (slot 229, group 15, location 1) already carries the same assumption, which is precedent and not evidence. (3) The duplicate test reads the overland and combat layers only, matching F264.1 $0053E050/$0053E090, while CreateUnit.CAS lines 74-76 grant the *base* flag on an adamantium+orihalcon unit with the stated purpose of preventing a redundant enchantment. No cited source settles whether that base grant refuses this cast, so an equipped unit is admitted here exactly as the preceding flat path admitted it; pointer=Reference docs/Caster binary/F250.2.overland-store.reconstruction.md
      const transmuteOverlandSource = statStep({ id: 'transmuteEquipment:overlandSource',
        sourceId: 'transmuteEquipment', sourceLabel: 'Transmute Equipment',
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncTransmuteEquipment = true; } });
      installOverlandHandler('transmuteEquipment', 'EncTransmuteEquipment',
        { slot: 264, group: 15, enchantment: 69 }, transmuteOverlandSource, (state, request) => {
          localOverlandRecalculation(state, request); // shared $5C5032 call
          finishOverlandRequest(state, request, 264);
        });
      // C06.M.d: Vampirism, an overland group-15 cast. `IsOverlandUnitTargetingSpell` admits
      // group 15 to the overland unit path, whose UI and AI callers reach the same
      // `ValidUnitSpellTarget` ladder as the combat head (F254.1 §3.3). Slot 257 matches none of
      // that ladder's special-slot arms, so the helper's three tests are the admission: calculated
      // owner, the group-15 permanent-Fantastic arm, and the overland/combat duplicate test on
      // index 80. The generic overland store sets the overland EncVampirism; slot 257 is not one
      // of the slots the continuation tests specially (229 and 168), so it takes the single local
      // `$5C5032` recalculation before OLSpell. That first pass already sees the overland flag
      // through the merge, so late `UnitCalc` runs its Vampirism block — including the repeated
      // permanent EncUndead — before OLSpell writes the same flag.
      // STAT-FORMULA[vampirism:overlandSource]
      // PROVENANCE[vampirism:overlandSource]: VERIFIED versions=com2_warlord_1.5.12.9; sources=TABLE=Reference docs/Script source/Warlord 1.5.12.9/spells.ini@span:16:5f60a7b76468e47a67c8313e | Reference docs/Caster binary/F250.2.overland-store.reconstruction.md@span:25:a2f2e4e39294350d4cf34f65
      const vampirismOverlandSource = statStep({ id: 'vampirism:overlandSource',
        sourceId: 'vampirism', sourceLabel: 'Vampirism',
        phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncVampirism = true; } });
      installOverlandHandler('vampirism', 'EncVampirism', C06_WARLORD_VAMPIRISM_SPELL,
        vampirismOverlandSource, (state, request) => {
          localOverlandRecalculation(state, request); // shared $5C5032 call
          finishOverlandRequest(state, request, C06_WARLORD_VAMPIRISM_SPELL.slot);
        });
      // C12.M: Rebuild, an overland group-1 cast whose record is [344] Spirit Link's shape, so it
      // takes Spirit Link's sequence: the generic overland store (group 1, no Fantastic refusal,
      // the overland/combat duplicate test), then the single local `$5C5032` recalculation (slot
      // 338 is neither 229 nor 168), then OLSpell's arm (`rebuildOverlandScriptSteps`) and the
      // common tail. The UnitCalcPre `!NOREBUILD!` block that re-sets the overland flag each pass
      // only feeds that duplicate test, which no second request in one run reaches.
      // STAT-FORMULA[rebuild:overlandSource]
      // PROVENANCE[rebuild:overlandSource]: VERIFIED versions=com2_warlord_1.5.12.9; sources=TABLE=Reference docs/Script source/Warlord 1.5.12.9/spells.ini@span:19:402a947b018b20a37cf8169f | Reference docs/Caster binary/F250.2.overland-store.reconstruction.md@span:25:a2f2e4e39294350d4cf34f65
      const rebuildOverlandSource = statStep({ id: 'rebuild:overlandSource', sourceId: 'rebuild',
        sourceLabel: 'Rebuild', phase: 'buffs', writes: ['OverlandEnchantmentFlags'], recordValues: true,
        apply: u => { u.OverlandEnchantmentFlags.EncRebuild = true; } });
      installOverlandHandler('rebuild', 'EncRebuild', C12_MODERN_SPELLS[version].rebuild,
        rebuildOverlandSource, (state, request) => {
          localOverlandRecalculation(state, request); // shared $5C5032 call
          finishOverlandRequest(state, request, C12_MODERN_SPELLS[version].rebuild.slot);
        });
    }

  // STAT-FORMULA[holyWeapon:combatSource]
  // PROVENANCE[holyWeapon:combatSource]: VERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/Caster binary/F250.2.combat.reconstruction.md@span:26:9e097ad3a0b501e61a0fab92
    make('holyWeapon.write', () => [nativeStep('holyWeapon:combatSource', 'buffs',
      ['CombatEnchantmentFlags'], u => { u.CombatEnchantmentFlags.EncHolyWeapon = true; })], base,
      { destination: 'BaseUnits[0]' });
    program.handlers.holyWeapon = {
      admit: (state, request, read) => {
        const permanent = read('persistent', 'units')[0];
        const current = read('calculated', 'units')[0];
        if (current.owner !== 0) return { admitted: false, reason: 'current owner is not the caster' };
        if (permanent.fantastic) return { admitted: false, reason: 'group 15 rejects permanent Fantastic' };
        if (permanent.OverlandEnchantmentFlags.EncHolyWeapon
          || permanent.CombatEnchantmentFlags.EncHolyWeapon) {
          return { admitted: false, reason: 'Holy Weapon already occupies an overland or combat source' };
        }
        return { admitted: true, reason: 'friendly non-Fantastic target with an empty cast source' };
      }, writeRoutine: 'holyWeapon.write',
      continue: (state, request) => continueModernCombatCast(state, routines, request),
    };
  } else {
    make('dos.load.beforeConstructor', () => selected(step => initPhases.has(step.phase)));
    make('dos.load.afterDamage', noSteps);
    make('dos.initial.externalContext', noSteps);
    make('dos.cast.aggregation', noSteps);
    make('dos.constructor.toMask', state => [
      ...selected(step => step.id === 'golem:resistElements'),
  // STAT-FORMULA[holyWeapon:constructorReset]
  // PROVENANCE[holyWeapon:constructorReset]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:34:20d77020accf9f4d3794d92b
      { ...nativeStep('holyWeapon:constructorReset', 'a',
      ['toHit', 'toHitMelee', 'toHitRtb', 'toBlk', 'holyWeaponConsumed'], u => {
        u.toHit = state.template.toHit; u.toHitMelee = 0; u.toHitRtb = 0; u.toBlk = 30;
        u.holyWeaponConsumed = false;
        }), sourceId: 'constructorReset', sourceLabel: 'Constructor threshold reset' }, ...selected(step => step.id === 'stat:base').map(step => ({ ...step,
  // STAT-FORMULA[constructorBase]
  // PROVENANCE[constructorBase]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:35:79c228373f112fc330213fc3 | Reference docs/DOS reconstructed/unitcalc.c@span:35:914e8e5cdd2a0a54da6da3a3
        id: 'constructorBase', phase: 'a', sourceOrder: 1,
        writes: ['atk', 'rtb', 'def', 'res'], apply: (u, ctx) => {
          const copied = { ...u }; step.apply(copied, ctx);
          for (const field of ['atk', 'rtb', 'def', 'res']) u[field] = copied[field];
        } })),
      ...selected(step => ['holyBonus', 'resistanceToAll'].includes(step.id)),
      ...selected(step => step.phase === 'c' && ['level', 'lucky'].includes(step.id)).map(dosWithoutHp)]);
    make('dos.constructor.maskToSpecials', noSteps);
    make('dos.constructor.afterSpecials', noSteps);
    make('dos.battlefield.toMutationRead', noSteps);
    make('dos.battlefield.toMask', noSteps);
    make('dos.battlefield.afterSpecials', () => selected(step => step.phase === 'e'));
    // The source argument is a saved mask. In 1.31 the consumer is inline in the
    // constructor, while the two later builds execute it in each Specials invocation.
    // The DOS derivation has exactly one secondary slot — the shared `.ranged` byte standing
    // for conventional ranged, Thrown, both Breaths and the gazes at once — and `ctx.channels`
    // is where the calculation publishes it. Asking for it by count rather than by index says
    // what the two readers below depend on, and a modern-shaped list reaching a DOS program
    // stops here instead of being read as the shared slot (`SPEC.md`, *Out-of-range values stop
    // the run*). The fallback shape `contextChannels` supplies for a context that names no
    // channel carries no `gazeType`, which `dosSharedSlotTyped` would read as a typed slot, so
    // an absent list is a halt rather than a default.
    const dosSharedSlot = (ctx) => {
      const channels = ctx && ctx.channels;
      if (!Array.isArray(channels) || channels.length !== 1) {
        throw new Error(`cast execution: ${version} expects one shared secondary slot on the `
          + `step context, got ${Array.isArray(channels) ? channels.length : JSON.stringify(channels)}`);
      }
      return channels[0];
    };
    const hwSteps = (state, args) => {
      let present = !!(args.enchantments & flag);
      const rows = [
  // STAT-FORMULA[holyArms:battleGrant]
  // PROVENANCE[holyArms:battleGrant]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:35:ad8180e26b7f5de1397ad6b2 | Reference docs/DOS reconstructed/unitcalc.c@span:35:f9111a8055fdc011273007af | Reference docs/DOS reconstructed/unitcalc.c@span:35:8515a9b92424ba7452e700ce | Reference docs/DOS reconstructed/unitcalc.c@span:35:174df4abd09c94c5077e3b00 | Reference docs/DOS reconstructed/unitcalc.c@span:35:31d97043b2d13f84f1d80775 | Reference docs/DOS reconstructed/unitcalc.c@span:35:55817194328659f428b39f39
        { ...nativeStep('holyArms:battleGrant', 'c', ['enchantments', 'holyWeaponPresent'], u => {
          u.enchantments = (u.enchantments | flag) >>> 0;
          u.holyWeaponPresent = true;
          if (isMoM131Version(version)) present = true;
        }), sourceId: 'holyArms', sourceLabel: 'Holy Arms', when: u => state.external.holyArms
          && (isCoM1Version(version)
            ? com1NormalCeilingAdmits(state.persistent.type, state.persistent.fantastic,
              'Holy Arms com_6.08')
            : !u.fantastic && !(args.mutations & 32)) },
        // F315: `holyWeaponPresent` is set here rather than at the cast, because the cast now
        // writes the permanent carrier and this is the calculated record. The two flags answer
        // the same question on DOS — the consumer ran with the enchantment in its mask — which
        // is also how the modern arm writes them, both in its own consumer step.
  // STAT-FORMULA[holyWeapon:melee]
  // PROVENANCE[holyWeapon:melee]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:35:ad8180e26b7f5de1397ad6b2 | Reference docs/DOS reconstructed/unitcalc.c@span:35:f9111a8055fdc011273007af | Reference docs/DOS reconstructed/unitcalc.c@span:35:8515a9b92424ba7452e700ce | Reference docs/DOS reconstructed/unitcalc.c@span:35:174df4abd09c94c5077e3b00 | Reference docs/DOS reconstructed/unitcalc.c@span:35:31d97043b2d13f84f1d80775 | Reference docs/DOS reconstructed/unitcalc.c@span:35:55817194328659f428b39f39
        nativeStep('holyWeapon:melee', 'c',
          ['toHitMelee', 'holyWeaponConsumed', 'holyWeaponPresent'], u => {
          if (present) {
            u.toHitMelee += 10; u.holyWeaponConsumed = true; u.holyWeaponPresent = true;
          }
        }),
        // 1.31 names its three admitted types outright (`== RAT_THROWN ||
        // RAT_CLASS == RAT_CLASS_BOULDER || RAT_CLASS == RAT_CLASS_MISSILE`, 131:0x8F1FF/
        // 0x8F214/0x8F227); the two later builds widen the class test to `<= RAT_CLASS_MISSILE`
        // (160:0x8F1FB, com1:0x8F1C0), which admits `RAT_CLASS(RAT_NONE) == 0` and nothing else
        // new — a gaze is 103..105, class 10, and stays excluded in every build. So the third
        // arm is the `RAT_NONE` sentinel itself, and it is asked through `dosSharedSlotTyped`,
        // the established reading of `bu->ranged_type != RAT_NONE` (`combat_abilities.js`),
        // whose third term is the record's gaze fact: the calculator holds a gaze type in
        // neither of the slot's two type fields, so a pair of `=== 'none'` tests reads a
        // gaze-carrying slot as an empty one.
  // STAT-FORMULA[holyWeapon:secondary]
  // PROVENANCE[holyWeapon:secondary]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:35:ad8180e26b7f5de1397ad6b2 | Reference docs/DOS reconstructed/unitcalc.c@span:35:f9111a8055fdc011273007af | Reference docs/DOS reconstructed/unitcalc.c@span:35:8515a9b92424ba7452e700ce | Reference docs/DOS reconstructed/unitcalc.c@span:35:174df4abd09c94c5077e3b00 | Reference docs/DOS reconstructed/unitcalc.c@span:35:31d97043b2d13f84f1d80775 | Reference docs/DOS reconstructed/unitcalc.c@span:35:55817194328659f428b39f39
        nativeStep('holyWeapon:secondary', 'c', ['toHitRtb'], (u, ctx) => {
          if (present && (['missile', 'boulder'].includes(u.rangedType) || u.thrownType === 'thrown'
            || (!isMoM131Version(version) && !dosSharedSlotTyped(u, dosSharedSlot(ctx))))) u.toHitRtb += 10;
        }),
  // STAT-FORMULA[holyWeapon:weapon]
  // PROVENANCE[holyWeapon:weapon]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:35:ad8180e26b7f5de1397ad6b2 | Reference docs/DOS reconstructed/unitcalc.c@span:35:f9111a8055fdc011273007af | Reference docs/DOS reconstructed/unitcalc.c@span:35:8515a9b92424ba7452e700ce | Reference docs/DOS reconstructed/unitcalc.c@span:35:174df4abd09c94c5077e3b00 | Reference docs/DOS reconstructed/unitcalc.c@span:35:31d97043b2d13f84f1d80775 | Reference docs/DOS reconstructed/unitcalc.c@span:35:55817194328659f428b39f39
        nativeStep('holyWeapon:weapon', 'c', ['Weapon_Plus1'], u => {
          if (present && !u.Weapon_Plus1) u.Weapon_Plus1 = 1;
        }),
  // STAT-FORMULA[fantastic:weapon]
  // PROVENANCE[fantastic:weapon]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:35:ad8180e26b7f5de1397ad6b2 | Reference docs/DOS reconstructed/unitcalc.c@span:35:f9111a8055fdc011273007af | Reference docs/DOS reconstructed/unitcalc.c@span:35:8515a9b92424ba7452e700ce | Reference docs/DOS reconstructed/unitcalc.c@span:35:174df4abd09c94c5077e3b00 | Reference docs/DOS reconstructed/unitcalc.c@span:35:31d97043b2d13f84f1d80775 | Reference docs/DOS reconstructed/unitcalc.c@span:35:55817194328659f428b39f39
        { ...nativeStep('fantastic:weapon', 'c', ['Weapon_Plus1'], u => {
          if ((u.fantastic || dosRaceByte(u.race) >= (isMoM131Version(version) ? 14 : 15))
            && !u.Weapon_Plus1) u.Weapon_Plus1 = 1;
        }), sourceId: 'fantastic', sourceLabel: 'Intrinsic magical weapon' },
      ];
      if (!isMoM131Version(version)) {
        // One invocation's normalization block captures its selected common value
        // before the three source-ordered subtraction/addition writes.
        let common;
        let shift;
        // `bu->ranged_type != RAT_NONE` is the normalization's own entry test (160:0x8F23E,
        // com1:0x8F203) and its exit test (160:0x8F25F, com1:0x8F224), so `none` is that
        // sentinel and not a test for whether a secondary attack exists. A gaze is a `ranged_type`
        // value, so it takes the guarded arm: `common = min(melee_tohit, ranged_tohit)` is 0
        // for a unit whose gaze took neither secondary increment, `common <= 0` skips the
        // shift, and the exit test
        // leaves `ranged_tohit` alone. Read through the two type fields alone the same slot
        // answers as untyped, which folds the melee threshold into the shared one.
        const none = (u, ctx) => !dosSharedSlotTyped(u, dosSharedSlot(ctx));
        rows.push(
  // STAT-FORMULA[toHitNormalize:secondary]
  // PROVENANCE[toHitNormalize:secondary]: VERIFIED versions=mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:28:42b00139fa69c4a74a57ff56 | Reference docs/DOS reconstructed/unitcalc.c@span:35:9081715dc3a0045727a4a3ff | Reference docs/DOS reconstructed/unitcalc.c@span:35:174df4abd09c94c5077e3b00
          { ...nativeStep('toHitNormalize:secondary', 'c', ['toHitRtb'], u => { u.toHitRtb -= common; }),
            sourceId: 'toHitNormalize', sourceLabel: 'Shared To Hit normalization',
            when: (u, ctx) => {
              common = none(u, ctx) ? u.toHitMelee : Math.min(u.toHitMelee, u.toHitRtb);
              shift = none(u, ctx) || common > 0;
              return !none(u, ctx) && shift;
            } },
  // STAT-FORMULA[toHitNormalize:melee]
  // PROVENANCE[toHitNormalize:melee]: VERIFIED versions=mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:28:42b00139fa69c4a74a57ff56 | Reference docs/DOS reconstructed/unitcalc.c@span:35:9081715dc3a0045727a4a3ff | Reference docs/DOS reconstructed/unitcalc.c@span:35:174df4abd09c94c5077e3b00
          { ...nativeStep('toHitNormalize:melee', 'c', ['toHitMelee'], u => { u.toHitMelee -= common; }),
            sourceId: 'toHitNormalize', sourceLabel: 'Shared To Hit normalization', when: () => shift },
  // STAT-FORMULA[toHitNormalize:common]
  // PROVENANCE[toHitNormalize:common]: VERIFIED versions=mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:28:42b00139fa69c4a74a57ff56 | Reference docs/DOS reconstructed/unitcalc.c@span:35:9081715dc3a0045727a4a3ff | Reference docs/DOS reconstructed/unitcalc.c@span:35:174df4abd09c94c5077e3b00
          { ...nativeStep('toHitNormalize:common', 'c', ['toHit'], u => { u.toHit += common; }),
            sourceId: 'toHitNormalize', sourceLabel: 'Shared To Hit normalization', when: () => shift },
  // STAT-FORMULA[toHitNormalize:absentSecondary]
  // PROVENANCE[toHitNormalize:absentSecondary]: VERIFIED versions=mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:28:42b00139fa69c4a74a57ff56 | Reference docs/DOS reconstructed/unitcalc.c@span:35:9081715dc3a0045727a4a3ff | Reference docs/DOS reconstructed/unitcalc.c@span:35:174df4abd09c94c5077e3b00
          { ...nativeStep('toHitNormalize:absentSecondary', 'c', ['toHitRtb'], u => { u.toHitRtb = 0; }),
            sourceId: 'toHitNormalize', sourceLabel: 'Absent secondary attack', when: none },
        );
      }
      return rows;
    };
    make('dos.specials', isMoM131Version(version) ? noSteps : hwSteps);
    if (isMoM131Version(version)) make('dos.constructor.maskToSpecials', hwSteps);
  // F315: **the marked DOS control is an overland cast, not a combat one.** The write below is
  // on the permanent carrier `_UNITS[unit].enchantments`, which is why this DOS handler joins
  // Black Channels in writing `persistent` where the rest write `calculated`.
  //
  // The ruling is the user's (2026-09-19, answering F308.1's closing question 4(a)): Holy Weapon
  // is overland castable in the MoM line, and 1.31's combat cast is a known game bug that does
  // nothing. What the control now represents is the overland origin; the bug is unchanged where
  // a combat-origin write still happens, which on DOS is the Holy Arms grant
  // (`holyArms:battleGrant` below) and nothing else.
  //
  // Why the layer decides whether 1.31 reads it at all, re-derived here rather than cited:
  //  - 1.31's only Holy Weapon consumer is inlined in the constructor and tests
  //    `ench_hi`, which the constructor built as
  //    `_UNITS[si].enchantments_hi | bu->item_enchantments_hi` (`unitcalc.c`:2451-2452, tested
  //    at :2614). The battle carrier `bu->enchantments` is not in that mask, so a combat-cast
  //    Holy Weapon is written and never read on 1.31 — the bug.
  //  - CP 1.60 and CoM 1 moved the block into `BU_Apply_Specials`, which runs at two invocations:
  //    the constructor's, with that same permanent|item mask (`unitcalc.c`:2646), and the
  //    battlefield's, with `bu->enchantments & ~_UNITS[bu->unit_idx].enchantments` (:3831-3838).
  //    A permanent bit is therefore read at the first invocation on every DOS build, and a
  //    battle-only bit at the second on the two later builds alone.
  // `runDosConstructor` and `runDosBattlefield` already pass exactly those two masks, so moving
  // the store is the whole of the change: nothing downstream is re-pointed.
  //
  // The store itself is MoM's generic overland unit-enchantment writer, whose common head ORs
  // the spell record's two mask words into `_UNITS[unit].enchantments` and stores them back
  // (`overland.c`'s `overland_writer_splice`, 131:0xB36D9..0xB3718, `160:=`, `com1:=`) — the same
  // spell table, stride 0x24 with mask words at +0x20/+0x22, that the combat writer reads
  // (`combat.c`:5626-5635). That Holy Weapon is record 124 with those words `0/0x0080` is a
  // **data witness, not a behaviour match**: all three versioned SPELLDAT.LBX files hold it at
  // file `0x1394 = 0x224 + 124*0x24`, re-read for `P1.holy-weapon-cast-boundary.md` and named
  // there. The audit forbids citing prose, so the *value* `0x00800000` this step writes is
  // witnessed by the cited consumer instead, and only the record index by that dump.
  //
  // `holyWeaponPresent` is not written here any more. It is a calculated-record projection — it
  // answers "the battle unit has Holy Weapon as Specials saw it" — and a permanent-carrier write
  // cannot set it. It moves to the consumer, `holyWeapon:melee`, which is where the modern arm
  // has always set it (`:2845`-`:2848`).
  // STAT-FORMULA[holyWeapon:overlandSource]
  // PROVENANCE[holyWeapon:overlandSource]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/overland.c@span:29:71afc2f30a069800cdf2a54b | Reference docs/DOS reconstructed/unitcalc.c@span:11:8fbde2719b84f604aaf13dee | Reference docs/DOS reconstructed/unitcalc.c@span:8:a2ab012ef7a46620ac8f6a86
    make('holyWeapon.write', () => [nativeStep('holyWeapon:overlandSource', 'buffs',
      ['enchantments'], u => {
        u.enchantments = (u.enchantments | flag) >>> 0;
      })], base, { destination: 'persistent' });
    program.handlers.holyWeapon = {
      admit: (state, request, read) => {
        if (read('calculated', 'controller_idx') !== 0) {
          return { admitted: false, reason: 'current controller is not the caster' };
        }
        // F309.2: CoM 1's arm reduces to `!fantastic` on the permanent record where the card
        // states no type byte. `com1NormalCeilingAdmits` (`stats_identity.js`) owns why, and owns
        // the fail-loud half.
        if (isCoM1Version(version)) {
          const type = read('persistent', 'type');
          if (!com1NormalCeilingAdmits(type, read('persistent', 'fantastic'),
            `Holy Weapon ${version}`)) {
            return { admitted: false, reason: com1NormalCeilingRefusal(type) };
          }
        } else {
          const kind = dosRaceByte(read('calculated', 'race'));
          if (!Number.isInteger(kind) || kind < 0 || kind > 255) {
            throw new Error(`Holy Weapon ${version}: admission record kind ${JSON.stringify(kind)}; expected an established byte`);
          }
          if (!(kind < 0x0F)) {
            return { admitted: false, reason: 'current battle race is at least 0x0F' };
          }
        }
        const present = read('persistent', 'enchantments')
          | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
        return { admitted: !(present & flag), reason: present & flag
          ? 'Holy Weapon is already present on a permanent, item or battle carrier'
          : 'friendly target passes kind and three-carrier presence tests' };
      }, writeRoutine: 'holyWeapon.write',
      continue: (state, request) => continueDosCombatCast(state, routines, request),
    };
  }
  // The same source steps serve the qualified handler and F279.5's flat placement.
  // Modern group 1 reads calculated ownership but permanent cast-source occupancy;
  // DOS class 1/type 0x14 reuses the three-carrier gate, without class 15's kind test.
  // Source joins and selected-slot script audit: Reference docs/F272.3.elemental-casts.md.
  for (const sourceStep of elementalCastSteps(version, { resistElements: true, elementalArmor: true })) {
    const key = sourceStep.sourceId;
    const field = UNIT_ENCHANTMENT_FIELDS[key];
    make(`${key}.write`, () => [sourceStep], modern ? base : unit,
      { destination: modern ? 'BaseUnits[0]' : 'calculated' });
    program.handlers[key] = {
      admit: (state, request, read) => {
        if (modern) {
          const current = read('calculated', 'units')[0];
          const permanent = read('persistent', 'units')[0];
          if (current.owner !== read('external', 'caster')) {
            return { admitted: false, reason: 'current owner is not the caster' };
          }
          // F264.1 $53E0A1..$53E0AD tests the unit SLOT, not its type or item source.
          const target = read('external', 'target');
          if (!Number.isInteger(target) || target < 1 || target > 40000) {
            throw new Error(`Elemental cast target slot ${target}; expected an integer in 1..40000`);
          }
          if (key === 'resistElements' && target === 81) {
            return { admitted: false, reason: 'Resist Elements rejects target slot 81' };
          }
          const present = permanent.OverlandEnchantmentFlags[field.modern]
            || permanent.CombatEnchantmentFlags[field.modern];
          return { admitted: !present, reason: present ? 'overland or combat cast source already occupied'
            : 'friendly group-1 target with an empty cast source' };
        }
        if (read('calculated', 'controller_idx') !== 0) {
          return { admitted: false, reason: 'current controller is not the caster' };
        }
        const present = read('persistent', 'enchantments')
          | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
        return { admitted: !(present & field.dos), reason: present & field.dos
          ? 'elemental protection already present on a permanent, item or battle carrier'
          : 'friendly type-0x14 target with no three-carrier collision' };
      },
      writeRoutine: `${key}.write`,
      continue: modern
        ? (state, request) => continueModernCombatCast(state, routines, request)
        : (state, request) => continueDosCombatCast(state, routines, request),
    };
  }
  // F272.2b: Bless, Holy Armor and Invulnerability use the same native combat source carrier
  // and continuation as the elemental protection package. The three admission reads remain
  // explicit: modern checks the calculated owner plus permanent combat/overland occupancy; DOS
  // checks controller ownership plus permanent/item/battle mask occupancy.
  const protectionSteps = [
    permanentCastFlagSteps(version, { trueSight: true }, true).find(step => step.id === 'trueSight:cast'),
    permanentCastFlagSteps(version, { bless: true }, true).find(step => step.id === 'bless:cast'),
    ...protectionCastSteps(version, { holyArmor: true, invulnerability: true }),
  ].filter(Boolean);
  for (const sourceStep of protectionSteps) {
    const key = sourceStep.sourceId;
    const field = UNIT_ENCHANTMENT_FIELDS[key];
    make(`${key}.write`, () => [sourceStep], modern ? base : unit,
      { destination: modern ? 'BaseUnits[0]' : 'calculated' });
    program.handlers[key] = {
      admit: (state, request, read) => {
        if (modern) {
          const current = read('calculated', 'units')[0];
          const permanent = read('persistent', 'units')[0];
          return modernGroup1Admission(read, current, permanent, field.modern,
            `${key} already occupies an overland or combat source`);
        }
        if (read('calculated', 'controller_idx') !== 0) {
          return { admitted: false, reason: 'current controller is not the caster' };
        }
        const present = read('persistent', 'enchantments')
          | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
        return { admitted: !(present & field.dos), reason: present & field.dos
          ? `${key} already present on a permanent, item or battle carrier`
          : 'friendly target with no three-carrier collision' };
      },
      writeRoutine: `${key}.write`,
      continue: modern
        ? (state, request) => continueModernCombatCast(state, routines, request)
        : (state, request) => continueDosCombatCast(state, routines, request),
    };
  }
  // F272.5: Undead and Warlord Planewalking are condition flags whose innate controls declare
  // the permanent carrier. A marked cast writes that carrier at the buffs position, then runs
  // the ordinary recalculation so `c:undead` and the combat readers consume the landed state.
  const conditionSteps = [
    permanentCastFlagSteps(version, { undead: true }, true).find(step => step.id === 'undead:cast'),
    ...(isWarlordVersion(version)
      ? [permanentCastFlagSteps(version, { teleporting: true }, true)
        .find(step => step.id === 'teleporting:cast')] : []),
  ].filter(Boolean);
  for (const sourceStep of conditionSteps) {
    const key = sourceStep.sourceId;
    make(`${key}.write`, () => [sourceStep], base,
      { destination: modern ? 'BaseUnits[0]' : 'persistent' });
    program.handlers[key] = {
      admit: (state, request, read) => {
        if (modern) {
          const current = read('calculated', 'units')[0];
          const permanent = read('persistent', 'units')[0];
          if (current.owner !== read('external', 'caster')) {
            return { admitted: false, reason: 'current owner is not the caster' };
          }
          const present = key === 'undead'
            ? permanent.EnchantmentFlags.EncUndead
              || permanent.CombatEnchantmentFlags.EncUndead
              || permanent.OverlandEnchantmentFlags.EncUndead
            : permanent.teleporting;
          return { admitted: !present, reason: present
            ? `${key} already occupies its permanent condition carrier`
            : 'friendly target with an empty condition carrier' };
        }
        if (read('calculated', 'controller_idx') !== 0) {
          return { admitted: false, reason: 'current controller is not the caster' };
        }
        const present = !!(read('persistent', 'mutations') & 0x20);
        return { admitted: !present, reason: present
          ? 'Undead is already present on the permanent mutation carrier'
          : 'friendly target with no UM_UNDEAD mutation' };
      },
      writeRoutine: `${key}.write`,
      continue: modern
        ? (state, request) => continueModernCombatCast(state, routines, request)
        : (state, request) => continueDosCombatCast(state, routines, request),
    };
  }
  // F272.6: these marked modern curses land in the native combat-enchantment layer. The
  // ordinary recalculation then copies them to the aggregate record consumed by the existing
  // Hierophany, Mislead and Soul Flay readers.
  const nativeCurseSources = modern ? [
    { key: 'mislead', flag: 'EncMisfortune', versions: ['com2_1.05.11', 'com2_warlord_1.5.12.9'] },
    { key: 'hierophany', flag: 'EncHierophany', versions: ['com2_warlord_1.5.12.9'] },
    { key: 'soulFlay', flag: 'EncSoulFlay', versions: ['com2_warlord_1.5.12.9'] },
  ].filter(source => source.versions.includes(version)) : [];
  for (const source of nativeCurseSources) {
    const sourceStep = {
      // STAT-FORMULA[mislead:combatSource]
      // PROVENANCE[mislead:combatSource]: UNVERIFIED versions=com2_1.05.11,com2_warlord_1.5.12.9; gap=the direct Mislead/Liability caller and native combat store are bounded by F272.6; pointer=Reference docs/Caster binary/F264.1.evidence.md
      mislead: statStep({ id: 'mislead:combatSource', sourceId: 'mislead',
        sourceLabel: 'Mislead / Liability', phase: 'debuffs',
        writes: ['CombatEnchantmentFlags'], recordValues: true,
        apply: u => { u.CombatEnchantmentFlags.EncMisfortune = true; } }),
      // STAT-FORMULA[hierophany:combatSource]
      // PROVENANCE[hierophany:combatSource]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the direct Hierophany caller and resistance outcome are bounded by F272.6; pointer=Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS
      hierophany: statStep({ id: 'hierophany:combatSource', sourceId: 'hierophany',
        sourceLabel: 'Hierophany', phase: 'debuffs',
        writes: ['CombatEnchantmentFlags'], recordValues: true,
        apply: u => { u.CombatEnchantmentFlags.EncHierophany = true; } }),
      // STAT-FORMULA[soulFlay:combatSource]
      // PROVENANCE[soulFlay:combatSource]: UNVERIFIED versions=com2_warlord_1.5.12.9; gap=the direct Soul Flay caller and target admission are bounded by F272.6; pointer=Reference docs/Script source/Warlord 1.5.12.9/EnterCombat.CAS
      soulFlay: statStep({ id: 'soulFlay:combatSource', sourceId: 'soulFlay',
        sourceLabel: 'Soul Flay', phase: 'debuffs',
        writes: ['CombatEnchantmentFlags'], recordValues: true,
        apply: u => { u.CombatEnchantmentFlags.EncSoulFlay = true; } }),
    }[source.key];
    const { key } = source;
    make(`${key}.write`, () => [sourceStep], base, { destination: 'BaseUnits[0]' });
    program.handlers[key] = {
      admit: (state, request, read) => {
        const permanent = read('persistent', 'units')[0];
        const current = read('calculated', 'units')[0];
        if (key === 'mislead' && current.fantastic) {
          return { admitted: false, reason: 'group 16 rejects calculated Fantastic' };
        }
        if (key === 'soulFlay' && permanent.fantastic) {
          return { admitted: false, reason: 'Soul Flay target gate rejects permanent Fantastic' };
        }
        const present = permanent.EnchantmentFlags[source.flag]
          || permanent.CombatEnchantmentFlags[source.flag]
          || permanent.OverlandEnchantmentFlags[source.flag];
        return { admitted: !present, reason: present
          ? `${key} already occupies a native combat-enchantment carrier`
          : 'eligible target with an empty native combat-enchantment carrier' };
      },
      writeRoutine: `${key}.write`,
      continue: (state, request) => continueModernCombatCast(state, routines, request),
    };
  }
  // C08.M: the modern blade/wind casts, and Warlord's Fiery Fury beside them. Their native
  // writers are the same `remainingRustTargetCastSteps` bodies the temporary flat placement uses,
  // so the handler supplies admission and continuation only and no second writer appears. The
  // carrier is the permanent record's combat layer, which is what `COSpell.CAS` writes —
  // `SETCOMBATENCHANTMENTFLAG(TU,Enc…,1,1)` — and what the ordinary recalculation then merges
  // into the aggregate every consumer reads.
  //
  // Two admissions, by group: group 1 is the friendly unit buff with no target predicate, and
  // group 15 adds the permanent-Fantastic refusal stated at the scope helper above.
  if (modern) {
    const modernC08Marked = { guardianWind: true, flameBlade: true,
      // F282: Warlord's alone, on the same gate `modernC08KeyInScope` applies.
      ...(isWarlordVersion(version) ? { fieryFury: true } : {}) };
    for (const sourceStep of remainingRustTargetCastSteps(version, modernC08Marked)) {
      const key = sourceStep.sourceId;
      // Fiery Fury is deliberately absent from `UNIT_ENCHANTMENT_FIELDS`: that map is the set of
      // carriers every version can hold, and this is Warlord's own spell (`stats_identity.js`), so
      // its flag is named here the same way `modernFlag` names it there. Reading `field.modern`
      // for it would be `undefined` and the presence test would admit a duplicate cast.
      const modernField = key === 'fieryFury'
        ? 'EncFieryFury' : UNIT_ENCHANTMENT_FIELDS[key].modern;
      make(`${key}.write`, () => [sourceStep], base, { destination: 'BaseUnits[0]' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          const permanent = read('persistent', 'units')[0];
          const current = read('calculated', 'units')[0];
          if (current.owner !== read('external', 'caster')) {
            return { admitted: false, reason: 'current owner is not the caster' };
          }
          // Only Flame Blade is group 15. Guardian Wind ([44]) and Fiery Fury ([86]) are group 1,
          // the friendly unit buff with no target predicate, so a permanently Fantastic target
          // does not refuse them — which is why F281 had to settle the combat-summon record first.
          if (key === 'flameBlade' && permanent.fantastic) {
            return { admitted: false, reason: 'group 15 rejects permanent Fantastic' };
          }
          const present = permanent.OverlandEnchantmentFlags[modernField]
            || permanent.CombatEnchantmentFlags[modernField];
          return { admitted: !present, reason: present
            ? `${key} already occupies an overland or combat source`
            : key === 'flameBlade'
              ? 'friendly non-Fantastic group-15 target with an empty cast source'
              : 'friendly group-1 target with an empty cast source' };
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueModernCombatCast(state, routines, request),
      };
    }
  }
  // C08.D: the two DOS blade/wind casts. Their native writers are the existing
  // `remainingRustTargetCastSteps` bodies — the same source write the temporary flat placement
  // uses — so the handler supplies admission and continuation only, and no second writer appears.
  // The two admissions differ because their SPELLDAT classes differ: Guardian Wind's class 1
  // reaches DI=1 on target type 0x14 directly, while Flame Blade's class 15 writes target type 21
  // and therefore runs Holy Weapon's own race/type predicate before the shared collision test.
  if (!modern) {
    for (const sourceStep of remainingRustTargetCastSteps(version,
      { guardianWind: true, flameBlade: true })) {
      const key = sourceStep.sourceId;
      const field = UNIT_ENCHANTMENT_FIELDS[key];
      make(`${key}.write`, () => [sourceStep], unit, { destination: 'calculated' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          if (read('calculated', 'controller_idx') !== 0) {
            return { admitted: false, reason: 'current controller is not the caster' };
          }
          if (key === 'flameBlade') {
            // P1.3's class-15 target-kind gate, read off the same records Holy Weapon reads,
            // including F309.2's derived form of the CoM 1 ceiling.
            if (isCoM1Version(version)) {
              const type = read('persistent', 'type');
              if (!com1NormalCeilingAdmits(type, read('persistent', 'fantastic'),
                `Flame Blade ${version}`)) {
                return { admitted: false, reason: com1NormalCeilingRefusal(type) };
              }
            } else {
              const kind = dosRaceByte(read('calculated', 'race'));
              if (!Number.isInteger(kind) || kind < 0 || kind > 255) {
                throw new Error(`Flame Blade ${version}: admission record kind ${JSON.stringify(kind)}; expected an established byte`);
              }
              if (!(kind < 0x0F)) {
                return { admitted: false, reason: 'current battle race is at least 0x0F' };
              }
            }
          }
          const present = read('persistent', 'enchantments')
            | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
          return { admitted: !(present & field.dos), reason: present & field.dos
            ? `${key} is already present on a permanent, item or battle carrier`
            : key === 'flameBlade'
              ? 'friendly type-21 target passes the kind and three-carrier presence tests'
              : 'friendly type-0x14 target with no three-carrier collision' };
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueDosCombatCast(state, routines, request),
      };
    }
  }
  // C09.a.D / C09.a.M: the physical armor/strength casts. Their native writers are the
  // `physicalSkinCastSteps` bodies the temporary flat placement uses, so the handler supplies
  // admission and continuation only and no second writer appears.
  //
  // The two families' admissions differ in shape and the reason is evidential rather than
  // stylistic. Modern reads `spells.ini` [24]'s group 1 — the friendly unit buff with no target
  // predicate — so the only tests are ownership and cast-source occupancy. DOS has no recorded
  // SPELLDAT class for any of the three, so it takes the evidenced non-class form `holyWeapon`
  // and the elemental pair use: controller-is-caster plus the three-carrier presence test. There
  // is deliberately no kind/race predicate on the DOS arm: that term belongs to class 15, and
  // claiming it here would be asserting a class no source records.
  {
    const physicalKeys = (modern ? MODERN_C09_PHYSICAL_CAST_KEYS : DOS_C09_PHYSICAL_CAST_KEYS)
      .filter(key => (modern ? modernC09KeyInScope : dosC09KeyInScope)(version, 'markedAbilities', key));
    const physicalMarked = Object.fromEntries(physicalKeys.map(key => [key, true]));
    for (const sourceStep of physicalSkinCastSteps(version, physicalMarked)) {
      const key = sourceStep.sourceId;
      if (!physicalKeys.includes(key)) continue;
      const field = unitEnchantmentFieldFor(key, version);
      make(`${key}.write`, () => [sourceStep], modern ? base : unit,
        { destination: modern ? 'BaseUnits[0]' : 'calculated' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          if (modern) {
            const current = read('calculated', 'units')[0];
            const permanent = read('persistent', 'units')[0];
            return modernGroup1Admission(read, current, permanent, field.modern,
              `${key} already occupies an overland or combat source`);
          }
          if (read('calculated', 'controller_idx') !== 0) {
            return { admitted: false, reason: 'current controller is not the caster' };
          }
          const present = read('persistent', 'enchantments')
            | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
          return { admitted: !(present & field.dos), reason: present & field.dos
            ? `${key} is already present on a permanent, item or battle carrier`
            : 'friendly target with no three-carrier collision' };
        },
        writeRoutine: `${key}.write`,
        continue: modern
          ? (state, request) => continueModernCombatCast(state, routines, request)
          : (state, request) => continueDosCombatCast(state, routines, request),
      };
    }
  }
  // C09.b.D / C09.b.M: the figure-dependent life buffs. Their native writers are the
  // `lifeBuffCastSteps` bodies the temporary flat placement uses, so the handlers supply
  // admission and continuation only and no second writer appears.
  //
  // This block owns three of the four (key, family) pairs. Modern Endurance is the fourth and is
  // installed above, inside the modern branch, because `CastingLocation=1` makes it an overland
  // cast and `installOverlandHandler` is scoped there. What is left here is both DOS keys and
  // modern Lionheart, all of which are ordinary combat casts.
  //
  // The DOS admission is the non-class form for the reason given at the scope helper: no SPELLDAT
  // class exists for either spell on any DOS build. The modern one reads `spells.ini` [141]'s
  // group 1 — the friendly unit buff with no target predicate — so the only tests are ownership
  // and cast-source occupancy, and a permanently Fantastic target does not refuse it.
  {
    const lifeKeys = (modern ? MODERN_C09B_LIFE_CAST_KEYS : DOS_C09B_LIFE_CAST_KEYS)
      .filter(key => (modern ? modernC09bKeyInScope : dosC09bKeyInScope)(version, 'markedAbilities', key))
      // Modern Endurance is the overland handler installed above; do not install it twice.
      .filter(key => !(modern && modernOverlandCastKey(version, key)));
    const lifeMarked = Object.fromEntries(lifeKeys.map(key => [key, true]));
    for (const sourceStep of lifeBuffCastSteps(version, lifeMarked)) {
      const key = sourceStep.sourceId;
      if (!lifeKeys.includes(key)) continue;
      const field = unitEnchantmentFieldFor(key, version);
      make(`${key}.write`, () => [sourceStep], modern ? base : unit,
        { destination: modern ? 'BaseUnits[0]' : 'calculated' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          if (modern) {
            const current = read('calculated', 'units')[0];
            const permanent = read('persistent', 'units')[0];
            const runtime = read('template', 'spells')[key];
            const spell = C09B_MODERN_SPELLS[key];
            if (!runtime || runtime.slot !== spell.slot || runtime.group !== spell.group
                || runtime.enchantment !== spell.enchantment || runtime.location !== spell.location) {
              throw new Error(`${key} runtime definition is outside the qualified source slice`);
            }
            return modernGroup1Admission(read, current, permanent, field.modern,
              `${key} already occupies an overland or combat source`);
          }
          if (read('calculated', 'controller_idx') !== 0) {
            return { admitted: false, reason: 'current controller is not the caster' };
          }
          const present = read('persistent', 'enchantments')
            | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
          return { admitted: !(present & field.dos), reason: present & field.dos
            ? `${key} is already present on a permanent, item or battle carrier`
            : 'friendly target with no three-carrier collision' };
        },
        writeRoutine: `${key}.write`,
        continue: modern
          ? (state, request) => continueModernCombatCast(state, routines, request)
          : (state, request) => continueDosCombatCast(state, routines, request),
      };
    }
  }
  // C09.c.D / C09.c.M: the terrain-link cast. Its native writer is the `terrainLinkCastSteps` body
  // the temporary flat placement uses, so the handler supplies admission and continuation only and
  // no second writer appears.
  //
  // What this block owns is CoM 1's cast and Warlord's. Base CoM2's is the overland handler
  // installed above, because its [16] is `CastingLocation=1`; Warlord's [16] is `2`, which admits
  // the combat arm, so the same calc key is an ordinary combat cast there. The two MoM builds have
  // no cast at all — the 0x80 slot is Path Finding for them.
  //
  // The DOS admission is the non-class form for the reason given at the scope helper: no SPELLDAT
  // class exists for Land Linking on any DOS build. The modern one reads [16]'s group 1 — the
  // friendly unit buff with no target predicate — so the only tests are ownership and cast-source
  // occupancy, and a permanently Fantastic target does not refuse it.
  {
    const terrainKeys = (modern ? MODERN_C09C_TERRAIN_CAST_KEYS : DOS_C09C_TERRAIN_CAST_KEYS)
      .filter(key => (modern ? modernC09cKeyInScope : dosC09cKeyInScope)(version, 'markedAbilities', key))
      // Base CoM2's is the overland handler installed above; do not install it twice.
      .filter(key => !(modern && modernOverlandCastKey(version, key)));
    const terrainMarked = Object.fromEntries(terrainKeys.map(key => [key, true]));
    for (const sourceStep of terrainLinkCastSteps(version, terrainMarked)) {
      const key = sourceStep.sourceId;
      if (!terrainKeys.includes(key)) continue;
      const field = unitEnchantmentFieldFor(key, version);
      make(`${key}.write`, () => [sourceStep], modern ? base : unit,
        { destination: modern ? 'BaseUnits[0]' : 'calculated' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          if (modern) {
            const current = read('calculated', 'units')[0];
            const permanent = read('persistent', 'units')[0];
            const runtime = read('template', 'spells')[key];
            const spell = C09C_MODERN_SPELLS[version][key];
            if (!runtime || runtime.slot !== spell.slot || runtime.group !== spell.group
                || runtime.enchantment !== spell.enchantment || runtime.location !== spell.location) {
              throw new Error(`${key} runtime definition is outside the qualified source slice`);
            }
            return modernGroup1Admission(read, current, permanent, field.modern,
              `${key} already occupies an overland or combat source`);
          }
          if (read('calculated', 'controller_idx') !== 0) {
            return { admitted: false, reason: 'current controller is not the caster' };
          }
          const present = read('persistent', 'enchantments')
            | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
          return { admitted: !(present & field.dos), reason: present & field.dos
            ? `${key} is already present on a permanent, item or battle carrier`
            : 'friendly target with no three-carrier collision' };
        },
        writeRoutine: `${key}.write`,
        continue: modern
          ? (state, request) => continueModernCombatCast(state, routines, request)
          : (state, request) => continueDosCombatCast(state, routines, request),
      };
    }
  }
  // C05.a.D: Animate Dead's cast. Its native writer is the `animatedCastSteps` body the temporary
  // flat placement uses, so the handler supplies admission and continuation only and no second
  // writer appears.
  //
  // CoM 1 is the whole of this block. The two MoM builds have no cast here at all - the 0x10 slot
  // is Black Channels for them - and the two modern builds have a carrier but no located
  // admission, so no modern handler is installed and their flat placement stands (C05.c.M).
  //
  // The admission is the non-class DOS form for the reason given at the scope helper: no SPELLDAT
  // class and no SI is recorded for Animate Dead on any DOS build, so C08.D's class-keyed shape
  // cannot be mirrored without inventing a gate.
  if (!modern) {
    const animateKeys = DOS_C05A_ANIMATE_CAST_KEYS
      .filter(key => dosC05aKeyInScope(version, 'markedAbilities', key));
    const animateMarked = Object.fromEntries(animateKeys.map(key => [key, true]));
    for (const sourceStep of animatedCastSteps(version, animateMarked)) {
      const key = sourceStep.sourceId;
      if (!animateKeys.includes(key)) continue;
      const field = unitEnchantmentFieldFor(key, version);
      make(`${key}.write`, () => [sourceStep], unit, { destination: 'calculated' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          if (read('calculated', 'controller_idx') !== 0) {
            return { admitted: false, reason: 'current controller is not the caster' };
          }
          const present = read('persistent', 'enchantments')
            | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
          return { admitted: !(present & field.dos), reason: present & field.dos
            ? `${key} is already present on a permanent, item or battle carrier`
            : 'friendly target with no three-carrier collision' };
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueDosCombatCast(state, routines, request),
      };
    }
  }
  // C01.D: Righteousness's cast. Its native writer is the `righteousnessCastSteps` body the
  // temporary flat placement uses, so the handler supplies admission and continuation only and no
  // second writer appears.
  //
  // The two MoM builds are the whole of this block. CoM 1 renamed the 0x40000000 slot to Shadow
  // Attack, so it has no cast here at all, and the modern engines allocate no such flag; C01.M
  // owns the modern half of this family, which is Invisibility, Magic Immunity and Resist Magic.
  //
  // The admission is the non-class DOS form for the reason given at the scope helper: no SPELLDAT
  // class and no SI is recorded for Righteousness on any DOS build.
  if (!modern) {
    const righteousKeys = DOS_C01_CONCEALMENT_CAST_KEYS
      .filter(key => dosC01KeyInScope(version, 'markedAbilities', key));
    const righteousMarked = Object.fromEntries(righteousKeys.map(key => [key, true]));
    for (const sourceStep of righteousnessCastSteps(version, righteousMarked)) {
      const key = sourceStep.sourceId;
      if (!righteousKeys.includes(key)) continue;
      const field = unitEnchantmentFieldFor(key, version);
      make(`${key}.write`, () => [sourceStep], unit, { destination: 'calculated' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          if (read('calculated', 'controller_idx') !== 0) {
            return { admitted: false, reason: 'current controller is not the caster' };
          }
          const present = read('persistent', 'enchantments')
            | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
          return { admitted: !(present & field.dos), reason: present & field.dos
            ? `${key} is already present on a permanent, item or battle carrier`
            : 'friendly target with no three-carrier collision' };
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueDosCombatCast(state, routines, request),
      };
    }
  }
  // C04.D: Black Channels' cast. Its native writers are the `blackChannelsCastSteps` bodies the
  // temporary flat placement uses, so the handler supplies admission and continuation only and no
  // second writer appears.
  //
  // **This is the first DOS handler whose write routine targets the permanent record**, and the
  // reason is the cast itself rather than a convention change: Black Channels is an overland unit
  // enchantment, whose store is `_UNITS[unit].enchantments` and whose second write is
  // `_UNITS[unit].mutations`. The evidence and its addresses have one home, the comment on
  // `blackChannelsCastSteps` (`stats_identity.js`). The layer matters downstream and is not a
  // label: `runDosConstructor` passes `persistent.enchantments | calculated.item_enchantments` to
  // `dos.specials` and `persistent.enchantments` alone to `dos.constructor.hp`, so a battle-layer
  // Black Channels would reach neither, while the mutation byte the constructor reads is
  // `persistent.mutations`. Writing `calculated` here would have moved the whole block to the
  // battlefield invocation and dropped the constructor hit point.
  //
  // The two MoM builds are the whole of this block, as they are of the carrier entry: CoM 1 holds
  // Animated in the 0x10 slot (C05.a.D owns that cast) and the modern engines allocate no Black
  // Channels flag at all, so there is no modern half for C04.M to pair with here.
  if (!modern) {
    const channelKeys = DOS_C04_CHANNELS_CAST_KEYS
      .filter(key => dosC04KeyInScope(version, 'markedAbilities', key));
    const channelMarked = Object.fromEntries(channelKeys.map(key => [key, true]));
    const channelSteps = blackChannelsCastSteps(version, channelMarked);
    for (const key of channelKeys) {
      // One cast, two engine stores, so the routine carries both steps rather than one routine
      // per step: they are the same admitted request and must not be separately admissible.
      const steps = channelSteps.filter(step => step.sourceId === key);
      if (steps.length === 0) continue;
      const field = unitEnchantmentFieldFor(key, version);
      make(`${key}.write`, () => steps, base, { destination: 'persistent' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          if (read('calculated', 'controller_idx') !== 0) {
            return { admitted: false, reason: 'current controller is not the caster' };
          }
          const present = read('persistent', 'enchantments')
            | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
          return { admitted: !(present & field.dos), reason: present & field.dos
            ? `${key} is already present on a permanent, item or battle carrier`
            : 'friendly target with no three-carrier collision' };
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueDosCombatCast(state, routines, request),
      };
    }
  }
  // C02.D/C02.D.c: the three migrated DOS battle curses. Their native writers are the
  // `curseCastSteps` body the temporary flat placement uses, so the handler supplies admission
  // and continuation only and no second writer appears.
  //
  // The write routine targets `calculated`, and the layer is the engine's rather than a default:
  // the class-13/16 resolver ORs the effect word into `BATTLE_UNIT.Combat_Effects`
  // (`combat.c`:1780, 131:0x822E5 160:= com1:=), the battle unit, which is this record. It is the
  // opposite choice from C04.D's next door and for the same kind of reason - that cast is an
  // *overland* enchantment whose store is `_UNITS[]`, this one is a combat curse whose store no
  // permanent record has a field for. Nothing rebuilds `Combat_Effects` between recalculations:
  // the only assignment is at unit load (`unitcalc.c`:2007), which `dos.load.typeImportAndClears`
  // already mirrors, so a bit set here survives `continueDosCombatCast`'s constructor and
  // battlefield passes exactly as the engine's does.
  //
  // All three DOS builds are in this block; the scope helper says why none is excluded. The
  // admission is the class-16 human target predicate, whose two terms and their addresses have one
  // home in `dosShatterTargetClassAdmitted` (`stats_identity.js`), plus the immunity refusal
  // `curseRefusedByImmunity` states for every curse. Both are the same predicates the source
  // step's own gate applies at the same rank, so an admitted request cannot then write nothing.
  if (!modern) {
    const curseKeys = DOS_C02_BATTLE_CURSE_CAST_KEYS
      .filter(key => dosC02KeyInScope(version, 'markedAbilities', key));
    const curseMarked = Object.fromEntries(curseKeys.map(key => [key, true]));
    for (const sourceStep of curseCastSteps(version, curseMarked, false)) {
      const key = sourceStep.sourceId;
      if (!curseKeys.includes(key)) continue;
      make(`${key}.write`, () => [sourceStep], unit, { destination: 'calculated' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          // The record the two predicates read, assembled from the tracked reads rather than
          // taken whole, so the admission's dependencies are the ones it declares.
          const record = {
            race: read('calculated', 'race'),
            Attribs_1: read('calculated', 'Attribs_1'),
            deathImmunity: read('calculated', 'deathImmunity'),
            magicImmunity: read('calculated', 'magicImmunity'),
            illusionImmunity: read('calculated', 'illusionImmunity'),
            // No `trueSight` member: the cast record has no such field, and on a DOS build the
            // predicate's True Sight term is the `0x00400000` enchantment bit below, which is the
            // engine's own carrier. Both are Illusion-side terms and Shatter is not an
            // Illusion-gated curse in any case (`ILLUSION_IMMUNITY_GATED_CURSES`).
            enchantments: read('calculated', 'enchantments'),
          };
          if (curseRefusedByImmunity(record, key, version, false)) {
            return { admitted: false, reason: `${key} is refused by an immunity standing on the target` };
          }
          if (key === 'weakness' && dosWeaknessDeathImmunityRefuses(record, version)) {
            return { admitted: false, reason: 'Weakness is refused by Death Immunity on this DOS build' };
          }
          if (key === 'blackSleep' && dosBlackSleepDeathImmunityRefuses(record)) {
            return { admitted: false, reason: 'Black Sleep is refused by Death Immunity on this DOS build' };
          }
          if (dosCombatEffectPresent(
            { Combat_Effects: read('calculated', 'Combat_Effects') }, key)) {
            return { admitted: false, reason: `${key} already stands in the battle-unit effect word` };
          }
          // **F308.4: the class-16 target class is read here, where the engine reads it.**
          // `A32_human_shatter_target` refuses `(int8_t)bu->race >= RACE_FIRST_FANTASTIC`
          // (`combat.c`:1753-1764), once, at cast time, on the battle unit as the last
          // recalculation left it. The rank objection that kept this term at `c:shatter` does not
          // hold on the cast path: `initializeDosCastState` runs a complete load, constructor and
          // battlefield pass before any request is attempted, so `state.calculated` here already
          // is the record a recalculation produced - a CoM 1 combat-summoned Catapult reads race
          // `Nature`, the byte `a:constructCatapult` wrote, and the cast is refused as the engine
          // refuses it. The consumer this term used to ride carries no race test at all (A32
          // finding 6), so `c:shatter` was never where the engine asks the question.
          //
          // The same predicate is `debuffs:shatter:cast`'s own gate, at this same rank and over
          // this same record, so an admitted request cannot then write nothing.
          if (key === 'shatter' && !dosShatterTargetClassAdmitted(
            record, `Shatter ${version} ${key} cast target class`)) {
            return { admitted: false, reason: `${key} is refused by the class-16 target class: `
              + `the target's race byte is at or above RACE_FIRST_FANTASTIC` };
          }
          return { admitted: true, reason: key === 'shatter'
            ? 'no refusing immunity; an enemy target inside the class-16 target class'
            : `enemy target; no repeat, Magic Immunity, or ${key === 'weakness'
              ? 'version-applicable ' : ''}Death Immunity refusal` };
        },
        writeRoutine: `${key}.write`,
        continue: key === 'blackSleep'
          ? (state, request) => continueDosBlackSleepCast(state, routines, request)
          : (state, request) => continueDosCombatCast(state, routines, request),
      };
    }
  }
  // C03.D: Warp Creature's cast, three requests for one spell. Their native writers are the
  // `curseCastSteps` bodies the temporary flat placement uses, so the handlers supply admission and
  // continuation only and no second writer appears.
  //
  // The write routines target `calculated` for the reason Shatter's does: the store is
  // `BATTLE_UNIT.Combat_Effects`, the battle record, which is this one. F250.3's writer at
  // `0xAE020` ORs its chosen mask into that word and nothing rebuilds it between recalculations,
  // so a bit set here survives `continueDosCombatCast`'s constructor and battlefield passes
  // exactly as the engine's does.
  //
  // All three DOS builds are in this block, and all three keys: `dosC03KeyInScope` says why
  // neither is narrowed. The admission is the immunity refusal alone, which is the same predicate
  // the source step's own gate applies at the same rank, so an admitted request cannot then write
  // nothing. Why no target class stands beside it, and why that is an extent statement rather
  // than a closed question, is `dosC03KeyInScope`'s to say; `dosWarpCastBody`
  // (`stats_identity.js`) owns why one spell takes three separately admissible requests. Neither
  // is restated here.
  //
  // **The continuation is this row's one unevidenced reuse, and it is named rather than filled
  // in.** `continueDosCombatCast` runs the constructor and battlefield passes after the write, and
  // F250.3 places that tail on **two of the three builds**: in 1.31 and 1.60 the id-89 caller's
  // local tail calls `BU_Construct` at `0x82DFD` and `BU_Apply_Battlefield_Effects` at `0x82E16`,
  // while "CoM1 jumps from `0x82DA9` directly to the external `0x82E53` boundary. It performs none
  // of the local rebuild/byte7 tail. Its known Warp consumers still exist, but their existence
  // cannot place a recalculation on this cast path" (*Recalculation assessment*). Even for the two
  // MoM builds the evidence says the chain "does **not** prove a full calculator pass equivalent".
  // So this handler gives CoM 1 a post-cast recalculation its cast path has no evidence for, and
  // gives the other two one whose equivalence to the engine's chain is unproven. Both are the
  // migration's standing assumption, shared with every other DOS handler in this file, and are
  // recorded here because this row is the first to have read the evidence that bounds them. The
  // arrangement is currently inert on CoM 1, whose runs do not reach this program at all.
  if (!modern) {
    const warpKeys = DOS_C03_WARP_CAST_KEYS
      .filter(key => dosC03KeyInScope(version, 'markedAbilities', key));
    const warpMarked = Object.fromEntries(warpKeys.map(key => [key, true]));
    for (const sourceStep of curseCastSteps(version, warpMarked, false)) {
      const key = sourceStep.sourceId;
      if (!warpKeys.includes(key)) continue;
      make(`${key}.write`, () => [sourceStep], unit, { destination: 'calculated' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          // The record the predicate reads, assembled from the tracked reads rather than taken
          // whole, so the admission's dependencies are the ones it declares. The Illusion-side
          // members are here because `curseRefusedByImmunity` reads them for every key; they are
          // inert for these three, which are Magic-Immunity-gated and not
          // `ILLUSION_IMMUNITY_GATED_CURSES` members.
          const record = {
            magicImmunity: read('calculated', 'magicImmunity'),
            illusionImmunity: read('calculated', 'illusionImmunity'),
            enchantments: read('calculated', 'enchantments'),
          };
          if (curseRefusedByImmunity(record, key, version, false)) {
            return { admitted: false,
              reason: `${key} is refused by an immunity standing on the target` };
          }
          return { admitted: true,
            reason: 'no refusing immunity; no target-class predicate is reconstructed for class 5' };
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueDosCombatCast(state, routines, request),
      };
    }
  }
  if (!modern) {
    const keys = DOS_C03_VERTIGO_CAST_KEYS
      .filter(key => dosC03VertigoKeyInScope(version, 'markedAbilities', key));
    const marked = Object.fromEntries(keys.map(key => [key, true]));
    for (const sourceStep of curseCastSteps(version, marked, false)) {
      const key = sourceStep.sourceId;
      if (!keys.includes(key)) continue;
      make(`${key}.write`, () => [sourceStep], unit, { destination: 'calculated' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          const effects = read('calculated', 'Combat_Effects');
          if (dosCombatEffectPresent({ Combat_Effects: effects }, key)) {
            return { admitted: false,
              reason: 'Vertigo already stands in the battle-unit effect word' };
          }
          const attribs = read('calculated', 'Attribs_1');
          if (attribs & DOS_CAST_NATIVE_ATTRIBS_1_BITS.illusionImmunity) {
            return { admitted: false,
              reason: 'target-screen Illusions Immunity refuses Vertigo' };
          }
          return { admitted: true,
            reason: 'target screen admits Vertigo: no repeat or Illusions Immunity refusal' };
        },
        // F324 separates the player screen from Combat_Resistance_Check. The calculator's
        // landed-curse convention supplies ordinary success; Magic Immunity's +30 adjustment is
        // the evidenced exceptional outcome and guarantees failure after selection.
        resolve: (state, request, read) => {
          const attribs = read('calculated', 'Attribs_1');
          return attribs & DOS_CAST_NATIVE_ATTRIBS_1_BITS.magicImmunity
            ? { stage: 'resistance', succeeded: false,
              reason: 'Magic Immunity guarantees Vertigo resistance failure after target selection' }
            : { stage: 'resistance', succeeded: true,
              reason: 'landed-curse convention assumes the admitted Vertigo passes resistance' };
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueDosVertigoCast(state, routines, request),
      };
    }
  }
  // F325 binds Mind Storm to class 14 and separates target-screen repeat/Illusions refusal from
  // the resolver's ordered Magic/Illusions guards. The accepted path writes the same battle word
  // through the source step, then uses the independently evidenced build-specific continuation.
  if (!modern) {
    const keys = DOS_C03_MIND_STORM_CAST_KEYS
      .filter(key => dosC03MindStormKeyInScope(version, 'markedAbilities', key));
    const marked = Object.fromEntries(keys.map(key => [key, true]));
    for (const sourceStep of curseCastSteps(version, marked, false)) {
      const key = sourceStep.sourceId;
      if (!keys.includes(key)) continue;
      make(`${key}.write`, () => [sourceStep], unit, { destination: 'calculated' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          const effects = read('calculated', 'Combat_Effects');
          if (dosCombatEffectPresent({ Combat_Effects: effects }, key)) {
            return { admitted: false,
              reason: 'Mind Storm already stands in the battle-unit effect word' };
          }
          const attribs = read('calculated', 'Attribs_1');
          if (attribs & DOS_CAST_NATIVE_ATTRIBS_1_BITS.illusionImmunity) {
            return { admitted: false,
              reason: 'target-screen Illusions Immunity refuses Mind Storm' };
          }
          return { admitted: true,
            reason: 'target screen admits Mind Storm: no repeat or Illusions Immunity refusal' };
        },
        resolve: (state, request, read) => {
          const attribs = read('calculated', 'Attribs_1');
          if (attribs & DOS_CAST_NATIVE_ATTRIBS_1_BITS.magicImmunity) {
            return { stage: 'resolver', succeeded: false,
              reason: 'resolver-local Magic Immunity refuses Mind Storm' };
          }
          if (attribs & DOS_CAST_NATIVE_ATTRIBS_1_BITS.illusionImmunity) {
            return { stage: 'resolver', succeeded: false,
              reason: 'resolver-local Illusions Immunity refuses Mind Storm' };
          }
          return { stage: 'resolver', succeeded: true,
            reason: 'resolver-local Magic and Illusions guards admit Mind Storm' };
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueDosCombatCast(state, routines, request),
      };
    }
  }
  // C10.a.D: Haste's cast, the first **beneficial** DOS cast whose store is the battle-unit effect
  // word. Its native writer is the `permanentCastFlagSteps` body the temporary flat placement uses,
  // so the handler supplies admission and continuation only and no second writer appears.
  //
  // The write routine targets `calculated` for Shatter's and Warp's reason rather than
  // Righteousness's: the store is `BATTLE_UNIT.Combat_Effects`, the battle record. That is the one
  // way this handler differs from the two DOS *buff* handlers above it, which write `persistent`
  // because an overland unit enchantment's store is the permanent record.
  //
  // All three DOS builds are in this block. `dosC10aKeyInScope` says why there is no narrowing and
  // no modern clause, and `dosHasteCastBody` (`stats_identity.js`) says why the step's own gate is
  // the mark alone.
  //
  // **The admission below is inherited, not derived from Haste evidence, and that is the row's
  // honest finding.** It is the non-class DOS form C01.D introduced: the target is the caster's own
  // unit, and the effect does not already stand. The occupancy read is the one term this row could
  // spell from its own evidence — it reads `Combat_Effects` rather than the three-carrier
  // enchantment OR, because that is where Haste lives — and even it is a convention: no
  // reconstructed source says the DOS engine refuses a second Haste on an already-hasted unit. The
  // two terms are inert on every card the calculator can build today (every cast record it builds
  // carries `owner_idx: 0`, and nothing sets the bit before this rank, the hero-item producer being
  // out of scope and inside the recompute), so admitting on them asserts nothing the corpus could
  // contradict; they are here for the shape, and the real validator remains `G-C`.
  //
  // The continuation carries C03.D's named assumption unchanged: `continueDosCombatCast` runs the
  // constructor and battlefield passes after the write, and no reconstructed source places that
  // tail on *this* cast's path in any build, because this cast's path is not located at all.
  if (!modern) {
    const hasteKeys = DOS_C10A_HASTE_CAST_KEYS
      .filter(key => dosC10aKeyInScope(version, 'markedAbilities', key));
    const hasteMarked = Object.fromEntries(hasteKeys.map(key => [key, true]));
    for (const sourceStep of permanentCastFlagSteps(version, hasteMarked, true)) {
      const key = sourceStep.sourceId;
      if (!hasteKeys.includes(key)) continue;
      make(`${key}.write`, () => [sourceStep], unit, { destination: 'calculated' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          if (read('calculated', 'controller_idx') !== 0) {
            return { admitted: false, reason: 'current controller is not the caster' };
          }
          const present = dosCombatEffectPresent(
            { Combat_Effects: read('calculated', 'Combat_Effects') }, key);
          return { admitted: !present, reason: present
            ? `${key} already stands in the battle-unit effect word`
            : 'friendly target whose battle-unit effect word is clear of this bit' };
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueDosCombatCast(state, routines, request),
      };
    }
  }
  // C02.M: Shatter's cast, the modern half of C02 and the first migrated modern **curse** whose
  // store is a unit enchantment layer. Its native writer is the `curseCastSteps` body the temporary
  // flat placement uses, so the handler supplies admission and continuation only and no second
  // writer appears.
  //
  // The write routine targets `BaseUnits[0]`, not `calculated`, and that is the opposite choice
  // from the DOS sibling above for a reason that is the engine's rather than this file's: a DOS
  // battle curse has no permanent home at all - `BATTLE_UNIT.Combat_Effects` is the battle record -
  // while the modern cast writes the *permanent* record's combat layer, which
  // `a:modernEnchantmentMerge` then aggregates into the calculated `EnchantmentFlags` the consumer
  // reads. Both modern builds' `spells.ini` give the spell `CastingLocation=255`, combat only, so
  // the combat layer is forced rather than chosen.
  //
  // Both modern builds are in this block, and unlike C01.M's directly below **the record is not
  // shared**: `C02_MODERN_SPELLS` carries one row per build because Warlord moves Shatter to
  // `[272]` and regroups it.
  //
  // **What the admission models is a subset of `ValidUnitSpellTarget`, and the rest is named here
  // rather than defaulted.** F264.1 is explicit that the routine is not a first-match gate:
  // "`Result` is assigned by a ladder with **no early exits**, the ownership arms run first, twelve
  // later arms can overwrite it, and the routine continues past `$0053E216` into a realm/immunity
  // tail this subunit does not cover." The same source concludes: "The *last* matching arm
  // wins, not the first."
  // (`F264.1.evidence.md`). Two consequences are open rather than answered:
  //
  // - the **unit-target tail** is F347's (`F347.evidence.md`): it runs only under
  //   `Immunitycheck(w)`, a pending decision, and its Magic Immunity test T9 reads the same
  //   calculated byte as `$5C9D2D`, so it decides nothing `$5C9D2D` leaves open except a group-14
  //   row, which qualification keeps flat (`modernC02ImmunityCheckDependent`). Its other tests
  //   (T1-T8) are not modelled here;
  // - **last-arm-wins** means the group-16 `SPTMustBeNormal` assignment is not necessarily
  //   decisive, while this admission models it as if it were.
  //
  // The terms that *are* modelled are three, all three read here:
  //
  // - the **occupancy** test, `OverlandEnchantmentFlags[enchantflag]` / `CombatEnchantmentFlags
  //   [enchantflag]` on the **permanent** record (`$0053E050`, `$0053E090`; F264.1's read table
  //   gives both as permanent), read here exactly as C01.M's handler reads it;
  // - F348: `CombatSpellEffect`'s Illusion and Magic Immunity guards on the **calculated** record
  //   (`modernCombatSpellEffectImmunityRefusal`, `$5C9C43`/`$5C9D2D`). Its Stoning and Death
  //   guards (`$5C9BBB`, `$5C9CA5`) are not modelled, and Black Sleep is `Death=True`;
  // - and, since F308.4, the group-16 normal-unit term, on the *calculated* `Units[u].Fantastic`
  //   (`$0053DD20`) F264.1 pins it to, against the group-15 mirror's permanent read at
  //   `$0053DCC5`. Warlord's own record moots the question for that build: `[272]` is group 13 and
  //   never reaches the arm at all.
  //
  // The **enemy** half of the ladder is satisfied by construction, the same way the DOS handler's
  // `controller_idx` term is: every cast record the calculator builds carries `owner_idx: 0`, so
  // spelling an ownership test here would refuse every card, while a curse's caster is by
  // construction the opposing player.
  if (modern) {
    const curseKeys = MODERN_C02_BATTLE_CURSE_CAST_KEYS
      .filter(key => modernC02KeyInScope(version, 'markedAbilities', key));
    const curseMarked = Object.fromEntries(curseKeys.map(key => [key, true]));
    for (const sourceStep of curseCastSteps(version, curseMarked, false, true)) {
      const key = sourceStep.sourceId;
      if (!curseKeys.includes(key)) continue;
      const field = unitEnchantmentFieldFor(key, version);
      make(`${key}.write`, () => [sourceStep], base, { destination: 'BaseUnits[0]' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          const runtime = read('template', 'spells')[key];
          const spell = C02_MODERN_SPELLS[version][key];
          if (!runtime || runtime.slot !== spell.slot || runtime.group !== spell.group
              || runtime.enchantment !== spell.enchantment || runtime.location !== spell.location
              || runtime.illusion !== spell.illusion || runtime.nonmagic !== spell.nonmagic) {
            throw new Error(`${key} runtime definition is outside the qualified source slice`);
          }
          // F348: the immunity refusal is asked of the **calculated** record, which is what
          // `CombatSpellEffect`'s guards read (`modernCombatSpellEffectImmunityRefusal`), so a
          // Warlord Hierophany request that cleared calculated Magic Immunity earlier in the chain
          // (`d:hierophany:immunities`) lets the curse land on an innately Magic-Immune target. The
          // write routine therefore carries no immunity gate of its own on this path
          // (`curseCastSteps`' `handlerAdmits`); the admission is the one answer.
          //
          // A group-14 row on a calculated-Magic-Immune target is the cell no reconstructed code
          // answers without the pending `Immunitycheck` decision: `$5C9D2D` skips group 14, and
          // `ValidUnitSpellTarget`'s tail T9 refuses it only when the tail runs (F347). Qualification
          // keeps every such input flat (`modernC02ImmunityCheckDependent`), so reaching it here
          // means that predicate missed a Magic Immunity source, and the run halts rather than pick
          // a side.
          const current = read('calculated', 'units')[0];
          if (spell.group === 14 && !spell.nonmagic && current.magicImmunity) {
            throw new Error(`${key} (${version} spells.ini [${spell.slot}], group 14) reached a `
              + 'calculated-Magic-Immune target; its refusal rests on the Immunitycheck-gated '
              + 'ValidUnitSpellTarget tail (F347), which is a pending decision. '
              + 'modernC02ImmunityCheckDependent (Calculator/cast_execution.js) should have kept '
              + 'this input on the flat path.');
          }
          const refusal = modernCombatSpellEffectImmunityRefusal(current, spell);
          if (refusal.refused) {
            return { admitted: false, reason: `${key} is refused by ${refusal.reason}` };
          }
          const permanent = read('persistent', 'units')[0];
          const present = permanent.OverlandEnchantmentFlags[field.modern]
            || permanent.CombatEnchantmentFlags[field.modern];
          if (present) {
            return { admitted: false, reason: `${key} already occupies an overland or combat source` };
          }
          // **F308.4: the group-16 normal-unit term is read here, where the engine reads it.**
          // F264.1 pins the field to the *calculated* `Units[u].Fantastic` ($0053DD20), against
          // the group-15 mirror's permanent read at $0053DCC5, and the record this handler is
          // given is exactly that: `initialize` runs a complete `runModernRecalculation` before
          // any request is attempted, so `state.calculated.units[0]` is the record a recalculation
          // produced. Whether the build reaches the arm at all is its own `spells.ini` record
          // rather than a version boolean - base CoM2's `[88]` is `SpellTypeGroup=16`, Warlord's
          // `[272]` is group 13 - which `modernShatterNormalUnitGated` is the one home for.
          //
          // The read is deliberately the calculated record while the occupancy and immunity
          // refusals above are the permanent one, because the engine reads three different things:
          // this is the cast's target class, and those are the store it is about to write. The
          // predicate itself has one home, `modernShatterTargetClassAdmitted`
          // (`stats_identity.js`), which `modernShatterCastBody` also calls; only the record
          // differs, and the body states why the pair cannot disagree.
          if (key === 'shatter' && !modernShatterTargetClassAdmitted(read('calculated', 'units')[0], version,
            `Shatter ${version} ${key} cast target class`)) {
            return { admitted: false, reason: `${key}'s group-16 record admits a normal unit only, `
              + 'and the target is Fantastic on the calculated record' };
          }
          return { admitted: true,
            reason: 'enemy target with an empty cast source, inside the spell record target class' };
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueModernCombatCast(state, routines, request),
      };
    }
  }
  // C03.M: modern Vertigo, Mind Storm and Warp Creature. The writer is `modernC03CurseCastBody`
  // (`stats_identity.js`), shared with the flat placement, whose immunity term `handlerAdmits`
  // drops here; the admission below is the one answer. `C03M_MODERN_SPELLS` states what each
  // test is read from. Each Warp outcome key is one [89] cast whose `Random(3)` draw landed on
  // that index: `WarpCreatureEffect` retries until the drawn flag is clear
  // (`$5C8ED0..$5C8EDB`), so a clear outcome is reachable (F347) and a standing one is not, and a
  // request stating a standing one halts rather than being read as some other outcome.
  if (modern) {
    const c03Keys = MODERN_C03_CURSE_CAST_KEYS
      .filter(key => modernC03KeyInScope(version, 'markedAbilities', key));
    const c03Marked = Object.fromEntries(c03Keys.map(key => [key, true]));
    for (const sourceStep of curseCastSteps(version, c03Marked, false, true)) {
      const key = sourceStep.sourceId;
      if (!c03Keys.includes(key)) continue;
      const field = unitEnchantmentFieldFor(key, version);
      make(`${key}.write`, () => [sourceStep], base, { destination: 'BaseUnits[0]' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          const runtime = read('template', 'spells')[key];
          const spell = C03M_MODERN_SPELLS[key];
          if (!runtime || runtime.slot !== spell.slot || runtime.group !== spell.group
              || runtime.enchantment !== spell.enchantment || runtime.location !== spell.location
              || runtime.illusion !== spell.illusion || runtime.nonmagic !== spell.nonmagic) {
            throw new Error(`${key} runtime definition is outside the qualified source slice`);
          }
          const current = read('calculated', 'units')[0];
          const permanent = read('persistent', 'units')[0];
          const warp = spell.slot === 89;
          if (warp) {
            // A8 ($0053E2D9..$0053E36D): all three calculated Warp flags standing is
            // `SPTAlreadyHasBuff`.
            if (['EncWarpAttack', 'EncWarpDefense', 'EncWarpResist']
              .every(flag => current.EnchantmentFlags[flag])) {
              return { admitted: false, reason: `${key}: all three Warp Creature flags already `
                + 'stand on the calculated record (ValidUnitSpellTarget arm A8)' };
            }
          } else if (permanent.OverlandEnchantmentFlags[field.modern]
              || permanent.CombatEnchantmentFlags[field.modern]) {
            // A6 ($0053DFFB..$0053E09A): the permanent overland or combat flag at the row's
            // `EnchantmentID`.
            return { admitted: false, reason: `${key} already occupies an overland or combat source` };
          }
          const refusal = modernCombatSpellEffectImmunityRefusal(current, spell);
          if (refusal.refused) {
            return { admitted: false, reason: `${key} is refused by ${refusal.reason}` };
          }
          // Mind Storm is group 14: `$5C9D2D` skips it, and only the Immunitycheck-gated tail T9
          // refuses a Magic-Immune target (F347), a pending decision that qualification keeps
          // flat (`modernC03ImmunityCheckDependent`).
          if (spell.group === 14 && !spell.nonmagic && current.magicImmunity) {
            throw new Error(`${key} (${version} spells.ini [${spell.slot}], group 14) reached a `
              + 'calculated-Magic-Immune target; its refusal rests on the Immunitycheck-gated '
              + 'ValidUnitSpellTarget tail (F347), which is a pending decision. '
              + 'modernC03ImmunityCheckDependent (Calculator/cast_execution.js) should have kept '
              + 'this input on the flat path.');
          }
          if (warp && permanent.CombatEnchantmentFlags[field.modern]) {
            throw new Error(`${key}: the request states that Warp Creature's draw landed on `
              + `${field.modern}, which already stands on BaseUnits[0].CombatEnchantmentFlags; `
              + 'WarpCreatureEffect retries past a standing flag ($5C8ED0..$5C8EDB), so no draw '
              + 'can land there.');
          }
          return { admitted: true,
            reason: 'enemy target with no standing source, and no CombatSpellEffect guard fires' };
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueModernCombatCast(state, routines, request),
      };
    }
  }
  // C01.M / C01.M.b: Resist Magic's and Invisibility's casts, the modern half of C01. The native
  // writer is the
  // `permanentCastFlagSteps` body the temporary flat placement uses, so the handler supplies
  // admission and continuation only and no second writer appears.
  //
  // Both modern builds are in this block and nothing in it is per-build: `spells.ini` [41] is
  // identical in the two files, so one admission serves both. The gate is that row's
  // `SpellTypeGroup=1` - the friendly unit buff with no target predicate - so the tests are
  // ownership and cast-source occupancy and nothing else. There is no DOS clause beside it:
  // `enchantment:resistMagic` is offered on all five builds but C01.D owns the DOS cell, and the
  // three DOS engines keep the scalar route until it is built.
  if (modern) {
    const resistKeys = MODERN_C01_CONCEALMENT_CAST_KEYS
      .filter(key => modernC01KeyInScope(version, 'markedAbilities', key));
    const resistMarked = Object.fromEntries(resistKeys.map(key => [key, true]));
    for (const sourceStep of permanentCastFlagSteps(version, resistMarked, true)) {
      const key = sourceStep.sourceId;
      if (!resistKeys.includes(key)) continue;
      const field = unitEnchantmentFieldFor(key, version);
      make(`${key}.write`, () => [sourceStep], base, { destination: 'BaseUnits[0]' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          const runtime = read('template', 'spells')[key];
          const spell = C01_MODERN_SPELLS[key];
          if (!runtime || runtime.slot !== spell.slot || runtime.group !== spell.group
              || runtime.enchantment !== spell.enchantment || runtime.location !== spell.location) {
            throw new Error(`${key} runtime definition is outside the qualified source slice`);
          }
          const current = read('calculated', 'units')[0];
          const permanent = read('persistent', 'units')[0];
          return modernGroup1Admission(read, current, permanent, field.modern,
            `${key} already occupies an overland or combat source`);
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueModernCombatCast(state, routines, request),
      };
    }
  }
  // C01.M.c: Magic Immunity's cast. The native writer is `immunities:magicImmunity:marked`, the
  // body the temporary flat placement uses (`markedImmunitySteps`, `stats_identity.js`), so the
  // handler supplies admission and continuation only and no second writer appears. The admission
  // is C01.M's: [69] is group 1 in both builds, the friendly unit buff whose modelled tests are
  // ownership and cast-source occupancy (`modernGroup1Admission`). The slot's own
  // `ValidUnitSpellTarget` arm is not modelled; `qualifyUnitCastInputs` keeps the cell unresolved.
  if (modern) {
    const keys = MODERN_C01C_MAGIC_IMMUNITY_CAST_KEYS
      .filter(key => modernC01cKeyInScope(version, 'markedAbilities', key));
    const marked = Object.fromEntries(keys.map(key => [key, true]));
    for (const sourceStep of markedImmunitySteps(version, marked)) {
      const key = sourceStep.sourceId;
      if (!keys.includes(key)) continue;
      const field = unitEnchantmentFieldFor(key, version);
      make(`${key}.write`, () => [sourceStep], base, { destination: 'BaseUnits[0]' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          const runtime = read('template', 'spells')[key];
          const spell = C01C_MODERN_SPELLS[version][key];
          if (!runtime || runtime.slot !== spell.slot || runtime.group !== spell.group
              || runtime.enchantment !== spell.enchantment || runtime.location !== spell.location) {
            throw new Error(`${key} runtime definition is outside the qualified source slice`);
          }
          const current = read('calculated', 'units')[0];
          const permanent = read('persistent', 'units')[0];
          return modernGroup1Admission(read, current, permanent, field.modern,
            `${key} already occupies an overland or combat source`);
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueModernCombatCast(state, routines, request),
      };
    }
  }
  // C10.a.M: Haste's cast, the modern half of C10.a. Its native writer is the
  // `permanentCastFlagSteps` body the temporary flat placement uses (`modernHasteCastBody`,
  // `stats_identity.js`), so the handler supplies admission and continuation only and no second
  // writer appears.
  //
  // This is C01.M's handler with a per-build record, and both differences are the row's own.
  // `spells.ini` [77] is `SpellTypeGroup=1` in both builds - the ordinary friendly unit buff with
  // no target predicate, so the tests are ownership and cast-source occupancy and nothing else -
  // but its `CastingLocation` is 255 in base CoM2 and 6 in Warlord, which is why
  // `C10A_MODERN_SPELLS` carries one row per build. Both values admit the combat arm, so the
  // difference changes what the handler asserts and not which arm it models.
  //
  // The write routine targets `BaseUnits[0]`, the permanent record whose combat layer
  // `a:modernEnchantmentMerge` folds into the calculated `EnchantmentFlags` the engine's repeat
  // gates read (`Combat.PerformAttacks.pas`:95, :152) - Shatter's and Resist Magic's destination,
  // for their reason.
  //
  // **Both admission terms are unreachable on any card the calculator can build, exactly as the
  // DOS sibling's are, and that is stated rather than covered by a fixture that would have to lie
  // about how it got there.** Ownership holds by construction: every cast record the calculator
  // builds carries `owner_idx: 0` and `external.caster` is 0. Occupancy cannot be reached either:
  // the permanent overland and combat layers are both clear at this rank, `training:temporalDrive`
  // writes the *base* `EnchantmentFlags` layer rather than either of the two read here, and the
  // only other producers - a hero item's power and the Power of Sorcery / Mystic Surge scripts -
  // are out of scope or C10.d's. The occupancy read is still spelled, because it is the term
  // C01.M's group-1 admission carries and dropping it would silently widen the gate.
  if (modern) {
    const hasteKeys = MODERN_C10A_HASTE_CAST_KEYS
      .filter(key => modernC10aKeyInScope(version, 'markedAbilities', key));
    const hasteMarked = Object.fromEntries(hasteKeys.map(key => [key, true]));
    for (const sourceStep of permanentCastFlagSteps(version, hasteMarked, true)) {
      const key = sourceStep.sourceId;
      if (!hasteKeys.includes(key)) continue;
      const field = unitEnchantmentFieldFor(key, version);
      make(`${key}.write`, () => [sourceStep], base, { destination: 'BaseUnits[0]' });
      program.handlers[key] = {
        admit: (state, request, read) => {
          const runtime = read('template', 'spells')[key];
          const spell = C10A_MODERN_SPELLS[version][key];
          if (!runtime || runtime.slot !== spell.slot || runtime.group !== spell.group
              || runtime.enchantment !== spell.enchantment || runtime.location !== spell.location) {
            throw new Error(`${key} runtime definition is outside the qualified source slice`);
          }
          const current = read('calculated', 'units')[0];
          const permanent = read('persistent', 'units')[0];
          return modernGroup1Admission(read, current, permanent, field.modern,
            `${key} already occupies an overland or combat source`);
        },
        writeRoutine: `${key}.write`,
        continue: (state, request) => continueModernCombatCast(state, routines, request),
      };
    }
  }
  // C10.b.D. CoM 1 SPELLDAT record 47 is the class-1 Focus Magic spell. F326's player selector
  // admits only a selected controller-zero battle unit whose permanent, item and battle
  // enchantment union lacks UE_FOCUS_MAGIC 0x0800. Its resolver writes that bit to the battle
  // layer (`BATTLE_UNIT.enchantments`), not the separate generic permanent writer's unit layer.
  //
  // After three opaque calls, the evidenced path reaches Calc_Battlefield_Bonuses, whose named
  // sequence is the all-slot constructor before battlefield effects. `continueDosCombatCast`
  // represents that order for the calculator's one modeled unit: CoM aggregation, constructor,
  // battlefield. It does not claim the opaque bodies or global all-slot machine state are
  // equivalent; no reconstructed calculator-visible write from those bodies is invented here.
  if (isCoM1Version(version)) {
    const key = 'focusMagic';
    const field = unitEnchantmentFieldFor(key, version);
    const sourceStep = permanentCastFlagSteps(version, { [key]: true }, true)
      .find(step => step.sourceId === key);
    make(`${key}.write`, () => [sourceStep], unit, { destination: 'calculated' });
    program.handlers[key] = {
      admit: (state, request, read) => {
        if (read('calculated', 'controller_idx') !== 0) {
          return { admitted: false, reason: 'selected battle-unit controller is not zero' };
        }
        const present = read('persistent', 'enchantments')
          | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
        return { admitted: !(present & field.dos), reason: present & field.dos
          ? 'Focus Magic is already present on a permanent, item or battle carrier'
          : 'controller-zero selected battle unit has no three-carrier Focus Magic collision' };
      },
      writeRoutine: `${key}.write`,
      continue: (state, request) => continueDosCombatCast(state, routines, request),
    };
  }
  // C10.c.D. CoM 1 SPELLDAT record 54 is Spell Lock: class 1, Sorcery, effect 0x4000.
  // F327's player selector admits an occupied controller-zero battle unit only when that bit is
  // absent from the persistent, item and battle enchantment union. The resolver writes the low
  // word of BATTLE_UNIT.enchantments at 0x826B6; the generic permanent writer is a different path.
  //
  // Five opaque calls follow the store before the reviewed Calc_Battlefield_Bonuses tail reaches
  // the all-slot constructor-before-battlefield-effects loop. We preserve only that named visible
  // order through the existing one-unit continuation. F327 does not prove full-pass equivalence or
  // the absence of calculator-modelled writes inside the opaque callees, so none is invented here.
  if (isCoM1Version(version)) {
    const key = 'spellLock';
    const field = unitEnchantmentFieldFor(key, version);
    const sourceStep = permanentCastFlagSteps(version, { [key]: true }, true)
      .find(step => step.sourceId === key);
    make(`${key}.write`, () => [sourceStep], unit, { destination: 'calculated' });
    program.handlers[key] = {
      admit: (state, request, read) => {
        if (read('calculated', 'controller_idx') !== 0) {
          return { admitted: false, reason: 'selected battle-unit controller is not zero' };
        }
        const present = read('persistent', 'enchantments')
          | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
        return { admitted: !(present & field.dos), reason: present & field.dos
          ? 'Spell Lock is already present on a permanent, item or battle carrier'
          : 'controller-zero selected battle unit has no three-carrier Spell Lock collision' };
      },
      writeRoutine: `${key}.write`,
      continue: (state, request) => continueDosCombatCast(state, routines, request),
    };
  }
  // C10.d.D. F328 proves the ordinary selected-cell route for CoM 1 Mystic Surge: controller
  // zero, no 0x00200000 collision across the persistent/item/battle enchantment carriers, then a
  // Mystic-only random-grant helper and the generic class-1 battle writer. The helper's draws are
  // opaque, so `mysticSurge.randomGrants` records its exact pre-store position but deliberately
  // emits no sampled effect. Separately selected enchantments remain deterministic current input.
  if (isCoM1Version(version)) {
    const key = 'mysticSurge';
    const field = unitEnchantmentFieldFor(key, version);
    const sourceStep = permanentCastFlagSteps(version, { [key]: true }, true)
      .find(step => step.sourceId === key);
    make(`${key}.randomGrants`, noSteps);
    make(`${key}.write`, () => [sourceStep], unit, { destination: 'calculated' });
    program.handlers[key] = {
      admit: (state, request, read) => {
        if (read('calculated', 'controller_idx') !== 0) {
          return { admitted: false, reason: 'selected battle-unit controller is not zero' };
        }
        const present = read('persistent', 'enchantments')
          | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
        return { admitted: !(present & field.dos), reason: present & field.dos
          ? 'Mystic Surge is already present on a permanent, item or battle carrier'
          : 'controller-zero selected battle unit has no three-carrier Mystic Surge collision' };
      },
      enter: (state, request) => invokeCastRoutine(
        state, routines, `${key}.randomGrants`, { spell: 0x5E }, request),
      writeRoutine: `${key}.write`,
      continue: (state, request) => continueDosCombatCast(state, routines, request),
    };
  }
  // C06.D. F329 proves CoM 1 Blood Lust's ordinary player route: an occupied controller-zero
  // battle unit with no 0x0004 collision across persistent, item and battle enchantments. The
  // generic class-1 resolver ORs 0x0004 into the battle carrier, then aggregation reaches the
  // constructor-before-battlefield loop. The battlefield delta carries the fresh bit into
  // BU_Apply_Specials, whose local mutation immediately reaches the Undead package and whose
  // persistent UM_UNDEAD write survives later recalculation without replaying this request.
  if (isCoM1Version(version)) {
    const key = 'bloodLust';
    // STAT-FORMULA[bloodLust:cast]
    // PROVENANCE[bloodLust:cast]: VERIFIED versions=com_6.08; sources=Reference docs/DOS reconstructed/combat.c@span:28:5070e20e74ba83c7ca65632c
    const sourceStep = statStep({ id: 'bloodLust:cast', phase: 'buffs', sourceId: key,
      sourceLabel: 'Blood Lust', writes: ['enchantments'], recordValues: true,
      apply: u => { u.enchantments = (u.enchantments | 0x0004) >>> 0; } });
    make(`${key}.write`, () => [sourceStep], unit, { destination: 'calculated' });
    program.handlers[key] = {
      admit: (state, request, read) => {
        if (read('calculated', 'controller_idx') !== 0) {
          return { admitted: false, reason: 'selected battle-unit controller is not zero' };
        }
        const present = read('persistent', 'enchantments')
          | read('calculated', 'item_enchantments') | read('calculated', 'enchantments');
        return { admitted: !(present & 0x0004), reason: present & 0x0004
          ? 'Blood Lust is already present on a permanent, item or battle carrier'
          : 'controller-zero selected battle unit has no three-carrier Blood Lust collision' };
      },
      writeRoutine: `${key}.write`,
      continue: (state, request) => continueDosCombatCast(state, routines, request),
    };
  }
  // C06.M.b. Warlord disables [179] and exposes [237] Frenzy through the existing Blood Lust UI
  // key. The generic combat store writes EncFrenzy=71; UnitCalc.CAS later derives the literal
  // calculated EncBloodLust and, only for this combat source, permanent combat EncNoHeal.
  if (isWarlordVersion(version)) {
    const key = 'bloodLust';
    // STAT-FORMULA[bloodLust:frenzyCombatSource]
    // PROVENANCE[bloodLust:frenzyCombatSource]: VERIFIED versions=com2_warlord_1.5.12.9; sources=TABLE=Reference docs/Script source/Warlord 1.5.12.9/spells.ini@span:15:3d320c28b1a3a7596ff95950 | Reference docs/Caster binary/F250.2.combat.reconstruction.md@span:26:9e097ad3a0b501e61a0fab92
    const sourceStep = statStep({ id: 'bloodLust:frenzyCombatSource', phase: 'buffs',
      sourceId: key, sourceLabel: 'Blood Lust', writes: ['CombatEnchantmentFlags'],
      recordValues: true,
      apply: u => { u.CombatEnchantmentFlags.EncFrenzy = true; } });
    make(`${key}.write`, () => [sourceStep], base, { destination: 'BaseUnits[0]' });
    program.handlers[key] = {
      admit: (state, request, read) => {
        const runtime = read('template', 'spells')[key];
        if (!runtime || runtime.slot !== C06_WARLORD_FRENZY_SPELL.slot
            || runtime.group !== C06_WARLORD_FRENZY_SPELL.group
            || runtime.enchantment !== C06_WARLORD_FRENZY_SPELL.enchantment
            || runtime.location !== C06_WARLORD_FRENZY_SPELL.location) {
          throw new Error('bloodLust runtime definition is outside the qualified Warlord Frenzy slice');
        }
        const current = read('calculated', 'units')[0];
        const permanent = read('persistent', 'units')[0];
        return modernGroup1Admission(read, current, permanent, 'EncFrenzy',
          'Frenzy already occupies an overland or combat source',
          'friendly group-1 target with an empty Frenzy source');
      },
      writeRoutine: `${key}.write`,
      continue: (state, request) => continueModernCombatCast(state, routines, request),
    };
  }
  // C06.M.c. Warlord [256] Revenant is combat-only group 1: the generic combat store writes
  // EncRevenant=79, the common tail runs COSpell's SRevenant arm (`revenantScriptSteps`) and then
  // the recalculation. Every later pass recomputes the region-b package from the retained combat
  // flag and reads the retained permanent EncUndead; neither the cast nor its script is replayed.
  if (isWarlordVersion(version)) {
    const key = 'revenant';
    // STAT-FORMULA[revenant:combatSource]
    // PROVENANCE[revenant:combatSource]: VERIFIED versions=com2_warlord_1.5.12.9; sources=TABLE=Reference docs/Script source/Warlord 1.5.12.9/spells.ini@span:18:5e82bb47f955301870a69e39 | Reference docs/Caster binary/F250.2.combat.reconstruction.md@span:26:9e097ad3a0b501e61a0fab92
    const sourceStep = statStep({ id: 'revenant:combatSource', phase: 'buffs',
      sourceId: key, sourceLabel: 'Revenant', writes: ['CombatEnchantmentFlags'],
      recordValues: true,
      apply: u => { u.CombatEnchantmentFlags.EncRevenant = true; } });
    make(`${key}.write`, () => [sourceStep], base, { destination: 'BaseUnits[0]' });
    program.handlers[key] = {
      admit: (state, request, read) => {
        const runtime = read('template', 'spells')[key];
        if (!runtime || runtime.slot !== C06_WARLORD_REVENANT_SPELL.slot
            || runtime.group !== C06_WARLORD_REVENANT_SPELL.group
            || runtime.enchantment !== C06_WARLORD_REVENANT_SPELL.enchantment
            || runtime.location !== C06_WARLORD_REVENANT_SPELL.location) {
          throw new Error('revenant runtime definition is outside the qualified Warlord Revenant slice');
        }
        const current = read('calculated', 'units')[0];
        const permanent = read('persistent', 'units')[0];
        // Group 1 is outside the prefix's immunity-rejection gate (groups 4/12/13/14/16), so an
        // Undead or Death-immune target is not refused; only an occupied source is.
        return modernGroup1Admission(read, current, permanent, 'EncRevenant',
          'Revenant already occupies an overland or combat source',
          'friendly group-1 target with an empty Revenant source');
      },
      writeRoutine: `${key}.write`,
      continue: (state, request) => continueModernCombatCast(state, routines, request),
    };
  }
  // Warlord [47] admits the combat arm and uses the shared group-1 generic
  // combat store. Base CoM2's [47] is handled by the overland route above.
  if (isWarlordVersion(version)) {
    const key = 'focusMagic';
    const field = unitEnchantmentFieldFor(key, version);
    const spell = C10B_MODERN_SPELLS[version][key];
    const sourceStep = permanentCastFlagSteps(version, { [key]: true }, true)
      .find(step => step.sourceId === key);
    make(`${key}.write`, () => [sourceStep], base, { destination: 'BaseUnits[0]' });
    program.handlers[key] = {
      admit: (state, request, read) => {
        const runtime = read('template', 'spells')[key];
        if (!runtime || runtime.slot !== spell.slot || runtime.group !== spell.group
            || runtime.enchantment !== spell.enchantment || runtime.location !== spell.location) {
          throw new Error(`${key} runtime definition is outside the qualified source slice`);
        }
        const current = read('calculated', 'units')[0];
        const permanent = read('persistent', 'units')[0];
        return modernGroup1Admission(read, current, permanent, field.modern,
          `${key} already occupies an overland or combat source`);
      },
      writeRoutine: `${key}.write`,
      continue: (state, request) => continueModernCombatCast(state, routines, request),
    };
  }
  // C10.d.M. Modern Mystic Surge, both builds off the one [94] row. The admission is the group-1
  // gate and nothing else (`C10D_MODERN_SPELLS`). The compiled store writes
  // `BaseUnits[].CombatEnchantmentFlags[EncMysticSurge]` at $5C9FD3; then, for `sp = 94` alone,
  // `SetScriptNumVar("TU")` ($5C9FF3) and `RunScript` on the Mystic Surge script ($5CA001), whose
  // handle F349 has still to bind; then the group-1 dispatch reaches the common combat tail
  // (`F250.2.truesight-continuation.evidence.md`: no spell-id head compares 94), whose script
  // bridge and `RecalculateUnits` are `continueModernCombatCast`.
  //
  // The script is split at its loop. `mysticSurge.randomGrants` is the draw loop's position and
  // emits no write: its draws are the named deliberate deviation (CLAUDE.md), so the modelled
  // outcome is the one in which every draw was a no-op. `mysticSurge.scriptTail` is each build's
  // deterministic remainder (`modernMysticSurgeScriptTailSteps`, `stats_identity.js`).
  if (modern) {
    const key = 'mysticSurge';
    const spell = C10D_MODERN_SPELLS[key];
    const field = unitEnchantmentFieldFor(key, version);
    const castSteps = permanentCastFlagSteps(version, { [key]: true }, true);
    const sourceStep = castSteps.find(step => step.id === 'mysticSurge:cast');
    const tailSteps = castSteps.filter(step => step.id.startsWith('mysticSurge:script:'));
    make(`${key}.write`, () => [sourceStep], base, { destination: 'BaseUnits[0]' });
    make(`${key}.randomGrants`, noSteps, base, { destination: 'BaseUnits[0]' });
    make(`${key}.scriptTail`, state => {
      // Warlord's Doom Mastery statement is false wherever no generic `EncCC*` flag stands at
      // this position, whatever the owner's unstated `GEDoomMastery`. Halt if that stops holding
      // rather than answer the unstated operand (`modernC10dRefusals`).
      if (isWarlordVersion(version)) {
        const generic = requiredCastField(base(state), 'EnchantmentFlags', 'BaseUnits');
        const standing = ['EncCCArmor', 'EncCCFlight', 'EncCCBreath'].filter(flag => generic[flag]);
        if (standing.length) {
          throw new Error(`C10.d.M: SpellMysticSurge.CAS Doom Mastery tail reached with generic `
            + `${standing.join(', ')} set; its GEDoomMastery operand has no input `
            + '(Calculator/cast_execution.js, modernC10dRefusals)');
        }
      }
      return tailSteps;
    }, base, { destination: 'BaseUnits[0]' });
    program.handlers[key] = {
      admit: (state, request, read) => {
        const runtime = read('template', 'spells')[key];
        if (!runtime || runtime.slot !== spell.slot || runtime.group !== spell.group
            || runtime.enchantment !== spell.enchantment || runtime.location !== spell.location) {
          throw new Error(`${key} runtime definition is outside the qualified source slice`);
        }
        const current = read('calculated', 'units')[0];
        const permanent = read('persistent', 'units')[0];
        return modernGroup1Admission(read, current, permanent, field.modern,
          `${key} already occupies an overland or combat source`);
      },
      writeRoutine: `${key}.write`,
      continue: (state, request) => {
        invokeCastRoutine(state, routines, `${key}.randomGrants`, { spell: spell.slot }, request);
        invokeCastRoutine(state, routines, `${key}.scriptTail`, {}, request);
        continueModernCombatCast(state, routines, request);
      },
    };
  }
  if (!modern) installDosStatSchedule(program, () => plan, () => input);
  return program;
}

function qualifyUnitCastInputs(input, program) {
  const domain = unitCastDomain(input);
  const elementalEvidence = 'Reference docs/F272.3.elemental-casts.md';
  const evidence = unittypeIs(input.version, domain.identity.unittype, 'golem')
    ? 'Reference docs/F251.3.golem-protection.md' : isWarlordVersion(input.version) && input.markedAbilities?.sanctify
    ? 'Reference docs/F273.1c.sanctify-execution.md' : 'Reference docs/F279.3b.holy-weapon-pilot.md';
  const inputRoots = new Set(['version', 'prefix', 'identity', 'name', 'unitType', 'race',
    'level', 'weapon', 'armor', 'rtbType', 'figs', 'atk', 'rtb', 'modernAttacks', 'def', 'res',
    'hp', 'dmg', 'irrecoverableDamage', 'undeadDamage', 'baseBonusHp', 'noHealing',
    'toHitMod', 'toHitRtbMod', 'toBlkMod', 'hitChance', 'hitMelee', 'hitRanged', 'hitThrown',
    'hitBreath', 'cityWalls', 'nodeAura', 'wallOfFire', 'trueLight', 'darkness',
    'enemyEternalNight', 'enemyEyeOfHeaven', 'chaosSurge', 'rangedCheck', 'rangedDist',
    'warpReality', 'hurricane', 'poxHost', 'generic', 'chaosChannels',
    ...DOS_AURA_CONTEXT_KEYS]);
  // These are the explicitly inspected producer families. Unknown census producers are
  // unresolved, even if a future origin-table addition happens to name an inactive input.
  // `d:blazeOfGlory` never blocks a Warlord row for `b:fieryFury`'s two reasons (below): unmarked
  // it is inert, and marked it reads the flag the admitted C14.a request stores. `d:zeal` and
  // `d:venom` are the same for C14.b's requests, and `b:divineProtection` for C15's.
  const excludedProducer = producer => /^(step:(?:b:marionette:|d:(?:blazeOfGlory|rust|venom|zeal)|b:(?:insulation|divineProtection|eyeOfHeaven)|c:trueSight)|postChain:applyHierophanyAbilityStrip|grant:the item-power loop sets U.darkforce)/.test(producer);
  for (const cell of castInputCells(input)) {
    if (domain.reasons.length) {
      program.coverage[cell.key] = { evidence, owner: 'F279.4 / assigned migration owners',
        reason: `Outside shared cast closure: ${domain.reasons.join(', ')}` };
      continue;
    }
    if (cell.key === 'innateAbilities:createUndead') {
      program.coverage[cell.key] = { implemented: true, evidence: 'Reference docs/F226.1.create-undead.md' };
      continue;
    }
    if (cell.key.startsWith('producer:')) {
      // C06.M.d. Vampirism's two late grants. A marked Warlord Vampirism is the admitted
      // [257] request, whose retained aggregate EncVampirism gates both steps on every pass; an
      // unmarked run has no writer of that flag, so the cells are excluded. An innate Vampirism
      // has no source route and stays unresolved.
      if (cell.producers.every(producer => ['step:d:vampirism:createUndead',
        'step:d:vampirism:bloodSucker'].includes(producer))) {
        if (warlordVampirismCastInScope(input.version, 'markedAbilities', 'vampirism')
            && input.markedAbilities?.vampirism && !input.innateAbilities?.vampirism) {
          program.coverage[cell.key] = { implemented: true,
            evidence: 'Reference docs/F226.1.create-undead.md; '
              + 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS' };
          continue;
        }
        if (!input.markedAbilities?.vampirism && !input.innateAbilities?.vampirism) {
          program.coverage[cell.key] = { evidence: 'Reference docs/F226.1.create-undead.md', excludes: () => true };
          continue;
        }
      }
      if (cell.producers.every(producer => producer === 'step:a:golem:resistElements')) {
        program.coverage[cell.key] = { implemented: true, evidence: 'Reference docs/F251.3.golem-protection.md' };
        continue;
      }
      if (cell.producers.every(producer => ['step:training:lavaSmelter:resistElementsAlias',
        'step:training:lavaSmelter:elementalProtection'].includes(producer))) {
        program.coverage[cell.key] = { implemented: true, evidence: elementalEvidence };
        continue;
      }
      // T01. Each of the other three Lava Smelter rows is its training write alone: live and run by
      // `pilot.prepare` into the permanent record when its mineral pair is marked, inert when not.
      if (isWarlordVersion(input.version)
          && cell.producers.every(producer => producer in WARLORD_T01_LAVA_PRODUCERS)) {
        const control = WARLORD_T01_LAVA_PRODUCERS[cell.producers[0]];
        program.coverage[cell.key] = input.markedAbilities?.[control]
          ? { implemented: true, evidence: warlordT01Evidence(control) }
          : { evidence: warlordT01Evidence(control), excludes: () => true };
        continue;
      }
      // T02. Each of these rows is its creation block's writes alone: live and run by
      // `pilot.prepare` into the permanent record when a control opening one of the blocks is
      // marked, inert when none is. Military Workshop's block is also opened by Rocketry under the
      // Outlander owner (T05).
      if (isWarlordVersion(input.version)
          && cell.producers.every(producer => producer in WARLORD_T02_PRODUCERS)) {
        const live = cell.producers.some(producer => warlordT02ValueStated(
          WARLORD_T02_PRODUCERS[producer], input.markedAbilities?.[WARLORD_T02_PRODUCERS[producer]])
          || (producer in WARLORD_T05_PRODUCERS && warlordT05ProducerLive(input, producer)));
        const t02Evidence = 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS';
        program.coverage[cell.key] = live ? { implemented: true, evidence: t02Evidence }
          : { evidence: t02Evidence, excludes: () => true };
        continue;
      }
      // T04. The five research producers' rows, alone or beside producers the rows above already
      // leave inert (`excludedProducer`): live and run on the native path - `pilot.prepare` for the
      // three `training` writes, every pass for `b:magitekEngine` and `d:pneumaField` - when the
      // research marks opening the step are stated under an Outlander owner, inert when not.
      if (isWarlordVersion(input.version)
          && cell.producers.some(producer => producer in WARLORD_T04_PRODUCERS)
          && cell.producers.every(producer => producer in WARLORD_T04_PRODUCERS
            || excludedProducer(producer))) {
        const live = cell.producers.find(producer => producer in WARLORD_T04_PRODUCERS
          && warlordT04ProducerLive(input, producer));
        const t04Evidence = live
          ? WARLORD_T04_EVIDENCE[WARLORD_T04_PRODUCERS[live].at(-1)]
          : 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS';
        program.coverage[cell.key] = live ? { implemented: true, evidence: t04Evidence }
          : { evidence: t04Evidence, excludes: () => true };
        continue;
      }
      // T05. The four research producers' rows, alone or beside producers `excludedProducer`
      // leaves inert: live and run on the native path - `pilot.prepare` for the two `training`
      // writes, every pass for `b:bombsGrenades` and `d:energyWeaponry` - when the marks opening
      // the step are stated under an Outlander owner, inert when not.
      if (isWarlordVersion(input.version)
          && cell.producers.some(producer => producer in WARLORD_T05_PRODUCERS)
          && cell.producers.every(producer => producer in WARLORD_T05_PRODUCERS
            || excludedProducer(producer))) {
        const live = cell.producers.find(producer => producer in WARLORD_T05_PRODUCERS
          && warlordT05ProducerLive(input, producer));
        const t05Evidence = live
          ? WARLORD_T05_EVIDENCE[WARLORD_T05_PRODUCERS[live].at(-1)]
          : 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS';
        program.coverage[cell.key] = live ? { implemented: true, evidence: t05Evidence }
          : { evidence: t05Evidence, excludes: () => true };
        continue;
      }
      // T06. Temporal Engineering's Haste, Flying and Illusion Immunity rows are its creation write
      // alone: live and run by `pilot.prepare` into the permanent record when Heat Power Engine and
      // Temporal Engineering are stated under an Outlander owner, inert when not.
      if (isWarlordVersion(input.version)
          && cell.producers.every(producer => producer in WARLORD_T06_PRODUCERS)) {
        const live = cell.producers.some(producer => warlordT06ProducerLive(input, producer));
        program.coverage[cell.key] = live
          ? { implemented: true, evidence: WARLORD_T06_EVIDENCE.temporalEngineering }
          : { evidence: WARLORD_T06_EVIDENCE.temporalEngineering, excludes: () => true };
        continue;
      }
      // G07.a. Angelic Guardians' Exorcise row is its `UnitCalc.CAS` block alone: live and run on
      // every pass at `d:angelicGuardians` when the global is marked, inert when it is not.
      if (isWarlordVersion(input.version)
          && cell.producers.every(producer => producer === 'step:d:angelicGuardians')) {
        program.coverage[cell.key] = contextValueIsActive(input.markedAbilities?.angelicGuardians)
          ? { implemented: true, evidence: WARLORD_G07A_EVIDENCE.angelicGuardians }
          : { evidence: WARLORD_G07A_EVIDENCE.angelicGuardians, excludes: () => true };
        continue;
      }
      // T03. Malnourished's row is its famine-block write alone: live and run by `pilot.prepare`
      // into the permanent record when the mark is stated, inert when it is not.
      if (isWarlordVersion(input.version)
          && cell.producers.every(producer => producer === 'step:training:malnourished')) {
        program.coverage[cell.key] = input.markedAbilities?.malnourished
          ? { implemented: true, evidence: WARLORD_T03_EVIDENCE.malnourished }
          : { evidence: WARLORD_T03_EVIDENCE.malnourished, excludes: () => true };
        continue;
      }
      // F343. Wild game's Forester write is the same creation block's, run by `pilot.prepare` when
      // the mark is stated and inert when it is not.
      if (isWarlordVersion(input.version) && cell.producers.every(producer =>
        producer === 'step:training:naturalSelection:wildGame:forester')) {
        program.coverage[cell.key] = input.markedAbilities?.wildGame
          ? { implemented: true, evidence: WARLORD_T03_EVIDENCE.wildGame }
          : { evidence: WARLORD_T03_EVIDENCE.wildGame, excludes: () => true };
        continue;
      }
      // F343. Land Link's two terrain writes read the same carrier as `c:landLinking`, which the
      // admitted cast writes; with no Land Link stated nothing writes it.
      if (isWarlordVersion(input.version) && cell.producers.every(producer =>
        producer === 'step:c:landLinking:terrainAbilities')) {
        const evidenceLandLink = 'Reference docs/Caster binary/Units.RecalculateUnits.pas';
        program.coverage[cell.key] = input.markedAbilities?.landLinking || input.innateAbilities?.landLinking
          ? { implemented: true, evidence: evidenceLandLink }
          : { evidence: evidenceLandLink, excludes: () => true };
        continue;
      }
      if (cell.producers.every(producer => ['step:c:fear:enchantment', 'step:c:immolation:enchantment', 'step:c:immolation:coldImmunity'].includes(producer))) {
        program.coverage[cell.key] = { implemented: true,
          evidence: 'Reference docs/F272.4.dual-source-pilot.md' };
        continue;
      }
      // C01.M.b. The region-c derivation of `U.invisible` from the aggregate flag. It writes
      // nothing unless a writer of `EncInvisibility` ran, and each writer is qualified - or not -
      // on its own cell (the admitted [62] cast, the Marionette ascension grant), so the step
      // itself is always the implemented engine block.
      if (isModernVersion(input.version) && cell.producers.every(producer =>
        producer === 'step:c:invisibility:enchantment')) {
        program.coverage[cell.key] = { implemented: true,
          evidence: 'Reference docs/Caster binary/Units.RecalculateUnits.pas' };
        continue;
      }
      // C01.M.c. Three positioned engine writes on the calculated record: Magic Immunity's
      // region-c derivation from the aggregate flag, the Undead normalization's three immunities,
      // and Warlord Hierophany's Illusion/Magic Immunity clears. Each writes nothing unless its own
      // gate's carrier stands, and each carrier's writers are qualified - or not - on their own
      // cells, so the steps themselves are the implemented engine blocks. The Cold Immunity row
      // pairs the Undead write with Immolation's and the modern Illusion Immunity row pairs it with
      // True Sight's, each of which a clause here already covers on its own.
      const c01cProducers = {
        'step:c:magicImmunity:enchantment': isModernVersion(input.version),
        // Scoped to the modern builds (`STEP_VERSION_SCOPES`), so on a DOS build it never runs and
        // shares the Illusion Immunity row with True Sight inertly.
        'step:c:undead:immunities': true,
        'step:d:hierophany:immunities': isWarlordVersion(input.version),
        'step:c:immolation:coldImmunity': true,
        'step:c:trueSight': true,
      };
      if (cell.producers.some(producer => !['step:c:immolation:coldImmunity', 'step:c:trueSight'].includes(producer)
          && c01cProducers[producer])
        && cell.producers.every(producer => c01cProducers[producer])) {
        program.coverage[cell.key] = { implemented: true,
          evidence: isWarlordVersion(input.version) && cell.producers.includes('step:d:hierophany:immunities')
            ? 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS'
            : 'Reference docs/Caster binary/Units.RecalculateUnits.pas' };
        continue;
      }
      if (cell.producers.every(producer => producer === 'step:c:invulnerability:weaponImmunity')) {
        program.coverage[cell.key] = input.markedAbilities?.invulnerability
          ? { implemented: true, evidence: 'Reference docs/F279.4.migration-plan.md' }
          : { evidence: 'Reference docs/F279.4.migration-plan.md', excludes: () => true };
        continue;
      }
      if (cell.producers.every(producer => producer === 'step:b:eyeOfHeaven')) {
        program.coverage[cell.key] = input.markedAbilities?.eyeOfHeaven
          ? { implemented: true, evidence: 'Reference docs/Caster binary/F250.4.script-reconciliation.md' }
          : { evidence: 'Reference docs/Caster binary/F250.4.script-reconciliation.md', excludes: () => true };
        continue;
      }
      // G08. Breakthrough's normal package is the row's one producer on both modern builds: live
      // and positioned when the global is marked, inert when it is not.
      if (cell.producers.every(producer => producer === 'step:c:breakthrough:normal')) {
        program.coverage[cell.key] = input.markedAbilities?.breakthrough
            && input.markedAbilities.breakthrough !== 'none'
          ? { implemented: true, evidence: modernG08Evidence(input.version, 'breakthrough') }
          : { evidence: modernG08Evidence(input.version, 'breakthrough'), excludes: () => true };
        continue;
      }
      if (cell.producers.every(producer => producer === 'step:c:trueSight')) {
        program.coverage[cell.key] = { implemented: true,
          evidence: 'Reference docs/Caster binary/F250.2.combat.evidence.md' };
        continue;
      }
      // C11.M closes the one cell T07.M left open. The exclusion below holds only while the
      // training grant cannot fire; on the adamantium+orihalcon pair it does fire, and that pair
      // was the single combination still forcing a modern loadout run flat. It is not excluded
      // now but *implemented*: `pilot.prepare` runs the training-phase steps into the permanent
      // record before the first recalculation copies it, so the grant makes its write on the
      // native path exactly as on the flat one — `CreateUnit.CAS` lines 74-76 — and the flag it
      // writes is the one Rust's `rust:clear:EncTransmuteEquipment` and the hero augmentation
      // both read.
      //
      // Stated assumption, inherited from T07.M and not repaired here: this predicate reads the
      // *card inputs*, while the grant's own gate reads the prepared record's `weaponMaterial`
      // and `armorMaterial` after the training writes have run. The two agree for every material
      // the card can state, which is the whole current domain, but a future producer that raised
      // a material above the stated one would fire the grant without matching here and fall
      // through to the exclusion below. The prepared record is not built at this point, so the
      // assumption is named rather than tested.
      if (cell.producers.every(producer => producer === 'step:training:transmuteEquipment:materialGrant')
          && isWarlordVersion(input.version)
          && input.weapon === 'adamantium' && input.armor === 'orihalcon') {
        program.coverage[cell.key] = { implemented: true,
          evidence: 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS' };
        continue;
      }
      if (cell.producers.every(producer => (producer === 'step:training:transmuteEquipment:materialGrant'
          && !(input.weapon === 'adamantium' && input.armor === 'orihalcon'))
        || (producer === 'step:training:glider:guardianWind' && domain.identity.unittype !== 360)
        || (['step:b:fieryFury', 'step:c:guardianWind:enchantment', 'step:d:guardianWind:permanent'].includes(producer)
          && !input.markedAbilities?.fieryFury && !input.markedAbilities?.guardianWind && domain.identity.unittype !== 360)
        // C08.D: with Guardian Wind marked in a DOS build the exclusion above no longer holds —
        // the admitted cast writes the battle bit its region-c consumer reads, so the producer is
        // implemented rather than inactive. The Warlord-only rows beside it keep their owners.
        || (producer === 'step:c:guardianWind:enchantment'
          && dosBladeWindKeyInScope(input.version, 'markedAbilities', 'guardianWind')
          && !!input.markedAbilities?.guardianWind)
        // C08.M: the same three rows, read per producer rather than as one group, because the
        // modern marks make them disagree. `c:guardianWind:enchantment` becomes live the moment
        // an admitted Guardian Wind writes the combat carrier, and `b:fieryFury` the moment an
        // admitted Fiery Fury does — each is then reached by the migrated path rather than left
        // inert. `d:guardianWind:permanent` is the one that stays inert whatever is marked: it
        // reads the *permanent* layer (`GETENCHANTMENTFLAG(U,EncGuardianWind,1)`, UnitCalc.CAS),
        // which the Glider creation grant writes and a combat cast never does.
        || (producer === 'step:c:guardianWind:enchantment' && isModernVersion(input.version)
          && (!!input.markedAbilities?.guardianWind || domain.identity.unittype !== 360))
        // `b:fieryFury` never blocks a modern row, for one of two reasons depending on the mark:
        // unmarked it is inert, and marked it is reached by the admitted cast that writes the
        // carrier its `when` reads. Only Warlord builds the step at all (`steps.js`).
        || (producer === 'step:b:fieryFury' && isModernVersion(input.version))
        // G08. Inner Power's Mountaineer shares its row with the Marionette books' grant, which
        // `excludedProducer` leaves to H01. Like `b:fieryFury` it never blocks a Warlord row:
        // unmarked it is inert, marked it is the positioned step this path runs, and no modelled
        // reader consumes the flag.
        || (producer === 'step:b:innerPower:mountaineer' && isWarlordVersion(input.version))
        // T01. `d:hillfort` shares Missile Immunity's region-d row and never blocks it, for
        // `b:fieryFury`'s two reasons: unmarked it is inert, and marked it is the positioned
        // calculated write this path runs on every pass, gated on the city fact alone.
        || (producer === 'step:d:hillfort' && isWarlordVersion(input.version))
        // T06. `d:fortification` shares the Large Shield and Missile Immunity region-d rows for the
        // same two reasons: unmarked it is inert, and marked it is the positioned calculated write
        // this path runs on every pass, gated on the city fact alone.
        || (producer === 'step:d:fortification' && isWarlordVersion(input.version))
        || (producer === 'step:d:guardianWind:permanent'
          && isModernVersion(input.version) && domain.identity.unittype !== 360)
        || excludedProducer(producer))) program.coverage[cell.key] = {
        evidence, excludes: () => true };
    } else if (unittypeIs(input.version, domain.identity.unittype, 'golem')
        && cell.category === 'innateAbilities' && golemCastInnateCovered(input.version, cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true, evidence: 'Reference docs/F251.3.golem-protection.md' };
    } else if (!isModernVersion(input.version) && cell.category === 'innateAbilities'
        && DOS_CAST_GAZE_SELECTOR_KEYS.includes(cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/combat.c' };
    } else if (!isModernVersion(input.version) && cell.category === 'innateAbilities'
        && DOS_CAST_RIDER_KEYS.includes(cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/combat.c' };
    } else if (!isModernVersion(input.version)
        && ['markedAbilities', 'innateAbilities'].includes(cell.category)
        && dosAuraAbilityKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/unitcalc.c' };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosG01AbilityKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // G01.D. Each is a compiled battlefield block of `BU_Apply_Specials` and its recompute,
      // already positioned by the DOS schedule; the step bodies carry the block addresses.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/unitcalc.c' };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosC09KeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C09.a.D. Each consumer is a compiled block of `BU_Apply_Specials` whose address the step
      // body carries; the admission is the non-class DOS form, for the reason stated at the scope
      // helper — no SPELLDAT class exists for any of the three.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/unitcalc.c' };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernC09KeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C09.a.M. `spells.ini` [24] supplies the group and F264.1 supplies what the group's gate
      // reads; the +5 consumer is `Units.RecalculateUnits.pas` $005A091D.
      program.coverage[cell.key] = { implemented: true,
        evidence: modernC09Evidence(input.version) };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosC09bKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C09.b.D. Each consumer is a compiled block of `BU_Apply_Specials` whose address the step
      // body carries; the admission is the non-class DOS form, for the reason stated at the scope
      // helper — no SPELLDAT class exists for either spell on any DOS build.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/unitcalc.c' };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernC09bKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C09.b.M. `spells.ini` [123] and [141] supply the groups and casting locations, and
      // F264.1 supplies what the group's gate reads; the consumers are
      // `Units.RecalculateUnits.pas` $0059EC03 (Endurance) and $005A04A9 (Lionheart).
      program.coverage[cell.key] = { implemented: true,
        evidence: modernC09bEvidence(input.version) };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosC09cKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C09.c.D. The consumer is CoM 1's compiled block at com1:0x8F75C, whose address the step
      // body carries; the admission is the non-class DOS form, no SPELLDAT class existing for it.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/unitcalc.c' };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosC05aKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C05.a.D. The consumer is CoM 1's compiled block at com1:0x8F4D0, whose address the step
      // body carries; the admission is the non-class DOS form, no SPELLDAT class existing for it.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/unitcalc.c' };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosC01KeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C01.D. The consumers are MoM's compiled combat blocks — 131:0x990C7/0x990D5,
      // 131:0x9A728 / 160:0x9A728, 131:0x870D4 and 131:0x80DBB — whose addresses the carrier entry
      // and the consumer steps carry; the admission is the non-class DOS form, no SPELLDAT class
      // existing for it.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/combat.c' };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosC04KeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C04.D. The consumers are MoM's compiled blocks — 131:0x8F3FA for the stat and identity
      // half and 131:0x8E6EC/0x8E91F for the two hit point helpers — whose addresses the step
      // bodies carry. Unlike its neighbours the cast's own writes are located too, at
      // 131:0xB3714/0xB3718 and 131:0xB374F..0xB3762; the admission alone is the non-class DOS
      // form, its eligibility tests sitting outside the reconstructed overland unit.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/overland.c' };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosC02KeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C02.D/C02.D.c. A32 supplies Shatter's class-16 target form. F322/F323 supply Weakness and
      // Black Sleep's named class-13 bindings, repeat and Death-Immunity gates, generic writer,
      // and immediate continuation. Each consumer reads the same battle Combat_Effects word.
      program.coverage[cell.key] = { implemented: true,
        evidence: cell.key.endsWith(':blackSleep')
          ? 'Reference docs/DOS reconstructed/F323.evidence.md'
          : (cell.key.endsWith(':weakness')
            ? 'Reference docs/DOS reconstructed/F322.evidence.md'
            : 'Reference docs/DOS reconstructed/A32.evidence.md') };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosC03KeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C03.D. The evidence is the Method B reconstruction of the spell's own writer: SPELLDAT
      // record 89 routes through the dispatcher at [81F4C,81F6F) to the class-5 entry at 0x82B84
      // and the id-89 caller at 0x82D59, whose far call at 0x82DA3 reaches the writer at 0xAE020
      // in every build. Its three OR-stores are Combat_Effects 0x0080/0x0100/0x0200, and the
      // consumers are the recompute blocks whose addresses the step bodies carry. What that
      // document does *not* supply is the continuation: the id-89 caller's local rebuild tail is
      // 1.31's and 1.60's, and CoM 1 performs none of it. See the handler block above.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/F250.3.warp.evidence.md' };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosC03VertigoKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/F324.evidence.md' };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosC03MindStormKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/F325.evidence.md' };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosC10aKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C10.a.D. The evidence is **consumer-side**, and it is the weakest cited on any DOS row
      // here: `BUE_HASTE` 0x0800 is bound by `unitcalc.c`:117 and by the four repeat gates at
      // `combat.c`:3743/:3848/:4004/:4066, while the cast's own validator, grant write and
      // caller-to-recalc boundary are all unlocated - the census keeps the cell at `G-C`. What is
      // qualified here is the store and its readers, not the admission; the admission is the
      // inherited non-class DOS form and the handler block above says so.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/combat.c' };
    } else if (cell.category === 'markedAbilities'
        && dosC10bKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C10.b.D. F326 closes CoM 1 record 47's player-side target selection, three-carrier
      // collision gate, battle-layer store and the named constructor-before-battlefield tail.
      // Automatic/AI selection and the three opaque post-store call bodies stay outside the
      // qualified domain and are not assigned semantics here.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/F326.evidence.md' };
    } else if (cell.category === 'markedAbilities'
        && dosC10cKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C10.c.D. F327 binds CoM 1 record 54 to the complete selected-unit player predicate,
      // literal 0x4000 battle-layer store and named constructor-before-battlefield tail.
      // Automatic/AI selection and the five opaque post-store bodies remain outside this claim.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/F327.evidence.md' };
    } else if (cell.category === 'markedAbilities'
        && dosC10dKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C10.d.D. F328 closes the named ordinary player admission, helper/store order, fixed
      // battle-layer bit and constructor-before-battlefield continuation. Opaque draws and the
      // automatic/AI route remain outside the deterministic calculator projection.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/F328.evidence.md' };
    } else if (cell.category === 'markedAbilities'
        && dosC06KeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C06.D. F329 binds CoM 1 record 179 to the literal Blood Lust player admission,
      // battle-layer store, aggregation/constructor/battlefield continuation, persistent
      // mutation and immediate Undead package. Automatic selection and opaque callees remain
      // outside this qualified ordinary-player route.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/F329.evidence.md' };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernC02KeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C02.M's per-build records supply each spell's group, enchantment id and
      // combat-only location. Shatter alone has a group-16 normal-unit gate.
      // F348: a group-14 row on a Magic-Immune target waits on the Immunitycheck decision.
      const key = cell.key.split(':')[1];
      program.coverage[cell.key] = modernC02ImmunityCheckDependent(input).includes(key)
        ? { implemented: false, owner: 'F348 (pending Immunitycheck decision)',
          reason: `${key} is group 14 in this build's spells.ini, so on a Magic-Immune target only `
            + "ValidUnitSpellTarget's Immunitycheck-gated tail (T9, $0053E958..$0053E9AC) "
            + 'can refuse it; which side the calculator assumes is undecided',
          evidence: 'Reference docs/Caster binary/F347.evidence.md' }
        : { implemented: true, evidence: modernC02Evidence(input.version) };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernC03KeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C03.M. Mind Storm on a target whose calculated Magic Immunity may stand waits on the
      // Immunitycheck decision, as F348's Warlord Weakness does.
      const key = cell.key.split(':')[1];
      program.coverage[cell.key] = modernC03ImmunityCheckDependent(input).includes(key)
        ? { implemented: false, owner: 'C03.M (pending Immunitycheck decision)',
          reason: `${key} is group 14 in this build's spells.ini, so on a Magic-Immune target only `
            + "ValidUnitSpellTarget's Immunitycheck-gated tail (T9, $0053E958..$0053E9AC) "
            + 'can refuse it; which side the calculator assumes is undecided',
          evidence: 'Reference docs/Caster binary/F347.evidence.md' }
        : { implemented: true, evidence: modernC03Evidence(input.version) };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernC01KeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C01.M. `spells.ini` [41] supplies the group (1) and the casting location (2, the legend's
      // "same as 0"), identically in both modern builds, and F264.1 supplies what the group's gate
      // reads; the consumer is the +5 at `Combat.ResolutionHelpers.pas`:128, $00595C9D..$00595CD8,
      // over the bonus `MODDING.INI` supplies.
      //
      // C01.M.b. Invisibility's carrier, handler and region-c consumer are built, but its admission
      // is **not** qualified, and the gap is one arm. `ValidUnitSpellTarget` holds a pre-tail arm
      // keyed on this very slot - `cmp [ebp-$C],$3E` at $0053E4C6, `jne $0053E501`, body
      // $0053E4CC..$0053E501 (13 instructions) - which F347's packet elided as outside its four
      // spells and no reconstruction covers (`.reviews/F347/packet.md`). A pre-tail arm runs
      // whatever `Immunitycheck` answers, and its sibling arms each write `Result` from a unit
      // read, so it may refuse a target the group-1 tests admit. What it reads is not guessed:
      // the cell stays unresolved, a marked Invisibility keeps the whole run flat, and the flat
      // placement writes the same carrier the handler would.
      const key = cell.key.split(':')[1];
      program.coverage[cell.key] = key === 'invisibility'
        ? { implemented: false, owner: 'C01.M.b (Method B reconstruction of the [62] arm)',
          reason: 'ValidUnitSpellTarget arm for spell 62 ($0053E4CC..$0053E501, 13 instructions) '
            + 'is unreconstructed, so the [62] admission is not proven complete',
          evidence: modernC01Evidence(input.version, key) }
        : { implemented: true, evidence: modernC01Evidence(input.version, key) };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernC10aKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C10.a.M. Each build's own `spells.ini` [77] supplies the group (1, the friendly unit buff
      // with no target predicate), the enchantment id (15) and the casting location that decides
      // the arm - 255 combat-only in base CoM2, 6 overland-and-combat in Warlord, both admitting
      // the combat arm this handler models. F264.1 supplies what the group's gate reads. The
      // consumers are the two repeat gates at `Combat.PerformAttacks.pas`:95 ($005B33E2) and :152
      // ($005B3772), which read the calculated `EnchantmentFlags[EncHaste]`. What is qualified
      // here is the record, the layer and those readers; the cast's own store is not located, the
      // same gap the DOS sibling carries.
      program.coverage[cell.key] = { implemented: true,
        evidence: modernC10aEvidence(input.version) };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernC10bKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: modernC10bEvidence(input.version) };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernC10cKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/Script source/CoM2 1.05.11 base/spells.ini; '
          + 'Reference docs/Script source/Warlord 1.5.12.9/spells.ini; '
          + 'Reference docs/Caster binary/F264.1.evidence.md; '
          + 'Reference docs/Caster binary/F250.2.overland-store.evidence.md; '
          + 'Reference docs/Caster binary/Combat.ApplyAttack.pas' };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernC10dKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C10.d.M. [94]'s group-1 admission, the $5C9FD3 store, the draw loop's position with no
      // write (the named deviation), each build's deterministic script tail, and the fixed
      // recalculation package. Warlord's Doom Mastery tail beside a Chaos Channels outcome is
      // refused at the domain (`modernC10dRefusals`).
      program.coverage[cell.key] = { implemented: true,
        evidence: modernC10dEvidence(input.version) };
    } else if (cell.category === 'markedAbilities'
        && baseBloodLustCastInScope(input.version, cell.category, cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/Script source/CoM2 1.05.11 base/spells.ini; '
          + 'Reference docs/Caster binary/F250.2.overland-store.reconstruction.md; '
          + 'Reference docs/Caster binary/Units.RecalculateUnits.pas' };
    } else if (cell.category === 'markedAbilities'
        && warlordFrenzyCastInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C06.M.b. [237] supplies group/location/id, the combat store owns EncFrenzy, and the
      // UnitCalc block supplies the later literal Blood Lust and combat-origin No Heal writes.
      // Disabled [179] is intentionally absent from this Warlord route.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/Script source/Warlord 1.5.12.9/spells.ini; '
          + 'Reference docs/Caster binary/F250.2.combat.reconstruction.md; '
          + 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS' };
    } else if (cell.category === 'markedAbilities'
        && warlordRevenantCastInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C06.M.c. [256] supplies group/location/id, the combat store owns EncRevenant, COSpell
      // supplies the permanent EncUndead, and UnitCalcPre supplies the region-b package.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/Script source/Warlord 1.5.12.9/spells.ini; '
          + 'Reference docs/Caster binary/F250.2.combat.reconstruction.md; '
          + 'Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS; '
          + 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS' };
    } else if (cell.category === 'markedAbilities'
        && warlordVampirismCastInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C06.M.d. [257] supplies group/location/id, the generic overland store owns the overland
      // EncVampirism, OLSpell moves it to the permanent layer beside permanent EncUndead, and
      // late UnitCalc supplies the region-d package and its repeated permanent EncUndead.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/Script source/Warlord 1.5.12.9/spells.ini; '
          + 'Reference docs/Caster binary/F250.2.overland-store.reconstruction.md; '
          + 'Reference docs/Caster binary/F264.1.evidence.md; '
          + 'Reference docs/Script source/Warlord 1.5.12.9/OLSpell.CAS; '
          + 'Reference docs/Script source/Warlord 1.5.12.9/UnitCalc.CAS' };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernC09cKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C09.c.M. Each build's own `spells.ini` [16] supplies the group and the casting location
      // that decides the arm, and F264.1 supplies what the group's gate reads; the consumer is
      // `Units.RecalculateUnits.pas` $005A09FB.
      program.coverage[cell.key] = { implemented: true,
        evidence: modernC09cEvidence(input.version) };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosC08KeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C08.D. The two casts are evidenced by their own SPELLDAT records and the class-1/15
      // resolver; Metal Fires by the compiled MoM battlefield block its step already carries.
      program.coverage[cell.key] = { implemented: true,
        evidence: dosBladeWindKeyInScope(input.version, cell.category, cell.key.split(':')[1])
          ? 'Reference docs/DOS reconstructed/P1.3.evidence.md; Reference docs/DOS reconstructed/F272.3-source.evidence.md'
          : 'Reference docs/DOS reconstructed/unitcalc.c' };
    } else if (!isModernVersion(input.version) && cell.category === 'markedAbilities'
        && dosG03AbilityKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // G03.D. Blur's whole engine body is the `BU_ProcessAttack` block that reads
      // `combat_enchantments[BLUR_ATTKR/BLUR_DFNDR]`; Blazing March's is CoM 1's battlefield block
      // at com1:0x903C4..0x90490, which the DOS schedule already positions. Neither has a record
      // write to cover, which is the whole of why these cells qualify without a handler.
      program.coverage[cell.key] = { implemented: true,
        evidence: dosG03Evidence(cell.key.split(':')[1]) };
    } else if (!isModernVersion(input.version) && cell.key.startsWith('input:')
        && dosG03ContextKeyInScope(input.version, cell.key.slice(6).split('.')[0])) {
      // G03.D. Chaos Surge's constructor blocks and Wall of Fire on every DOS build, whose only
      // DOS reads are outside every unit-stat routine.
      //
      // **This clause refines an evidence locator; it is not what refuses anything.** Both keys are
      // in `inputRoots`, so the generic clause at the end of this chain already covers them as
      // implemented on every build, with the holy-weapon pilot's locator. What keeps a stated Wall
      // of Fire flat on 1.60 and CoM 1 is the domain rejection in `unitCastDomain` — the
      // `dosG03ContextKeyInScope` clause in the `input:` loop, and the `reasons.push` below it.
      // Widening or deleting this clause would change only which document the ledger cites.
      program.coverage[cell.key] = { implemented: true,
        evidence: dosG03Evidence(cell.key.slice(6).split('.')[0]) };
    } else if (cell.key === 'input:cityWalls') {
      // F312. Like the two clauses above this one refines an evidence locator and refuses nothing:
      // `cityWalls` is in `inputRoots`, so the generic clause below already covers it on every
      // build. The document named is the one holding the block the input actually reaches — the DOS
      // per-attack defence-special body, or the modern `extradef` seed. The DOS routine's *other*
      // city term is the strategic-combat siege bonus and is out of scope; see the long comment on
      // `dosG03ContextKeyInScope`'s neighbour above for why that is settled rather than assumed.
      program.coverage[cell.key] = { implemented: true,
        evidence: isModernVersion(input.version)
          ? 'Reference docs/Caster binary/CoM2 binary - resolution helpers.md'
          : 'Reference docs/DOS reconstructed/combat.c' };
    } else if (!isModernVersion(input.version) && cell.key === 'input:warpReality') {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/unitcalc.c' };
    } else if (isCoM1Version(input.version) && cell.key === 'markedAbilities:realmWard') {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/unitcalc.c' };
    } else if (isModernVersion(input.version) && cell.key === 'markedAbilities:spellWard') {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/Caster binary/Units.RecalculateUnits.pas' };
    } else if (isModernVersion(input.version) &&
        ['input:nodeAura', 'input:warpReality', 'input:rangedDist'].includes(cell.key)) {
      program.coverage[cell.key] = { implemented: true,
        evidence: cell.key === 'input:rangedDist'
          ? 'Reference docs/Caster binary/CoM2 binary - resolution helpers.md'
          : 'Reference docs/Caster binary/Units.RecalculateUnits.pas' };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernG03AbilityKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // G03.M. Blur's body is the `ApplyAttack` reduction, outside every recompute; Blazing
      // March's is `Units.RecalculateUnits.pas`:2059-2076 and the garrison package the
      // `!NOWALLOFFIRE!` script block, both already positioned as steps. The two that do have a
      // record write — `EncMagic` — now make it in the step, so there is still no handler to add.
      program.coverage[cell.key] = { implemented: true,
        evidence: modernG03Evidence(input.version, cell.key.split(':')[1]) };
    } else if (isModernVersion(input.version) && cell.key.startsWith('input:')
        && modernG03ContextKeyInScope(input.version, cell.key.slice(6).split('.')[0])) {
      // G03.M. As on the DOS side this clause refines an evidence locator and refuses nothing:
      // both keys are in `inputRoots`, so the generic clause below already covers them. What
      // qualified them is the `unitCastDomain` exemption.
      program.coverage[cell.key] = { implemented: true,
        evidence: modernG03Evidence(input.version, cell.key.slice(6).split('.')[0]) };
    } else if (!isModernVersion(input.version) && cell.key.startsWith('input:')
        && DOS_AURA_CONTEXT_KEYS.includes(cell.key.slice(6).split('.')[0])
        && dosAuraContextKeyInScope(input.version, cell.key.slice(6).split('.')[0])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/DOS reconstructed/unitcalc.c' };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernAuraAbilityKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: modernAuraAbilityEvidence(cell.key.split(':')[1]) };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernG01AbilityKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // G01.M. Each is a compiled combat-global block of the modern recalculation, or a Warlord
      // script arm layered on one; the step bodies carry the addresses and the CAS anchors.
      program.coverage[cell.key] = { implemented: true, evidence: modernG01Evidence(input.version) };
    } else if (isModernVersion(input.version) && cell.key.startsWith('input:')
        && modernG01ContextKeyInScope(input.version, cell.key.slice(6).split('.')[0])) {
      program.coverage[cell.key] = { implemented: true, evidence: modernG01Evidence(input.version) };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernG08AbilityKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // G08. Each is a compiled recompute block whose address its step carries; Warlord's Inner
      // Power adds the `!NOINNERPOWER!` script arm.
      program.coverage[cell.key] = { implemented: true,
        evidence: modernG08Evidence(input.version, cell.key.split(':')[1]) };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernC08KeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C08.M. Each key's own `spells.ini` record supplies the group, and F264.1 supplies what
      // the group's gate reads. F282's Fiery Fury needs no special case: its combat cast is
      // engine-native, so the record plus F264.1 is its whole evidence too.
      program.coverage[cell.key] = { implemented: true,
        evidence: modernC08Evidence(input.version) };
    } else if (cell.category === 'markedAbilities'
        && modernC11KeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C11.M. Each key's `spells.ini` record supplies the group and casting location, F264.1
      // what the group's gate reads, and F250.2 the store its route takes.
      program.coverage[cell.key] = { implemented: true,
        evidence: modernC11Evidence(cell.key.split(':')[1]) };
    } else if (isModernVersion(input.version) && cell.category === 'innateAbilities'
        && MODERN_CAST_RIDER_KEYS.includes(cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/Script source/CAS reference/Typedec.pas' };
      // F310. Lifting C10.a.M's clause in `unitCastQualificationReasons` was **not enough on its
      // own**: a stated gaze also raises an input cell, and `qualifyCastProgram` refuses any cell
      // with no entry here whatever the input clause said. The reason clause had exempted
      // `doomGaze` since it was written, so that exemption had never once taken effect — this
      // half was closing the door behind it. All three gaze fields round-trip
      // (`stoninggaze`/`deathgaze` through `nativeKillGazeField`, `doomgaze` through its own
      // `max(0, …)`, which is right for a non-negative strength whose absence is 0), so all three
      // are covered together.
    } else if (isModernVersion(input.version) && cell.category === 'innateAbilities'
        && MODERN_CAST_GAZE_KEYS.includes(cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/Caster binary/Combat.AttackAndWallHelpers.pas' };
    } else if (cell.category === 'innateAbilities'
        && isWarlordVersion(input.version)
        && MODERN_CUSTOM_ATTRIBUTE_KEYS.includes(cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/Script source/Warlord 1.5.12.9/MASTER.CAS' };
    } else if (cell.category === 'innateAbilities'
        && MODERN_MOVEMENT_COMBAT_KEYS.includes(cell.key.split(':')[1])
        && modernMovementCombatKeyInScope(input.version, cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: modernMovementCombatEvidence(input.version, cell.key.split(':')[1]) };
    } else if (cell.category === 'innateAbilities'
        && modernRageKeyInScope(input.version, cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/Script source/Warlord 1.5.12.9/MASTER.CAS; Reference docs/Script source/Warlord 1.5.12.9/UnitCalcPre.CAS' };
    } else if (cell.category === 'innateAbilities'
        && NATIVE_INNATE_KEYS.includes(cell.key.split(':')[1])
        && (isModernVersion(input.version) || !cell.key.endsWith(':lightningResist'))) {
      program.coverage[cell.key] = { implemented: true,
        evidence: isModernVersion(input.version)
          ? 'Reference docs/Script source/CAS reference/Typedec.pas'
          : 'Reference docs/DOS reconstructed/combat.c' };
    } else if (isModernVersion(input.version) && cell.category === 'markedAbilities'
        && modernC01cKeyInScope(input.version, cell.category, cell.key.split(':')[1])) {
      // C01.M.c. The carrier, handler and region-c consumer are built, but the admission is **not**
      // qualified, for C01.M.b's reason: `ValidUnitSpellTarget` holds a pre-tail arm keyed on this
      // slot - `cmp [ebp-$C],$45` at $0053E29E, `jne $0053E2D9`, body $0053E2A4..$0053E2D9 (13
      // instructions) - which F347's packet elided and no reconstruction covers
      // (`.reviews/F347/packet.md`). [69] is group 1, so the tail and its `Immunitycheck` gate do
      // not run for it; the arm is the whole gap. A marked Magic Immunity keeps the run flat, and
      // the flat placement writes the same carrier the handler would.
      program.coverage[cell.key] = { implemented: false,
        owner: 'C01.M.c (Method B reconstruction of the [69] arm)',
        reason: 'ValidUnitSpellTarget arm for spell 69 ($0053E2A4..$0053E2D9, 13 instructions) '
          + 'is unreconstructed, so the [69] admission is not proven complete',
        evidence: modernC01cEvidence(input.version) };
    } else if (cell.key === 'markedAbilities:magicImmunity') {
      // The DOS half. C01.M.c re-cut this clause to the three DOS builds; C01.D owns the cell.
      program.coverage[cell.key] = { implemented: false, owner: 'C01.D',
        reason: 'The marked record write is preserved by flat execution; native cast request construction is not migrated',
        evidence: 'Calculator/stats_identity.js marked record writes and Reference docs/DOS reconstructed/combat.c' };
    } else if (cell.category === 'markedAbilities'
        && warlordT02KeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // T02: the creation block each city fact opens; the writes it makes are cited at their steps.
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS' };
    } else if (cell.category === 'markedAbilities'
        && warlordT03KeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // T03: the script block each city or battle fact opens; its writes are cited at their steps.
      program.coverage[cell.key] = { implemented: true,
        evidence: WARLORD_T03_EVIDENCE[cell.key.split(':')[1]] };
    } else if (cell.category === 'markedAbilities'
        && warlordT04KeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // T04: the script block each owner fact opens; its writes are cited at their steps.
      program.coverage[cell.key] = { implemented: true,
        evidence: WARLORD_T04_EVIDENCE[cell.key.split(':')[1]] };
    } else if (cell.category === 'markedAbilities'
        && warlordT05KeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // T05: the script block each owner, city or side fact opens; its writes are cited at their steps.
      program.coverage[cell.key] = { implemented: true,
        evidence: WARLORD_T05_EVIDENCE[cell.key.split(':')[1]] };
    } else if (cell.category === 'markedAbilities'
        && warlordT06KeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // T06: the script block each owner or city fact opens; its writes are cited at their steps.
      program.coverage[cell.key] = { implemented: true,
        evidence: WARLORD_T06_EVIDENCE[cell.key.split(':')[1]] };
    } else if (cell.category === 'markedAbilities'
        && warlordG07aKeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // G07.a: the script block each side-global fact opens; its write is cited at its step.
      program.coverage[cell.key] = { implemented: true,
        evidence: WARLORD_G07A_EVIDENCE[cell.key.split(':')[1]] };
    } else if (cell.category === 'markedAbilities'
        && warlordG07bKeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // G07.b: the script block each opponent-global fact opens; its writes are cited at their
      // step (`b:greatUnbinding`) or strip (`temporalTwistAbilityDerivation`).
      program.coverage[cell.key] = { implemented: true,
        evidence: WARLORD_G07B_EVIDENCE[cell.key.split(':')[1]] };
    } else if (cell.category === 'markedAbilities'
        && warlordG07cKeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // G07.c: Plague's block; its write is cited at `b:plague`.
      program.coverage[cell.key] = { implemented: true,
        evidence: WARLORD_G07C_EVIDENCE[cell.key.split(':')[1]] };
    } else if (cell.category === 'markedAbilities'
        && warlordC14aKeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // C14.a: the record supplies the group and location, F264.1 the group-1 gate and F250.2 the
      // store; each reader's write is cited at its step.
      program.coverage[cell.key] = { implemented: true,
        evidence: warlordC14aEvidence(cell.key.split(':')[1]) };
    } else if (cell.category === 'markedAbilities'
        && warlordC14bKeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // C14.b: as C14.a for the three casts; Dishearten Prophesy's write is cited at its step.
      program.coverage[cell.key] = { implemented: true,
        evidence: warlordC14bEvidence(cell.key.split(':')[1]) };
    } else if (cell.category === 'markedAbilities'
        && modernC04KeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // C04.M: the record supplies the group and location, MODDING.INI the ranged exclusion's
      // switch, F346 the helper, the admission and the hook order; the readers' writes are cited
      // at their steps.
      program.coverage[cell.key] = { implemented: true, evidence: modernC04Evidence(input.version) };
    } else if (cell.category === 'markedAbilities'
        && warlordC15KeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // C15: the record supplies the group and location, F264.1 the group-15 gate and F250.2 the
      // store; the reader's writes are cited at `b:divineProtection`.
      program.coverage[cell.key] = { implemented: true, evidence: warlordC15Evidence() };
    } else if (cell.key.startsWith('input:')
        && warlordG07cContextKeyInScope(input.version, cell.key.slice(6).split('.')[0])) {
      // G07.c: as at G03.M this refines an evidence locator and refuses nothing; both keys are in
      // `inputRoots`. What qualified them is the `unitCastDomain` exemption.
      program.coverage[cell.key] = { implemented: true,
        evidence: WARLORD_G07C_EVIDENCE[cell.key.slice(6).split('.')[0]] };
    } else if (cell.category === 'markedAbilities'
        && warlordT01KeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // T01: the script block each city fact stands for; the write it makes is cited at its step.
      program.coverage[cell.key] = { implemented: true,
        evidence: warlordT01Evidence(cell.key.split(':')[1]) };
    } else if (cell.category === 'markedAbilities'
        && modernC12KeyInScope(input.version, 'markedAbilities', cell.key.split(':')[1])) {
      // C12.M: the build's own record, and the source of each write the request makes.
      program.coverage[cell.key] = { implemented: true, evidence: modernC12Evidence(input.version,
        cell.key.split(':')[1]) };
    } else if (cell.category === 'markedAbilities'
        && ['undead', 'teleporting', 'mislead', 'hierophany', 'soulFlay'].includes(cell.key.split(':')[1])) {
      program.coverage[cell.key] = { implemented: true,
        evidence: 'Reference docs/F279.4.migration-plan.md' };
    } else if (['initialization', 'records', 'externalScope', 'publication',
      'markedAbilities:holyWeapon', 'markedAbilities:holyArms', 'markedAbilities:marionettePrimary',
      'markedAbilities:resistElements', 'markedAbilities:elementalArmor',
      'markedAbilities:trueSight', 'markedAbilities:eyeOfHeaven',
      'markedAbilities:bless', 'markedAbilities:holyArmor', 'markedAbilities:invulnerability',
      ...(isModernVersion(input.version) ? MODERN_C07_CAST_INPUT_KEYS.flatMap(key =>
        [`markedAbilities:${key}`, `innateAbilities:${key}`]) : []),
      ...(isWarlordVersion(input.version) ? ['markedAbilities:sanctify', 'innateAbilities:clergy',
        'innateAbilities:mechanical', 'innateAbilities:sapiens',
        'markedAbilities:spiritLink', 'markedAbilities:rust'] : [])].includes(cell.key)
      || /^(?:markedAbilities|innateAbilities):(?:combatSummoned|survivalInstinct|charmOfLife)$/.test(cell.key)
      || (cell.key.startsWith('input:') && inputRoots.has(cell.key.slice(6).split('.')[0]))) {
      program.coverage[cell.key] = { implemented: true, evidence: /^(?:markedAbilities|innateAbilities):combatSummoned$/.test(cell.key)
          ? (isModernVersion(input.version)
            ? 'Reference docs/Caster binary/Spells.CombatSummonUnit.pas'
            : 'Reference docs/DOS reconstructed/R6.2f.evidence.md')
          : cell.key === 'markedAbilities:holyArms'
          ? 'Reference docs/DOS reconstructed/F236.1.holy-weapon-sources.md'
          : /^(?:markedAbilities:(?:resistElements|elementalArmor))$/.test(cell.key)
          || (['records', 'publication'].includes(cell.key) && (input.markedAbilities?.resistElements || input.markedAbilities?.elementalArmor
            || input.markedAbilities?.bless || input.markedAbilities?.holyArmor || input.markedAbilities?.invulnerability))
          ? elementalEvidence : evidence,
        ...(cell.key === 'externalScope' && isWarlordVersion(input.version)
          && input.markedAbilities?.sanctify ? {
            evidence: evidence + '#cleanup-and-world-validity-boundary',
            scope: 'Unit-stat/admission projection conditional on normal surviving preparation: no scanned unit reaches death/report/error calls, unchanged survival environment, and valid bounded nonaliasing runtime storage. No terrain/stack default or whole-world equivalence.',
          } : {}) };
    }
  }
}
