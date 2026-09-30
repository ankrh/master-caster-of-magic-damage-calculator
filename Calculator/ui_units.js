// --- UI Layer: unit selection and identity ---
// The per-version roster databases behind both unit comboboxes, and the identity controls —
// unit type, base race, special unit — that decide what a custom unit is.


const unitDatabases = {};
const unitBaseStats = {};
// Base identity of the selected unit per side. Predefined records include their active
// version-scoped source IDs; custom records are materialized at each calculation with null IDs.
// Display name remains alongside the identity because a few existing Warlord building gates
// still use it pending the template-based R8.3 conversion.
const unitIdentity = {};
let _activeVersion = null;
// True while applyState() is rewriting controls, so the recalc-triggered save hook
// (Task B) doesn't persist a half-applied blob. Declared here in Task A because
// applyState() needs it; Task B's save logic reads it.
let _restoring = false;

// Version dispatch for the roster. `VERSION_DATA` names all five engine versions, and
// `normalizeGameVersion` is what maps a retired or foreign id forward before anything reaches
// here. Returning an empty roster for an unmapped id used to leave the symptom as an empty
// unit dropdown with every other control still computing (CLAUDE.md, *Architecture*: fail loud
// on out-of-range values).
// The records themselves are `rosterRecordsForVersion` (`card_state.js`, `data-scope="core"`), so
// the page and a caller with no controls read one roster for a version; this is the page's cache
// over it.
function loadUnitDatabase(version) {
  if (unitDatabases[version]) return unitDatabases[version];
  unitDatabases[version] = rosterRecordsForVersion(version);
  return unitDatabases[version];
}

const unitComboboxData = {};

function populateUnitDropdown(selectId, units) {
  const prefix = selectId[0];
  const hiddenEl = document.getElementById(selectId);
  const oldVal = hiddenEl.value;

  const CAT_NORMALIZE = {
    'General': 'Generic', 'Dwarf': 'Dwarven',
    'Life Creatures': 'Life', 'Death Creatures': 'Death', 'Chaos Creatures': 'Chaos',
    'Nature Creatures': 'Nature', 'Sorcery Creatures': 'Sorcery', 'Arcane Creatures': 'Arcane',
  };
  const raceOrder = [
    'Barbarian', 'Gnoll', 'Halfling', 'High Elf', 'High Men', 'Klackon',
    'Lizardman', 'Nomad', 'Orc',
    'Beastmen', 'Dark Elf', 'Draconian', 'Dwarven', 'Troll',
    'Xuanyuan', 'Rakhshasa', 'Hawkmen', 'Goblin',
  ];
  // `Special` is race id 14 in the engine's own race table (`UNITS.INI`, `Race=`), sitting
  // between the named races and the realm ids the realm categories come from, and both roster
  // generators read it through that table rather than through the realm one. It is therefore a
  // non-race, non-realm bucket and belongs beside `Other`, after the races and before `Generic`.
  const categoryOrder = [
    'Heroes',
    ...raceOrder,
    'Other',
    'Special',
    'Generic',
    'Life', 'Death', 'Chaos',
    'Nature', 'Sorcery', 'Arcane',
  ];

  const groups = {};
  for (const u of units) {
    if (u.abilities && u.abilities.includes('CreateOutpost')) continue;
    if (u.name === 'Floating Island') continue;
    if (u.category === 'Heroes') continue;
    const cat = CAT_NORMALIZE[u.category] || u.category;
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(u);
  }

  // A bucket `categoryOrder` does not name used to be skipped by the emit loop below, which
  // removed its units from this combobox and from the matrix rows built off the same flat list,
  // with nothing raised — CLAUDE.md, *Architecture*: fail loud on out-of-range values. The DOS roster's
  // category is the source's race column copied verbatim (`tools/parse_tweaker_unit_data.py`),
  // so this is the only place an unenumerated category is checked at all.
  const unordered = Object.keys(groups).filter(cat => !categoryOrder.includes(cat));
  if (unordered.length) {
    const version = document.getElementById('gameVersion').value;
    const detail = unordered
      .map(cat => `'${cat}' (${groups[cat].map(u => `[${u.id}] ${u.name}`).join(', ')})`)
      .join('; ');
    throw new Error(
      `populateUnitDropdown: roster category ${detail} of the '${version}' roster is named by no `
      + `entry in categoryOrder, so #${selectId} would omit those units silently `
      + `(expected one of ${categoryOrder.join(', ')}).`);
  }

  const flatList = [];
  for (const cat of categoryOrder) {
    if (!groups[cat]) continue;
    for (const u of groups[cat].slice().sort((a, b) => {
      const k = a.sort_order !== undefined ? 'sort_order' : 'cost';
      return (a[k] || 0) - (b[k] || 0);
    })) {
      flatList.push({ id: String(u.id), name: u.name, cat });
    }
  }
  unitComboboxData[prefix] = flatList;

  hiddenEl.value = flatList.some(u => u.id === oldVal) ? oldVal : 'custom';
  syncUnitDisplay(prefix);
}

function syncUnitDisplay(prefix) {
  const hiddenEl = document.getElementById(prefix + 'Unit');
  const searchEl = document.getElementById(prefix + 'UnitSearch');
  if (!searchEl) return;
  if (hiddenEl.value === 'custom') {
    searchEl.value = '';
  } else {
    const u = (unitComboboxData[prefix] || []).find(u => u.id === hiddenEl.value);
    searchEl.value = u ? u.name : '';
  }
}

function initUnitCombobox(prefix) {
  const searchEl = document.getElementById(prefix + 'UnitSearch');
  const listEl = document.getElementById(prefix + 'UnitList');
  const hiddenEl = document.getElementById(prefix + 'Unit');
  let activeIndex = -1;

  function renderDropdown(query) {
    const allUnits = unitComboboxData[prefix] || [];
    const q = query.trim().toLowerCase();
    const showCustom = q === '' || 'custom'.includes(q);
    const matches = q === '' ? allUnits : allUnits.filter(u => u.name.toLowerCase().includes(q) || u.cat.toLowerCase().includes(q));

    listEl.innerHTML = '';
    activeIndex = -1;

    if (!showCustom && matches.length === 0) { listEl.style.display = 'none'; return; }

    if (showCustom) {
      const item = document.createElement('div');
      item.className = 'unit-dropdown-item';
      item.textContent = 'Custom';
      item.dataset.id = 'custom';
      item.addEventListener('mousedown', e => { e.preventDefault(); commitUnit('custom'); });
      listEl.appendChild(item);
    }

    let lastCat = null;
    for (const u of matches) {
      if (u.cat !== lastCat) {
        const header = document.createElement('div');
        header.className = 'unit-dropdown-cat';
        header.textContent = u.cat;
        listEl.appendChild(header);
        lastCat = u.cat;
      }
      const item = document.createElement('div');
      item.className = 'unit-dropdown-item';
      item.textContent = u.name;
      item.dataset.id = u.id;
      item.addEventListener('mousedown', e => { e.preventDefault(); commitUnit(u.id); });
      listEl.appendChild(item);
    }
    listEl.style.display = 'block';
  }

  function commitUnit(id) {
    hiddenEl.value = id;
    listEl.style.display = 'none';
    activeIndex = -1;
    syncUnitDisplay(prefix);
    hiddenEl.dispatchEvent(new Event('change'));
  }

  function updateActiveItem() {
    const items = [...listEl.querySelectorAll('.unit-dropdown-item')];
    items.forEach((item, i) => item.classList.toggle('unit-dropdown-active', i === activeIndex));
    if (activeIndex >= 0 && items[activeIndex]) items[activeIndex].scrollIntoView({ block: 'nearest' });
  }

  function selectSearchText() {
    if (searchEl.value) searchEl.select();
  }

  searchEl.addEventListener('focus', () => {
    renderDropdown(searchEl.value);
    selectSearchText();
  });
  searchEl.addEventListener('click', selectSearchText);
  searchEl.addEventListener('input', () => renderDropdown(searchEl.value));
  searchEl.addEventListener('blur', () => {
    setTimeout(() => {
      listEl.style.display = 'none';
      activeIndex = -1;
      syncUnitDisplay(prefix);
    }, 150);
  });
  searchEl.addEventListener('keydown', e => {
    const items = [...listEl.querySelectorAll('.unit-dropdown-item')];
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = Math.min(activeIndex + 1, items.length - 1);
      updateActiveItem();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = Math.max(activeIndex - 1, -1);
      updateActiveItem();
    } else if (e.key === 'Enter') {
      const target = activeIndex >= 0 ? items[activeIndex] : items[0];
      if (target) {
        commitUnit(target.dataset.id);
        searchEl.blur();
      }
    } else if (e.key === 'Escape') {
      listEl.style.display = 'none';
      syncUnitDisplay(prefix);
      searchEl.blur();
    }
  });
}

// --- Unit Application ---

// JS-side records for a roster unit (base stats + intrinsic identity). Shared by
// applyUnit and updateUnitLock's value-preserving restore path.
function setRosterUnitRecords(prefix, unit, version) {
  // `generic` is the whole record now. The stat fields beside it were a second copy of the roster
  // statement, and since `applyRosterUnit` (`card_state.js`) became that statement's one home
  // nothing read them: a copy that no longer answers any question is a copy that can only drift
  // (F260.4 found them dead, F260.6 removed them).
  assertRosterRecordStatable(unit, version);
  unitBaseStats[prefix] = { generic: unit.category === 'Generic' };
  // `rosterStoredIdentity` (`card_state.js`) is the one statement of what a record's stored
  // identity is, and `rosterCardIdentity` — the `identity` `applyRosterUnit` puts on the card
  // state — is built from it, so the map and the state cannot disagree about a record.
  unitIdentity[prefix] = rosterStoredIdentity(unit, version);
}

function identityControl(prefix, name) {
  return document.getElementById(prefix + name);
}

function readIdentityControls(prefix) {
  const hero = identityControl(prefix, 'BaseHero');
  const fantastic = identityControl(prefix, 'BaseFantastic');
  const race = identityControl(prefix, 'BaseRace');
  const special = identityControl(prefix, 'SpecialUnit');
  return {
    isHero: !!(hero && hero.checked),
    baseFantastic: !!(fantastic && fantastic.checked),
    baseRace: race ? race.value : DEFAULT_BASE_RACE,
    specialUnit: special ? special.value : 'none',
  };
}

function ensureBaseRaceOption(prefix, value) {
  const select = identityControl(prefix, 'BaseRace');
  if (!select || !value || Array.from(select.options).some(opt => opt.value === value)) return;
  const option = document.createElement('option');
  option.value = value;
  option.textContent = value;
  select.appendChild(option);
}

function setIdentityControls(prefix, values = {}) {
  const hero = identityControl(prefix, 'BaseHero');
  const fantastic = identityControl(prefix, 'BaseFantastic');
  const race = identityControl(prefix, 'BaseRace');
  if (hero) hero.checked = !!values.isHero;
  if (fantastic) fantastic.checked = !!values.baseFantastic;
  if (race) {
    // A caller that names no race gets `DEFAULT_BASE_RACE`; one that spells the retired
    // `None / unaligned` value out halts (F308). The halt rather than a second `|| DEFAULT`
    // substitution is what leaves `migrateRetiredIdentityBaseRace` (`ui_state.js`) the one home
    // for carrying that value forward: substituting here would make the migration untestable and
    // give the retired value two defaulting homes to drift apart. Assigning `''` to the select
    // would leave it at `selectedIndex` -1 anyway, which `readIdentityControls` reads back as a
    // race this build does not have, so silence is not on offer either.
    if (values.baseRace === '') {
      throw new TypeError(
        `Base identity for side ${prefix} states base race '', the retired 'None / unaligned' `
        + `value. A unit with no race of its own states '${DEFAULT_BASE_RACE}'.`);
    }
    const wanted = values.baseRace == null ? DEFAULT_BASE_RACE : values.baseRace;
    ensureBaseRaceOption(prefix, wanted);
    race.value = wanted;
  }
  const special = identityControl(prefix, 'SpecialUnit');
  if (special) {
    const wanted = specialUnitAllowed(document.getElementById('gameVersion').value,
      values.specialUnit, `Base identity for side ${prefix}`)
      ? (values.specialUnit || 'none') : 'none';
    special.value = wanted;
  }
}

function setIdentityControlsFromLegacy(prefix, unitType, race, specialUnit) {
  const match = /^fantastic_(life|death|chaos|nature|sorcery|arcane)$/.exec(unitType || '');
  setIdentityControls(prefix, {
    isHero: unitType === 'hero',
    baseFantastic: !!match,
    baseRace: race || (match ? match[1][0].toUpperCase() + match[1].slice(1) : DEFAULT_BASE_RACE),
    specialUnit: specialUnit || 'none',
  });
}

// The DOM writer for the identity a record implies. What that identity *is* is
// `rosterCardIdentity` (`card_state.js`), which is also the `identity` `applyRosterUnit` puts on
// the card state, so the controls and a control-free state state the same one.
function setIdentityControlsFromUnit(prefix, unit, version) {
  setIdentityControls(prefix, rosterCardIdentity(unit, version));
}

function setIdentityControlsDisabled(prefix, disabled) {
  for (const field of ['BaseHero', 'BaseFantastic', 'BaseRace', 'SpecialUnit']) {
    const control = identityControl(prefix, field);
    if (control) control.disabled = !!disabled;
  }
}

function unitTypeFromIdentityControls(prefix) {
  return legacyUnitTypeFromIdentity(readIdentityControls(prefix));
}

function syncLegacyUnitTypeControl(prefix, unitType) {
  const legacy = identityControl(prefix, 'Abil_unitType');
  if (legacy) legacy.value = unitType || unitTypeFromIdentityControls(prefix);
}

function populateSpecialUnitOptions(prefix, version, preferred) {
  const select = identityControl(prefix, 'SpecialUnit');
  if (!select) return;
  const current = preferred || select.value || 'none';
  select.innerHTML = '';
  const other = document.createElement('option');
  other.value = 'none';
  other.textContent = 'Other / no exception';
  select.appendChild(other);
  for (const def of SPECIAL_UNIT_DEFS) {
    if (!specialUnitAllowed(version, def.key)) continue;
    const option = document.createElement('option');
    option.value = def.key;
    option.textContent = def.label;
    select.appendChild(option);
  }
  select.value = specialUnitAllowed(version, current, `#${prefix}SpecialUnit`) ? current : 'none';
}

// The Level select's options under the version (`cardLevelOptions`, `card_state.js`), holding
// `value`. A value the version does not offer halts: each path into a version migrates a level it
// retires before it gets here (`migrateRetiredMoM131Level`).
function populateLevelOptions(prefix, version, value) {
  const select = document.getElementById(prefix + 'Level');
  const options = cardLevelOptions(version);
  if (!options.some(([option]) => option === value)) {
    throw new Error(`populateLevelOptions: #${prefix}Level='${value}' is not a level ${version} `
      + `offers (${options.map(([option]) => option).join(', ')}).`);
  }
  select.innerHTML = '';
  for (const [option, label] of options) {
    const el = document.createElement('option');
    el.value = option;
    el.textContent = label;
    select.appendChild(el);
  }
  select.value = value;
}

// The card's identity, read from the page into the one field the card state carries. Which of
// the two sources speaks is decided here rather than at calculation time: a stored record naming a
// template is a roster pick and is authoritative, and without one the unit is custom and the four
// editable controls state it. That choice is the DOM half of `rosterCardIdentity` and
// `customCardIdentity` (`card_state.js`), which is what a caller with no controls writes instead.
//
// No clamp and no version here, deliberately. The controls cannot hold a key the selected version
// disallows — `populateSpecialUnitOptions` rebuilds the option set per version and
// `setIdentityControls` clamps before writing — so re-asking would only bake a version into a card
// state F260.1 keeps version-free.
//
function cardIdentity(prefix) {
  const stored = unitIdentity[prefix] || {};
  const named = typeof stored.name === 'string' && stored.name ? { name: stored.name } : {};
  if (Number.isInteger(stored.templateId)) {
    return {
      templateId: stored.templateId,
      heroTypeId: Number.isInteger(stored.heroTypeId) ? stored.heroTypeId : null,
      isHero: !!stored.isHero,
      baseFantastic: !!stored.baseFantastic,
      // No `: ''` fallback: a record that states no race is out of range. Since F320 the halt is
      // `createUnitIdentity`'s own — it applies `statedBaseRace` like the card does — so an
      // absent race here takes `DEFAULT_BASE_RACE` and an explicit `''` stops. Substituting
      // anything here would pre-empt that one boundary (F308).
      baseRace: stored.baseRace,
      specialUnit: stored.specialUnit || 'none',
      ...named,
    };
  }
  return { templateId: null, heroTypeId: null, ...readIdentityControls(prefix), ...named };
}

// Write the complete card identity into the page record.
function setCardStateIdentityRecord(prefix, identity, version) {
  if (Object.prototype.toString.call(identity) !== '[object Object]') {
    throw new TypeError(
      `setCardStateIdentityRecord: side '${prefix}' states no identity `
      + `(got ${Object.prototype.toString.call(identity)}).`);
  }
  unitIdentity[prefix] = {
    ...createUnitIdentity({ ...identity, version }),
    ...(typeof identity.name === 'string' && identity.name ? { name: identity.name } : {}),
  };
}

function setCustomUnitIdentity(prefix, version, unitType, preserveEditableIdentity) {
  const previous = unitIdentity[prefix] || {};
  const stored = preserveEditableIdentity ? previous : {};
  const controls = readIdentityControls(prefix);
  unitIdentity[prefix] = {
    ...createCustomUnitIdentity(version, {
      isHero: controls.isHero,
      baseRace: controls.baseRace,
      baseFantastic: controls.baseFantastic,
      specialUnit: controls.specialUnit,
    }),
    specialUnit: controls.specialUnit || 'none',
    ...(stored.name ? { name: stored.name } : {}),
  };
  syncLegacyUnitTypeControl(prefix, unitType || unitTypeFromIdentityControls(prefix));
}

// CoM2/Warlord keep four conventional attack channels.  The card owns the editable
// boundary: a roster selection writes its source values here, while a custom modern
// unit reads the same named fields.  The old RTB pair remains exclusively for the
// DOS engines' shared special-value field.
function modernCardAttacks(prefix) {
  const version = document.getElementById('gameVersion').value;
  if (!isModernVersion(version)) return null;
  const value = suffix => document.getElementById(prefix + suffix).value;
  return modernAttackRecord({
    ranged: value('ModernRanged'),
    rangedType: value('ModernRangedType'),
    thrown: value('ModernThrown'),
    fireBreath: value('ModernFireBreath'),
    lightningBreath: value('ModernLightningBreath'),
  });
}

// The writer counterpart to `modernCardAttacks`, and the modern card's half of the boundary
// `setSharedSlotRangedType` (`ui_card.js`) already holds for the DOS shared slot. The projectile
// is assigned to a `<select>`, so a token the control does not offer left it holding `''` and
// `modernAttackRecord` read that back as `'none'` — the caller's statement erased. That put the
// halt F181 added out of reach of the producer the item was filed about: a fixture typo in a preset's
// `modernAttacks`. So the token is checked here, against the control's own option list, with the
// caller's source named (F181).
function applyModernAttackFields(prefix, attacks, source) {
  const channels = attacks || {};
  const set = (suffix, channel) => {
    const el = document.getElementById(prefix + suffix);
    if (el) el.value = channel && channel.strength || 0;
  };
  set('ModernRanged', channels.ranged);
  set('ModernThrown', channels.thrown);
  set('ModernFireBreath', channels.fireBreath);
  set('ModernLightningBreath', channels.lightningBreath);
  const type = document.getElementById(prefix + 'ModernRangedType');
  if (!type) return;
  const token = channels.ranged ? channels.ranged.type : 'none';
  const offered = Array.from(type.options).map(opt => opt.value);
  if (!offered.includes(token)) {
    throw new TypeError(
      `${source || 'applyModernAttackFields'}: the modern Ranged channel states projectile type `
      + `${JSON.stringify(token)}, which names no type the control offers `
      + `(${offered.join(', ')}). A channel with no projectile states 'none'.`);
  }
  type.value = token;
}

function clearUnitInnateLocks(prefix) {
  const abilCont = document.getElementById(prefix + 'Abilities');
  abilCont.querySelectorAll('.abil-unit-locked').forEach(item => {
    item.classList.remove('abil-unit-locked');
    item.querySelectorAll('input, select').forEach(inp => { inp.disabled = false; });
  });
}

// Mark active unit-ability items that are innate to a predefined unit.
function markUnitInnateLocks(prefix, abilValues) {
  for (const abil of abilityUiDefs()) {
    if (abil.source !== 'ability') continue;
    const val = abilValues[abil.key];
    if (!abilityValueIsActive(abil, val)) continue;
    const el = document.getElementById(abilityControlId(prefix, abil));
    if (!el) continue;
    const item = el.closest('.abil-item');
    if (!item) continue;
    item.classList.add('abil-unit-locked');
  }
}

function applyUnit(prefix, unitIndex) {
  const version = document.getElementById('gameVersion').value;
  const units = unitDatabases[version] || [];
  const unit = units.find(u => u.id === unitIndex);
  if (!unit) return;

  // The card's whole roster statement, computed before anything is written: `applyRosterUnit`
  // (`card_state.js`, `data-scope="core"`) is the pure twin of these writes, so the page and a
  // caller with no controls (F260.6) cannot state the same record differently. The DOS block
  // takes its byte and flags from the roster record and writes them directly to the card.
  const state = applyRosterUnit(collectCardState(prefix), unit, version);

  setRosterUnitRecords(prefix, unit, version);
  // One writer for both statements a card can carry. `applyRosterUnit` spreads the state it was
  // given, so the fields a roster selection does not decide — the loadout, city walls and the
  // enchantment rows — are written back at the values the card already held, which is why the
  // card and the state never disagree about them.
  writeCardStateToControls(prefix, state, rosterRecordLabel(unit));

  clearUnitInnateLocks(prefix);
  markUnitInnateLocks(prefix, parseAbilitiesFromUnit(unit));

  refreshAbilityFieldVisibility();
}

// applyValues=false is the state-restore path: rebuild the JS-side unit records and all
// lock styling for the current selection WITHOUT writing any field values, which on
// restore may be hand-edited (applyUnit would clobber them).
// Everything `updateUnitLock` does that writes no field value: the lock styling, the innate-ability
// marks the current selection implies, the legacy compact token
// and the loadout lock row. A caller that has already stated the whole card
// (`writeCardStateToControls`, `ui_card.js`) needs this half and must not have the other one, whose
// custom branch resets a locked Level or Weapon — a reset that on the preset path has already been
// applied, before the fixture's own level and weapon were written over it.
function refreshUnitLockDom(prefix) {
  const sel = document.getElementById(prefix + 'Unit');
  const isCustom = sel.value === 'custom';
  const version = document.getElementById('gameVersion').value;
  sel.closest('.panel').querySelector('.panel-fields').classList.toggle('locked', !isCustom);
  document.getElementById(prefix + 'Abilities').classList.toggle('locked', !isCustom);
  setIdentityControlsDisabled(prefix, !isCustom);
  clearUnitInnateLocks(prefix);
  if (!isCustom) {
    const unit = (unitDatabases[version] || []).find(u => u.id === parseInt(sel.value));
    if (unit) markUnitInnateLocks(prefix, parseAbilitiesFromUnit(unit));
  }
  syncLegacyUnitTypeControl(prefix);
  updateLoadoutLocks(prefix);
}

function updateUnitLock(prefix, applyValues = true) {
  const sel = document.getElementById(prefix + 'Unit');
  const fields = sel.closest('.panel').querySelector('.panel-fields');
  const abilContent = document.getElementById(prefix + 'Abilities');
  const isCustom = sel.value === 'custom';
  const version = document.getElementById('gameVersion').value;
  fields.classList.toggle('locked', !isCustom);
  abilContent.classList.toggle('locked', !isCustom);
  setIdentityControlsDisabled(prefix, !isCustom);

  if (!isCustom) {
    const units = unitDatabases[version] || [];
    const unit = units.find(u => u.id === parseInt(sel.value));
    if (applyValues) {
      const locks = loadoutLockState(prefix);
      if (locks.level) document.getElementById(prefix + 'Level').value = 'normal';
      if (locks.weapon) document.getElementById(prefix + 'Weapon').value = 'normal';
      applyUnit(prefix, parseInt(sel.value));
    } else if (unit) {
      setRosterUnitRecords(prefix, unit, version);
      setIdentityControlsFromUnit(prefix, unit, version);
      populateSpecialUnitOptions(prefix, version, specialUnitForRoster(version, unit));
    }
  } else {
    if (applyValues) {
      delete unitBaseStats[prefix];
    }
    // On restore, keep the identity/generic records applyFullState installed from the
    // blob (synthetic test units rely on them).
    populateSpecialUnitOptions(prefix, version);
    const preserveCustomIdentity = !applyValues;
    setCustomUnitIdentity(prefix, version, null, preserveCustomIdentity);
    updateCustomLevelState(prefix);
  }
  refreshUnitLockDom(prefix);
}

// Selection-time value resets for a custom unit whose type disallows a loadout
// (values a preset sets afterwards are re-applied by applyPreset, so they survive).
function updateCustomLevelState(prefix) {
  const sel = document.getElementById(prefix + 'Unit');
  if (sel.value !== 'custom') return;
  const locks = loadoutLockState(prefix);
  if (locks.level) document.getElementById(prefix + 'Level').value = 'normal';
  if (locks.weapon) document.getElementById(prefix + 'Weapon').value = 'normal';
  updateLoadoutLocks(prefix);
}

