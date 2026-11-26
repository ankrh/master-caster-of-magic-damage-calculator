// One click resolved by the native module, decoded: the input region the click reads (the
// context's NativeContext and the prepared units' NativeUnits), the cell result's admission, the
// card result with its sides and phase rows, and the click's attack calls and their value chains.
// The module resolves the click of a version whose support table says so (`click`,
// `dos_translate.js`): MoM 1.31's, CP 1.60's and CoM 1's.
'use strict';

// Whether the engine module resolves `version`'s click; one it does not resolve is unsupported
// (ENGINE_CLICK_NOT_PORTED, `engines.js`).
function dosClickSupported(version) {
  const table = dosSupportTable(version);
  return !!(table && table.click);
}

// --- The click's input ---

// The input region's bytes: the NativeContext of `context` (its `click`,
// dosCreatePreparationContext), then the NativeUnits of `aUnits` and
// `bUnits` (dosNativeUnitBytes) in order. A row the port does not prepare is null
// there, and has no struct and a null offset.
function dosNativeInputImage(context, aUnits, bUnits) {
  if (!context.supported || !dosClickSupported(context.globals.version)) {
    throw new Error('Native matrix input requires a supported context of a version whose click '
      + 'the module resolves');
  }
  const units = [...aUnits, ...bUnits].filter(unit => unit !== null);
  const bytes = new Uint8Array(DOS_NATIVE_INPUT_UNITS_START + units.length * DOS_NATIVE_UNIT.size);
  nativePack(DOS_NATIVE_CONTEXT, context.click, new DataView(bytes.buffer), 0);
  let next = DOS_NATIVE_INPUT_UNITS_START;
  const place = rows => rows.map(unit => {
    if (unit === null) return null;
    if (!nativeIsBytes(unit) || unit.length !== DOS_NATIVE_UNIT.size) {
      throw new Error('Native matrix input: a unit is not one packed NativeUnit.');
    }
    bytes.set(unit, next);
    next += DOS_NATIVE_UNIT.size;
    return next - DOS_NATIVE_UNIT.size;
  });
  return { bytes: bytes.buffer, offsets: { a: place(aUnits), b: place(bUnits) } };
}

// Copies the input region's bytes `image` (dosNativeInputImage) into the region the module
// reserves, has the module admit its units once their battle-wide records agree
// (native_input_battle), and returns the context's pointer and each row's unit pointer, null where
// the row has no struct. An image whose offsets do not place its units one after another from
// DOS_NATIVE_INPUT_UNITS_START, a's then b's, filling its bytes, halts.
function dosNativeInputLoad(wasm, image) {
  const { bytes, offsets } = image;
  if (!nativeIsBytes(bytes, 'ArrayBuffer') || !offsets || !Array.isArray(offsets.a)
      || !Array.isArray(offsets.b)) {
    throw new Error('Native matrix input: the image is not bytes and offsets.');
  }
  const placed = [...offsets.a, ...offsets.b].filter(offset => offset !== null);
  if (bytes.byteLength !== DOS_NATIVE_INPUT_UNITS_START + placed.length * DOS_NATIVE_UNIT.size
      || placed.some((offset, k) =>
        offset !== DOS_NATIVE_INPUT_UNITS_START + k * DOS_NATIVE_UNIT.size)) {
    throw new Error('Native matrix input: the image\'s offsets do not place its units.');
  }
  const size = bytes.byteLength;
  const base = wasm.native_input_reserve(size);
  if (!base) throw new Error(`Native matrix input: the module cannot reserve ${size} bytes`);
  if (base % Math.max(DOS_NATIVE_CONTEXT.align, DOS_NATIVE_UNIT.align)) {
    throw new Error('Native matrix input: the input region is misaligned');
  }
  new Uint8Array(wasm.memory.buffer, base, size).set(new Uint8Array(bytes));
  if (nativeCall(wasm, 'native_input_battle',
    [base + DOS_NATIVE_INPUT_UNITS_START, placed.length])) {
    throw new Error('Native matrix input: the module cannot admit the units.');
  }
  const pointer = offset => offset === null ? null : base + offset;
  return { contextPointer: base, unitPointers: { a: offsets.a.map(pointer),
    b: offsets.b.map(pointer) } };
}

// The matrix of the input region `image` (dosNativeInputImage), loaded (dosNativeInputLoad): the
// context's pointer, each row's unit pointer, null where the row has no struct, and the cells of a
// list of attacker and defender row indices (dosNativeMatrixCells).
function dosNativeMatrixLoad(wasm, image) {
  const transport = dosNativeInputLoad(wasm, image);
  return { ...transport, cells: (pairs, context, options) =>
    dosNativeMatrixCells(wasm, transport, pairs, context, options) };
}

// Each MatrixCell member's offset in its cell, by path; every member is 4- or 8-aligned. The
// cell result's admission member, which a refused cell's statement reads.
const DOS_MATRIX_CELL_AT = Object.freeze(Object.fromEntries(['attacker', 'defender', 'pair',
  'solve', 'sampled', 'solve_ms', 'sample_ms', 'result.cap', 'result.mean', 'result.admission',
  'result.admission.click.ranged']
  .map(path => [path, nativeMemberAt(DOS_NATIVE_MATRIX_CELL, path).offset])));
const DOS_MATRIX_CELL_ADMISSION = nativeMemberAt(DOS_NATIVE_MATRIX_CELL, 'result.admission').member;

// The cells of the loaded input `transport` (dosNativeInputLoad) at `pairs`, each an attacker
// row's and a defender row's index, run in the module's batch area (native_plan_matrix_cells,
// native/plan_matrix.c), MATRIX_BATCH_CAP cells to a call: each cell's pair admitted
// (native_plan_pair); an admitted click of the kind of attack the matrix states, `isRanged`,
// solved exactly within `exactTimeoutMs` of the solve's start (none where undefined); and where
// the solve stops at the deadline or at memory, the same plan sampled ENGINE_MATRIX_SAMPLES times
// (native_plan_sample). A halt ends the call in the cell it halted in, which is that cell's error,
// and the batch resumes after it. The cells are read once the batch has run
// (dosMatrixCellOutcome).
function dosNativeMatrixCells(wasm, transport, pairs, context, { isRanged, exactTimeoutMs }) {
  const { MATRIX_BATCH_CAP } = DOS_NATIVE_MATRIX_INDEX;
  const at = DOS_MATRIX_CELL_AT;
  const words = DOS_NATIVE_MATRIX_CELL.size / 4;
  const args = [transport.contextPointer, isRanged ? 1 : 0,
    exactTimeoutMs === undefined ? -1 : exactTimeoutMs, ENGINE_MATRIX_SAMPLES];
  const base = wasm.native_plan_matrix_batch();
  const outcomes = new Array(pairs.length);
  for (let first = 0; first < pairs.length; first += MATRIX_BATCH_CAP) {
    const count = Math.min(MATRIX_BATCH_CAP, pairs.length - first);
    const input = new Int32Array(wasm.memory.buffer, base, count * words);
    for (let k = 0; k < count; k++) {
      const [attackerIndex, defenderIndex] = pairs[first + k];
      input[k * words + at.attacker / 4] = transport.unitPointers.a[attackerIndex];
      input[k * words + at.defender / 4] = transport.unitPointers.b[defenderIndex];
    }
    const errors = new Array(count).fill(null);
    for (let from = 0; from < count;) {
      try {
        nativeCall(wasm, 'native_plan_matrix_cells', [from, count, ...args]);
        from = count;
      } catch (error) {
        const halted = wasm.native_plan_matrix_at();
        if (halted < from || halted >= count) throw error;
        errors[halted] = error;
        from = halted + 1;
      }
    }
    // The module's memory can grow while the batch runs, so the cells are read through views
    // made after it.
    const views = { int32: new Int32Array(wasm.memory.buffer, base, count * words),
      float64: new Float64Array(wasm.memory.buffer, base, count * words / 2),
      data: new DataView(wasm.memory.buffer) };
    for (let k = 0; k < count; k++) {
      outcomes[first + k] = dosMatrixCellOutcome(wasm, views, base, k * words, errors[k],
        context, isRanged);
    }
  }
  return outcomes;
}

// The outcome of the batch cell at word `cell` of the views `views` of the batch area at `base`
// (MatrixCell), which halted with `halt` where not null. A refused pair is its statement
// (dosClickOutcome), `{ refusal }` or `{ invalid }`. An admitted click is
// `{ means, caps, sampled, solveStatus, solveMs, sampleMs }`: each side's mean net HP loss and its
// remaining HP at the click, whether it was sampled, the exact solve's status by name, and the
// milliseconds of the solve and of the sample (0 where not sampled). Any other status, and a halt,
// is the cell's `{ error }`.
function dosMatrixCellOutcome(wasm, { int32, float64, data }, base, cell, halt, context,
  isRanged) {
  const { pair: PAIR, solve: SOLVE } = NATIVE_STATUS;
  const at = DOS_MATRIX_CELL_AT;
  const word = path => int32[cell + at[path] / 4];
  try {
    if (halt) throw halt;
    const status = word('pair');
    if (status !== PAIR.ADMITTED && status !== PAIR.REFUSED) {
      throw new Error('Native plan rejected valid prepared rows: status '+status);
    }
    if (status === PAIR.REFUSED) {
      const admission = nativeReadMember(data, base + 4 * cell + at['result.admission'],
        DOS_MATRIX_CELL_ADMISSION);
      const { refusal, invalid } = dosClickOutcome(
        dosNativeAdmissionResult(admission, dosNativeSiteBuild(wasm)), context);
      if (invalid.length) return { invalid };
      if (!refusal) throw new Error('Native refusal lacks an explanation');
      return { refusal };
    }
    if (!!word('result.admission.click.ranged') !== isRanged) {
      throw new Error('Native plan admitted a '+(isRanged ? 'melee' : 'ranged')+' click');
    }
    const cap = cell + at['result.cap'] / 4;
    const caps = [int32[cap], int32[cap + 1]];
    const mean = cell / 2 + at['result.mean'] / 8;
    const means = () => [float64[mean], float64[mean + 1]];
    const solve = word('solve');
    const timings = () => ({ solveStatus: Object.keys(SOLVE).find(key => SOLVE[key] === solve),
      solveMs: float64[cell / 2 + at.solve_ms / 8], sampleMs: float64[cell / 2 + at.sample_ms / 8] });
    if (solve === SOLVE.OK) return { means: means(), caps, sampled: false, ...timings() };
    if (solve !== SOLVE.CAPACITY && solve !== SOLVE.DEADLINE) {
      throw new Error('Unexpected native solve status '+solve);
    }
    if (word('sampled') !== 1) throw new Error('Native matrix: a stopped cell was not sampled.');
    return { means: means(), caps, sampled: true, ...timings() };
  } catch (error) {
    return { error: error.message };
  }
}

// Packs the context and each supported prepared unit of `aRows` and `bRows` into the input
// region the module reserves (dosNativeInputImage, dosNativeInputLoad).
function dosNativeTransport(aRows, bRows, context, wasm) {
  const unit = row => row.supported ? dosNativeUnitBytes(row) : null;
  return dosNativeInputLoad(wasm, dosNativeInputImage(context, aRows.map(unit), bRows.map(unit)));
}

// --- The cell result ---

// Reads `native_plan_pair`'s admission and caps, and the means of `native_plan_solve` or
// `native_plan_sample` with the latter's seed, each member as it is read. Views are made per
// read, since the module's memory can grow between reads.
function dosNativeCellResultReader(wasm) {
  const pointer = wasm.native_cell_result_ptr();
  const reader = path => {
    const { offset, member } = nativeMemberAt(DOS_NATIVE_CELL_RESULT, path);
    return () => nativeReadMember(new DataView(wasm.memory.buffer), pointer + offset, member);
  };
  const admission = reader('admission');
  const leaves = value => typeof value === 'number' ? [value]
    : (Array.isArray(value) ? value : Object.values(value)).flatMap(leaves);
  return {
    // The admission's words in its layout's order.
    admissionWords: () => leaves(admission()),
    admission: () => dosNativeAdmissionResult(admission(), dosNativeSiteBuild(wasm)),
    ranged: reader('admission.click.ranged'),
    caps: reader('cap'),
    sampleSeed: reader('sample_seed'),
    means: reader('mean'),
  };
}

// The native plan leaves its admission (ClickAdmission) in the cell result, decoded by the
// site table (DOS_CLICK_SITES, `dos_sites.js`) for the site build `build` of the module that made
// it (dosNativeSiteBuild, `dos_module.js`): the build; `refusal`, the code of the site whose
// refusal it reports, or null for an attack that reaches BU_AttackTarget's calls; the units'
// squares where a candidate pair exists; and the click on them, with its site in that build. A
// converted click reports the exchange site that converted it. A site that reports another status
// than the click's halts.
function dosNativeAdmissionResult(admission, build) {
  const { click: { status, site: code, ranged, ranged_check: rangedCheck,
    clicked_cell: clickedCell, image_effect: imageEffects, distance, target,
    intact_wall: intactWall, query_flags: queryFlags }, square,
  candidate_count: candidateCount } = admission;
  const entry = DOS_CLICK_SITES[code];
  const clickStatus = DOS_NATIVE_CLICK_STATUS[status];
  if (!entry || entry.status === null
    || entry.status !== (clickStatus === 'CONVERTED' ? 'ATTACK' : clickStatus)) {
    throw new Error(`Native admission: site code ${code} with click status ${status}.`);
  }
  const refusal = queryFlags & DOS_NATIVE_QUERY.RANGED_GATE ? DOS_CLICK_SITE.RANGED_GATE
    : clickStatus === 'ATTACK' ? null : code;
  return { build, refusal,
    squares: candidateCount ? { a: [square[0].cgx, square[0].cgy],
      b: [square[1].cgx, square[1].cgy] } : null,
    click: { code, site: dosClickSiteLabel(entry, build), ranged: !!ranged, rangedCheck, clickedCell,
      imageEffects, distance, target: [target.cgx, target.cgy],
      intactWall: !!intactWall, wallOfFire: !!(queryFlags & DOS_NATIVE_QUERY.WALL_OF_FIRE),
      candidateCount } };
}

// --- The card result ---

// The card result the last `native_card_resolve` of `wasm` left: each member as an array, or a
// number where it has no count, and each distribution as the array `addDistProbability` builds,
// or null where it has no bins; and its click's AttackTarget, `target`.
function dosNativeCardRead(wasm) {
  const view = new DataView(wasm.memory.buffer);
  const result = nativeReadStruct(view, wasm.native_card_result_ptr(), DOS_NATIVE_CARD_RESULT);
  result.target = nativeReadStruct(view, wasm.native_card_target_ptr(),
    DOS_NATIVE_ATTACK_TARGET);
  result.dists = result.dist_count.map((count, i) => {
    if (!count) return null;
    const bins = new Float64Array(wasm.memory.buffer, result.dist_bins[i], count);
    const dist = [0];
    for (let k = 0; k < count; k++) addDistProbability(dist, result.dist_low[i] + k, bins[k]);
    return dist;
  });
  return result;
}

// The click flags of a card result (DOS_NATIVE_CARD_CLICK_FLAGS) and each attack slot's flags
// (DOS_NATIVE_CARD_SLOT_FLAGS) with its call's ranged type, by slot name
// (DOS_NATIVE_ATTACK_SLOTS).
function dosNativeCardFlags(card) {
  const bits = (word, names) => Object.fromEntries(names.map((name, bit) =>
    [name, !!(word & (1 << bit))]));
  const slots = {};
  DOS_NATIVE_ATTACK_SLOTS.forEach(([side, call], slot) => {
    slots[side + call[0].toUpperCase() + call.slice(1)] = {
      ...bits(card.slot_flags[slot], DOS_NATIVE_CARD_SLOT_FLAGS),
      type: card.target.call[slot].attack_ranged_type };
  });
  return { click: bits(card.click_flags, DOS_NATIVE_CARD_CLICK_FLAGS), slots };
}

// The rider rows of card result record `j`'s strikes by side `source` (0 for A), in the page's
// order (DOS_NATIVE_CARD_RIDERS): each placed rider's histogram, under the target's side (`a` or
// `b`) for damage and under the striking side for Life Steal's healing.
function dosNativeCardRiderRows(card, j, source) {
  const { CARD_DIST_RIDER, CARD_RIDER_TARGETS } = DOS_NATIVE_CARD_INDEX;
  const present = card.rider_present[2 * j + source];
  const [own, other] = source === 0 ? ['a', 'b'] : ['b', 'a'];
  const rows = [];
  DOS_NATIVE_CARD_RIDERS.forEach(({ key }, r) => {
    if (!(present & (1 << r))) return;
    const dist = card.dists[CARD_DIST_RIDER
      + (2 * j + source) * DOS_NATIVE_CARD_RIDERS.length + r];
    if (!dist) throw new Error(`Native card: placed rider ${key} has no distribution.`);
    rows.push(r < CARD_RIDER_TARGETS ? { key, side: other, quantity: 'targetHp', dist }
      : { key, side: own, quantity: 'sourceHp', dist });
  });
  return rows;
}

// The riders card result record `j`'s strikes place, by either side (`rider_present`), as entries
// of DOS_NATIVE_CARD_RIDERS in its order.
function dosNativeCardRecordRiders(card, j) {
  const present = card.rider_present[2 * j] | card.rider_present[2 * j + 1];
  return DOS_NATIVE_CARD_RIDERS.filter((rider, r) => present & (1 << r));
}

// The label and attack labels of a card result phase row of kind `kind`, from the click's flags
// (dosNativeCardFlags) and the riders its record places (dosNativeCardRecordRiders), by the card's
// label builders (Calculator/card_labels.js). The attack labels name the attack each side takes,
// by that side. The title names each placed rider, so it names every rider panel beneath it; a
// gaze kill outside a gaze that makes it halts.
function dosNativeCardRowLabels(kind, { click, slots }, riders, fearLabel) {
  const kills = {
    stoningGaze: [RAT_STONING_GAZE, RAT_MULTIPLE_GAZE],
    deathGaze: [RAT_MULTIPLE_GAZE, RAT_DEATH_GAZE],
  };
  const placedKills = riders.filter(({ key }) => key in kills);
  const gazeName = slot => {
    for (const { key, panel } of placedKills) {
      if (!kills[key].includes(slot.type)) {
        throw new Error(`Native card: a ${kind} row places ${panel} from a gaze of ranged type `
          + `${slot.type}.`);
      }
    }
    return gazeBaseLabel(slot.type);
  };
  if (placedKills.length && kind !== 'gaze_a' && kind !== 'gaze_b') {
    throw new Error(`Native card: a ${kind} row places ${placedKills[0].panel}.`);
  }
  const counterHasted = click.haste_b && click.counterattacks;
  const { aShared, bShared } = slots;
  switch (kind) {
    // The ranged exchange is Hasted where BU_AttackTarget makes the second call (131:0x9944B), on
    // its Haste repeat gate.
    case 'ranged': {
      const attack = rangedAttackName(click.haste_ranged_repeat);
      return { label: phaseTitle(attack, riders), attackLabels: { b: attack } };
    }
    // native/plan.c makes the thrown row only for a call that strikes (plan_build).
    case 'thrown': {
      const attack = thrownAttackName(aShared.type, click.haste_a);
      return { label: phaseTitle(attack, riders), attackLabels: { b: attack } };
    }
    case 'gaze_a': {
      const attack = gazeName(aShared);
      return { label: phaseTitle('Attacker ' + attack, riders), attackLabels: { b: attack } };
    }
    case 'gaze_b': {
      const attack = gazeName(bShared);
      return { label: phaseTitle('Defender ' + attack, riders), attackLabels: { a: attack } };
    }
    case 'wall_of_fire':
      return { label: 'Wall of Fire', attackLabels: { a: 'Wall of Fire' } };
    case 'fear_first_strike':
    case 'fear_exchange':
      return { label: fearLabel(kind) };
    case 'first_strike':
      return { label: phaseTitle(FIRST_STRIKE_ATTACK_NAME, riders),
        attackLabels: { b: FIRST_STRIKE_ATTACK_NAME } };
    case 'exchange': {
      const counter = counterAttackName(counterHasted);
      if (click.first_strike && click.haste_a) {
        const attack = secondStrikeAttackName(true);
        return { label: phaseTitle(attack, riders, counter),
          attackLabels: { b: attack, a: counter } };
      }
      if (click.first_strike) {
        return { label: phaseTitle(counter, riders), attackLabels: { a: counter } };
      }
      const attack = meleeAttackName(click.haste_a);
      return { label: phaseTitle(attack, riders, counter),
        attackLabels: { b: attack, a: counter } };
    }
  }
  throw new Error(`Native card: phase kind ${kind} has no label.`);
}

// --- The card click's calls and chains ---

// `SpFx` is 1: `BU_AttackTarget`'s one caller pushes `mov ax, 1; push ax` as its last argument
// (131:0x9AF2E..0x9AF31, ahead of the call at 0x9AF40), so the Cause Fear and the Life Steal
// healing the routines gate on it run.
const DOS_CLICK_SPFX = 1;

const DOS_REALM_NAMES = Object.freeze({ [sbr_NONE]: null, [sbr_Nature]: 'nature',
  [sbr_Sorcery]: 'sorcery', [sbr_Chaos]: 'chaos', [sbr_Life]: 'life', [sbr_Death]: 'death',
  [sbr_Arcane]: 'arcane' });

// The exit `code` of `table` names, or null for none; a code the table lacks halts.
function dosNativeExit(table, code, what) {
  const entry = table[code];
  if (!entry) throw new Error(`Native card click: ${what} exit code ${code} is not declared.`);
  return entry[1];
}

// A chain record as the card shows it: the quantity it explains, the realm a resistance roll
// asks, and the chain.
function dosNativeChainRecord(quantity, realm, chain) {
  return { quantity, realm, chain };
}

// A Fireball call (SpellCall) on battle unit `target`, as the card publishes
// Apply_Battle_Unit_Damage_From_Spell's, with the defense chain
// `chain` of the call's Battle_Unit_Defense_Special, which an early return makes none of, the
// spell named by `version`'s SPELLDAT record. Null for a call not made.
function dosNativeSpellCall(spell, target, chain, version) {
  if (!spell.called) {
    if (chain) throw new Error('Native card click: a spell call not made has a defense chain.');
    return null;
  }
  const call = { spell: DOS_SPELL_DATA[version][SPELL_FIREBALL].name, target,
    damage_kind: spell.damage_kind,
    exit: dosNativeExit(DOS_NATIVE_SPELL_EXITS, spell.exit, 'spell') };
  if (call.exit) {
    if (chain) throw new Error(`Native card click: the Fireball call returned early (${call.exit}) `
      + 'and has a defense chain.');
    return call;
  }
  if (!chain || chain.result !== spell.defense) {
    throw new Error(`Native card click: the Fireball defense chain ends on `
      + `${chain && chain.result}, and the call used ${spell.defense}.`);
  }
  return { ...call, attack_strength: spell.attack_strength, attack_flags: spell.attack_flags,
    area: !!(spell.attack_flags & ATT_AREA), automatic: !!spell.automatic,
    defense: spell.defense, to_block: spell.to_block, invulnerability: !!spell.invulnerability,
    defenseChain: dosNativeChainRecord('defense', null, chain) };
}

// A resistance roll (ResistanceRoll) with its chain, `chain`, as the card publishes it.
function dosNativeRoll(roll, chain) {
  const realm = DOS_REALM_NAMES[roll.magic_realm];
  if (realm === undefined) throw new Error(`Native card click: realm ${roll.magic_realm}.`);
  // Combat_Resistance_Check rolls against the effective resistance plus the save modifier
  // (131:0x98FE8), where the chain ends.
  if (!chain || chain.result !== roll.resistance + roll.save_modifier) {
    throw new Error(`Native card click: a resistance chain ends on ${chain && chain.result}, and `
      + `the roll used ${roll.resistance + roll.save_modifier}.`);
  }
  return { save_modifier: roll.save_modifier, magic_realm: roll.magic_realm,
    resistance: roll.resistance, realm,
    chain: dosNativeChainRecord('resistance', realm, chain) };
}

// One BU_ProcessAttack call (AttackCall) on battle unit `target`, as the card publishes it, with
// its chains `chains` (dosNativeClickChains): the defense chain on the call, each reached roll's
// resistance chain, the one its query's tag names the roll by, on the roll, and the Immolation
// call's own. An early return states what the routine made before it. Returns the call and, as
// `riderChains`, each reached roll's chain with the riders its query's tag names.
function dosNativeAttackCall(c, target, chains, version) {
  const EXIT = DOS_NATIVE_ATTACK_EXIT;
  const call = { attack_mode: c.attack_mode, counterattack_flag: c.counterattack_flag,
    exit: dosNativeExit(DOS_NATIVE_ATTACK_EXITS, c.exit, 'attack') };
  const queries = new Map();
  for (const query of chains ? chains.resistance : []) {
    const declared = DOS_NATIVE_ATTACK_ROLLS[query.roll];
    if (!declared) throw new Error(`Native card click: a query is tagged with roll ${query.roll}.`);
    if (queries.has(query.roll)) {
      throw new Error(`Native card click: the call queried twice for its ${declared[0]} roll.`);
    }
    queries.set(query.roll, query);
  }
  if (c.exit === EXIT.FIGURES || c.exit === EXIT.FLYING_DEFENDER) {
    if (queries.size || (chains && (chains.defense || chains.immolation))) {
      throw new Error(`Native card click: a call that returned early (${call.exit}) has chains.`);
    }
    return { call, riderChains: [] };
  }
  const lists = { gazeKills: [], riders: [], poison: null };
  const riderChains = [];
  DOS_NATIVE_ATTACK_ROLLS.forEach(([key, list], code) => {
    const roll = c[dosNativeSnakeCase(key)];
    if (!roll.reached) return;
    const query = queries.get(code);
    if (!query) throw new Error(`Native card click: the call reached its ${key} roll unqueried.`);
    queries.delete(code);
    const { chain, ...rest } = dosNativeRoll(roll, query.chain);
    riderChains.push({ riders: query.riders, chain });
    if (list === 'poison') {
      lists.poison = { rolls: c.poison_strength, ...rest, damage_kind: roll.damage_kind, chain };
      return;
    }
    // Life Steal heals its attacker where SpFx is set (131:0x9A188..0x9A196; DOS_CLICK_SPFX).
    lists[list].push({ key, ...rest, damage_kind: roll.damage_kind,
      ...(key === 'lifeSteal' ? { heals: DOS_CLICK_SPFX !== 0 } : {}), chain });
  });
  if (queries.size) {
    throw new Error(`Native card click: the call queried for ${[...queries.keys()]
      .map(code => DOS_NATIVE_ATTACK_ROLLS[code][0]).join(', ')} and reached no such roll.`);
  }
  const immolation = dosNativeSpellCall(c.immolation, target, chains && chains.immolation,
    version);
  if (c.exit === EXIT.STRENGTH) {
    if (lists.riders.length || lists.poison || (chains && chains.defense)) {
      throw new Error('Native card click: a call that returned on its strength reached a roll '
        + 'past it.');
    }
    return { call: { ...call, attack_ranged_type: c.attack_ranged_type, immolation,
      gazeKills: lists.gazeKills }, riderChains };
  }
  if (c.exit !== EXIT.NONE) throw new Error(`Native card click: exit ${c.exit} has no shape.`);
  if (!chains || !chains.defense || chains.defense.result !== c.defense_special) {
    throw new Error(`Native card click: the defense chain ends on `
      + `${chains && chains.defense && chains.defense.result}, and the call used `
      + `${c.defense_special}.`);
  }
  return { call: { ...call, to_hit: c.to_hit, attack_strength: c.attack_strength,
    attack_flags: c.attack_flags, channel_attack_flags: c.channel_attack_flags,
    attack_ranged_type: c.attack_ranged_type, attack_magic_realm: c.attack_magic_realm,
    attack_immunities: c.attack_immunities, defender_to_block: c.defender_to_block,
    defense_special: c.defense_special, invulnerability: !!c.invulnerability, immolation,
    gazeKills: lists.gazeKills, riders: lists.riders,
    automatic_damage: c.automatic_damage < 0 ? null : c.automatic_damage,
    conventional_kind: c.conventional_kind, blur: !!c.blur, poison: lists.poison,
    defenseChain: dosNativeChainRecord('defense', null, chains.defense) }, riderChains };
}

// The attack calls BU_AttackTarget made in the click of `run` (dosNativeCardRun), from its
// AttackTarget and the trace's chains: each call made by side and call name
// (DOS_NATIVE_ATTACK_SLOTS), decoded by dosNativeAttackCall, and, as `riderChains`, each call's
// `riderChains` by side and call name.
function dosNativeCardCalls(run) {
  const { card: { target }, chains } = run;
  const calls = { a: {}, b: {} };
  const riderChains = { a: {}, b: {} };
  DOS_NATIVE_ATTACK_SLOTS.forEach(([side, call], slot) => {
    const traced = chains.calls[side][call];
    if (!target.made[slot]) {
      if (traced) throw new Error(`Native card click: slot ${side} ${call} is traced, not made.`);
      return;
    }
    ({ call: calls[side][call], riderChains: riderChains[side][call] } =
      dosNativeAttackCall(target.call[slot], side === 'a' ? 1 : 0, traced, run.version));
  });
  return { calls, riderChains };
}

// The click of `run` (dosNativeCardRun) decoded in full, which the card does not publish and the
// unit checks read: each side's half, with the calls it makes by call name (dosNativeCardCalls),
// the Cause Fear check it is the source of, BU_AttackTarget's tests on it, its record at the click
// and its healing source, and on A the Wall of Fire call. A check BU_AttackTarget does not make is
// null: MoM 1.31's makes A's alone (`BU_CauseFear`'s calls, 131:0x996CA, 0x997FB, 0x998D6).
function dosNativeCardClick(run) {
  const { card: { target }, chains } = run;
  const { calls } = dosNativeCardCalls(run);
  const fear = { a: null, b: null };
  // The chains are in the checks' call order, A's before B's.
  const fearChains = [...chains.fear];
  ['a', 'b'].forEach((name, k) => {
    const check = target.fear[k];
    if (!check.made) return;
    if (!fearChains.length) throw new Error('Native card click: a Cause Fear check without a call.');
    const chain = fearChains.shift();
    fear[name] = { fears: !!check.fears,
      roll: check.roll.reached ? dosNativeRoll(check.roll, chain) : null };
  });
  if (fearChains.length) throw new Error('Native card click: a Cause Fear chain without a check.');
  const wallOfFire = dosNativeSpellCall(target.wall_of_fire, 0, chains.wallOfFire, run.version);
  const view = (name, k) => {
    const s = target.side[k];
    const record = {};
    DOS_NATIVE_RECORD_WORDS.forEach(([field, index], word) => {
      if (index === undefined) record[field] = s.record[word];
      else (record[field] = record[field] || [])[index] = s.record[word];
    });
    const heals = Object.values(calls[name]).some(call => call.riders
      && call.riders.some(rider => rider.key === 'lifeSteal' && rider.heals));
    return {
      calls: calls[name], fear: fear[name],
      firstStrike: !!s.first_strike, negateFirstStrike: !!s.negate_first_strike,
      haste: !!s.haste, hasteRangedRepeat: !!s.haste_ranged_repeat, blackSleep: !!s.black_sleep,
      wallOfFire: name === 'a' ? wallOfFire : null,
      record, healingSource: heals ? { Max_Figures: s.max_figures } : null,
    };
  };
  return { a: view('a', 0), b: view('b', 1) };
}

// The hover chains of the riders side `source`'s strikes place in a card row of kind `kind`, by
// rider key: each resistance chain of the row's call on every rider its query's tag names
// (`riderChains`, dosNativeCardCalls); on the base-roll slot, after them, the call's defense
// chain, which an automatic-damage call, or a gaze that makes no conventional roll, does not
// consult; and on Immolation the defense chain of the first of the striking side's calls to make a
// defense-rolled Immolation call. `calls` are the click's calls (dosNativeCardCalls).
function dosNativeRowChains(kind, source, calls, riderChains) {
  const own = calls[source];
  const delivers = call => !!call && call.exit === null;
  const firstImmolation = [own.shared, own.melee, own.ranged]
    .find(call => delivers(call) && call.immolation && !call.immolation.exit);
  const immolation = firstImmolation && !firstImmolation.immolation.automatic
    ? firstImmolation.immolation.defenseChain : null;
  const name = kind === 'ranged' ? 'ranged'
    : kind === 'thrown' || kind === 'gaze_a' || kind === 'gaze_b' ? 'shared' : 'melee';
  const call = own[name];
  const chains = {};
  const add = (key, chain) => (chains[key] = chains[key] || []).push(chain);
  for (const { riders, chain } of riderChains[source][name] || []) {
    DOS_NATIVE_CARD_RIDERS.forEach(({ key }, r) => {
      if (riders & (1 << r)) add(key, chain);
    });
  }
  // A gaze also needs a strength to make a conventional roll. Its damage is automatic, as any
  // call's is, by the attacker's Doom, Multiple Gaze (131:0x99B55..0x99B61) or the target's Black
  // Sleep (131:0x99EBD).
  const consults = delivers(call) && call.automatic_damage === null
    && (!(kind === 'gaze_a' || kind === 'gaze_b') || call.attack_strength > 0);
  if (consults) add('melee', call.defenseChain);
  if (immolation) chains.immolation = [immolation];
  return chains;
}

// The rider rows `rows` of side `source`'s strikes in a card row of kind `kind`, each with its
// hover chains where it has any (dosNativeRowChains), and the side they are about, the strikes'
// target.
function dosNativeRidersWithChains(rows, kind, source, calls, riderChains) {
  if (!rows.length) return rows;
  const chains = dosNativeRowChains(kind, source, calls, riderChains);
  const subject = source === 'a' ? 'b' : 'a';
  return rows.map(row => chains[row.key] && chains[row.key].length
    ? { ...row, chains: chains[row.key], chainSubject: subject } : row);
}

// The post-combat category distributions each side of the card result publishes (`categories`),
// by key, with the card metric each is read from (DOS_NATIVE_CARD_METRICS).
const COMBAT_CATEGORY_METRICS = Object.freeze({ regularDamage: 'regular', undeadDamage: 'undead',
  irreversibleDamage: 'irreversible', extraHits: 'extra_hits', healedDamage: 'healed' });
const COMBAT_CATEGORY_KEYS = Object.freeze(Object.keys(COMBAT_CATEGORY_METRICS));

// The label of a Cause Fear record of kind `kind` (DOS_CARD_FEAR_PHASES), naming the sources of the
// checks whose draws fill it, from the click's checks (`target.fear`, by source: A's, then B's) and
// flags. The check whose failures come off A's strikes is B's where BU_AttackTarget makes one
// (CP 1.60's and CoM 1's, 160:0x996CA, 0x998D6), else A's (MoM 1.31's, whose one check is A's,
// 131:0x996CA, 0x998D6); the counterattack's is A's (0x997FB). The First Strike record holds the first's draws; the exchange's, the first's where A
// strikes without First Strike, and the counterattack's where B counterattacks. A check whose
// source causes no Fear fills none.
function dosNativeFearLabel(kind, target, click) {
  const [fearA, fearB] = target.fear;
  const strike = fearB.made ? { check: fearB, source: 'Defender' }
    : { check: fearA, source: 'Attacker' };
  const sources = new Set();
  if (strike.check.fears && (kind === 'fear_first_strike' || !click.first_strike)) {
    sources.add(strike.source);
  }
  if (kind === 'fear_exchange' && click.counterattacks && fearA.fears) sources.add('Attacker');
  if (!sources.size) throw new Error(`Native card: a ${kind} record no Cause Fear check fills.`);
  return [...sources].sort().join(' and ') + ' Cause Fear';
}

// The phase kinds (DOS_NATIVE_CARD_PHASES) of the Cause Fear records, whose marginals are figures
// removed rather than damage.
const DOS_CARD_FEAR_PHASES = Object.freeze(['fear_first_strike', 'fear_exchange']);

// One `native_card_resolve` of the prepared units `a` and `b`, read back: the version, the card
// result with its AttackTarget (dosNativeCardRead), whether the pair was refused, the refused
// attack (`refusal`) or the invalid matchup (`invalid`) it was refused as (dosClickOutcome), or
// else the exchange (dosClickExchange), each side's remaining HP at the click
// (the cell result's caps), and the trace's chains (dosNativeClickChains). The card result
// (dosNativeCardResult) and the full click decode (dosNativeCardClick) are read from it. A solve
// that runs out of memory or reaches a native support gap is `{ unsupported }`; any other status
// halts.
function dosNativeCardRun(a, b, wasm = nativeEngineRoutines(a.context.globals.version)) {
  const transport = dosNativeTransport([a], [b], a.context, wasm);
  const pair = nativeCall(wasm, 'native_card_resolve', [transport.unitPointers.a[0],
    transport.unitPointers.b[0], transport.contextPointer]);
  // The trace of its BU_AttackTarget calls, read before another call into the module begins a run.
  const trace = nativeTrace(wasm);
  const PAIR = NATIVE_STATUS.pair;
  const SOLVE = NATIVE_STATUS.solve;
  if (pair !== PAIR.ADMITTED && pair !== PAIR.REFUSED) {
    throw new Error(`Native card: pair status ${pair}.`);
  }
  const card = dosNativeCardRead(wasm);
  if (card.status === SOLVE.CAPACITY) {
    return { unsupported: ['The exact calculation of this attack needs more memory than the '
      + 'calculator has.'] };
  }
  // The engine's record arithmetic reaches a signed division by zero hits, or a Life Steal
  // restore of a figure of no hits, both of which need a unit of 0 hits per figure, since no
  // ported store lowers `hits` during the click; or in CoM 1 the defender's own Life Steal gaze
  // can change the First Strike test the plan states once (plan_build, native/plan.c), which is
  // reported before the click runs. The reason names the cause the records leave possible.
  if (card.status === SOLVE.NATIVE_GAP) {
    return { unsupported: [dosNativeGapReason(a, b)] };
  }
  if (card.status !== SOLVE.OK) {
    const name = Object.keys(SOLVE).find(key => SOLVE[key] === card.status);
    throw new Error(`Native card: solve status ${name || card.status}.`);
  }
  const cell = dosNativeCellResultReader(wasm);
  const admission = cell.admission();
  const refused = pair === PAIR.REFUSED;
  const { refusal, invalid } = refused ? dosClickOutcome(admission, a.context, a)
    : { refusal: null, invalid: [] };
  if (refused && !refusal && !invalid.length) {
    throw new Error('Native card: the admission of the refused pair reports no site.');
  }
  return { version: a.context.globals.version, card, refused, refusal, invalid,
    exchange: refused ? null : dosClickExchange(admission), remainingHp: cell.caps(),
    chains: dosNativeClickChains(trace, a.context.globals.version) };
}

// Why the click of the prepared units `a` and `b` reached a native gap (dosNativeCardRun), in plain
// words: a unit of 0 hits per figure, the CoM 1 First Strike test, or in CoM 1 with such a unit
// either.
function dosNativeGapReason(a, b) {
  const noHits = [a, b].filter(unit => unit.battle.hits === 0)
    .map(unit => (unit.side === 'a' ? 'the Attacker' : 'the Defender'));
  const zero = noHits.length ? `${noHits.join(' and ')} ${noHits.length === 1 ? 'has' : 'have'} `
    + '0 hit points per figure' : null;
  const gaze = 'the Defender\'s Life Steal, carried by its gaze attack, can change whether the '
    + 'Attacker strikes first';
  const com1 = a.context.globals.version === 'com_6.08';
  const why = zero && com1 ? `${zero}, or ${gaze}` : zero || gaze;
  return `${why[0].toUpperCase()}${why.slice(1)}.`;
}

// The card result of `run` (dosNativeCardRun), what the page renders: the refused attack
// (`refusal`) or the invalid matchup (`invalid`, whose sides deal no damage, CLAUDE.md, *Rulings*),
// the exchange,
// each side's facts by side (`sides.a`, `sides.b`) and the phase rows (dosNativeCardPhases). A
// side states its remaining HP at the click, its hits per figure and its living figures; its
// total damage distribution and its probability of having no figure standing at the end of the
// click; and its post-combat category distributions (COMBAT_CATEGORY_METRICS), of which `healedDamage` is the HP its heals restored.
// A refused click and a Black-Sleeping attacker's run no phase, and their records stand as the
// click found them.
function dosNativeCardResult(run) {
  const { card, remainingHp } = run;
  const metric = (k, name) => {
    const dist = card.dists[k * DOS_NATIVE_CARD_METRICS.length
      + DOS_NATIVE_CARD_METRICS.indexOf(name)];
    if (!dist) throw new Error(`Native card: side ${k} has no ${name} distribution.`);
    return dist;
  };
  // Each side's living figures at the click: Max_Figures less the figures its damage removes.
  const side = k => ({ remainingHp: remainingHp[k], hitsPerFigure: card.hits[k],
    figures: Math.max(0, card.figures[k] - Math.floor(card.damage[k] / card.hits[k])),
    damage: metric(k, 'damage'), destroyed: card.destroyed[k],
    categories: Object.fromEntries(Object.entries(COMBAT_CATEGORY_METRICS)
      .map(([key, name]) => [key, metric(k, name)])) });
  return { refusal: run.refusal, invalid: run.invalid, exchange: run.exchange,
    sides: { a: side(0), b: side(1) },
    phases: run.refused ? [] : dosNativeCardPhases(run) };
}

// The phase rows of `run` (dosNativeCardRun), one per phase record, in order. Each row states its
// kind (DOS_NATIVE_CARD_PHASES) and label, and by side its marginal, `dist`. A Cause Fear row's
// marginals are the figures removed (DOS_CARD_FEAR_PHASES); any other row's are damage, and it
// also states by side its probability of having no figure standing after it, the attack each side
// takes, by that side (`attackLabels`), and its riders, each with its hover chains
// (dosNativeRidersWithChains). The exchange row without First Strike is published only where a
// row precedes it, either side's strike is hasted, or it carries a rider beyond the base rolls.
function dosNativeCardPhases(run) {
  const { card } = run;
  const kinds = card.phase_kind.slice(0, card.phase_count)
    .map(kind => DOS_NATIVE_CARD_PHASES[kind]);
  if (!kinds.length) return [];
  const flags = dosNativeCardFlags(card);
  const { calls, riderChains } = dosNativeCardCalls(run);
  const { CARD_DIST_PHASE, CARD_DESTROYED_PHASE } = DOS_NATIVE_CARD_INDEX;
  const destroyed = (j, k) => card.destroyed[CARD_DESTROYED_PHASE + 2 * j + k];
  const dist = (j, k) => card.dists[CARD_DIST_PHASE + 2 * j + k] || [1];
  const phases = [];
  kinds.forEach((kind, j) => {
    const { label, attackLabels } = dosNativeCardRowLabels(kind, flags,
      dosNativeCardRecordRiders(card, j), fearKind => dosNativeFearLabel(fearKind, card.target,
        flags.click));
    if (DOS_CARD_FEAR_PHASES.includes(kind)) {
      phases.push({ kind, label, sides: { a: { dist: dist(j, 0) }, b: { dist: dist(j, 1) } } });
      return;
    }
    const sideRows = (source, k) => dosNativeRidersWithChains(dosNativeCardRiderRows(card, j, k),
      kind, source, calls, riderChains);
    const riders = [...sideRows('a', 0), ...sideRows('b', 1)];
    if (kind === 'exchange' && !flags.click.first_strike && !phases.length && !flags.click.haste_a
        && !(flags.click.haste_b && flags.click.counterattacks)
        && riders.every(rider => rider.key === 'melee')) return;
    phases.push({ kind, label, attackLabels,
      sides: { a: { dist: dist(j, 0), destroyed: destroyed(j, 0) },
        b: { dist: dist(j, 1), destroyed: destroyed(j, 1) } },
      riders });
  });
  return phases;
}

// The card result of the prepared units `a` and `b` resolved by the engine module
// (dosNativeCardRun, dosNativeCardResult), or `{ unsupported }`, which a version whose click the
// module does not resolve always is.
function dosNativeCardResolve(a, b, wasm = nativeEngineRoutines(a.context.globals.version)) {
  if (!dosClickSupported(a.context.globals.version)) return { unsupported: [ENGINE_CLICK_NOT_PORTED] };
  const run = dosNativeCardRun(a, b, wasm);
  return run.unsupported ? run : dosNativeCardResult(run);
}

// The card result of the prepared cards `prepared` where a unit's preparation states the matchup
// invalid (`invalid`, preparationReasons: a unit whose Damage Taken leaves no figure standing,
// which is not loaded): as an invalid matchup the click reports, no phase and no damage to either
// side (CLAUDE.md, *Rulings*). No click is made, so no record stands after one: neither side states
// post-combat categories (`categories` null). A prepared side states its remaining HP, hits per
// figure and living figures off its battle record as the click would find it, as the cell
// result's caps read them (`remaining_hp`, native/frontier_state.c); a side not prepared has none, and
// no probability of being destroyed (`destroyed` null).
function dosInvalidPreparationResult(prepared, invalid) {
  const side = unit => {
    const facts = unit.supported ? { remainingHp: Math.max(0, unit.battle.Cur_Figures
      * unit.battle.hits - unit.battle.front_figure_damage), hitsPerFigure: unit.battle.hits,
    figures: unit.battle.Cur_Figures, destroyed: 0 }
      : { remainingHp: 0, hitsPerFigure: 0, figures: 0, destroyed: null };
    return { ...facts, damage: [1], categories: null };
  };
  return { refusal: null, invalid, exchange: null,
    sides: { a: side(prepared.a), b: side(prepared.b) }, phases: [] };
}

// The card as the page computes it from the prepared cards `prepared` (portPrepareCards,
// `dos_prepare.js`): each side's prepared stat view (portPreparedStats) and the click
// resolved by the engine module (dosNativeCardResolve). An input the port does not execute on
// either card, or a click the module cannot resolve, is `{ supported: false, unsupported, invalid,
// stats }`: the inputs the port does not execute, the invalid matchup a unit's preparation states
// (portPreparedStats), and the stat views where both cards are prepared, null otherwise. Else it
// is `{ supported: true, prepared, a, b, result }`, whose result states an invalid matchup the
// click reports, or one a unit's preparation states (dosInvalidPreparationResult), where `a` or
// `b` is null for the side not prepared.
function dosNativeCard(prepared) {
  const stats = portPreparedStats(prepared);
  if (!stats.supported) {
    if (stats.unsupported.length || !dosClickSupported(prepared.a.context.globals.version)) {
      return { supported: false, unsupported: stats.unsupported.length ? stats.unsupported
        : [ENGINE_CLICK_NOT_PORTED], invalid: stats.invalid, stats: null };
    }
    const view = unit => (unit.supported ? dosPreparedStatView(unit) : null);
    return { supported: true, prepared, a: view(prepared.a), b: view(prepared.b),
      result: dosInvalidPreparationResult(prepared, stats.invalid) };
  }
  const result = dosNativeCardResolve(prepared.a, prepared.b);
  if (result.unsupported) {
    return { supported: false, unsupported: result.unsupported, invalid: [], stats };
  }
  return { supported: true, prepared, a: stats.a, b: stats.b, result };
}

// --- The controls with no effect on this attack ---

// The attack the page shows for the card `card` (dosNativeCard), as text, or null where it shows
// none: the card result's refusal or invalid matchup, its sides and its phase rows with their
// riders and hover chains (renderResults, renderBreakdownGrid, `ui.js`), and each side's hits per figure and
// damage, which place the totals' figure-kill marks. The exchange is not shown. A distribution's
// offset, which JSON drops from an array, is kept beside its bins; a number is written in the
// shortest form that reads back as the same double, so two texts are equal exactly where every
// shown value is.
function dosShownAttack(card) {
  if (!card.supported) return null;
  const { refusal, invalid, sides, phases } = card.result;
  return JSON.stringify({ refusal, invalid, sides, phases,
    totals: { a: card.a && [card.a.hp, card.a.dmg], b: card.b && [card.b.hp, card.b.dmg] } },
  (key, value) => Array.isArray(value) && value.offset !== undefined
    ? { offset: value.offset, bins: [...value] } : value);
}

// The judgements of the controls the cards `stateA` and `stateB` and the globals `globals` mark
// that the page decides by computing the card again without them, given the card `card` they
// compute (dosNativeCard) and their no-effect marks `marks` (dosNoEffectMarks), each
// `{ side, control, judge }` by its side ('a', 'b', or null for a global) and its control's key.
// `judge()` returns the control's mark, `{ side, control, message }`
// (dosSameResultsExplanation), where both cards prepared again without it compute a card
// that shows the same attack (dosShownAttack), and null otherwise. The judged controls are those
// not marked already:
// - each marked ability or enchantment control of a card (dosMarkedControls), save on a roster
//   card the rows its record states (rosterRecordStatesAbility), which preparation does not let
//   differ from its row (dosTranslateCard);
// - each card field of DOS_JUDGED_CARD_FIELDS (`dos_prepare.js`) not at its off value, which it
//   is judged at;
// - each global not at its off value, which it is judged at, save the Ranged attack control,
//   which states the kind of click (CLAUDE.md, *Rulings*), not an effect.
// A card not computed has no judgements. Each judgement prepares both cards and resolves the
// click once more; one that halts on a value not established (dosUnlessUnestablished) returns
// null.
function dosMatchupNoEffectJudgements(stateA, stateB, globals, card, marks) {
  if (!card.supported) return [];
  const shown = dosShownAttack(card);
  const version = globals.version;
  const marked = new Set(marks.map(mark => `${mark.side}:${mark.control}`));
  const judgement = (side, control, condition, cards) => ({ side, control, judge: () => {
    const [a, b, fixed] = cards();
    const again = dosUnlessUnestablished(() =>
      dosShownAttack(dosNativeCard(portPrepareCards(a, b, fixed))));
    if (again !== shown) return null;
    return { side, control, ...dosSameResultsExplanation(condition) };
  } });
  const judgements = [];
  const states = { a: stateA, b: stateB };
  for (const side of ['a', 'b']) {
    const state = states[side];
    const roster = Number.isInteger(state.identity.templateId);
    for (const { uiKey } of dosMarkedControls(state, version)) {
      if (marked.has(`${side}:${uiKey}`)) continue;
      const def = abilityUiDefs().find(entry => cardStateAbilityUiKey(entry) === uiKey);
      if (roster && rosterRecordStatesAbility(def, version)) continue;
      const without = { ...state, abilities: { ...state.abilities,
        [uiKey]: versionGatedClearedValue(def, version) } };
      judgements.push(judgement(side, uiKey, dosCardOffCondition(def, version),
        () => side === 'a' ? [without, stateB, globals] : [stateA, without, globals]));
    }
    for (const key of DOS_JUDGED_CARD_FIELDS) {
      const off = fieldOffValue(cardField(key));
      if (state[key] === off || marked.has(`${side}:${key}`)) continue;
      const without = { ...state, [key]: off };
      judgements.push(judgement(side, key, dosCardFieldOffCondition(key, version),
        () => side === 'a' ? [without, stateB, globals] : [stateA, without, globals]));
    }
  }
  for (const key of controlTable(version).globals.keys()) {
    if (key === 'rangedCheck' || marked.has(`null:${key}`)) continue;
    const field = globalField(key);
    const off = fieldOffValue(field);
    if ((field.type === 'num' ? dosInteger(globals[key], key) : globals[key]) === off) continue;
    judgements.push(judgement(null, key, dosGlobalOffCondition(key, version),
      () => [stateA, stateB, { ...globals, [key]: fieldControlValue(field, off) }]));
  }
  return judgements;
}

// --- The abilities a unit has at the click that its card does not state ---
//
// A spell, a mutation or a summon can give a unit an ability or a special-value effect that no
// control of its card states, such as Guardian Wind's Missile Immunity or a Combat Summoned
// Demon's Life Steal (com1:0x75D47). The card shows each such fact beside the control that would
// state it (`renderGrantedMarks`, `ui.js`), read off the prepared battle record; no control is
// changed or disabled.

// The facts prepared unit `prepared` (dosPrepareUnit) has at the click that card `state` does not
// state, each `{ side, kind, control, cause, value? }`: `kind` 'ability' for an innate row of the
// version's support table whose bits (`mask`) the battle record carries while the card's control
// is off; 'specialFlag' for a DOS special block flag likewise; 'specialValue' for a battle
// record's `Spec_Att_Attrib` that a logged change moved off the card's special value, with that
// value. `cause` is the display name (dosWriteCauseLabel) of the last logged write that set the
// bit or the value, or null where the preparation is untraced. An unprepared unit has none.
// Poison's load moving the special value into the poison strength (`Load_Battle_Unit`,
// 131:0x8EC4A) grants nothing: it spends the value the card states.
function dosGrantedAbilities(state, prepared) {
  if (!prepared.supported) return [];
  const version = prepared.context.globals.version;
  const table = dosSupportTable(version);
  const { battle, battleKey, side } = prepared;
  const writes = (prepared.log || []).filter(entry => entry.record === battleKey);
  const causeOf = (field, set) => {
    const write = writes.findLast(entry => entry.field === field && set(entry));
    return write ? dosWriteCauseLabel(write.cause, version) : null;
  };
  const bitCause = (field, mask) => causeOf(field,
    entry => !(entry.before & mask) && (entry.after & mask));
  const granted = [];
  for (const [key, [field, , mask]] of Object.entries(table.innate)) {
    const def = abilityUiDefs().find(entry => cardStateAbilityUiKey(entry) === key);
    if (!def || !(battle[field] & mask)) continue;
    if (state.abilities[key] !== versionGatedClearedValue(def, version)) continue;
    granted.push({ side, kind: 'ability', control: key, cause: bitCause(field, mask) });
  }
  for (const [key, [field, bit]] of Object.entries(table.specialFlags)) {
    if (!(battle[field] & bit) || state.dosSpecial.flags[key]) continue;
    granted.push({ side, kind: 'specialFlag', control: key, cause: bitCause(field, bit) });
  }
  const magnitude = state.dosSpecial.magnitude;
  const stated = magnitude >= 0x80 ? magnitude - 0x100 : magnitude;
  const change = writes.findLast(entry => entry.field === 'Spec_Att_Attrib'
    && entry.causeKind === 'change' && entry.before !== entry.after);
  if (change && change.cause !== 'poison' && battle.Spec_Att_Attrib !== stated) {
    granted.push({ side, kind: 'specialValue', control: 'DosSpecial',
      cause: dosWriteCauseLabel(change.cause, version), value: battle.Spec_Att_Attrib });
  }
  return granted;
}

// --- The click's value chains ---

// A chain of one returned figure in `version`, read back from the values the routine that
// computed it took (`nativeTrace`, `native_module.js`): the first is the record field it starts
// from, and each later value that moves the figure is a term the routine traced with its cause
// (TRACE_TERM), at its site. A value that moves the figure and states no cause halts. The shape is
// the stat chains' (`dosStatChain`, `dos_prepare.js`).
function dosValueChain(values, version) {
  if (!values.length) throw new Error('dosValueChain: the routine logged no value.');
  const entries = [];
  let running = values[0].value;
  for (const entry of values.slice(1)) {
    if (entry.value === running) continue;
    if (!entry.cause) {
      throw new Error(`dosValueChain: the ${entry.quantity} value ${entry.value} at ${entry.site} `
        + 'moves the figure and states no cause.');
    }
    entries.push({ site: entry.site, stack: entry.stack, calls: entry.calls, from: running,
      to: entry.value, cause: entry.cause, causeKind: entry.causeKind });
    running = entry.value;
  }
  return { base: values[0].value, baseLabel: 'Stored value', entries, result: running, version };
}

// The resistance chains of one run of a routine in `version`, one per `Combat_Effective_Resistance`
// call, in call order. The save modifier terms the routine traces before a call (`save_modifier`,
// BU_ProcessAttack, `native/attack_calls.c`), each the running modifier at its site, end that
// call's chain: Combat_Resistance_Check adds the modifier to the effective resistance
// (131:0x98FE8), so each term's value in the chain is the call's result plus the term. A term no
// call follows halts.
function dosResistanceChains(values, version) {
  const groups = [];
  let pending = [];
  let call;
  for (const entry of values) {
    if (entry.quantity === 'save_modifier') {
      if (!entry.cause) {
        throw new Error(`dosResistanceChains: the save term at ${entry.site} states no cause.`);
      }
      pending.push(entry);
      continue;
    }
    if (entry.quantity !== 'resistance') continue;
    const depth = entry.stack.lastIndexOf('Combat_Effective_Resistance');
    if (entry.calls[depth] !== call) {
      call = entry.calls[depth];
      groups.push({ values: [], save: pending });
      pending = [];
    }
    groups[groups.length - 1].values.push(entry);
  }
  if (pending.length) {
    throw new Error(`dosResistanceChains: the save term at ${pending[0].site} precedes no query.`);
  }
  return groups.map(({ values: group, save }) => {
    const result = group[group.length - 1].value;
    return dosValueChain([...group, ...save.map(term => ({ ...term, quantity: 'resistance',
      value: result + term.value }))], version);
  });
}

// The values an `Apply_Battle_Unit_Damage_From_Spell` call logged, and the rest.
const DOS_SPELL_ROUTINE = 'Apply_Battle_Unit_Damage_From_Spell';
function dosSplitSpellValues(values) {
  if (!values) return { spell: null, rest: null };
  return { spell: values.filter(entry => entry.stack.includes(DOS_SPELL_ROUTINE)),
    rest: values.filter(entry => !entry.stack.includes(DOS_SPELL_ROUTINE)) };
}

// The chains of the figures BU_AttackTarget's calls compute, from the trace `entries` of the card
// click (native_card_resolve, decoded by nativeTrace): for each attack call made, by its side
// and call (DOS_NATIVE_ATTACK_SLOTS, its SLOT tag), the defense chain of its
// Battle_Unit_Defense_Special call, the resistance chain of each of its
// Combat_Effective_Resistance queries with the roll and riders the query's ROLL tag names
// (`{ roll, riders, chain }`), and the defense chain of its Immolation spell call; the defense
// chain of the Wall of Fire call; and the resistance chain of each Cause Fear check, in call order. A
// call that returns before a figure has no chain for it. The chains have the stat chains' shape
// (dosValueChain), in `version`.
function dosNativeClickChains(entries, version) {
  const groups = [];
  let depth = 0;
  let slot = null;
  // A roll tag, until the query it tags: the entry after it.
  let tag = null;
  for (const entry of entries) {
    if (entry.kind === 'SLOT') { slot = entry.slot; continue; }
    if (entry.kind === 'ROLL') {
      if (depth === 0 || tag) throw new Error('Native click trace: a roll tag tags no query.');
      tag = { roll: entry.roll, riders: entry.riders };
      continue;
    }
    if (tag) {
      if (entry.kind !== 'ENTER' || entry.routine !== 'Combat_Effective_Resistance') {
        throw new Error('Native click trace: a roll tag is not followed by a resistance query.');
      }
      groups[groups.length - 1].tags.push(tag);
      tag = null;
    }
    if (depth === 0) {
      if (entry.kind !== 'ENTER') {
        throw new Error(`Native click trace: a ${entry.kind} entry outside a routine call.`);
      }
      groups.push({ routine: entry.routine, slot, values: [], tags: [] });
      slot = null;
    }
    if (entry.kind === 'ENTER') depth++;
    else if (entry.kind === 'LEAVE') depth--;
    else if (entry.kind === 'VALUE') groups[groups.length - 1].values.push(entry);
    else throw new Error(`Native click trace: a ${entry.kind} entry is not expected here.`);
  }
  if (tag) throw new Error('Native click trace: a roll tag tags no query.');
  if (depth !== 0) throw new Error('Native click trace: a routine call does not return.');
  const chains = { calls: { a: {}, b: {} }, wallOfFire: null, fear: [] };
  const chainOf = values => (values.length ? dosValueChain(values, version) : null);
  const defense = values => values.filter(entry => entry.quantity === 'defense');
  for (const { routine, slot: code, values, tags } of groups) {
    const { spell, rest } = dosSplitSpellValues(values);
    if (routine === 'BU_ProcessAttack') {
      const [side, call] = DOS_NATIVE_ATTACK_SLOTS[code] || [];
      if (!side) throw new Error(`Native click trace: attack call slot ${code}.`);
      // Each tag stands before its query, so with as many tags as queries the k-th tags the
      // k-th, the call's chains being in query order.
      const resistance = dosResistanceChains(rest, version);
      if (resistance.length !== tags.length) {
        throw new Error(`Native click trace: ${tags.length} roll tags for `
          + `${resistance.length} resistance queries.`);
      }
      chains.calls[side][call] = { defense: chainOf(defense(rest)),
        resistance: tags.map((tag, k) => ({ ...tag, chain: resistance[k] })),
        immolation: chainOf(defense(spell)) };
    } else if (tags.length) {
      throw new Error(`Native click trace: ${routine} has a roll tag.`);
    } else if (routine === 'Check_Wall_Of_Fire_Attack') {
      chains.wallOfFire = chainOf(defense(spell));
    } else if (routine === 'BU_CauseFear') {
      chains.fear.push(dosResistanceChains(values, version)[0] || null);
    } else if (routine !== 'Check_Attack_Ranged' || values.length) {
      throw new Error(`Native click trace: ${routine} is not one of BU_AttackTarget's `
        + 'traced calls.');
    }
  }
  return chains;
}
