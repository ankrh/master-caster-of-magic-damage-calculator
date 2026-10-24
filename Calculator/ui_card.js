// --- UI Layer: the stat card ---
// Builds the card panels and the globals frame, writes a card state and the globals into their
// controls and reads them back, renders the modern and DOS special-value blocks beside them, and
// writes the derived stats onto the card. Turning a card state into engine state is
// `dosNativePreparation` (`dos_prepare.js`), which touches no DOM.

// A number control's range as its attributes state it: a `step` other than 1 is the registry's
// (`numberControlEntry`, `fields.js`).
function cardNumberRange(el) {
  if (el.min === '' || el.max === '') {
    throw new Error(`Number control #${el.id} states no min and max.`);
  }
  const step = el.step === '' ? 1 : Number(el.step);
  return { min: Number(el.min), max: Number(el.max), ...(step === 1 ? {} : { step }) };
}

// --- The card panels and the globals frame ---
// Built once, before the ability panels (`buildAbilitiesUI`), from the field registry
// (`CARD_FIELDS`, `GLOBAL_FIELDS`, `fields.js`): each field's control offers the type, the values
// and the off value its row states. A card row's label and description are written here; a
// global's are its control table's, written on a version switch (`refreshControlLabels`,
// `refreshControlTooltips`, `ui_abilities.js`).

// A registry field's control: a checkbox, a select of its options, or a number input of its range,
// at its off value. `attrs` is further markup for the element.
function fieldControlHtml(field, id, attrs = '') {
  const at = attrs ? ' ' + attrs : '';
  const off = fieldOffValue(field);
  if (field.type === 'bool') return `<input type="checkbox" id="${id}"${at}>`;
  if (field.type === 'num') {
    const step = field.step === undefined ? '' : ` step="${field.step}"`;
    return `<input type="number" id="${id}"${at} min="${field.min}" max="${field.max}"${step} value="${off}">`;
  }
  const hidden = new Set(field.hidden || []);
  const options = field.options.map(([value, label]) => `<option value="${escHtmlAttr(value)}"`
    + `${value === off ? ' selected' : ''}${hidden.has(value) ? ' hidden' : ''}>`
    + `${escHtmlAttr(label)}</option>`).join('');
  return `<select id="${id}"${at}>${options}</select>`;
}

// The globals frame's rows, in order, each by its key (a global's `frame`, `GLOBAL_FIELDS`) and
// its visible label. A row shows its globals in the registry's order.
const GLOBALS_FRAME_ROWS = Object.freeze([
  Object.freeze({ key: 'attack', label: 'Attack' }),
  Object.freeze({ key: 'battlefield', label: 'Battlefield' }),
  Object.freeze({ key: 'city', label: 'City' }),
]);

// One global's control and its label, in a wrapper `#<key>Field` the visibility pass hides
// (`updateGlobalEnchantmentVisibility`). The label's text is the version's
// (`data-global-label`, `refreshControlLabels`), in the normal text colour; a realm spell's
// wrapper carries its realm's stripe, as the card's realm subgroups do.
function globalControlHtml(field) {
  const realm = field.realm ? ` data-realm="${field.realm}"` : '';
  const label = `<span data-global-label="${field.key}"></span>`;
  if (field.type === 'bool') {
    return `<label class="check-label" id="${field.key}Field"${realm}>`
      + `${fieldControlHtml(field, field.key)} ${label}</label>`;
  }
  return `<span class="field-group" id="${field.key}Field"${realm}><label for="${field.key}">${label}:</label>`
    + fieldControlHtml(field, field.key, field.type === 'select' ? 'class="enchant-row-select"' : '')
    + '</span>';
}

// Halts on a global whose `frame` names no row, or on a row whose globals the registry does not
// state contiguously in the rows' order.
function buildGlobalsFrame() {
  const rowKeys = GLOBALS_FRAME_ROWS.map(row => row.key);
  const order = GLOBAL_FIELDS.map(field => rowKeys.indexOf(field.frame));
  GLOBAL_FIELDS.forEach((field, index) => {
    if (order[index] < 0) {
      throw new Error(`buildGlobalsFrame: global '${field.key}' names no frame row.`);
    }
    if (index && order[index] < order[index - 1]) {
      throw new Error(`buildGlobalsFrame: global '${field.key}' is out of its row's order.`);
    }
  });
  document.getElementById('globalsFrame').innerHTML = GLOBALS_FRAME_ROWS.map(row =>
    `<div class="enchant-row" id="globalsRow_${row.key}">`
    + `<span class="globals-row-label">${row.label}</span>`
    + '<div class="globals-row-controls">'
    + GLOBAL_FIELDS.filter(field => field.frame === row.key).map(globalControlHtml).join('')
    + '</div></div>').join('');
}

const CARD_PANEL_HEADINGS = Object.freeze({ a: 'Attacker', b: 'Defender' });

// One side's card panel: the unit selector, then one table of rows. Every row has the same
// columns (`--row-columns`, `style.css`, *Unit cards*): the name, the editable base, the calculated
// value and a slot for a "no effect" mark. The stat rows a roster selection locks
// (`refreshUnitLockDom`) come first, under their column headings; then the "Training and
// condition" rows no roster selection locks, among them a slot for the ability rows stating the
// unit's own record (`placeAbilityItems`, `ui_abilities.js`); then the ability and enchantment
// groups (`buildAbilitiesUI`). Its controls' ids are the side prefix and the field's control
// (`CARD_FIELDS`); the identity controls' options are the version's (`populateBaseRaceOptions`,
// `populateSpecialUnitOptions`, `ui_units.js`), as are the Level's (`populateLevelOptions`) and
// the hero rank's (`buildHeroControls`). A row's description is its label's `data-tooltip`; Base
// race / realm, City position, Level, Hero rank, Weapon Type, Armor and Damage Taken take theirs
// from the condition descriptions, the Ranged/special type and strength theirs from
// `rangedSpecialTooltip`, and Hero, Fantastic and the chance rows theirs from `cardRowTooltip`
// (`refreshControlTooltips`, `ui_abilities.js`).
const CARD_BASE_HEADING_TOOLTIP = 'The unit type’s own value, before any modifier.\n'
  + 'Editable on a custom card; a roster unit shows its record’s.\n'
  + 'A chance per die starts from the game’s fixed 30%.';
const CARD_MODIFIED_HEADING_TOOLTIP = 'The value after enchantments, levels and battlefield effects.\n'
  + 'Hover a value for the changes that produced it.\n'
  + 'Attack-specific modifiers, such as Armor Piercing or Large Shield,\n'
  + 'appear in each attack’s histogram tooltip instead.';
const MODERN_RANGED_TOOLTIP = 'CoM2 &amp; Warlord: independent conventional ranged channel.&#10;Choose its projectile type and enter strength (dice per figure).&#10;It can coexist with Thrown and both Breath channels.&#10;Only this channel can initiate ranged combat.';
function cardPanelHtml(p) {
  const id = key => p + cardField(key).control;
  const control = (key, attrs) => fieldControlHtml(cardField(key), id(key), attrs);
  // `name` fills the first column, and the base column too where `wide`; `base` is the editable
  // base's control; `result` the id of the calculated value.
  const row = (cls, name, base = '', result = null, wide = false) => `
      <div class="card-row${cls ? ' ' + cls : ''}">
        <span class="row-name${wide ? ' row-name-wide' : ''}">${name}</span>${base}${
  result === null ? '' : `<span class="mod-val" id="${result}"></span>`}
      </div>`;
  const label = (key, text, tooltip) =>
    `<label for="${id(key)}"${tooltip ? ` data-tooltip="${tooltip}"` : ''}>${text}</label>`;
  // A label whose description is the version's (`cardRowTooltip`, `ui_abilities.js`).
  const rowLabel = (key, text, tooltipKey) =>
    `<label for="${id(key)}" data-card-row-tooltip="${tooltipKey}">${text}</label>`;
  const stat = (key, text, tooltip, mod, cls = '') => row(cls, label(key, text, tooltip), control(key), p + mod);
  // An attack's type: its select sits beside its name and ends at the base column, as the other
  // selects of the card do.
  const typeRow = (cls, key, text, tooltip) => row(cls, label(key, text, tooltip) + control(key),
    '', null, true);
  const modernStrength = (key, text, tooltip) => row('modern-attack version-hidden',
    label(key, text, tooltip), control(key), id(key) + 'Mod');
  const modernChance = (key, text, tooltip) => row('modern-chance version-hidden',
    label(key, text, tooltip), control(key), id(key) + 'Disp');
  const select = (key, text, tooltip) => row('', label(key, text, tooltip) + control(key), '', null, true);
  const prefix = cls => `<span class="prefix${cls ? ' ' + cls : ''}">30% +</span>`;
  // A read-only base: the chance the chain starts from (`updateModifiedDisplay`).
  const baseVal = (valId, cls) => `<span class="base-val${cls ? ' ' + cls : ''}" id="${valId}"></span>`;
  return `
    <div class="panel-header">
      <h2>${CARD_PANEL_HEADINGS[p]}</h2>
      <div class="unit-combobox"><input type="text" id="${p}UnitSearch" class="unit-search" placeholder="Custom" autocomplete="off" enterkeyhint="search" autocapitalize="off" autocorrect="off"><button type="button" class="unit-clear" id="${p}UnitClear" aria-label="Clear the roster unit (custom unit)" data-tooltip="Clear the roster unit (custom unit)" hidden>&times;</button><div class="unit-dropdown-list" id="${p}UnitList"></div><input type="hidden" id="${p}Unit" value="custom"></div>
    </div>
    <div class="panel-section-header">Unit type and base stats</div>
    <div class="panel-fields roster-locked">
      <div class="card-row card-col-heads">
        <span class="col-head col-head-base" data-tooltip="${CARD_BASE_HEADING_TOOLTIP}">Base</span>
        <span class="col-head col-head-result" data-tooltip="${CARD_MODIFIED_HEADING_TOOLTIP}">Modified</span>
      </div>${
  row('', `<label for="${p}BaseHero" data-card-row-tooltip="BaseHero">Hero</label>`,
    `<input class="identity-checkbox" type="checkbox" id="${p}BaseHero">`)}${
  row('', `<label for="${p}BaseFantastic" data-card-row-tooltip="BaseFantastic">Fantastic</label>`,
    `<input class="identity-checkbox" type="checkbox" id="${p}BaseFantastic">`, p + 'FantasticMod')}${
  row('', `<label for="${p}BaseRace">Base race / realm</label>`
    + `<select id="${p}BaseRace" class="identity-control calculated-base-select"></select>`,
  '', p + 'RaceMod', true)}${
  row('', `<label for="${p}SpecialUnit" data-tooltip="Selects a named unit whose special rules apply to this custom card.">Special unit</label>`
    + `<select id="${p}SpecialUnit" class="identity-control"><option value="none">Other / no exception</option></select>`,
  '', null, true)}${
  stat('figs', 'Figures', 'Number of figures in the unit. Each living figure contributes attacks.', 'FigsMod')}${
  stat('atk', 'Melee', 'Melee attack strength — number of dice rolled per figure.', 'AtkMod')}${
  typeRow('dos-special-attack', 'rtbType', 'Ranged/special type')}${
  stat('rtb', 'Ranged/special strength', '', 'RtbMod', 'dos-special-attack')}${
  typeRow('modern-attack version-hidden', 'rangedType', 'Ranged type', MODERN_RANGED_TOOLTIP)}${
  modernStrength('ranged', 'Ranged strength', MODERN_RANGED_TOOLTIP)}${
  modernStrength('thrown', 'Thrown', 'CoM2 &amp; Warlord: independent Thrown channel.&#10;Strength is dice per figure.&#10;Fires in the melee engagement before melee attacks.&#10;Can coexist with Ranged and both Breath channels.')}${
  modernStrength('fireBreath', 'Fire Breath', 'CoM2 &amp; Warlord: independent Fire Breath channel.&#10;Strength is dice per figure.&#10;Fires in the melee engagement and is a Fire attack.&#10;Can coexist with Ranged, Thrown, and Lightning Breath.')}${
  modernStrength('lightningBreath', 'Lightning Breath', 'CoM2 &amp; Warlord: independent Lightning Breath channel.&#10;Strength is dice per figure.&#10;Fires in the melee engagement and is a Lightning attack.&#10;Can coexist with Ranged, Thrown, and Fire Breath.')}${
  stat('def', 'Defense', 'Number of defense dice rolled. Each block removes one incoming hit.', 'DefMod')}${
  stat('res', 'Resistance', 'Base resistance before bonuses and penalties.&#10;A resistance attempt fails when its d10 roll (1–10) exceeds&#10;effective resistance plus the effect&#39;s save modifier.&#10;The attack tooltip shows the effective resistance used.', 'ResMod')}${
  stat('hp', 'Hit Points', 'Hit points per figure.', 'HPMod')}${
  row('dos-chance', rowLabel('toHitMod', 'To hit bonus %', 'ToHitMod'),
  control('toHitMod'))}${
  row('dos-chance', '<label data-card-row-tooltip="ToHitGen">To hit, generic</label>',
  baseVal(p + 'ToHitGenBase'), p + 'ToHitGenDisp')}${
  row('dos-chance', '<label data-card-row-tooltip="ToHitMelee">To hit, melee</label>',
  baseVal(p + 'ToHitMeleeBase'), p + 'ToHitMeleeMod')}${
  row('dos-chance', '<label data-card-row-tooltip="ToHitRtb">To hit, ranged</label>',
  baseVal(p + 'ToHitRtbBase'), p + 'ToHitRtbDisp')}${
  row('modern-chance version-hidden', label('hitChance', 'To hit', 'CoM2 &amp; Warlord: the unit&#39;s one common to-hit chance.&#10;Base 30% + this value.&#10;Every attack adds its own channel modifier below to it.') + prefix(),
  control('hitChance'), id('hitChance') + 'Disp')}${
  modernChance('hitMelee', 'To hit melee', 'CoM2 &amp; Warlord: melee to-hit modifier.&#10;Added to the common chance for melee attacks only.')}${
  modernChance('hitRanged', 'To hit ranged', 'CoM2 &amp; Warlord: ranged to-hit modifier.&#10;Added to the common chance for the conventional Ranged channel only.&#10;The range distance penalty applies on top of the total.')}${
  modernChance('hitThrown', 'To hit thrown', 'CoM2 &amp; Warlord: thrown to-hit modifier.&#10;Added to the common chance for the Thrown channel only.')}${
  modernChance('hitBreath', 'To hit breath', 'CoM2 &amp; Warlord: breath to-hit modifier.&#10;One value serves Fire Breath and Lightning Breath alike.&#10;Added to the common chance for both breath channels.')}${
  row('', rowLabel('toBlkMod', 'To block', 'ToBlkMod')
    + prefix('modern-chance version-hidden'),
  baseVal(p + 'ToBlkBase', 'dos-chance')
    + control('toBlkMod', 'class="modern-chance version-hidden"'), id('toBlkMod') + 'Disp')}
    </div>
    <div class="panel-section-header loadout-header">Training and condition</div>
    <div class="panel-fields loadout-fields">${
  row('', `<label for="${id('level')}">Level</label><select id="${id('level')}"></select>`, '', null, true)}${
  row('', `<label for="${p}HeroRank" class="version-hidden">Hero rank</label>`
    + `<select id="${p}HeroRank" class="version-hidden" disabled></select>`, '', null, true)}${
  select('weapon', 'Weapon')}${
  select('armor', 'Armor')}${
  row('', label('dmg', 'Damage'), control('dmg'))}${
  select('cityPosition', 'Position')}
    </div>
    <div class="abilities-section">
      <div class="abilities-content" id="${p}Abilities"></div>
    </div>`;
}

function buildCardPanel(prefix) {
  document.getElementById('panel' + prefix.toUpperCase()).innerHTML = cardPanelHtml(prefix);
}

// --- The card's DOM read ---
// Everything below reads controls and nothing else: what the projection then does with the
// values lives in `card_state.js`, which holds no DOM reference and is `data-scope="core"`.

// Read one side's controls into a card state — one entry per control, nothing merged, both
// engine families' fields present. What the controls hold, not what the engine translation wants.
function collectCardState(prefix) {
  const el = id => document.getElementById(id);
  const abilities = {};
  for (const abil of abilityUiDefs()) {
    const val = getAbilityControlValue(prefix, abil);
    if (val === undefined) continue;
    abilities[cardStateAbilityUiKey(abil)] = val;
  }

  // The DOS shared special byte and the flags naming which effects read it.
  const magEl = el(prefix + 'DosSpecial');
  const dosFlags = {};
  for (const key of DOS_SPECIAL_CONSUMERS) {
    const chk = el(prefix + 'DosFlag_' + key);
    if (chk) dosFlags[key] = chk.checked;
  }

  return {
    prefix,
    abilities,
    dosSpecial: {
      magnitude: magEl ? (parseInt(magEl.value, 10) || 0) : undefined,
      flags: dosFlags,
    },
    // Every card field (`CARD_FIELDS`, `fields.js`); a card missing one's control is a broken
    // page, not a default. The projection states the version's family of them.
    ...cardFieldsState(field => cardFieldControl(prefix, field).value),
    hero: readCardHeroState(prefix),
    // One identity, already resolved between the roster record and the editable controls
    // (`cardIdentity`, `ui_units.js`). A caller with no controls states the same field through
    // `rosterCardIdentity`, `customCardIdentity` or `presetIdentity` (`card_state.js`).
    identity: cardIdentity(prefix),
  };
}

// The control holding a card field on side `prefix`. Halts where the card has none.
function cardFieldControl(prefix, field) {
  const control = document.getElementById(prefix + field.control);
  if (!control) {
    throw new Error(`The card for side '${prefix}' has no control '${prefix + field.control}'.`);
  }
  return control;
}

// The battlefield-wide controls, plus the two per-side enchantments the opposing card reads.
function collectGlobals() {
  const globals = { version: document.getElementById('gameVersion').value };
  for (const field of GLOBAL_FIELDS) {
    const control = document.getElementById(field.key);
    if (!control) throw new Error(`collectGlobals: the page has no control '${field.key}'.`);
    globals[field.key] = field.type === 'bool' ? control.checked : control.value;
  }
  const perSide = { a: {}, b: {} };
  for (const def of crossSideEnchantmentDefs()) {
    for (const side of ['a', 'b']) {
      perSide[side][def.key] = !!getAbilityControlValue(side, def);
    }
  }
  return { ...globals, perSide };
}

// The values a card writes, by control id, without touching controls: the writer below writes
// them, and a restore checks them against the controls first (`assertCalculatorStateWritable`,
// `ui_state.js`).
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
  for (const field of CARD_FIELDS) {
    const value = cardFieldValue(state, field);
    // A select's value its control does not offer halts here, before any control is written. The
    // Level's options are the version's, which `populateLevelOptions` checks.
    if (field.type === 'select' && !field.levelOptions) {
      const offence = fieldValueOffence(field, value, undefined, '#' + prefix + field.control);
      if (offence) throw new TypeError(`${source}: ${offence}.`);
    }
    set(field.control, value);
  }
  const identity = state.identity;
  ids[prefix + 'BaseHero'] = !!identity.isHero;
  ids[prefix + 'BaseFantastic'] = !!identity.baseFantastic;
  set('BaseRace', identity.baseRace == null ? DEFAULT_BASE_RACE : identity.baseRace);
  set('SpecialUnit', specialUnitAllowed(version, identity.specialUnit, source)
    ? (identity.specialUnit || 'none') : 'none');
  for (const abil of abilityUiDefs()) {
    Object.assign(ids, abilityControlValues(prefix, abil,
      state.abilities[cardStateAbilityUiKey(abil)], version, source));
  }
  // The modern nine-value block mirrors its ability controls (`syncModernSpecialAbility` below)
  // where they have its rows' type: in the modern versions (`buildModernSpecialCard`).
  for (const [key] of MODERN_SPECIAL_FIELDS) {
    const def = abilityDefByKey(key);
    if (controlType(def, version) !== def.type) continue;
    const id = prefix + 'Abil_' + key;
    if (id in ids) ids[prefix + 'Modern_' + key] = ids[id];
    if (id + '_on' in ids) ids[prefix + 'Modern_' + key + '_on'] = ids[id + '_on'];
  }
  if (state.dosSpecial) {
    set('DosSpecial', state.dosSpecial.magnitude);
    for (const key of DOS_SPECIAL_CONSUMERS) {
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
// function only moves them onto the page.
//
// The identity's template ids and display name, which a control cannot hold, are the page
// state's (`cardIdentity`, `ui_units.js`); the four identity controls show the rest.
//
// The number field of an unticked numcheck is left as it stands: its value is not the card's, and
// it is what the field holds when it is ticked again.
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
  // version-scoped and have to exist before the values are written.
  populateBaseRaceOptions(prefix, version);
  populateSpecialUnitOptions(prefix, version, state.identity.specialUnit);
  setIdentityControls(prefix, state.identity);
  // The Level select's option list is version-scoped too.
  populateLevelOptions(prefix, version, state.level);
  refreshHeroControls(prefix, state.hero || defaultCardHeroState(), state.identity);

  // A card field's control is required, as the reader requires it; optional ability/special rows
  // are skipped just as the reader skips them. Every present control receives the common
  // projection.
  const required = new Set(CARD_FIELDS.map(field => prefix + field.control));
  for (const [id, value] of Object.entries(ids)) {
    if (ids[id + '_on'] === false) continue;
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
// its own holds. `version` is the version selector, which the renderer writes before anything else
// because the whole page is rebuilt around it; `perSide` is Eternal Night and Eye of Heaven, which
// are ability rows on the owning side's panel and are therefore written by
// `writeCardStateToControls`. Halts, before any control is written, on a field whose value its
// control does not offer (`globalsValueOffences`, `fields.js`).
function writeGlobalsToControls(globals) {
  const offences = globalsValueOffences(globals);
  if (offences.length) {
    throw new TypeError(`writeGlobalsToControls: ${offences.join('; ')}.`);
  }
  for (const field of GLOBAL_FIELDS) {
    const control = document.getElementById(field.key);
    if (!control) throw new Error(`writeGlobalsToControls: the page has no control '${field.key}'.`);
    if (field.type === 'bool') control.checked = globals[field.key];
    else control.value = globals[field.key];
  }
}

// The modern nine-value block mirrors its ability controls, which the card state reads: an edit of
// the block is copied onto the ability control before the card is read (`calculatorControlEdit`,
// `ui.js`), and the writer writes both (`cardStateControlValues`).
function syncModernSpecialAbility(prefix, key) {
  const card = document.getElementById(prefix + 'Modern_' + key);
  const abil = document.getElementById(prefix + 'Abil_' + key);
  if (card && abil) abil.value = card.value;
  const cardChk = document.getElementById(prefix + 'Modern_' + key + '_on');
  const abilChk = document.getElementById(prefix + 'Abil_' + key + '_on');
  if (cardChk && abilChk) abilChk.checked = cardChk.checked;
}

// In CoM2 & Warlord these nine values get their own rows at the top of the card's special attacks
// and values group, so the ability rows would be a second control for the same number: hide them
// there. The ability controls stay in the DOM and keep holding the state; the rows mirror them.
// `abil-duplicate` is deliberately not `abil-hidden`, which updateAbilityVisibility owns.
function updateModernSpecialDuplicates(modern) {
  const keys = new Set(MODERN_SPECIAL_FIELDS.map(([key]) => key));
  document.querySelectorAll('.abil-item').forEach(item => {
    if (keys.has(item.dataset.abilKey)) item.classList.toggle('abil-duplicate', modern);
  });
}

// The unit type's special values sit at the top of the abilities' special attacks and values group
// (`buildAbilitiesUI`, `ui_abilities.js`), each family's in a block of table rows a roster
// selection locks (`refreshUnitLockDom`, `ui_units.js`): the DOS block first, then the modern one.
// The Abilities group's hide-inactive toggle hides their inactive rows as it hides inactive items
// (`updateAbilityVisibility`, `ui_abilities.js`).
function specialValuesBlock(prefix, className, first) {
  const block = document.createElement('div');
  block.className = 'special-block roster-locked ' + className;
  const slot = document.getElementById(prefix + 'SpecialValues');
  if (!slot) throw new Error(`The card for side '${prefix}' has no special-values slot.`);
  if (first) slot.prepend(block);
  else slot.append(block);
  return block;
}

// One special-value table row: `name` in the first column, `input` in the base column, or with
// `strength` in the third, as a numeric ability's strength is.
function specialRow(name, input = null, strength = false) {
  const row = document.createElement('div');
  row.className = 'special-row';
  const cell = document.createElement('span');
  cell.className = 'row-name' + (input ? (strength ? ' row-name-wide' : '') : ' row-name-full');
  cell.append(...name);
  row.append(cell);
  if (input) {
    input.classList.add(strength ? 'cell-strength' : 'cell-base');
    row.append(input);
  }
  return row;
}

// Each row has its def's type, which is the ability control's in every modern version, the only
// versions showing the block; halts otherwise.
function buildModernSpecialCard(prefix) {
  const version = document.getElementById('gameVersion').value;
  const block = specialValuesBlock(prefix, 'modern-special version-hidden', false);
  for (const [key, label] of MODERN_SPECIAL_FIELDS) {
    const id = prefix + 'Modern_' + key;
    const def = abilityDefByKey(key);
    const differing = ENGINE_VERSIONS.filter(v => isModernVersion(v) && controlType(def, v) !== def.type);
    if (differing.length) {
      throw new Error(`buildModernSpecialCard: '${key}' is not a ${def.type} control in `
        + `${differing.join(', ')}.`);
    }
    // The on/off checkbox (numcheck entries only) beside the label, matching the ability row this
    // replaces; the value in the strength column.
    const name = [];
    if (def && def.type === 'numcheck') {
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.id = id + '_on';
      name.push(chk);
    }
    const lbl = document.createElement('label');
    lbl.htmlFor = id;
    lbl.textContent = label;
    name.push(lbl);
    const input = document.createElement('input');
    input.id = id;
    input.type = 'number'; input.min = '-50'; input.max = '50'; input.value = '0';
    if (def && def.tooltip) input.dataset.tooltip = controlTooltip(def, version);
    input.dataset.tooltipAbilityKey = key;
    const row = specialRow(name, input, true);
    if (def && def.tooltip) row.dataset.tooltip = controlTooltip(def, version);
    row.dataset.tooltipAbilityKey = key;
    block.append(row);
  }
}
// --- DOS shared special-value block ---
// The record model this block renders — which effects consume the shared `Spec_Att_Attrib`
// byte, with what sign, and how `ranged_type` selects the gazes — lives in `dos_translate.js`
// and the version's control table (`control_tables.js`) with its citations. This file builds the
// controls and marshals their state into it.

// MoM 1.31's, MoM CP 1.60's and CoM 6.08's: the X their consumers' descriptions and the gaze
// rows' name (`CP160_DESCRIPTIONS`, `COM1_DESCRIPTIONS`, control_tables.js;
// `rangedSpecialTooltip`, ui_abilities.js).
function dosSpecialControlTooltip(version) {
  if (!isDOSVersion(version)) return UNPORTED_CONTROL_TOOLTIP;
  return 'X in the tooltips of the abilities below and of the gazes.';
}

// The shared value's row, then its consumer flags as checkbox rows, which flow into two table
// columns where the card is wide enough (`.special-checks`, `style.css`).
function buildDosSpecialCard(prefix) {
  const block = specialValuesBlock(prefix, 'dos-special-attack', true);
  const magTip = dosSpecialControlTooltip(document.getElementById('gameVersion').value);
  const magLabel = document.createElement('label');
  magLabel.htmlFor = prefix + 'DosSpecial';
  magLabel.textContent = 'Special value';
  const magInput = document.createElement('input');
  magInput.id = prefix + 'DosSpecial';
  magInput.type = 'number'; magInput.min = '0'; magInput.max = '255'; magInput.value = '0';
  magInput.className = 'dos-special-magnitude';
  magInput.dataset.tooltip = magTip;
  const magRow = specialRow([magLabel], magInput);
  magRow.classList.add('dos-special-magnitude');
  magRow.dataset.tooltip = magTip;
  const flags = document.createElement('div');
  flags.className = 'special-checks';
  for (const key of DOS_SPECIAL_CONSUMERS) flags.append(buildDosFlagCell(prefix, key));
  block.append(magRow, flags);
}

// A flag's label is the selected version's, rewritten on a version switch (`refreshControlLabels`,
// `ui_abilities.js`).
function buildDosFlagCell(prefix, key) {
  const version = document.getElementById('gameVersion').value;
  const chk = document.createElement('input');
  chk.type = 'checkbox';
  chk.id = prefix + 'DosFlag_' + key;
  const lbl = document.createElement('label');
  lbl.htmlFor = chk.id;
  lbl.textContent = dosSpecialFlagLabel(key, version);
  const row = specialRow([chk, lbl]);
  row.dataset.tooltip = dosSpecialFlagTooltip(key, version);
  row.dataset.tooltipDosFlag = key;
  return row;
}

// --- Modified Display ---

// The tooltip controller is initialized after the first calculation. Until then this is a no-op;
// afterwards it keeps a tooltip already open on a calculated output synchronized with that
// output's dynamic trace.
let refreshVisibleTooltipForElement = () => {};

// The chain presentation, for both kinds of chain the engine port publishes: a card stat's, read
// back from the write log (`dosStatChains`, `dos_prepare.js`), and a rider histogram's effective
// resistance or defense, read back from the native trace of the attack routine that computed it
// (`dosNativeClickChains`, `dos_card.js`; `renderRiderPanels`, `ui.js`). Each shows its changes by
// cause (formatChainByCause), with its write log one level down (formatWriteChainTooltip).
function formatTraceValue(value, trace) {
  if (value === '' || value === null || value === undefined) return 'Not set';
  if (trace && trace.unit === 'percent') return String(value) + '%';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

// The name of the level a level-bonus write was made at: the persistent `Level` the log carries
// at the write, or the routine's local level at a term (`dosStatChains`), on the hero ranks'
// ladder or the normal units'. A local level past the ladder's top (Crusade's increment) is named
// by its number.
const NORMAL_LEVEL_NAMES = Object.freeze(['Recruit',
  ...CARD_LEVEL_OPTIONS.slice(1).map(([, label]) => label)]);
function chainLevelName(level) {
  const ladder = level.hero ? DOS_HERO_RANKS.map(rank => rank.label) : NORMAL_LEVEL_NAMES;
  if (level.local && level.value >= ladder.length) return `Level ${level.value}`;
  const name = ladder[level.value];
  if (!name) {
    throw new Error(`chainLevelName: no ${level.hero ? 'hero rank' : 'level'} ${level.value}.`);
  }
  return name + ' level';
}

// What a chain entry names as its cause, in the chain's version: the cause's display name
// (dosWriteCauseLabel), or in the write log (`log`) its write-log name. A write where the unit's
// own value enters a fixed-base chain names that value (`entering`, DOS_STAT_CHAINS). A level-bonus
// write names the level it was made at instead, and its contributors (`contributors`,
// dosLevelContributors, `dos_prepare.js`), the causes that raised it there. A write of the constructor's Undead block names, where the
// Undead mutation was not set by the Undead control, the cause that set it (`mutation`,
// dosStatChains). A cause that is an overland request admitted beside a conversion
// names the stage it was admitted in (`stage`, dosRequestStages, `dos_prepare.js`).
function chainCauseLabel(entry, chain, log = false) {
  if (!chain.version) throw new Error(`chainCauseLabel: the chain of ${entry.site} names no version.`);
  if (entry.entering) return entry.entering;
  if (entry.cause === 'levelBonus' && entry.level) {
    const by = entry.level.contributors.map(({ cause, stage }) =>
      `${dosWriteCauseLabel(cause, chain.version, { log })}${stage ? `, ${stage}` : ''}`);
    return `${chainLevelName(entry.level)}${by.length ? ` (${by.join(', ')})` : ''}`;
  }
  if (entry.cause === 'undead' && entry.mutation && entry.mutation.cause !== 'undead') {
    const { cause, stage } = entry.mutation;
    return `${dosWriteCauseLabel('undead', chain.version, { log })} `
      + `(${dosWriteCauseLabel(cause, chain.version, { log })}${stage ? `, ${stage}` : ''})`;
  }
  const label = dosWriteCauseLabel(entry.cause, chain.version, { log });
  return entry.stage ? `${label} (${entry.stage})` : label;
}

// The steps a chain's value took to its result, each `{ entry, label }`. A reset returns the value
// to one the steps already held; the steps after that point are then expected again, and those the
// rebuild repeats with the same cause and value are kept once, so a routine that resets a value
// and rebuilds it to the same result adds nothing. A step the rebuild does not repeat is gone from
// the value, and the steps it builds instead follow. A reset to a value the steps never held is a
// step of its own. An entry marked `afterReset` (dosStatChain) follows a reset that left the value
// where it stood: that reset returns the value to the earliest step holding it, and where that is
// the last step, or no step holds it, it truncates nothing and leaves the expected steps as they
// were. A rebuild that makes no reset is kept once too (chainRepeatsKeptOnce).
function chainStepsByCause(chain) {
  let steps = [];
  let expected = [];
  const valueAfter = k => (k < 0 ? chain.base : steps[k].entry.to);
  for (const entry of chain.entries) {
    const label = chainCauseLabel(entry, chain);
    if (entry.afterReset) {
      let k = -1;
      while (k < steps.length && valueAfter(k) !== entry.from) k++;
      if (k < steps.length - 1) {
        expected = steps.slice(k + 1);
        steps = steps.slice(0, k + 1);
      }
    }
    if (entry.causeKind === 'reset') {
      let k = -1;
      while (k < steps.length && valueAfter(k) !== entry.to) k++;
      if (k < steps.length) {
        expected = steps.slice(k + 1);
        steps = steps.slice(0, k + 1);
        continue;
      }
      expected = [];
    } else if (expected.length && expected[0].label === label
        && expected[0].entry.to === entry.to) {
      steps.push(expected.shift());
      continue;
    } else {
      expected = [];
    }
    steps.push({ entry, label });
  }
  return chainRepeatsKeptOnce(steps);
}

// `steps` with each run that repeats the run just before it kept once. A run repeats the one
// before it when it holds the same steps, each with the same cause and value, and its first step
// was written by a later call of the routine that wrote the earlier run's first step (the last
// routine of each entry's `stack`, and its serial in `calls`): a rebuild that makes those writes
// again without resetting the value first, as `BU_Construct` never resets `race`. A rebuild that
// repeats only part of a run is a change and stays.
function chainRepeatsKeptOnce(steps) {
  const kept = [];
  const same = (a, b) => a.label === b.label && a.entry.to === b.entry.to;
  const writer = ({ entry }) => (entry.stack && entry.calls
    ? { routine: entry.stack[entry.stack.length - 1], call: entry.calls[entry.calls.length - 1] }
    : null);
  for (let k = 0; k < steps.length;) {
    let run = 0;
    for (let length = 1; length <= kept.length && k + length <= steps.length; length++) {
      const earlier = kept.slice(kept.length - length);
      const first = writer(earlier[0]);
      const again = writer(steps[k]);
      if (first && again && first.routine === again.routine && first.call !== again.call
          && earlier.every((step, j) => same(step, steps[k + j]))) {
        run = length;
        break;
      }
    }
    if (run) {
      k += run;
    } else {
      kept.push(steps[k]);
      k++;
    }
  }
  return kept;
}

// A chain's tooltip shows no result line of its own: its last value is the displayed result. Halts
// when the last value a view shows (`shown`) is not the chain's result.
function checkChainEndsOnResult(shown, chain, view) {
  if (shown !== chain.result) {
    throw new Error(`${view}: the chain ends on ${formatTraceValue(shown, chain)}, `
      + `not on its result ${formatTraceValue(chain.result, chain)}.`);
  }
}

// One chain's changes by cause: the editable base, or the chain's own `baseLabel` (a rider chain's
// stored value, a chance's fixed base), then each change named by its cause with the value after
// it, consecutive steps of one cause merged into one line. The last value is the displayed result
// (checkChainEndsOnResult).
// A numeric change, and the unit's own value entering a fixed base, state their amount; a reset, a
// recomputed total, a stated value and a bound state the value only. No line names an engine routine or address; those are the write log's.
function formatChainByCause(chain) {
  const rows = [[chain.baseLabel || 'Editable base', '', formatTraceValue(chain.base, chain)]];
  const steps = chainStepsByCause(chain);
  let before = chain.base;
  for (let k = 0; k < steps.length;) {
    let end = k;
    while (end + 1 < steps.length && steps[end + 1].label === steps[k].label) end++;
    const { entry, label } = steps[k];
    const after = steps[end].entry.to;
    // A cause whose consecutive writes leave the value where they found it is not a change
    // (CLAUDE.md, *Input/output contract*): CP 1.60's to-hit normalisation moving the melee To hit
    // into the generic one leaves the melee chance as it was. The write log keeps both writes.
    if (after === before) {
      k = end + 1;
      continue;
    }
    const cause = DOS_WRITE_CAUSES[dosWriteCauseCode(entry.cause) - 1];
    let amount = '';
    if ((entry.causeKind === 'change' || entry.entering) && !cause.bound
        && typeof before === 'number'
        && typeof after === 'number') {
      const delta = after - before;
      amount = (delta < 0 ? String(delta) : '+' + delta)
        + (chain.unit === 'percent' ? '%' : '') + ' ';
    }
    rows.push([amount + label, '→ ', formatTraceValue(after, chain)]);
    before = after;
    k = end + 1;
  }
  checkChainEndsOnResult(before, chain, 'formatChainByCause');
  const width = Math.max(...rows.map(([label]) => label.length));
  return rows.map(([label, arrow, value]) => label.padEnd(width + 2) + arrow.padStart(2) + value)
    .join('\n');
}

// One chain's write log. Writes are grouped under the calls that made them: the routine path below
// the calls every write of the chain shares, each routine numbered where the chain holds more than
// one of its calls. Each write is the reconstruction address its site names, its cause where the
// entry carries one (chainCauseLabel), and the value before and after it. A stat chain starts from
// the editable base, or from its own `baseLabel` as a rider chain does; the last value is the result
// (checkChainEndsOnResult).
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
  let shown = chain.base;
  for (const entry of chain.entries) {
    shown = entry.to;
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
    const cause = entry.cause ? ' ' + chainCauseLabel(entry, chain, true) : '';
    lines.push('  ' + entry.site.slice(entry.site.indexOf(':') + 1) + cause + ': ' + change);
  }
  checkChainEndsOnResult(shown, chain, 'formatWriteChainTooltip');
  return lines.join('\n');
}

// The direction a modified value moved: its displayed result against its editable base. A value
// that is not a number on both ends, such as a race or a Yes/No, has none.
function modifiedValueDirection(trace) {
  const { base, result } = trace;
  if (typeof base !== 'number' || typeof result !== 'number') return null;
  if (result > base) return 'up';
  if (result < base) return 'down';
  return null;
}

// Show one final calculated value next to each editable base stat, with its chain. The value and
// the chain both come from the engine port's write log; the UI only formats them. A click the
// port does not execute has no chains, and shows no value. Loading alone does not
// mark a stat, except one from a fixed base: the chain records whether it is modified.
// Every stat, a chance per die included, shows its value only where its chain is modified; a DOS
// chance's base, the fixed 30%, shows whenever the click publishes its chain.
function updateModifiedDisplay(prefix, stats) {
  const traces = (stats && stats.modifierTraces) || {};

  function showTrace(id, trace) {
    const el = document.getElementById(id);
    if (!el) return;
    if (trace && trace.modified) {
      el.textContent = formatTraceValue(trace.result, trace);
      const direction = modifiedValueDirection(trace);
      if (direction) el.dataset.direction = direction;
      else delete el.dataset.direction;
      el.dataset.tooltip = formatChainByCause(trace);
      el.dataset.tooltipLog = formatWriteChainTooltip(trace);
      el.classList.add('visible');
      el.tabIndex = 0;
    } else {
      el.textContent = '';
      delete el.dataset.tooltip;
      delete el.dataset.tooltipLog;
      delete el.dataset.direction;
      el.classList.remove('visible');
      el.removeAttribute('tabindex');
    }
    refreshVisibleTooltipForElement(el);
  }

  // A DOS chance's read-only base: the chain's base, shown whenever the click publishes the chain.
  function showBase(id, trace) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = trace ? formatTraceValue(trace.base, trace) : '';
  }

  showTrace(prefix + 'FantasticMod', traces.fantastic);
  showTrace(prefix + 'RaceMod', traces.race);
  showTrace(prefix + 'FigsMod', traces.figures);
  showTrace(prefix + 'AtkMod', traces.melee);
  showTrace(prefix + 'RtbMod', traces.sharedAttack);
  showTrace(prefix + 'DefMod', traces.defense);
  showTrace(prefix + 'ResMod', traces.resistance);
  showTrace(prefix + 'HPMod', traces.hits);

  // The DOS rows project the generic, the melee and the ranged chance, all from the one To hit; the
  // modern rows project the record's five To-Hit fields, each channel row resolving the common
  // value plus its own modifier.
  showTrace(prefix + 'ToHitGenDisp', traces.toHitGeneric);
  showBase(prefix + 'ToHitGenBase', traces.toHitGeneric);
  showTrace(prefix + 'ToHitMeleeMod', traces.toHitMelee);
  showBase(prefix + 'ToHitMeleeBase', traces.toHitMelee);
  showTrace(prefix + 'ToHitRtbDisp', traces.toHitShared);
  showBase(prefix + 'ToHitRtbBase', traces.toHitShared);
  // Where the port publishes the chances, a chance it does not publish is one no attack of the
  // unit reads (`shown`, DOS_STAT_CHAINS): the generic chance outside MoM 1.31, and the ranged
  // chance of a unit with no ranged, thrown, breath or gaze type. Its row is hidden.
  for (const [id, key] of [['ToHitGenDisp', 'toHitGeneric'], ['ToHitRtbDisp', 'toHitShared']]) {
    const row = document.getElementById(prefix + id)?.closest('.card-row');
    if (row) row.classList.toggle('chance-unread', !!traces.toHitMelee && !traces[key]);
  }
  showTrace(prefix + 'HitChanceDisp', traces.toHitCommon);
  showTrace(prefix + 'HitMeleeDisp', traces.toHitMelee);
  showTrace(prefix + 'HitRangedDisp', traces.toHitRanged);
  showTrace(prefix + 'HitThrownDisp', traces.toHitThrown);
  showTrace(prefix + 'HitBreathDisp', traces.toHitBreath);
  showTrace(prefix + 'ToBlkModDisp', traces.toBlock);
  showBase(prefix + 'ToBlkBase', traces.toBlock);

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
