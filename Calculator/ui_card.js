// --- UI Layer: the stat card ---
// Reads the panel controls into a card state, renders the modern and DOS special-value blocks
// beside them, and writes the derived stats back onto the card. Turning a card state into
// engine state is `dosTranslatePreparation` (`dos_translate.js`), which touches no DOM.

function cardNumberRange(el) {
  if (el.min === '' || el.max === '') {
    throw new Error(`Number control #${el.id} states no min and max.`);
  }
  return { min: Number(el.min), max: Number(el.max) };
}

const acceptedCardNumbers = new WeakMap();

// Programmatic writers (roster, preset, restore and Reset) finish by recalculating. Remember
// their current values too, so refusing the next entry cannot resurrect a previous unit's stat.
function rememberCardNumbers() {
  for (const el of document.querySelectorAll('#calcMain input[type="number"]')) {
    if (numberControlEntry(cardNumberRange(el), el.value) !== null) {
      acceptedCardNumbers.set(el, el.value);
      el.setCustomValidity('');
    }
  }
}

function cardNumberSnapshot(el) {
  if (numberControlEntry(cardNumberRange(el), el.value) !== null) return el.value;
  if (!acceptedCardNumbers.has(el)) {
    throw new Error(`Number control #${el.id} has no accepted value.`);
  }
  return acceptedCardNumbers.get(el);
}

function initCardNumberEntries() {
  const root = document.getElementById('calcMain');
  const isNumber = el => el.tagName === 'INPUT' && el.type === 'number';
  root.addEventListener('focusin', event => {
    const el = event.target;
    if (isNumber(el) && numberControlEntry(cardNumberRange(el), el.value) !== null) {
      acceptedCardNumbers.set(el, el.value);
      el.setCustomValidity('');
    }
  });
  // Capture runs before the special-value synchronizers and the calculation handlers. A
  // partial edit may remain in the field, but cannot reach them or the persisted snapshot.
  for (const type of ['input', 'change']) {
    root.addEventListener(type, event => {
      const el = event.target;
      if (!isNumber(el)) return;
      const range = cardNumberRange(el);
      if (numberControlEntry(range, el.value) !== null) {
        acceptedCardNumbers.set(el, el.value);
        el.setCustomValidity('');
        return;
      }
      event.stopImmediatePropagation();
      if (type === 'input') {
        el.setCustomValidity('');
        return;
      }
      el.value = cardNumberSnapshot(el);
      el.setCustomValidity(`Enter a whole number from ${range.min} to ${range.max}.`);
      el.reportValidity();
    }, true);
  }
}


// --- The card's DOM read ---
// Everything below reads controls and nothing else: what the projection then does with the
// values lives in `card_state.js`, which holds no DOM reference and is `data-scope="core"`.

// Read one side's controls into a card state — one entry per control, nothing merged, both
// engine families' fields present. What the controls hold, not what the engine translation wants.
function collectCardState(prefix) {
  const el = id => document.getElementById(id);
  // A card stat the calculation always needs: a card missing one is a broken page, not a default.
  const required = suffix => {
    const node = el(prefix + suffix);
    if (!node) {
      throw new Error(`collectCardState: the card for side '${prefix}' has no control `
        + `'${prefix + suffix}'.`);
    }
    return node.value;
  };
  const optional = suffix => (el(prefix + suffix) || {}).value;

  const abilities = {};
  for (const abil of abilityUiDefs()) {
    const val = getAbilityControlValue(prefix, abil);
    if (val === undefined) continue;
    abilities[cardStateAbilityUiKey(abil)] = val;
  }

  // The modern card's nine-value block. `on` is `null` for the entries whose def is not a
  // numcheck: they carry no tick box, so their value always counts.
  const modernSpecial = {};
  for (const [key] of MODERN_SPECIAL_FIELDS) {
    const input = el(prefix + 'Modern_' + key);
    if (!input) continue;
    const chk = el(prefix + 'Modern_' + key + '_on');
    modernSpecial[key] = { on: chk ? chk.checked : null, value: parseInt(input.value, 10) || 0 };
  }

  // The DOS shared special byte and the flags naming which effects read it.
  const magEl = el(prefix + 'DosSpecial');
  const dosFlags = {};
  for (const [key] of DOS_SPECIAL_CONSUMERS) {
    const chk = el(prefix + 'DosFlag_' + key);
    if (chk) dosFlags[key] = chk.checked;
  }

  return {
    prefix,
    abilities,
    modernSpecial,
    dosSpecial: {
      magnitude: magEl ? (parseInt(magEl.value, 10) || 0) : undefined,
      flags: dosFlags,
    },
    level: required('Level'),
    hero: readCardHeroState(prefix),
    weapon: required('Weapon'),
    armor: required('Armor'),
    figs: required('Figs'),
    atk: required('Atk'),
    rtb: required('Rtb'),
    def: required('Def'),
    res: required('Res'),
    hp: required('HP'),
    dmg: required('Dmg'),
    toBlkMod: required('ToBlkMod'),
    cityPosition: required('CityPosition'),
    // The DOS shared slot's type select. Absent on a card that has none, which states no type.
    rtbType: optional('RtbType'),
    // The modern card's four channels, raw. The projection nulls the whole record for a DOS
    // version and halts there on a field a modern version needs and the card does not carry.
    modernAttacks: {
      ranged: optional('ModernRanged'),
      rangedType: optional('ModernRangedType'),
      thrown: optional('ModernThrown'),
      fireBreath: optional('ModernFireBreath'),
      lightningBreath: optional('ModernLightningBreath'),
    },
    // Both To-Hit records; the projection states the version's.
    toHitMod: optional('ToHitMod'),
    hitChance: optional('HitChance'),
    hitMelee: optional('HitMelee'),
    hitRanged: optional('HitRanged'),
    hitThrown: optional('HitThrown'),
    hitBreath: optional('HitBreath'),
    // One identity, already resolved between the roster record and the editable controls
    // (`cardIdentity`, `ui_units.js`). A caller with no controls states the same field through
    // `rosterCardIdentity`, `customCardIdentity` or `presetIdentity` (`card_state.js`).
    identity: cardIdentity(prefix),
    generic: !!(unitBaseStats[prefix] && unitBaseStats[prefix].generic),
  };
}

// The battlefield-wide controls, plus the two per-side enchantments the opposing card reads.
// `overrides` is the ranged-mode pair the ranged matrix and the ranged-check probes supply in
// place of the page's own controls; both are globals, so this is where they land.
function collectGlobals(overrides) {
  const el = id => document.getElementById(id);
  const overrideValues = overrides || {};
  const perSide = { a: {}, b: {} };
  for (const def of crossSideEnchantmentDefs()) {
    for (const side of ['a', 'b']) {
      perSide[side][def.key] = !!getAbilityControlValue(side, def);
    }
  }
  return {
    version: el('gameVersion').value,
    nodeAura: el('nodeAura').value,
    wallOfFire: !!el('wallOfFire').checked,
    wallOfDarkness: !!el('wallOfDarkness').checked,
    cityWalls: el('cityWalls').value,
    strategicDefender: el('strategicDefender').value,
    realmWard: el('realmWard').value,
    spellWard: el('spellWard').value,
    heavenlyLight: !!el('heavenlyLight').checked,
    cloudOfShadow: !!el('cloudOfShadow').checked,
    trueLight: !!el('trueLight').checked,
    darkness: !!el('darkness').checked,
    chaosSurge: el('chaosSurge').value,
    chaosSurgeHeld: !!el('chaosSurgeHeld').checked,
    rangedCheck: overrideValues.rangedCheck !== undefined
      ? overrideValues.rangedCheck : !!el('rangedCheck').checked,
    rangedDist: overrideValues.rangedDist !== undefined
      ? overrideValues.rangedDist : el('rangedDist').value,
    warpReality: !!el('warpReality').checked,
    chaosConjunction: !!el('chaosConjunction').checked,
    hurricane: !!el('hurricane').checked,
    poxHost: !!el('poxHost').checked,
    blazingEyes: el('blazingEyes').value,
    perSide,
  };
}

// The writer counterpart. A modern-only projectile token has no spelling in the shared-slot
// select, so assigning one left the control holding a value no `<option>` offers — the blank the
// restore boundary now rejects (`ui_state.js`, `assertRestoredValuesAreOffered`). The modern card
// states those through its own selector, which the reader above prefers over this slot anyway. A
// token neither family has is a caller error rather than something to write blank.
//
// Which token the slot ends up holding is `sharedSlotTypeForToken` (`card_state.js`), so this
// writer and the pure roster statement resolve a projectile identically. What stays here is the
// check that the rendered control really offers what the rule produced: the rule reads the
// vocabulary constants `index.html`'s `<option>` list is built from, and a drift between the two
// must be loud rather than leave a select holding a value it does not offer.
function setSharedSlotRangedType(prefix, token, source) {
  const slot = document.getElementById(prefix + 'RtbType');
  const resolved = sharedSlotTypeForToken(
    token, document.getElementById('gameVersion').value, source);
  const offered = Array.from(slot.options).map(opt => opt.value);
  if (!offered.includes(resolved)) {
    throw new Error(
      `${source}: the shared slot resolves attack type '${token}' to '${resolved}', which #${prefix}`
      + `RtbType does not offer (${offered.join(', ')}).`);
  }
  slot.value = resolved;
}

// The control each card-state scalar is held in. The card state's field names and the control ids
// were spelled apart long before there was a card state, so the two vocabularies are related by
// this table and nowhere else — which is what lets the writer below walk the *reader's* field lists
// and halt on a field it has no control for.
const CARD_CONTROL_SUFFIX = {
  level: 'Level', weapon: 'Weapon', armor: 'Armor', figs: 'Figs', atk: 'Atk', rtb: 'Rtb',
  def: 'Def', res: 'Res', hp: 'HP', dmg: 'Dmg', toBlkMod: 'ToBlkMod', cityPosition: 'CityPosition',
  toHitMod: 'ToHitMod', hitChance: 'HitChance', hitMelee: 'HitMelee',
  hitRanged: 'HitRanged', hitThrown: 'HitThrown', hitBreath: 'HitBreath',
};

function cardControlSuffix(field) {
  const suffix = CARD_CONTROL_SUFFIX[field];
  if (!suffix) {
    throw new Error(`cardControlSuffix: the card state field '${field}' names no card control. `
      + 'A field the card state carries is a field the card writes, so either the control is '
      + 'missing from CARD_CONTROL_SUFFIX or the field does not belong on the state.');
  }
  return suffix;
}

// The values a card writes, without touching controls. Reset and the saved-state default diff
// consume this same projection; neither needs to render a temporary card to discover its values.
function cardStateControlValues(prefix, state, version, source) {
  const ids = {};
  const set = (suffix, value) => { ids[prefix + suffix] = String(value); };
  const hero = state.hero === undefined ? defaultCardHeroState() : copyCardHeroState(state.hero, source);
  for (const [id, value] of Object.entries(hero.extraTalents)) {
    const def = heroExtraControlDefs().find(def => def.id === id);
    if (!def || !Number.isInteger(value) || !def.options.some(([option]) => option === value)) {
      throw new TypeError(`${source}: hero extra '${id}'=${JSON.stringify(value)} names no control value.`);
    }
  }
  set('HeroRank', hero.rank);
  for (const def of heroExtraControlDefs()) {
    ids[heroExtraControlId(prefix, def.id)] = String(hero.extraTalents[def.id] || 0);
  }
  for (const field of [...REQUIRED_CARD_STATE_FIELDS,
    ...DOS_TO_HIT_FIELDS, ...MODERN_TO_HIT_FIELDS]) set(cardControlSuffix(field), state[field]);
  set('RtbType', sharedSlotTypeForToken(state.rtbType, version, source));
  const attacks = state.modernAttacks || {};
  for (const [field, suffix] of [['ranged', 'ModernRanged'], ['rangedType', 'ModernRangedType'],
    ['thrown', 'ModernThrown'], ['fireBreath', 'ModernFireBreath'],
    ['lightningBreath', 'ModernLightningBreath']]) set(suffix, attacks[field]);
  const identity = state.identity;
  ids[prefix + 'BaseHero'] = !!identity.isHero;
  ids[prefix + 'BaseFantastic'] = !!identity.baseFantastic;
  set('BaseRace', identity.baseRace == null ? DEFAULT_BASE_RACE : identity.baseRace);
  set('SpecialUnit', specialUnitAllowed(version, identity.specialUnit, source)
    ? (identity.specialUnit || 'none') : 'none');
  for (const abil of abilityUiDefs()) {
    Object.assign(ids, abilityControlValues(prefix, abil,
      state.abilities[cardStateAbilityUiKey(abil)], source));
  }
  for (const [key] of MODERN_SPECIAL_FIELDS) {
    const entry = (state.modernSpecial || {})[key];
    if (!entry) continue;
    set('Modern_' + key, entry.value);
    if (entry.on !== null) ids[prefix + 'Modern_' + key + '_on'] = !!entry.on;
  }
  if (state.dosSpecial) {
    set('DosSpecial', state.dosSpecial.magnitude);
    for (const [key] of DOS_SPECIAL_CONSUMERS) {
      if (state.dosSpecial.flags[key] !== undefined) {
        ids[prefix + 'DosFlag_' + key] = !!state.dosSpecial.flags[key];
      }
    }
  }
  return ids;
}

// The card's writer: the deliberate inverse of `collectCardState` above. Every control that read
// states one field, and this writes that field back to it — so `collectCardState` after this is a
// fixpoint over any state whose scalars are strings, which is what `applyRosterUnit` and
// `presetToCardState` (`card_state.js`) both produce. Value decisions do not live here; this
// function only moves them onto the page, which is what keeps the DOM path and the pure path from
// computing different units.
//
// The two JS-side facts the reader takes from the page's own maps are written too, because
// otherwise the round trip is lossy on exactly the fields F260.5 put on the state: the identity
// (`unitIdentity`, which carries the template ids and the display name a `<select>` cannot hold)
// and the roster `generic` flag (`unitBaseStats`).
//
// What does **not** round-trip, and why:
//
//  - **A non-string scalar.** `el.value = 5` reads back `'5'`. The fixpoint is over string-valued
//    states by construction, not over every object shaped like one.
//  - **A special-unit key the selected version disallows.** `setIdentityControls` clamps it to
//    `none`, exactly as the selector does. `customCardIdentity` (`card_state.js`) applies the same
//    clamp when a state is stated, so a state built by either producer is already clamped.
//  - **An ability value whose control this build does not render.** The reader skips a missing
//    control and so does the writer; the state keeps the key and the card never carries it.
//  - **A `num` def holding `true`.** The writer stores `1`, which the reader returns as `1`.
//    `presetAbilityValues` normalises fixture booleans, so no stated card state carries one.
function writeCardStateToControls(prefix, state, source) {
  const version = document.getElementById('gameVersion').value;
  const ids = cardStateControlValues(prefix, state, version, source);

  // Identity first: the option lists the base-race and special-unit selectors offer are
  // version-scoped and have to exist before the values are written, and the legacy compact token
  // is derived from the record.
  setCardStateIdentityRecord(prefix, state.identity, version);
  populateBaseRaceOptions(prefix, version);
  populateSpecialUnitOptions(prefix, version, state.identity.specialUnit);
  setIdentityControls(prefix, state.identity);
  syncLegacyUnitTypeControl(prefix, legacyUnitTypeFromIdentity(unitIdentity[prefix]));
  unitBaseStats[prefix] = { generic: !!state.generic };
  // The Level select's option list is version-scoped too.
  populateLevelOptions(prefix, version, state.level);
  refreshHeroControls(prefix, state.hero || defaultCardHeroState());

  setSharedSlotRangedType(prefix, state.rtbType, source);
  const attacks = state.modernAttacks || {};
  const type = document.getElementById(prefix + 'ModernRangedType');
  const offered = Array.from(type.options).map(opt => opt.value);
  if (!offered.includes(attacks.rangedType)) {
    throw new TypeError(
      `${source}: the modern Ranged channel states projectile type `
      + `${JSON.stringify(attacks.rangedType)}, which names no type #${prefix}ModernRangedType `
      + `offers (${offered.join(', ')}).`);
  }
  // The reader's required fields halt on a missing control; optional ability/special rows are
  // skipped just as the reader skips them. Every present control receives the common projection.
  const required = new Set(REQUIRED_CARD_STATE_FIELDS.map(field => prefix + cardControlSuffix(field)));
  for (const suffix of ['ModernRanged', 'ModernThrown', 'ModernFireBreath',
    'ModernLightningBreath']) required.add(prefix + suffix);
  for (const [id, value] of Object.entries(ids)) {
    const el = document.getElementById(id);
    if (!el) {
      if (required.has(id)) {
        throw new Error(`writeCardStateToControls: the card for side '${prefix}' has no control `
          + `'${id}' (${source}).`);
      }
      continue;
    }
    if (el.type === 'checkbox') el.checked = !!value;
    else el.value = value;
  }
}

// The battlefield-wide writer: the inverse of `collectGlobals`, minus the two fields no control of
// its own holds. `version` is the version selector, which a caller writes before anything else
// because the whole page is rebuilt around it; `perSide` is Eternal Night and Eye of Heaven, which
// are ability rows on the owning side's panel and are therefore written by
// `writeCardStateToControls`.
function globalsControlValues(globals) {
  return Object.fromEntries(REQUIRED_GLOBAL_FIELDS.filter(field => field !== 'version')
    .map(field => [field, globals[field]]));
}

function writeGlobalsToControls(globals) {
  for (const [id, value] of Object.entries(globalsControlValues(globals))) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`writeGlobalsToControls: the page has no control '${id}'.`);
    if (el.type === 'checkbox') el.checked = !!value; else el.value = value;
  }
}

// The two cards and the globals prepared through the engine port (`portPrepareCards`,
// `dos_run.js`, `data-scope="core"`): `collectCardState`/`collectGlobals` read the controls, and
// the port translates and prepares what they hold, as a caller that builds the card states
// without controls does. The card shows each stat's chain, so the preparation is traced unless
// `trace` is false.
function readCardPreparation(overrides, trace = true) {
  return portPrepareCards(collectCardState('a'), collectCardState('b'), collectGlobals(overrides),
    { trace });
}

// Both cards' prepared stat views, made without a click (`portPreparedStats`, `dos_run.js`):
// `{ supported: false, unsupported }`, or each side's displayed stats and their chains.
function readCardStats(overrides, trace = true) {
  return portPreparedStats(readCardPreparation(overrides, trace));
}

// The card the two prepared cards make (`dosNativeCard`, `dos_native.js`): both sides' stat views
// and the click the engine module resolves, or the reasons it is not computed.
function readCardClick(overrides) {
  return dosNativeCard(readCardPreparation(overrides));
}

// `hasConventionalRangedAttack` moved to `card_state.js` (`data-scope="core"`) with the preset
// applier, which is a fourth asker and may not reach a page symbol.

// The ability control stays the stored state (unit rosters, presets and state restore all
// write it), so the two copies mirror each other in both directions.
function syncModernSpecialCard(prefix) {
  for (const [key] of MODERN_SPECIAL_FIELDS) {
    const source = document.getElementById(prefix + 'Abil_' + key);
    const target = document.getElementById(prefix + 'Modern_' + key);
    if (source && target) target.value = source.value || 0;
    const sourceChk = document.getElementById(prefix + 'Abil_' + key + '_on');
    const targetChk = document.getElementById(prefix + 'Modern_' + key + '_on');
    if (sourceChk && targetChk) targetChk.checked = sourceChk.checked;
  }
}

// In CoM2 & Warlord these nine values get their own two-column block on the stat card, so the
// ability-section rows would be a second control for the same number: hide them there. The
// ability controls stay in the DOM and keep holding the state — the card mirrors them.
// `abil-duplicate` is deliberately not `abil-hidden`, which updateAbilityVisibility owns.
function updateModernSpecialDuplicates(modern) {
  const keys = new Set(MODERN_SPECIAL_FIELDS.map(([key]) => key));
  document.querySelectorAll('.abil-item').forEach(item => {
    if (keys.has(item.dataset.abilKey)) item.classList.toggle('abil-duplicate', modern);
  });
}

function syncModernSpecialAbility(prefix, key) {
  const card = document.getElementById(prefix + 'Modern_' + key);
  const abil = document.getElementById(prefix + 'Abil_' + key);
  if (card && abil) abil.value = card.value;
  const cardChk = document.getElementById(prefix + 'Modern_' + key + '_on');
  const abilChk = document.getElementById(prefix + 'Abil_' + key + '_on');
  if (cardChk && abilChk) abilChk.checked = cardChk.checked;
}

function buildModernSpecialCard(prefix) {
  const fields = document.querySelector('#panel' + (prefix === 'a' ? 'A' : 'B') + ' .panel-fields');
  // Two label+input pairs per row (four grid columns) — nine gaze/touch/special values would
  // otherwise cost nine full-width rows in the stat grid.
  const grid = document.createElement('div');
  grid.className = 'modern-special-grid modern-special version-hidden';
  fields.append(grid);
  for (const [key, label] of MODERN_SPECIAL_FIELDS) {
    const id = prefix + 'Modern_' + key;
    const def = abilityDefByKey(key);
    // Column 1 of each pair: the on/off checkbox (numcheck entries only) beside the label,
    // matching the ability row this replaces.
    const cell = document.createElement('span');
    cell.className = 'modern-special-label';
    if (def && def.tooltip) cell.dataset.tooltip = controlTooltip(def, document.getElementById('gameVersion').value);
    cell.dataset.tooltipAbilityKey = key;
    if (def && def.type === 'numcheck') {
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.id = id + '_on';
      chk.addEventListener('change', () => syncModernSpecialAbility(prefix, key));
      cell.appendChild(chk);
    }
    const lbl = document.createElement('label');
    lbl.htmlFor = id;
    lbl.textContent = label;
    cell.appendChild(lbl);
    const input = document.createElement('input');
    input.id = id;
    input.type = 'number'; input.min = '-50'; input.max = '50'; input.value = '0';
    if (def && def.tooltip) input.dataset.tooltip = controlTooltip(def, document.getElementById('gameVersion').value);
    input.dataset.tooltipAbilityKey = key;
    input.addEventListener('input', () => syncModernSpecialAbility(prefix, key));
    input.addEventListener('change', () => syncModernSpecialAbility(prefix, key));
    grid.append(cell, input);
    const source = document.getElementById(prefix + 'Abil_' + key);
    if (source) source.addEventListener('input', () => syncModernSpecialCard(prefix));
    if (source) source.addEventListener('change', () => syncModernSpecialCard(prefix));
    const sourceChk = document.getElementById(prefix + 'Abil_' + key + '_on');
    if (sourceChk) sourceChk.addEventListener('change', () => syncModernSpecialCard(prefix));
  }
}
// --- DOS shared special-value block ---
// The record model this block renders — which effects consume the shared `Spec_Att_Attrib`
// byte, with what sign, and how `ranged_type` selects the gazes — lives in `dos_translate.js`
// with its citations. This file builds the controls and marshals their state into it.

// Mirror of updateModernSpecialDuplicates: in the DOS versions these values are on the card,
// so their ability rows would be a second control for the same state.
function updateDosSpecialDuplicates(dos) {
  const keys = new Set(DOS_SPECIAL_CONSUMERS.map(([key]) => key));
  // The gazes have no control at all in the DOS versions: the slot's type selects them and
  // the special value is their modifier, so an editable row would be a third source.
  for (const key of DOS_GAZE_KEYS) keys.add(key);
  document.querySelectorAll('.abil-item').forEach(item => {
    if (keys.has(item.dataset.abilKey)) item.classList.toggle('abil-duplicate-dos', dos);
  });
}

function dosSpecialControlTooltip(version) {
  if (!isMoM131Version(version)) return UNPORTED_CONTROL_TOOLTIP;
  const common = 'The unit type’s shared special-value byte.\n'
    + 'Touch riders and gazes use its negative magnitude as a save modifier;\n'
    + 'Holy Bonus and Res. to all use it as their bonus.\n';
  return common + 'Poison copies it to its repeat count at combat load,\n'
    + 'then clears the value other effects read, except on Multiple Gaze.\n'
    + 'Dispel Evil and Destruction use fixed modifiers instead.';
}

function buildDosSpecialCard(prefix) {
  const fields = document.querySelector('#panel' + (prefix === 'a' ? 'A' : 'B') + ' .panel-fields');
  const grid = document.createElement('div');
  grid.className = 'dos-special-grid dos-special-attack';
  // Directly under the shared strength/type slot, because the magnitude is that attack's
  // parameter as much as the touch riders' — placing it at the end of the card would hide
  // the connection the record makes.
  const anchor = document.getElementById(prefix + 'RtbMod');
  fields.insertBefore(grid, anchor ? anchor.nextSibling : null);

  const magTip = dosSpecialControlTooltip(document.getElementById('gameVersion').value);
  const magLabelCell = document.createElement('span');
  magLabelCell.className = 'dos-special-label dos-special-magnitude';
  magLabelCell.dataset.tooltip = magTip;
  const magLabel = document.createElement('label');
  magLabel.htmlFor = prefix + 'DosSpecial';
  magLabel.textContent = 'Special value';
  magLabelCell.appendChild(magLabel);
  const magInput = document.createElement('input');
  magInput.id = prefix + 'DosSpecial';
  magInput.type = 'number'; magInput.min = '0'; magInput.max = '50'; magInput.value = '0';
  magInput.className = 'dos-special-magnitude';
  magInput.dataset.tooltip = magTip;
  grid.append(magLabelCell, magInput);

  for (const [key, label] of DOS_SPECIAL_CONSUMERS) {
    grid.append(buildDosFlagCell(prefix, key, label));
  }

}

function buildDosFlagCell(prefix, key, label) {
  const def = abilityDefByKey(key);
  const cell = document.createElement('span');
  cell.className = 'dos-special-label';
  if (def && def.tooltip) cell.dataset.tooltip = controlTooltip(def, document.getElementById('gameVersion').value);
  cell.dataset.tooltipAbilityKey = key;
  const chk = document.createElement('input');
  chk.type = 'checkbox';
  chk.id = prefix + 'DosFlag_' + key;
  const lbl = document.createElement('label');
  lbl.htmlFor = chk.id;
  lbl.textContent = label;
  cell.append(chk, lbl);
  return cell;
}

// --- Modified Display ---

// The tooltip controller is initialized after the first calculation. Until then this is a no-op;
// afterwards it keeps a tooltip already open on a calculated output synchronized with that
// output's dynamic trace.
let refreshVisibleTooltipForElement = () => {};

// The chain presentation, for both kinds of chain the engine port publishes: a card stat's, read
// back from the write log (`dosStatChains`, `dos_run.js`), and a rider histogram's effective
// resistance or defense, read back from the native trace of the attack routine that computed it
// (`dosNativeClickChains`, `dos_native.js`; `renderRiderPanels`, `ui.js`).
function formatTraceValue(value, trace) {
  if (value === '' || value === null || value === undefined) return 'Not set';
  if (trace && trace.unit === 'percent') return String(value) + '%';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

// One chain. Writes are grouped under the calls that made them: the routine path below the calls
// every write of the chain shares, each routine numbered where the chain holds more than one of
// its calls. Each write is the reconstruction address its site names, and the value before and
// after it. A stat chain starts from the editable base and ends on the displayed result; a rider
// chain names its own two ends (`baseLabel`, `resultLabel`).
function formatWriteChainTooltip(chain) {
  const lines = [(chain.baseLabel || 'Editable base') + ': ' + formatTraceValue(chain.base, chain)];
  const routed = chain.entries.filter(entry => !entry.site.startsWith('stated:'));
  let shared = routed.length ? Math.min(...routed.map(entry => entry.calls.length)) - 1 : 0;
  for (let depth = 0; depth < shared; depth++) {
    const id = routed[0].calls[depth];
    if (!routed.every(entry => entry.calls[depth] === id)) { shared = depth; break; }
  }
  const callsOf = new Map();
  for (const entry of routed) {
    entry.stack.forEach((name, depth) => {
      if (!callsOf.has(name)) callsOf.set(name, []);
      const ids = callsOf.get(name);
      if (!ids.includes(entry.calls[depth])) ids.push(entry.calls[depth]);
    });
  }
  let heading = null;
  for (const entry of chain.entries) {
    const change = formatTraceValue(entry.from, chain) + ' → ' + formatTraceValue(entry.to, chain);
    if (entry.site.startsWith('stated:')) {
      heading = null;
      lines.push('Stated by ' + entry.site.slice('stated:'.length) + ': ' + change);
      continue;
    }
    const path = entry.stack.slice(shared).map((name, k) => {
      const ids = callsOf.get(name);
      return ids.length > 1 ? `${name} (call ${ids.indexOf(entry.calls[shared + k]) + 1})` : name;
    }).join(' › ');
    if (path !== heading) {
      lines.push(path + ':');
      heading = path;
    }
    lines.push('  ' + entry.site.slice(entry.site.indexOf(':') + 1) + ': ' + change);
  }
  lines.push((chain.resultLabel || 'Displayed result') + ': '
    + formatTraceValue(chain.result, chain));
  return lines.join('\n');
}

// Show one final calculated value next to each editable base stat, with its chain. The value and
// the chain both come from the engine port's write log; the UI only formats them. A click the
// port does not execute has no chains, and shows no value. Loading alone does not
// mark a stat: the chain records whether its displayed value changed after loading.
function updateModifiedDisplay(prefix, stats) {
  const traces = (stats && stats.modifierTraces) || {};

  function showTrace(id, trace) {
    const el = document.getElementById(id);
    if (!el) return;
    if (trace && trace.modified) {
      el.textContent = formatTraceValue(trace.result, trace);
      el.dataset.tooltip = formatWriteChainTooltip(trace);
      el.classList.add('visible');
      el.tabIndex = 0;
    } else {
      el.textContent = '';
      delete el.dataset.tooltip;
      el.classList.remove('visible');
      el.removeAttribute('tabindex');
    }
    refreshVisibleTooltipForElement(el);
  }

  showTrace(prefix + 'FantasticMod', traces.fantastic);
  showTrace(prefix + 'RaceMod', traces.race);
  showTrace(prefix + 'FigsMod', traces.figures);
  showTrace(prefix + 'AtkMod', traces.melee);
  showTrace(prefix + 'RtbMod', traces.sharedAttack);
  showTrace(prefix + 'DefMod', traces.defense);
  showTrace(prefix + 'ResMod', traces.resistance);
  showTrace(prefix + 'HPMod', traces.hits);

  // The DOS rows project the melee and the shared secondary chance, both from the one To hit; the
  // modern rows project the record's five To-Hit fields, each channel row resolving the common
  // value plus its own modifier.
  showTrace(prefix + 'ToHitMeleeMod', traces.toHitMelee);
  showTrace(prefix + 'ToHitRtbDisp', traces.toHitShared);
  showTrace(prefix + 'HitChanceDisp', traces.toHitCommon);
  showTrace(prefix + 'HitMeleeDisp', traces.toHitMelee);
  showTrace(prefix + 'HitRangedDisp', traces.toHitRanged);
  showTrace(prefix + 'HitThrownDisp', traces.toHitThrown);
  showTrace(prefix + 'HitBreathDisp', traces.toHitBreath);
  showTrace(prefix + 'ToBlkModDisp', traces.toBlock);

  const modernTraces = traces.modernAttacks || {};
  const modernOutputs = {
    ranged: 'ModernRangedMod',
    thrown: 'ModernThrownMod',
    fireBreath: 'ModernFireBreathMod',
    lightningBreath: 'ModernLightningBreathMod',
  };
  for (const [key, id] of Object.entries(modernOutputs)) {
    showTrace(prefix + id, modernTraces[key]);
  }
}
