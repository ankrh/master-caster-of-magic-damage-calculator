// --- UI Layer: matrix property drawer ---
// The editable Attacker, Defender and Global property lists shown in the matrix view, and
// their persisted state. Each list is independent of the main calculator panels.

const MATRIX_WEAPON_OPTIONS = [['normal','Normal'],['magic','Magic'],['mithril','Mithril'],['adamantium','Adamantium']];
const MATRIX_ARMOR_OPTIONS  = [['normal','Normal'],['orihalcon','Orihalcon']];
const MATRIX_CITY_POSITION_OPTIONS = [['outside','Outside the city'],['wall','Inside, wall square'],['inner','Inside, inner square']];

// The version a global is offered in is not stated here: `globalEnchantmentAllowedForVersion`
// (`ability_gating.js`), the card's rule, answers it for every key below, and the candidate list,
// the reader and the rendering all ask it (U02). `rangedOnly` is a matrix-mode rule, not a
// version rule. `shownWhen` marks a row the user does not add: it is stored and shown exactly
// while the predicate holds, starts at the off value, and is dropped when the predicate fails
// (`syncMatrixDependentRows`), so a hidden one carries no stored value.
const MATRIX_GLOBAL_DEFS = [
  { key: 'trueLight',   label: 'True Light',    type: 'bool' },
  { key: 'darkness',    label: 'Darkness',      type: 'bool' },
  { key: 'wallOfFire',  label: 'Wall of Fire',  type: 'bool' },
  { key: 'wallOfDarkness', label: 'Wall of Darkness', type: 'bool' },
  { key: 'heavenlyLight', label: 'Heavenly Light', type: 'bool' },
  { key: 'cloudOfShadow', label: 'Cloud of Shadow', type: 'bool' },
  { key: 'cityWalls',   label: 'City walls', type: 'select',
    options: [['none','None'],['damaged','Damaged'],['intact','Intact']] },
  { key: 'strategicDefender', label: 'Strategic defender', type: 'select',
    options: [['b',"Card B's side"],['a',"Card A's side"]],
    shownWhen: () => matrixStrategicDefenderShown() },
  { key: 'realmWard',   label: 'Realm Ward', type: 'select', options: [['none','None'],['nature','Nature'],['sorcery','Sorcery'],['chaos','Chaos'],['life','Life'],['death','Death']] },
  { key: 'spellWard',   label: 'Spell Ward', type: 'select', options: [['none','None'],['nature','Nature'],['sorcery','Sorcery'],['chaos','Chaos'],['life','Life'],['death','Death']] },
  { key: 'warpReality', label: 'Warp Reality',  type: 'bool' },
  { key: 'chaosConjunction', label: 'Chaos Conjunction', type: 'bool' },
  { key: 'hurricane',   label: 'Hurricane',     type: 'bool' },
  { key: 'poxHost',     label: 'Pox host present', type: 'bool' },
  { key: 'chaosSurge',  label: 'Chaos Surge enchantments', type: 'num', min: 0, max: 99 },
  // MoM 1.31: whether player 0 holds Chaos Surge, the globals-frame control of the same id.
  { key: 'chaosSurgeHeld', label: 'Player 0 holds Chaos Surge', type: 'bool' },
  // F339: a count of holding wizards, the globals-frame control of the same id.
  { key: 'blazingEyes', label: 'Blazing Eyes / Chaos Embrace holders', type: 'num', min: 0,
    max: 14 },
  { key: 'nodeAura',    label: 'Node aura',  type: 'select',
    options: [['none','None'],['chaos','Chaos'],['nature','Nature'],['sorcery','Sorcery']] },
  { key: 'rangedDist',  label: 'Ranged distance', type: 'num', min: 1, max: 99,
    rangedOnly: true, requiredInRanged: true },
];

let matrixPropertyState = { a: [], b: [], global: [], _seeded: false };
const MATRIX_EXACT_TIMEOUT_MS = 60;
function matrixExactTimeout(state = matrixPropertyState) {
  const value = state.exactTimeoutMs === undefined ? MATRIX_EXACT_TIMEOUT_MS : state.exactTimeoutMs;
  if (!Number.isFinite(value) || value < 0 || value > 60000) throw new Error('Matrix exact time limit must be between 0 and 60000 ms');
  return value;
}
const MATRIX_STATE_KEY = 'matrixPropertyState_v1';

function loadMatrixPropertyStateFromStorage() {
  try {
    const raw = localStorage.getItem(MATRIX_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return restoreMatrixPropertyState(parsed);
  } catch (err) {
    try { localStorage.removeItem(MATRIX_STATE_KEY); } catch (_) { /* Preserve the original error. */ }
    throw err;
  }
}

// Separate matrix storage and a full-page/share payload use the same migrations and
// offered-value validation. Copy rows first so restoring never changes the supplied payload.
function restoreMatrixPropertyState(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new TypeError('Saved matrix state must be a property-row object.');
  }
  const copyRows = box => Array.isArray(parsed[box])
    ? parsed[box].map(row => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        throw new TypeError(`Saved matrix ${box} must contain property-row objects.`);
      }
      return { ...row };
    }) : [];
  const a = copyRows('a');
  const b = copyRows('b');
  const global = copyRows('global');
  if (isMoM131Version(document.getElementById('gameVersion').value)) {
    for (const [side, rows] of [['a', a], ['b', b]]) {
      for (const row of rows) {
        if (row.key === 'doomGaze' || row.key === 'charmed') {
          if (typeof row.enabled !== 'boolean') {
            throw new TypeError(`Saved matrix ${side} ${row.key}: enabled must be a checkbox boolean.`);
          }
          assertObsoleteMoM131AbilityInactive(row.key, row.value, `Saved matrix ${side}`, row.enabled);
        }
      }
      rows.splice(0, rows.length, ...rows.filter(row => row.key !== 'doomGaze' && row.key !== 'charmed'));
    }
  }
  // F429 moved the city's facts to the global box: a side `cityWalls` row (`none`, `1`, `3`,
  // and before it a global row of those values that meant card B's) becomes a side
  // `cityPosition` row and the global `cityWalls` row, and a side Realm Ward, Spell Ward or
  // Heavenly Light row becomes that global's row, as the card state's migrations do
  // (`migrateRetiredCityWalls`, `migrateRetiredCityEnchantmentMarks`, `ui_state.js`).
  const oldValues = ['none', '1', '3'];
  const retiredGlobalWalls = global.find(row => row.key === 'cityWalls' && oldValues.includes(row.value));
  if (retiredGlobalWalls) {
    if (!b.some(row => row.key === 'cityWalls')) b.push({ ...retiredGlobalWalls });
    global.splice(global.indexOf(retiredGlobalWalls), 1);
  }
  const retiredWalls = new Set();
  for (const [side, rows] of [['a', a], ['b', b]]) {
    for (const old of rows.filter(row => row.key === 'cityWalls')) {
      if (!oldValues.includes(old.value)) {
        throw new TypeError(`Saved matrix ${side}: cityWalls='${old.value}'; expected none, 1, 3`);
      }
      if (old.enabled && old.value !== 'none') retiredWalls.add(old.value === '3' ? 'intact' : 'damaged');
      if (!rows.some(row => row.key === 'cityPosition')) {
        rows.push({ key: 'cityPosition', enabled: old.enabled,
          value: old.value === 'none' ? 'outside' : 'wall' });
      }
    }
    rows.splice(0, rows.length, ...rows.filter(row => row.key !== 'cityWalls'));
  }
  if (retiredWalls.size && !global.some(row => row.key === 'cityWalls')) {
    global.push({ key: 'cityWalls', enabled: true,
      value: retiredWalls.has('intact') ? 'intact' : 'damaged' });
  }
  for (const key of ['realmWard', 'spellWard', 'heavenlyLight']) {
    const olds = [...b, ...a].filter(row => row.key === key);
    if (olds.length && !global.some(row => row.key === key)) global.push({ ...olds[0] });
    for (const rows of [a, b]) rows.splice(0, rows.length, ...rows.filter(row => row.key !== key));
  }
  // Migrate F24's retired global army controls to card-owned army context. The old turn
  // selector said which persistent army contained tactical attacker Card A; Card B was
  // necessarily the other army. Only active Blur rows need representation because an
  // absent card row is the false/default value.
  const retiredBlurKeys = new Set([
    'combatTurnSide', 'combatAttackerBlur', 'combatDefenderBlur',
  ]);
  const hasRetiredBlurRows = global.some(row => retiredBlurKeys.has(row.key));
  const globalValue = (key, fallback) => {
    const row = global.find(candidate => candidate.key === key);
    return row && row.enabled ? row.value : fallback;
  };
  const initiatingSide = globalValue('combatTurnSide', 'attacker') === 'defender'
    ? 'defender' : 'attacker';
  const attackerArmyBlur = !!globalValue('combatAttackerBlur', false);
  const defenderArmyBlur = !!globalValue('combatDefenderBlur', false);
  const migratedCardBlur = initiatingSide === 'attacker'
    ? { a: attackerArmyBlur, b: defenderArmyBlur }
    : { a: defenderArmyBlur, b: attackerArmyBlur };
  if (hasRetiredBlurRows) {
    for (const prefix of ['a', 'b']) {
      const rows = prefix === 'a' ? a : b;
      const withoutOldBlur = rows.filter(row => row.key !== 'blur');
      rows.splice(0, rows.length, ...withoutOldBlur);
      if (migratedCardBlur[prefix]) {
        rows.push({ key: 'blur', enabled: true, value: true });
      }
    }
  }
  for (const [side, rows] of [['a', a], ['b', b]]) {
    const retired = rows.filter(row => row.key === 'elemArmor');
    for (const old of retired) {
      const values = retiredElementalSelection(old.value, `Saved matrix ${side}`);
      for (const [key, value] of Object.entries(values)) {
        const def = abilityUiDefs().find(def => def.source === 'enchantment' && def.key === key);
        if (!rows.some(row => row.key === def.uiKey)) {
          rows.push({ key: def.uiKey, enabled: old.enabled, value });
        }
      }
    }
    rows.splice(0, rows.length, ...rows.filter(row => row.key !== 'elemArmor'));
  }
  // F339 moved Blazing Eyes / Chaos Embrace from the side boxes to the global count
  // `blazingEyes`, with the card state's migration (`migrateRetiredBlazingEyesMarks`,
  // `ui_state.js`): any saved side row states one holder. The new row keeps the old row's
  // enabled flag (enabled if any old row was), and a saved global row is kept as it is.
  const retiredBlazingEyesRows = [...a, ...b]
    .filter(row => row.key === 'blazingEyes' || row.key === 'chaosEmbrace');
  if (retiredBlazingEyesRows.length && !global.some(row => row.key === 'blazingEyes')) {
    global.push({ key: 'blazingEyes',
      enabled: retiredBlazingEyesRows.some(row => row.enabled && row.value === true),
      value: 1 });
  }
  // F410 stated MoM 1.31's Chaos Surge as whether player 0 holds it (`chaosSurgeHeld`), with
  // the card state's migration (`migrateRetiredDosChanceControls`, `ui_state.js`): a saved
  // count above 0 states that player 0 holds it. A global row is version-independent (see
  // `matrixGlobalValue`), so the count row is kept for the versions that count, and a saved
  // `chaosSurgeHeld` row is kept as it is.
  const surgeRow = global.find(row => row.key === 'chaosSurge');
  if (surgeRow && Number(surgeRow.value) > 0 && !global.some(row => row.key === 'chaosSurgeHeld')) {
    global.push({ key: 'chaosSurgeHeld', enabled: surgeRow.enabled, value: true });
  }
  // MoM 1.31 offers no side Eternal Night row: the Darkness global states whether Darkness
  // holds, with the card state's migration (`migrateRetiredMoM131EternalNight`, `ui_state.js`).
  // The side rows are version-independent and the other versions keep the control, so this runs
  // only when the state loads under MoM 1.31: an active side row there states Darkness unless
  // the Heavenly Light global stopped it (131:0x9A8F1), and the side rows are dropped.
  if (isMoM131Version(document.getElementById('gameVersion').value)) {
    const active = row => !!row && row.enabled && row.value === true;
    const night = [...a, ...b].some(row => row.key === 'eternalNight' && active(row));
    if (night && !active(global.find(row => row.key === 'heavenlyLight'))) {
      const darkness = global.find(row => row.key === 'darkness');
      if (darkness) Object.assign(darkness, { enabled: true, value: true });
      else global.push({ key: 'darkness', enabled: true, value: true });
    }
    for (const rows of [a, b]) rows.splice(0, rows.length, ...rows.filter(row => row.key !== 'eternalNight'));
  }
  // A level MoM 1.31 does not offer, when the state loads under it.
  migrateRetiredMoM131MatrixLevel({ a, b }, document.getElementById('gameVersion').value);
  // F337 retired the marked Undead enchantment. Undead is innate, and the matrix states no
  // innate abilities (the roster record and the card do), so a saved row is dropped.
  const retiredSideRows = new Set([
    'irrecoverableDamage', 'undeadDamage', 'baseBonusHp', 'noHealing', 'enchantment_undead',
    'blazingEyes', 'chaosEmbrace',
  ]);
  const known = box => row => !!matrixPropertyDef(box, row.key);
  const restored = {
    exactTimeoutMs: matrixExactTimeout(parsed),
    a: a.filter(row => !retiredSideRows.has(row.key)).filter(known('a')),
    b: b.filter(row => !retiredSideRows.has(row.key)).filter(known('b')),
    global: global.filter(row => !retiredBlurKeys.has(row.key)).filter(known('global')),
    _seeded: true,
  };
  assertMatrixValuesOffered(restored, 'Saved matrix state');
  return restored;
}

// MoM 1.31's Level control states the base experience (`cardLevelOptions`, `card_state.js`). A
// side's level row carrying Ultra Elite or Champion under MoM 1.31 is migrated through
// `migrateRetiredMoM131Level`: the row states Elite, and the owning wizard's Warlord retort, and
// for Champion Crusade, get a row enabled as the level row is (an existing row is enabled and
// ticked when the level row is enabled). A saved level row is otherwise version-independent state,
// but a value the active version's control does not offer cannot be kept and read as off the way
// a withheld row is (`matrixGlobalValue`), so the load and a switch into MoM 1.31 both run this.
// Returns whether it changed a row.
function migrateRetiredMoM131MatrixLevel(state, version) {
  if (!isMoM131Version(version)) return false;
  let changed = false;
  for (const rows of [state.a, state.b]) {
    const level = rows.find(row => row.key === 'level');
    const retired = level && migrateRetiredMoM131Level(level.value);
    if (!retired) continue;
    level.value = retired.level;
    for (const key of ['warlordRetort', 'crusade']) {
      if (!retired[key]) continue;
      const row = rows.find(candidate => candidate.key === key);
      if (!row) rows.push({ key, enabled: level.enabled, value: true });
      else if (level.enabled) Object.assign(row, { enabled: true, value: true });
    }
    changed = true;
  }
  return changed;
}

// Every edit of the matrix state saves through here, so the dependent rows are brought in line
// with the edit before it is stored, and no value its control does not offer is stored: the seed
// copies the card's fields, which do not check their range.
function collectMatrixPropertyState() {
  syncMatrixDependentRows();
  assertMatrixValuesOffered(matrixPropertyState, 'The matrix state');
  return {
    exactTimeoutMs: matrixExactTimeout(),
    a: matrixPropertyState.a.map(row => ({ ...row })),
    b: matrixPropertyState.b.map(row => ({ ...row })),
    global: matrixPropertyState.global.map(row => ({ ...row })),
    _seeded: true,
  };
}

function saveMatrixPropertyState() {
  const state = collectMatrixPropertyState();
  try {
    localStorage.setItem(MATRIX_STATE_KEY, JSON.stringify(state));
  } catch (err) {
    // Storage may be full or disabled; ignore.
  }
  // The full-page snapshot carries these same rows. Queue it for matrix edits too so a
  // newer separate matrix key cannot be overwritten by an older page payload on reload.
  if (!_restoring) scheduleSaveState();
}

// Returns the descriptor for a property key in a given box.
// Box-side descriptors: 'level', 'weapon', 'armor' (synthetic) or any
// enchantment whose uiKey matches.
function matrixPropertyDef(box, key) {
  if (box === 'global') {
    return MATRIX_GLOBAL_DEFS.find(d => d.key === key) || null;
  }
  if (key === 'level')  return { key: 'level',  label: 'Unit level',  type: 'select',
    options: cardLevelOptions(document.getElementById('gameVersion').value) };
  if (key === 'heroRank') return { key, label: 'Hero rank', type: 'select', hero: true,
    options: DOS_HERO_RANKS.map(def => [def.id, def.label]) };
  const heroExtra = heroExtraControlDefs().find(def => key === 'heroExtra_' + def.id);
  if (heroExtra) return { key, label: 'Extra hero ' + heroExtra.label, type: 'select',
    hero: true, heroExtra: heroExtra.id, tooltip: heroTalentTooltip(heroExtra),
    options: heroExtra.options.map(([value, label]) => [String(value), label]) };
  if (key === 'weapon') return { key: 'weapon', label: 'Weapon type', type: 'select', options: MATRIX_WEAPON_OPTIONS };
  if (key === 'armor')  return { key: 'armor',  label: 'Armor type',  type: 'select', options: MATRIX_ARMOR_OPTIONS };
  if (key === 'cityPosition') return { key: 'cityPosition', label: 'City position', type: 'select', options: MATRIX_CITY_POSITION_OPTIONS };
  if (key === 'damageTaken') return { key, label: 'Damage taken', type: 'num', min: 0, max: 999 };
  const abil = abilityUiDefs().find(a => a.source === 'enchantment' && a.uiKey === key);
  if (!abil) return null;
  const numeric = abil.type === 'num' || abil.type === 'numcheck';
  return {
    key: abil.uiKey,
    label: abilityDisplayLabel(abil),
    type: abil.type,
    options: abil.options,
    ...(numeric ? abilityNumberRange(abil) : {}),
    abil,
  };
}

// Whether a row's control offers `value`: a boolean for a bool row (the checkbox's two states;
// the elemental migration writes both), one of a select's options, and an integer from `min` to
// `max` for a number field. Numeric restore, save and entry share `numberControlEntry` with
// the card, so a value one of them refuses cannot reach the state through another.
function matrixValueOffered(def, value) {
  if (def.type === 'bool') return typeof value === 'boolean';
  if (def.type === 'select') return (def.options || []).some(([option]) => option === value);
  if (def.type === 'num' || def.type === 'numcheck') {
    return typeof value === 'number' && numberControlEntry(def, value) !== null;
  }
  throw new Error(`matrixValueOffered: row '${def.key}' has control type '${def.type}'.`);
}

function matrixOfferedValuesText(def) {
  if (def.type === 'bool') return 'true, false';
  if (def.type === 'select') return (def.options || []).map(([option]) => option).join(', ');
  return `integers ${def.min} to ${def.max}`;
}

// The value a number field's entry states, or null where the entry is not one the field offers
// (empty, not an integer, or outside its range). Nothing is rounded or clamped into the range.
function matrixNumberEntry(def, text) {
  return numberControlEntry(def, text);
}

// Halts on a row whose value its control does not offer, or whose enabled flag is not a checkbox
// state (CLAUDE.md, *Input/output contract*). A row whose key no def names is not checked: the
// load drops it, as a restore ignores a control id this build no longer has. Level's options are
// the active version's (`cardLevelOptions`), so the load checks them after its MoM 1.31 level
// migration.
function assertMatrixValuesOffered(state, source) {
  const offenders = [];
  for (const box of ['a', 'b', 'global']) {
    for (const row of state[box]) {
      const def = matrixPropertyDef(box, row.key);
      if (!def) continue;
      if (typeof row.enabled !== 'boolean') {
        offenders.push(`${box} ${row.key}: enabled=${JSON.stringify(row.enabled)} (offered: true, false)`);
      }
      if (!matrixValueOffered(def, row.value)) {
        offenders.push(`${box} ${row.key}=${JSON.stringify(row.value)} `
          + `(offered: ${matrixOfferedValuesText(def)})`);
      }
    }
  }
  if (offenders.length) {
    throw new TypeError(`${source} names ${offenders.length} value${offenders.length === 1 ? '' : 's'} `
      + `its control does not offer: ${offenders.join('; ')}.`);
  }
}

// All selectable properties for a given box (used by the search dropdown).
function matrixPropertyCandidates(box) {
  if (box === 'global') {
    const isRanged = activeMatrixMode === 'ranged';
    const version = document.getElementById('gameVersion').value;
    return MATRIX_GLOBAL_DEFS
      .filter(d => !d.shownWhen)
      .filter(d => !d.rangedOnly || isRanged)
      .filter(d => globalEnchantmentAllowedForVersion(d.key, version))
      .map(d => ({ key: d.key, label: d.label }));
  }
  const version = document.getElementById('gameVersion').value;
  const list = [
    { key: 'level',  label: 'Unit level' },
    { key: 'weapon', label: 'Weapon type' },
    { key: 'cityPosition', label: 'City position' },
    { key: 'damageTaken', label: 'Damage taken' },
  ];
  // Armor quality doesn't exist in MoM: `versionHasArmorQuality` (`ability_gating.js`) is the
  // rule's one home, shared with the card's row hiding and `applyVersionGating`.
  if (versionHasArmorQuality(version)) list.push({ key: 'armor', label: 'Armor type' });
  if (isMoM131Version(version)) {
    list.push({ key: 'heroRank', label: 'Hero rank' });
    for (const def of heroExtraControlDefs()) {
      list.push({ key: 'heroExtra_' + def.id, label: 'Extra hero ' + def.label });
    }
  }
  for (const abil of abilityUiDefs()) {
    if (abil.source !== 'enchantment') continue;
    // `abilityVersionGated` (`ability_gating.js`) is the gating test — the card's, and since
    // F261 the matrix's too. All three matrix sites call it, so a def the card hides cannot be
    // offered, read or rendered here.
    if (abilityVersionGated(abil, version)) continue;
    list.push({ key: abil.uiKey, label: abilityDisplayLabel(abil) });
  }
  return list;
}

function matrixDefaultValueForType(def) {
  if (def.type === 'bool') return true;
  if (def.type === 'select') {
    const opts = def.options || [];
    return opts.length > 1 ? opts[1][0] : (opts[0] ? opts[0][0] : null);
  }
  if (def.type === 'numcheck') return 1;
  if (def.type === 'num') {
    if (def.key === 'rangedDist') return 1;
    return 1;
  }
  return null;
}

function seedMatrixPropertyStateFromDOM() {
  const rows = { a: [], b: [], global: [] };
  for (const prefix of ['a', 'b']) {
    const levelEl  = document.getElementById(prefix + 'Level');
    const weaponEl = document.getElementById(prefix + 'Weapon');
    const armorEl  = document.getElementById(prefix + 'Armor');
    const cityPositionEl = document.getElementById(prefix + 'CityPosition');
    if (levelEl  && levelEl.value  !== 'normal') rows[prefix].push({ key: 'level',  enabled: true, value: levelEl.value });
    const hero = readCardHeroState(prefix);
    if (hero.rank !== DOS_HERO_RANKS[0].id) {
      rows[prefix].push({ key: 'heroRank', enabled: true, value: hero.rank });
    }
    for (const [id, value] of Object.entries(hero.extraTalents)) {
      rows[prefix].push({ key: 'heroExtra_' + id, enabled: true, value: String(value) });
    }
    if (weaponEl && weaponEl.value !== 'normal') rows[prefix].push({ key: 'weapon', enabled: true, value: weaponEl.value });
    if (armorEl  && armorEl.value  !== 'normal') rows[prefix].push({ key: 'armor',  enabled: true, value: armorEl.value });
    if (cityPositionEl && cityPositionEl.value !== 'outside') rows[prefix].push({ key: 'cityPosition', enabled: true, value: cityPositionEl.value });
    const damageTaken = parseInt(document.getElementById(prefix + 'Dmg').value, 10) || 0;
    if (damageTaken) rows[prefix].push({ key: 'damageTaken', enabled: true, value: damageTaken });
    for (const abil of abilityUiDefs()) {
      if (abil.source !== 'enchantment') continue;
      const val = getAbilityControlValue(prefix, abil);
      if (val === undefined) continue;
      if (!abilityValueIsActive(abil, val)) continue;
      rows[prefix].push({ key: abil.uiKey, enabled: true, value: val });
    }
  }
  for (const def of MATRIX_GLOBAL_DEFS) {
    const el = document.getElementById(def.key);
    if (!el) continue;
    if (def.type === 'bool') {
      if (el.checked) rows.global.push({ key: def.key, enabled: true, value: true });
    } else if (def.type === 'select') {
      if (el.value && el.value !== 'none') rows.global.push({ key: def.key, enabled: true, value: el.value });
    } else if (def.type === 'num') {
      const n = parseInt(el.value, 10) || 0;
      const seedDefault = def.key === 'rangedDist' ? 1 : 0;
      if (n !== seedDefault) rows.global.push({ key: def.key, enabled: true, value: n });
    }
  }
  assertMatrixValuesOffered(rows, 'The matrix state seeded from the card');
  matrixPropertyState = { ...rows, _seeded: true };
  saveMatrixPropertyState();
}

function ensureMatrixPropertyStateLoaded() {
  if (matrixPropertyState._seeded) return;
  const loaded = loadMatrixPropertyStateFromStorage();
  if (loaded) {
    matrixPropertyState = loaded;
    syncMatrixDependentRows();
  } else {
    seedMatrixPropertyStateFromDOM();
  }
}

// The Strategic defender row is shown when the matrix states a city, which belongs to the
// strategic defender (`globalsStateCity`, CLAUDE.md, *Rulings*), under the active version.
function matrixStrategicDefenderShown() {
  const globals = {};
  for (const key of Object.keys(CITY_STATING_GLOBALS)) {
    globals[key] = matrixGlobalValue(key);
  }
  return globalsStateCity(globals);
}

// Adds a `shownWhen` row, at its off value, where its predicate holds and it has none, and drops
// it where the predicate fails.
function syncMatrixDependentRows() {
  const version = document.getElementById('gameVersion').value;
  for (const def of MATRIX_GLOBAL_DEFS) {
    if (!def.shownWhen) continue;
    const shown = globalEnchantmentAllowedForVersion(def.key, version) && def.shownWhen();
    const rows = matrixPropertyState.global;
    const row = rows.find(r => r.key === def.key);
    if (shown && !row) rows.push({ key: def.key, enabled: true, value: matrixGlobalOffValue(def) });
    // A disabled row read as the off value; a shown one is required, so it states that value.
    if (shown && row && !row.enabled) Object.assign(row, { enabled: true, value: matrixGlobalOffValue(def) });
    if (!shown && row) rows.splice(rows.indexOf(row), 1);
  }
}

// Find a row in the given box by key.
function matrixPropertyRow(box, key) {
  return (matrixPropertyState[box] || []).find(r => r.key === key) || null;
}

// Read the effective value of a per-side select property.
function matrixSideSetting(prefix, key) {
  const def = matrixPropertyDef(prefix, key);
  const row = matrixPropertyRow(prefix, key);
  const defaultValue = def && def.type === 'select' && def.options && def.options[0]
    ? def.options[0][0] : (def && def.type === 'bool' ? false : 0);
  if (!row || !row.enabled) return defaultValue;
  return row.value ?? defaultValue;
}

// The custom axis keeps its card's native additions unless a matrix row overrides them.
// Roster axes start from the same empty additions as a fresh roster card. Mixed axes use
// universal increment choices; native legality belongs to dosHeroResolve for each hero.
function matrixHeroState(prefix, base) {
  const hero = base || defaultCardHeroState();
  const extraTalents = { ...hero.extraTalents };
  if (!isMoM131Version(document.getElementById('gameVersion').value)) {
    return { rank: hero.rank, extraTalents };
  }
  for (const def of heroExtraControlDefs()) {
    const row = matrixPropertyRow(prefix, 'heroExtra_' + def.id);
    if (!row) continue;
    const value = Number(matrixSideSetting(prefix, row.key));
    if (!Number.isInteger(value) || !def.options.some(([option]) => option === value)) {
      throw new TypeError(`Matrix hero extra '${def.id}'=${JSON.stringify(row.value)} names no control value.`);
    }
    if (value) extraTalents[def.id] = value;
    else delete extraTalents[def.id];
  }
  return { rank: matrixSideSetting(prefix, 'heroRank'), extraTalents };
}

// The value a global property states when it has no enabled row.
function matrixGlobalOffValue(def) {
  if (def.type === 'bool') return false;
  if (def.type === 'select') return def.options[0][0];
  if (def.key === 'rangedDist') return 1;
  return 0;
}

// Read the effective value of a global property.
//
// Restoration policy (U02): a saved global row is version-independent state, like a side
// enchantment row (`matrixEnchantmentValue` below). Switching version never rewrites
// `matrixPropertyState` but for a level MoM 1.31 does not offer
// (`migrateRetiredMoM131MatrixLevel`), and the load (`loadMatrixPropertyStateFromStorage`) runs
// without a version to test against, so a row for a global the active version withholds is kept, neither
// dropped nor a halt: its key is one this build has and its value is one the control offers in
// the versions that have it. It is read here as the off value and not rendered
// (`matrixPropertyRowShown`), and it comes back when a version offering it is chosen. A
// `shownWhen` row is the exception: it is derived, not restored, and follows its predicate under
// the active version (`syncMatrixDependentRows`). A key no def names halts rather than reading as
// off.
function matrixGlobalValue(key) {
  const def = MATRIX_GLOBAL_DEFS.find(d => d.key === key);
  if (!def) {
    throw new Error(`matrixGlobalValue: '${key}' is not a matrix global; expected one of `
      + MATRIX_GLOBAL_DEFS.map(d => d.key).join(', ') + '.');
  }
  if (!globalEnchantmentAllowedForVersion(key, document.getElementById('gameVersion').value)) {
    return matrixGlobalOffValue(def);
  }
  const row = matrixPropertyRow('global', key);
  if (!row || !row.enabled) return matrixGlobalOffValue(def);
  return row.value;
}

// The one place a matrix enchantment row becomes a card-state value. Both readers below go
// through it, so they cannot disagree about whether a row is active.
//
// The version filter has to live here rather than in the stored state. Switching version hides a
// row but never clears `matrixPropertyState`, so a row enabled under one version survives into
// the next and stays readable. The card needs no such filter because `applyVersionGating`
// (`card_state.js`) clears version-hidden controls, and a cleared checkbox reads unchecked; the
// matrix has no equivalent cleaning step, and inheriting the card's assumption without its
// cleaning would let a Warlord-only row reach DOS matrix runs, against INV-2.
//
// `abilityValueIsActive` is the card's own predicate, so routing through it also makes the two
// views agree on what "active" means rather than restating it a third time.
function matrixEnchantmentValue(prefix, abil, version) {
  if (abilityVersionGated(abil, version)) return undefined;
  const row = matrixPropertyRow(prefix, abil.uiKey);
  if (!row || !row.enabled) return undefined;
  if (!abilityValueIsActive(abil, row.value)) return undefined;
  return abil.type === 'bool' ? true : row.value;
}

// The matrix's enchantment rows in the shape a **card state's ability map** takes: one entry per
// control, keyed by `uiKey`, holding what the control would hold. Both roster and custom rows
// overlay this onto their source-preserving card state (F269.2, F271.4). It is deliberately not folded
// onto `calcKey`: a map keyed by `calcKey` cannot hold both the record's own value and the marked one for a key two controls name.
//
// One value reader serves both shapes: `matrixEnchantmentValue` decides whether a row is active
// and what it holds, so this and `matrixAppliedEnchantments` below cannot disagree about a row.
function matrixEnchantmentRows(prefix) {
  const rows = {};
  const version = document.getElementById('gameVersion').value;
  for (const abil of abilityUiDefs()) {
    if (abil.source !== 'enchantment') continue;
    const value = matrixEnchantmentValue(prefix, abil, version);
    if (value === undefined) continue;
    rows[abil.uiKey || abil.key] = value;
  }
  return rows;
}

// Build the card's enchantment-row shape for the "open this matchup on the
// card" action (`ui_matrix.js`). Both matrix calculation paths use `matrixEnchantmentRows`
// above, retaining control sources until the shared card projection.
function matrixAppliedEnchantments(prefix) {
  const result = {};
  const version = document.getElementById('gameVersion').value;
  for (const abil of abilityUiDefs()) {
    if (abil.source !== 'enchantment') continue;
    const value = matrixEnchantmentValue(prefix, abil, version);
    if (value === undefined) continue;
    result[abil.calcKey || abil.key] = value;
  }
  return result;
}

// True if the matrix state has the named enchantment row active for the given side.
//
// `enchKey` is the enchantment's own `key`, deliberately not its `calcKey`: several calcKeys have
// more than one contributing def, so answering through the map above would report a sibling's row
// (asking for `teleporting` would answer for Planewalking). The two callers name one row each.
function matrixHasActiveEnchantment(prefix, enchKey) {
  const abil = abilityUiDefs().find(a => a.source === 'enchantment' && a.key === enchKey);
  if (!abil) return false;
  const version = document.getElementById('gameVersion').value;
  return matrixEnchantmentValue(prefix, abil, version) !== undefined;
}

function ensureRequiredMatrixRows(box) {
  if (box !== 'global') return;
  if (activeMatrixMode !== 'ranged') return;
  const arr = matrixPropertyState.global;
  for (const def of MATRIX_GLOBAL_DEFS) {
    if (!def.requiredInRanged) continue;
    if (!arr.some(r => r.key === def.key)) {
      arr.push({ key: def.key, enabled: true, value: matrixDefaultValueForType(def) });
    }
  }
}

function isMatrixRowRequired(box, def) {
  return box === 'global'
    && (!!def.shownWhen || (def.requiredInRanged && activeMatrixMode === 'ranged'));
}

// Whether a stored row is drawn in its box under `version`. The version rules are the ones the
// candidate list and the readers ask: `globalEnchantmentAllowedForVersion` for a global,
// `abilityVersionGated` for an enchantment, `versionHasArmorQuality` for armor. A row not shown
// stays in the state (see `matrixGlobalValue`'s restoration policy).
function matrixPropertyRowShown(box, row, version) {
  const def = matrixPropertyDef(box, row.key);
  if (!def) return false;
  if (box === 'global') {
    if (def.rangedOnly && activeMatrixMode !== 'ranged') return false;
    return globalEnchantmentAllowedForVersion(def.key, version);
  }
  if (def.abil && abilityVersionGated(def.abil, version)) return false;
  if (def.hero && !isMoM131Version(version)) return false;
  if (row.key === 'armor' && !versionHasArmorQuality(version)) return false; // no armor in MoM
  return true;
}

// Render the editable list for one box.
function renderMatrixPropList(box) {
  ensureRequiredMatrixRows(box);
  if (box === 'global') syncMatrixDependentRows();
  const listId = box === 'a' ? 'matrixAttackerSettings'
              : box === 'b' ? 'matrixDefenderSettings'
              : 'matrixGlobalOptions';
  const list = document.getElementById(listId);
  if (!list) return;
  list.textContent = '';
  const version = document.getElementById('gameVersion').value;
  const rows = (matrixPropertyState[box] || [])
    .filter(row => matrixPropertyRowShown(box, row, version));
  if (!rows.length) {
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'None';
    list.appendChild(empty);
    updateMatrixDrawerBadges();
    return;
  }
  for (const row of rows) {
    const def = matrixPropertyDef(box, row.key);
    if (!def) continue;
    const required = isMatrixRowRequired(box, def);
    if (required) row.enabled = true;
    const li = document.createElement('li');
    li.className = 'matrix-prop-row';

    if (!required) {
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!row.enabled;
      cb.addEventListener('change', () => {
        row.enabled = cb.checked;
        labelSpan.classList.toggle('disabled', !row.enabled);
        saveMatrixPropertyState();
        void renderMatrixSnapshot();
      });
      li.appendChild(cb);
    }

    const labelSpan = document.createElement('span');
    labelSpan.className = 'matrix-prop-label';
    labelSpan.textContent = def.label;
    const tooltip = def.abil ? controlTooltip(def.abil, version)
      : box === 'global' ? globalControlTooltip(def.key, version)
        : def.heroExtra ? def.tooltip : conditionControlTooltip(
          ({ level: 'Level', heroRank: 'HeroRank', weapon: 'Weapon',
            cityPosition: 'CityPosition', damageTaken: 'Dmg' })[def.key], version);
    if (tooltip) labelSpan.dataset.tooltip = tooltip;
    if (def.heroExtra) labelSpan.dataset.tooltip = def.tooltip + '\n\n' + (def.heroExtra === 'casting'
      ? 'Extra casting skill above each hero’s fixed casting skill.'
      : 'Extra talent steps above each hero’s fixed talent: one adds the normal talent or '
        + 'upgrades a fixed normal talent to Super; two add a new Super talent. '
        + 'Combinations unavailable for a hero cannot be calculated.');
    if (labelSpan.dataset.tooltip) li.dataset.tooltip = labelSpan.dataset.tooltip;
    if (!row.enabled) labelSpan.classList.add('disabled');
    li.appendChild(labelSpan);

    if (def.type === 'select') {
      const sel = document.createElement('select');
      if (def.heroExtra) sel.dataset.tooltip = labelSpan.dataset.tooltip;
      for (const [val, lbl] of def.options || []) {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = lbl;
        if (val === row.value) opt.selected = true;
        sel.appendChild(opt);
      }
      sel.addEventListener('change', () => {
        row.value = sel.value;
        saveMatrixPropertyState();
        void renderMatrixSnapshot();
      });
      li.appendChild(sel);
    } else if (def.type === 'num' || def.type === 'numcheck') {
      const num = document.createElement('input');
      num.type = 'number';
      num.value = row.value;
      num.min = def.min;
      num.max = def.max;
      num.step = 1;
      // An entry the field does not offer is refused: the stored value stands and is shown again.
      const commit = () => {
        const entered = matrixNumberEntry(def, num.value);
        if (entered === null) {
          num.value = row.value;
          num.setCustomValidity(`Enter a whole number from ${def.min} to ${def.max}.`);
          num.reportValidity();
          return;
        }
        num.setCustomValidity('');
        row.value = entered;
        saveMatrixPropertyState();
        void renderMatrixSnapshot();
      };
      num.addEventListener('input', () => num.setCustomValidity(''));
      num.addEventListener('change', commit);
      li.appendChild(num);
    }

    if (!required) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'matrix-prop-del';
      del.title = 'Remove';
      del.textContent = '×';
      del.addEventListener('click', () => {
        const arr = matrixPropertyState[box];
        const idx = arr.indexOf(row);
        if (idx >= 0) arr.splice(idx, 1);
        saveMatrixPropertyState();
        renderMatrixPropList(box);
        void renderMatrixSnapshot();
      });
      li.appendChild(del);
    }

    list.appendChild(li);
  }
  updateMatrixDrawerBadges();
}

// Live active-count badge on the combined Settings & Filters panel tab.
// Counts property rows across the three settings lists plus each non-empty name
// filter textarea (0-2).
function updateMatrixDrawerBadges() {
  const badge = document.getElementById('matrixSideBadge');
  if (!badge) return;
  const settings = ['matrixAttackerSettings', 'matrixDefenderSettings', 'matrixGlobalOptions']
    .reduce((sum, id) => {
      const ul = document.getElementById(id);
      return sum + (ul ? ul.querySelectorAll('li.matrix-prop-row').length : 0);
    }, 0);
  const filters = ['matrixAttackerNameFilter', 'matrixDefenderNameFilter']
    .reduce((sum, id) => {
      const el = document.getElementById(id);
      return sum + (el && el.value.trim() ? 1 : 0);
    }, 0);
  const n = settings + filters;
  badge.textContent = String(n);
  badge.classList.toggle('zero', n === 0);
}

function renderAllMatrixPropLists() {
  document.getElementById('matrixExactTimeout').value = matrixExactTimeout();
  renderMatrixPropList('a');
  renderMatrixPropList('b');
  renderMatrixPropList('global');
}

function addMatrixProperty(box, key) {
  const def = matrixPropertyDef(box, key);
  if (!def) return;
  const arr = matrixPropertyState[box];
  if (arr.some(r => r.key === key)) return;
  arr.push({ key, enabled: true, value: matrixDefaultValueForType(def) });
  saveMatrixPropertyState();
  renderMatrixPropList(box);
  void renderMatrixSnapshot();
}

function initMatrixPropCombobox(box) {
  const searchId = box === 'a' ? 'matrixAPropSearch'
                : box === 'b' ? 'matrixBPropSearch'
                : 'matrixGlobalPropSearch';
  const listId = box === 'a' ? 'matrixAPropList'
              : box === 'b' ? 'matrixBPropList'
              : 'matrixGlobalPropList';
  const searchEl = document.getElementById(searchId);
  const listEl = document.getElementById(listId);
  if (!searchEl || !listEl) return;
  let activeIndex = -1;

  function availableOptions(query) {
    const taken = new Set((matrixPropertyState[box] || []).map(r => r.key));
    const q = query.trim().toLowerCase();
    return matrixPropertyCandidates(box)
      .filter(c => !taken.has(c.key))
      .filter(c => !q || c.label.toLowerCase().includes(q));
  }

  function render(query) {
    listEl.innerHTML = '';
    activeIndex = -1;
    const matches = availableOptions(query);
    if (!matches.length) { listEl.style.display = 'none'; return; }
    for (const c of matches) {
      const item = document.createElement('div');
      item.className = 'unit-dropdown-item';
      item.textContent = c.label;
      item.dataset.key = c.key;
      item.addEventListener('mousedown', e => {
        e.preventDefault();
        commit(c.key);
      });
      listEl.appendChild(item);
    }
    listEl.style.display = 'block';
  }

  function commit(key) {
    addMatrixProperty(box, key);
    searchEl.value = '';
    listEl.style.display = 'none';
    activeIndex = -1;
  }

  function updateActive() {
    const items = [...listEl.querySelectorAll('.unit-dropdown-item')];
    items.forEach((item, i) => item.classList.toggle('unit-dropdown-active', i === activeIndex));
    if (activeIndex >= 0 && items[activeIndex]) items[activeIndex].scrollIntoView({ block: 'nearest' });
  }

  searchEl.addEventListener('focus', () => render(searchEl.value));
  searchEl.addEventListener('input', () => render(searchEl.value));
  searchEl.addEventListener('blur', () => {
    setTimeout(() => { listEl.style.display = 'none'; activeIndex = -1; }, 150);
  });
  searchEl.addEventListener('keydown', e => {
    const items = [...listEl.querySelectorAll('.unit-dropdown-item')];
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = Math.min(activeIndex + 1, items.length - 1);
      updateActive();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = Math.max(activeIndex - 1, -1);
      updateActive();
    } else if (e.key === 'Enter') {
      const target = activeIndex >= 0 ? items[activeIndex] : items[0];
      if (target) {
        commit(target.dataset.key);
        searchEl.blur();
      }
    } else if (e.key === 'Escape') {
      listEl.style.display = 'none';
      searchEl.blur();
    }
  });
}

