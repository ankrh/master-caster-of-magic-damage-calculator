// --- UI Layer: unit selection and identity ---
// The per-version roster databases behind both unit comboboxes, and the identity controls —
// unit type, base race, special unit — that decide what a custom unit is.


const unitDatabases = {};

// Version dispatch for the roster. `VERSION_DATA` names all five engine versions, a restore
// rejects an id the page does not offer before anything reaches here (`restoredPageState`,
// `ui_state.js`), and `rosterRecordsForVersion` halts on an unmapped id rather than returning an empty roster
// (CLAUDE.md, *Architecture*: fail loud on out-of-range values).
// The records themselves are `rosterRecordsForVersion` (`card_state.js`, `data-scope="core"`), so
// the page and a caller with no controls read one roster for a version; this is the page's cache
// over it.
function loadUnitDatabase(version) {
  if (unitDatabases[version]) return unitDatabases[version];
  unitDatabases[version] = rosterRecordsForVersion(version);
  return unitDatabases[version];
}

const unitComboboxData = {};

// The roster picker's list under `version`: the records of `units` in category order, then by sort
// order or cost, as `{ id, name, cat, hero }`. Outpost settlers, the Floating Island and, in a
// version that offers no heroes (`dosHeroesOffered`, `dos_translate.js`), the heroes are not
// offered. The list is what a restore accepts (`ui_state.js`); the
// search dropdown (`initUnitCombobox`) and the matrix's roster rows (`matrixOffersRosterEntry`,
// `ui_matrix.js`) show it without its heroes.
function rosterPickerList(units, version) {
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
  const categoryOrder = [
    'Heroes',
    ...raceOrder,
    'Special',
    'Generic',
    'Life', 'Death', 'Chaos',
    'Nature', 'Sorcery', 'Arcane',
  ];

  const groups = {};
  for (const u of units) {
    if (u.abilities && u.abilities.includes('CreateOutpost')) continue;
    if (u.name === 'Floating Island') continue;
    if (u.category === 'Heroes' && !dosHeroesOffered(version)) continue;
    const cat = CAT_NORMALIZE[u.category] || u.category;
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(u);
  }

  // A bucket `categoryOrder` does not name would be skipped by the emit loop below, which would
  // remove its units from the picker and from the matrix rows built off the same flat list,
  // so it halts — CLAUDE.md, *Architecture*: fail loud on out-of-range values. The DOS roster's
  // category is the source's race column copied verbatim (`tools/parse_tweaker_unit_data.py`),
  // so this is the only place an unenumerated category is checked at all.
  const unordered = Object.keys(groups).filter(cat => !categoryOrder.includes(cat));
  if (unordered.length) {
    const detail = unordered
      .map(cat => `'${cat}' (${groups[cat].map(u => `[${u.id}] ${u.name}`).join(', ')})`)
      .join('; ');
    throw new Error(
      `rosterPickerList: roster category ${detail} of the '${version}' roster is named by no `
      + `entry in categoryOrder, so the picker would omit those units silently `
      + `(expected one of ${categoryOrder.join(', ')}).`);
  }

  const flatList = [];
  for (const cat of categoryOrder) {
    if (!groups[cat]) continue;
    for (const u of groups[cat].slice().sort((a, b) => {
      const k = a.sort_order !== undefined ? 'sort_order' : 'cost';
      return (a[k] || 0) - (b[k] || 0);
    })) {
      flatList.push({ id: String(u.id), name: u.name, cat, hero: !!u.isHero });
    }
  }
  return flatList;
}

// The picker of `selectId`'s side offers `units` (`rosterPickerList`) under the selected version.
function populateUnitDropdown(selectId, units) {
  const prefix = selectId[0];
  const hiddenEl = document.getElementById(selectId);
  const oldVal = hiddenEl.value;
  const flatList = rosterPickerList(units, document.getElementById('gameVersion').value);
  unitComboboxData[prefix] = flatList;
  hiddenEl.value = flatList.some(u => u.id === oldVal) ? oldVal : 'custom';
  syncUnitDisplay(prefix);
}

function syncUnitDisplay(prefix) {
  const hiddenEl = document.getElementById(prefix + 'Unit');
  const searchEl = document.getElementById(prefix + 'UnitSearch');
  if (!searchEl) return;
  // The clear button stands only while a roster unit is selected (`initUnitCombobox`).
  const clearEl = document.getElementById(prefix + 'UnitClear');
  if (clearEl) {
    clearEl.hidden = hiddenEl.value === 'custom';
    searchEl.classList.toggle('unit-search-clearable', !clearEl.hidden);
  }
  if (hiddenEl.value === 'custom') {
    searchEl.value = '';
  } else {
    // A hero a fixture selects in a version that offers none is not in the picker list
    // (`rosterPickerList`); it still shows its record's name.
    const version = document.getElementById('gameVersion').value;
    const u = (unitComboboxData[prefix] || []).find(u => u.id === hiddenEl.value)
      || (unitDatabases[version] || []).find(u => String(u.id) === hiddenEl.value);
    searchEl.value = u ? u.name : '';
  }
}

function initUnitCombobox(prefix) {
  const searchEl = document.getElementById(prefix + 'UnitSearch');
  const listEl = document.getElementById(prefix + 'UnitList');
  const hiddenEl = document.getElementById(prefix + 'Unit');
  let activeIndex = -1;

  function renderDropdown(query) {
    // A hero is not offered for selection; one a restore or a fixture selects still shows its name
    // (`syncUnitDisplay`).
    const allUnits = (unitComboboxData[prefix] || []).filter(u => !u.hero);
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

  // The clear button selects Custom as the dropdown's Custom item does.
  document.getElementById(prefix + 'UnitClear').addEventListener('click', () => {
    commitUnit('custom');
  });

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

// The realm colour of a unit: a Fantastic unit's realm race. A unit that is not Fantastic, a
// Fantastic unit of a mundane race and 'Fantastic, no realm' have none. A matrix unit label asks it
// of the identity its card states (`matrixIdentityTags`, `ui_matrix.js`), because the label is
// drawn before a worker prepares the unit.
const REALM_COLOURS = Object.freeze({ Life: 'life', Death: 'death', Chaos: 'chaos',
  Nature: 'nature', Sorcery: 'sorcery', Arcane: 'arcane' });

function unitRealmColour(fantastic, race) {
  return fantastic && Object.prototype.hasOwnProperty.call(REALM_COLOURS, race)
    ? REALM_COLOURS[race] : null;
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

// The `Base race / realm` select's options under the version (`versionBaseRaces`, `data.js`). The
// select keeps the race it held as `carriedBaseRace` (`data.js`) carries it into the version.
function populateBaseRaceOptions(prefix, version) {
  const select = identityControl(prefix, 'BaseRace');
  if (!select) return;
  const races = versionBaseRaces(version);
  const current = select.value;
  select.innerHTML = '';
  for (const race of races) {
    const option = document.createElement('option');
    option.value = race;
    option.textContent = race;
    select.appendChild(option);
  }
  select.value = carriedBaseRace(current, version);
}

function setIdentityControls(prefix, values = {}) {
  const hero = identityControl(prefix, 'BaseHero');
  const fantastic = identityControl(prefix, 'BaseFantastic');
  const race = identityControl(prefix, 'BaseRace');
  if (hero) hero.checked = !!values.isHero;
  if (fantastic) fantastic.checked = !!values.baseFantastic;
  if (race) {
    // A caller that names no race gets `DEFAULT_BASE_RACE`; one that spells the retired
    // `None / unaligned` value out halts. Assigning `''` to the select would leave it at
    // `selectedIndex` -1, which `readIdentityControls` reads back as a race this build does not
    // have.
    if (values.baseRace === '') {
      throw new TypeError(
        `Base identity for side ${prefix} states base race '', the retired 'None / unaligned' `
        + `value. A unit with no race of its own states '${DEFAULT_BASE_RACE}'.`);
    }
    const wanted = values.baseRace == null ? DEFAULT_BASE_RACE : values.baseRace;
    const offered = Array.from(race.options).map(option => option.value);
    if (!offered.includes(wanted)) {
      throw new TypeError(
        `Base identity for side ${prefix} states base race ${JSON.stringify(wanted)}, which `
        + `#${prefix}BaseRace does not offer (offered: ${offered.join(', ')}).`);
    }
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
    // A roster-only key is held by its roster card's select, and a custom card cannot pick it
    // (`specialUnitCustomAllowed`, `card_state.js`).
    if (specialUnitRosterOnly(version, def)) option.hidden = option.disabled = true;
    select.appendChild(option);
  }
  select.value = specialUnitAllowed(version, current, `#${prefix}SpecialUnit`) ? current : 'none';
  // A version whose custom card offers no special unit (MoM 1.31, CP 1.60, CoM 1) hides the row.
  select.closest('.card-row').classList.toggle('version-hidden',
    !Array.from(select.options).some(option => option.value !== 'none' && !option.hidden));
}

// The Level select's options under the version (`cardLevelOptions`, `card_state.js`), holding
// `value`. A value the version does not offer halts: each path into a version migrates a level it
// retires before it gets here (`migrateRetiredLevel`, `card_state.js`).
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

// The card's identity as side `prefix`'s controls state it. A roster card's is its record's, which
// the page state carries (`rosterCardIdentity`, `card_state.js`) and the identity controls only
// show; a custom card's is the four editable controls, with the display name the page state
// carries for it.
function cardIdentity(prefix) {
  const stated = pageState[prefix].identity;
  if (Number.isInteger(stated.templateId)) return { ...stated };
  const named = typeof stated.name === 'string' && stated.name ? { name: stated.name } : {};
  return { templateId: null, heroTypeId: null, ...readIdentityControls(prefix), ...named };
}

// The controls of side `prefix` that hold roster record part `part` (`ROSTER_RECORD_PARTS`,
// `card_state.js`) under `version`, less the ability grid's rows, which `updateTypeVisibility`
// locks (`ui_abilities.js`): an ability part's are the modern special block's rows mirroring the
// ability controls (`buildModernSpecialCard`, `ui_card.js`). Only controls the card has are named.
function rosterPartControls(prefix, part, version) {
  let ids;
  if (part === 'abilities') {
    ids = MODERN_SPECIAL_FIELDS
      .filter(([key]) => rosterRecordStatesAbility(abilityDefByKey(key), version))
      .flatMap(([key]) => [prefix + 'Modern_' + key, prefix + 'Modern_' + key + '_on']);
  } else if (part === 'dosSpecial') {
    ids = [prefix + 'DosSpecial', ...DOS_SPECIAL_CONSUMERS.map(key => prefix + 'DosFlag_' + key)];
  } else if (part === 'identity') {
    ids = ['BaseHero', 'BaseFantastic', 'BaseRace', 'SpecialUnit'].map(name => prefix + name);
  } else {
    const fields = rosterRecordCardFields().filter(field => (field.record || field.key) === part);
    if (!fields.length) throw new Error(`rosterPartControls: '${part}' names no card control.`);
    ids = fields.map(field => prefix + field.control);
  }
  return ids.map(id => document.getElementById(id)).filter(Boolean);
}

// The roster lock of side `prefix` under the page state `state`: a roster selection disables the
// controls of every part its record states (`ROSTER_RECORD_PARTS`, `card_state.js`). Those outside
// the ability grid are exactly the controls of the card's stat rows and special-value blocks,
// which `.roster-locked` presents as fixed facts (`ui_card.js`, `style.css`); the
// "Training and condition" rows are never locked. The Armor row's version visibility is
// `updateArmorVisibility`'s.
function refreshUnitLockDom(prefix, state) {
  const isCustom = state.selections[prefix] === 'custom';
  const panel = document.getElementById(prefix + 'Unit').closest('.panel');
  const locked = new Set(ROSTER_RECORD_PARTS
    .flatMap(part => rosterPartControls(prefix, part, state.version)));
  const presented = new Set(panel.querySelectorAll('.roster-locked input, .roster-locked select'));
  const unpresented = [...locked].filter(control => !presented.has(control));
  const unstated = [...presented].filter(control => !locked.has(control));
  if (unpresented.length || unstated.length) {
    throw new Error(`refreshUnitLockDom: the roster lock of side '${prefix}' differs from its `
      + `.roster-locked rows (locked outside them: ${unpresented.map(c => c.id).join(', ') || 'none'}; `
      + `in them, unlocked: ${unstated.map(c => c.id || c.outerHTML).join(', ') || 'none'}).`);
  }
  for (const control of locked) control.disabled = !isCustom;
  document.getElementById(prefix + 'Abilities').classList.toggle('locked', !isCustom);
  updateArmorVisibility(prefix, state);
}
