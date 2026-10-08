// --- UI Layer: the stat card ---
// Reads the panel controls into a card state, renders the modern and DOS special-value blocks
// beside them, and writes the derived stats back onto the card. Turning a card state into
// engine state is `dosNativePreparation` (`dos_prepare.js`), which touches no DOM.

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
    return `<input type="number" id="${id}"${at} min="${field.min}" max="${field.max}" value="${off}">`;
  }
  const hidden = new Set(field.hidden || []);
  const options = field.options.map(([value, label]) => `<option value="${escHtmlAttr(value)}"`
    + `${value === off ? ' selected' : ''}${hidden.has(value) ? ' hidden' : ''}>`
    + `${escHtmlAttr(label)}</option>`).join('');
  return `<select id="${id}"${at}>${options}</select>`;
}

// The globals frame's layout: the fields that start a new row of it. The frame shows every global
// in the registry's order (`GLOBAL_FIELDS`).
const GLOBALS_FRAME_ROW_STARTS = Object.freeze(['trueLight', 'rangedCheck']);

// One global's control and its label, in a wrapper `#<key>Field` the visibility pass hides
// (`updateGlobalEnchantmentVisibility`). The label's text is the version's
// (`data-global-label`, `refreshControlLabels`).
function globalControlHtml(field) {
  const realm = field.realm ? ` class="realm-${field.realm}"` : '';
  const label = `<span${realm} data-global-label="${field.key}"></span>`;
  if (field.type === 'bool') {
    return `<label class="check-label" id="${field.key}Field">`
      + `${fieldControlHtml(field, field.key)} ${label}</label>`;
  }
  return `<span class="field-group" id="${field.key}Field"><label for="${field.key}">${label}:</label>`
    + fieldControlHtml(field, field.key, field.type === 'select' ? 'class="enchant-row-select"' : '')
    + '</span>';
}

function buildGlobalsFrame() {
  if (GLOBAL_FIELDS[0].key !== GLOBALS_FRAME_ROW_STARTS[0]) {
    throw new Error('buildGlobalsFrame: the first global does not start a row.');
  }
  const rows = [];
  for (const field of GLOBAL_FIELDS) {
    if (GLOBALS_FRAME_ROW_STARTS.includes(field.key)) rows.push([]);
    rows[rows.length - 1].push(globalControlHtml(field));
  }
  document.getElementById('globalsFrame').innerHTML = rows.map((row, index) =>
    `<div class="enchant-row"${index ? ' style="justify-content: center; gap: 1.5rem;"' : ''}>`
    + row.join('') + '</div>').join('');
}

const CARD_PANEL_HEADINGS = Object.freeze({ a: 'Attacker', b: 'Defender' });

// One side's card panel: the unit selector, the stat grid and the loadout rows. Its controls' ids
// are the side prefix and the field's control (`CARD_FIELDS`); the identity controls' options are
// the version's (`populateBaseRaceOptions`, `populateSpecialUnitOptions`, `ui_units.js`), as are
// the Level's (`populateLevelOptions`) and the hero rank's (`buildHeroControls`). A row's
// description is its label's `data-tooltip`; Base race / realm, City position, Level, Hero rank,
// Weapon Type and Damage Taken take theirs from the condition descriptions
// (`refreshControlTooltips`, `ui_abilities.js`).
function cardPanelHtml(p) {
  const id = key => p + cardField(key).control;
  const control = (key, attrs) => fieldControlHtml(cardField(key), id(key), attrs);
  const stat = (key, label, tooltip, mod) => `
      <label for="${id(key)}" data-tooltip="${tooltip}">${label}</label>
      ${control(key)}
      <span class="mod-val" id="${p}${mod}"></span>`;
  const modernStrength = (key, label, tooltip) => `
      <label class="modern-attack version-hidden" for="${id(key)}" data-tooltip="${tooltip}">${label}</label>
      <span class="modern-attack version-hidden"></span>${control(key, 'class="modern-attack version-hidden"')}<span class="mod-val modern-attack version-hidden" id="${id(key)}Mod"></span>`;
  const modernChance = (key, label, tooltip) => `
      <label class="modern-chance version-hidden" for="${id(key)}" data-tooltip="${tooltip}">${label}</label>
      <span class="modern-chance version-hidden"></span>
      ${control(key, 'class="modern-chance version-hidden"')}
      <span class="mod-val modern-chance version-hidden" id="${id(key)}Disp"></span>`;
  return `
    <div class="panel-header">
      <h2>${CARD_PANEL_HEADINGS[p]}</h2>
      <div class="unit-combobox"><input type="text" id="${p}UnitSearch" class="unit-search" placeholder="Custom" autocomplete="off" enterkeyhint="search" autocapitalize="off" autocorrect="off"><div class="unit-dropdown-list" id="${p}UnitList"></div><input type="hidden" id="${p}Unit" value="custom"></div>
    </div>
    <div class="panel-section-header">Base stats and abilities</div>
    <div class="panel-fields">
      <label for="${p}BaseHero" data-tooltip="States that the base unit is a hero.&#10;Hero, Fantastic, and race/realm are tested separately.">Hero</label>
      <input class="identity-checkbox" type="checkbox" id="${p}BaseHero">

      <label for="${p}BaseFantastic" data-tooltip="States that the base unit is Fantastic.&#10;Hero, Fantastic, and race/realm are tested separately.">Fantastic</label>
      <input class="identity-checkbox" type="checkbox" id="${p}BaseFantastic">
      <span class="mod-val" id="${p}FantasticMod"></span>

      <label for="${p}BaseRace">Base race / realm</label>
      <select id="${p}BaseRace" class="identity-control calculated-base-select"></select>
      <span class="mod-val" id="${p}RaceMod"></span>

      <label for="${p}SpecialUnit" data-tooltip="Selects a named unit whose special rules apply to this custom card.">Special unit</label>
      <select id="${p}SpecialUnit" class="identity-control">
        <option value="none">Other / no exception</option>
      </select>
${stat('figs', 'Figures', 'Number of figures in the unit. Each living figure contributes attacks.', 'FigsMod')}
${stat('atk', 'Melee', 'Melee attack strength — number of dice rolled per figure.', 'AtkMod')}

      <label class="dos-special-attack" for="${id('rtbType')}" data-tooltip="The DOS engines share this attack-strength field between ranged,&#10;thrown, breath, and gaze.&#10;MoM 1.31: Gaze also deals attack damage from this strength after&#10;its resistance-based kills; Multiple Gaze deals it automatically.&#10;The separate Special value sets the gazes&#39; save modifier.">Rng/Thr/Breath/Gaze</label>
      ${control('rtbType', 'class="mid dos-special-attack"')}
      ${control('rtb', 'class="dos-special-attack"')}
      <span class="mod-val dos-special-attack" id="${id('rtb')}Mod"></span>

      <label class="modern-attack version-hidden" for="${id('rangedType')}" data-tooltip="CoM2 &amp; Warlord: independent conventional ranged channel.&#10;Choose its projectile type and enter strength (dice per figure).&#10;It can coexist with Thrown and both Breath channels.&#10;Only this channel can initiate ranged combat.">Ranged</label>
      ${control('rangedType', 'class="mid modern-attack version-hidden"')}
      ${control('ranged', 'class="modern-attack version-hidden"')}
      <span class="mod-val modern-attack version-hidden" id="${id('ranged')}Mod"></span>
${modernStrength('thrown', 'Thrown', 'CoM2 &amp; Warlord: independent Thrown channel.&#10;Strength is dice per figure.&#10;Fires in the melee engagement before melee attacks.&#10;Can coexist with Ranged and both Breath channels.')}
${modernStrength('fireBreath', 'Fire Breath', 'CoM2 &amp; Warlord: independent Fire Breath channel.&#10;Strength is dice per figure.&#10;Fires in the melee engagement and is a Fire attack.&#10;Can coexist with Ranged, Thrown, and Lightning Breath.')}
${modernStrength('lightningBreath', 'Lightning Breath', 'CoM2 &amp; Warlord: independent Lightning Breath channel.&#10;Strength is dice per figure.&#10;Fires in the melee engagement and is a Lightning attack.&#10;Can coexist with Ranged, Thrown, and Fire Breath.')}

      <label class="dos-chance" for="${id('toHitMod')}" data-tooltip="The unit type's To hit (its To_Hit byte): base 30% + this value is the&#10;chance per die to score a hit. MoM 1.31 &amp; 1.60 and CoM 1 keep one value&#10;for melee and for the ranged, thrown, breath or gaze attack alike;&#10;the two rows below show each chance at the click.">To hit</label>
      <span class="prefix dos-chance">30% +</span>
      ${control('toHitMod', 'class="dos-chance"')}
      <span class="dos-chance"></span>

      <label class="dos-chance" data-tooltip="The melee chance per die at the click: the To hit above plus every&#10;modifier the engine applies to the battle record's melee to-hit.">To hit melee</label>
      <span class="dos-chance"></span><span class="dos-chance"></span>
      <span class="mod-val dos-chance" id="${p}ToHitMeleeMod"></span>

      <label class="dos-chance" data-tooltip="The ranged, thrown, breath and gaze chance per die at the click: the To&#10;hit above plus every modifier the engine applies to the battle record's&#10;ranged to-hit. The ranged distance penalty is the attack's and is not included.">To hit rng/thr/breath</label>
      <span class="dos-chance"></span><span class="dos-chance"></span>
      <span class="mod-val dos-chance" id="${p}ToHitRtbDisp"></span>

      <label class="modern-chance version-hidden" for="${id('hitChance')}" data-tooltip="CoM2 &amp; Warlord: the record's one common to-hit chance.&#10;Base 30% + this value.&#10;Every attack adds its own channel modifier below to it.">To hit</label>
      <span class="prefix modern-chance version-hidden">30% +</span>
      ${control('hitChance', 'class="modern-chance version-hidden"')}
      <span class="mod-val modern-chance version-hidden" id="${id('hitChance')}Disp"></span>
${modernChance('hitMelee', 'To hit melee', 'CoM2 &amp; Warlord: melee to-hit modifier.&#10;Added to the common chance for melee attacks only.')}
${modernChance('hitRanged', 'To hit ranged', 'CoM2 &amp; Warlord: ranged to-hit modifier.&#10;Added to the common chance for the conventional Ranged channel only.&#10;The range distance penalty applies on top of the total.')}
${modernChance('hitThrown', 'To hit thrown', 'CoM2 &amp; Warlord: thrown to-hit modifier.&#10;Added to the common chance for the Thrown channel only.')}
${modernChance('hitBreath', 'To hit breath', 'CoM2 &amp; Warlord: breath to-hit modifier.&#10;One record field serves Fire Breath and Lightning Breath alike.&#10;Added to the common chance for both breath channels.')}

      <label for="${id('toBlkMod')}" data-tooltip="Base 30% + modifier = chance per defense die to perform a block.&#10;CoM 2 &amp; Warlord: the record's To Block, editable.&#10;MoM 1.31 &amp; 1.60 and CoM 1: a unit has no base To block; every unit starts at&#10;30%, and the value shown is the chance at the click.&#10;MoM 1.31: Lucky, Prayer and High Prayer raise it.">To block</label>
      <span class="prefix modern-chance version-hidden">30% +</span>
      ${control('toBlkMod', 'class="modern-chance version-hidden"')}
      <span class="dos-chance"></span><span class="dos-chance"></span>
      <span class="mod-val" id="${id('toBlkMod')}Disp"></span>
${stat('def', 'Defense', 'Number of defense dice rolled. Each block removes one incoming hit.', 'DefMod')}
${stat('res', 'Resistance', 'Base resistance before bonuses and penalties.&#10;A resistance attempt fails when its d10 roll (1–10) exceeds&#10;effective resistance plus the effect&#39;s save modifier.&#10;The attack tooltip shows the effective resistance used.', 'ResMod')}
${stat('hp', 'Hit Points', 'Hit points per figure.', 'HPMod')}

      <label for="${id('cityPosition')}">City position</label>
      ${control('cityPosition')}
      <span class="mod-val"></span>

    </div>
    <div class="abilities-section hide-inactive-abilities hide-inactive-enchantments">
      <div class="panel-fields loadout-fields">
        <label for="${id('level')}">Level</label>
        <select id="${id('level')}" disabled></select>
        <label for="${p}HeroRank" class="version-hidden">Hero rank</label>
        <select id="${p}HeroRank" class="version-hidden" disabled></select>

        <label for="${id('weapon')}">Weapon Type</label>
        ${control('weapon')}

        <label for="${id('armor')}" data-tooltip="Disregarded for fantastic units and heroes.&#10;&#10;Orihalcon: +1 resistance, +2 magic ranged attack.">Armor Type</label>
        ${control('armor')}

        <label for="${id('dmg')}">Damage Taken</label>
        ${control('dmg')}
        <span class="mod-val"></span>
      </div>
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
// `overrides` states fields in place of the page's own controls: the ranged-mode pair the ranged
// matrix and the ranged-check probes supply.
function collectGlobals(overrides) {
  const stated = overrides || {};
  const globals = { version: document.getElementById('gameVersion').value };
  for (const field of GLOBAL_FIELDS) {
    if (stated[field.key] !== undefined) {
      globals[field.key] = stated[field.key];
      continue;
    }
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
      state.abilities[cardStateAbilityUiKey(abil)], source));
  }
  // The modern nine-value block mirrors its ability controls (`syncModernSpecialCard` below).
  for (const [key] of MODERN_SPECIAL_FIELDS) {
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
// function only moves them onto the page, which is what keeps the DOM path and the pure path from
// computing different units.
//
// The identity, which the reader takes from the page's own map (`unitIdentity`, which carries the
// template ids and the display name a `<select>` cannot hold), is written too, because otherwise
// the round trip would lose it.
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
  setCardStateIdentityRecord(prefix, state.identity, version);
  populateBaseRaceOptions(prefix, version);
  populateSpecialUnitOptions(prefix, version, state.identity.specialUnit);
  setIdentityControls(prefix, state.identity);
  // The Level select's option list is version-scoped too.
  populateLevelOptions(prefix, version, state.level);
  refreshHeroControls(prefix, state.hero || defaultCardHeroState());

  // A card field's control is required, as the reader requires it; optional ability/special rows
  // are skipped just as the reader skips them. Every present control receives the common
  // projection.
  const required = new Set(CARD_FIELDS.map(field => prefix + field.control));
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
  return Object.fromEntries(GLOBAL_FIELDS.map(field => [field.key, globals[field.key]]));
}

// Halts, before any control is written, on a field whose value its control does not offer
// (`globalsValueOffences`, `fields.js`).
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

// The two cards and the globals prepared through the engine port (`portPrepareCards`,
// `dos_prepare.js`, `data-scope="core"`): `collectCardState`/`collectGlobals` read the controls, and
// the port translates and prepares what they hold, as a caller that builds the card states
// without controls does. The card shows each stat's chain, so the preparation is traced unless
// `trace` is false.
function readCardPreparation(overrides, trace = true) {
  return portPrepareCards(collectCardState('a'), collectCardState('b'), collectGlobals(overrides),
    { trace });
}

// Both cards' prepared stat views, made without a click (`portPreparedStats`, `dos_prepare.js`):
// `{ supported: false, unsupported }`, or each side's displayed stats and their chains.
function readCardStats(overrides, trace = true) {
  return portPreparedStats(readCardPreparation(overrides, trace));
}

// The card the two prepared cards make (`dosNativeCard`, `dos_card.js`): both sides' stat views
// and the click the engine module resolves, or the reasons it is not computed.
function readCardClick(overrides) {
  return dosNativeCard(readCardPreparation(overrides));
}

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
// and the version's control table (`control_tables.js`) with its citations. This file builds the
// controls and marshals their state into it.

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

  for (const key of DOS_SPECIAL_CONSUMERS) grid.append(buildDosFlagCell(prefix, key));

}

// A flag's label is the selected version's, rewritten on a version switch (`refreshControlLabels`,
// `ui_abilities.js`).
function buildDosFlagCell(prefix, key) {
  const version = document.getElementById('gameVersion').value;
  const cell = document.createElement('span');
  cell.className = 'dos-special-label';
  cell.dataset.tooltip = dosSpecialFlagTooltip(key, version);
  cell.dataset.tooltipDosFlag = key;
  const chk = document.createElement('input');
  chk.type = 'checkbox';
  chk.id = prefix + 'DosFlag_' + key;
  const lbl = document.createElement('label');
  lbl.htmlFor = chk.id;
  lbl.textContent = dosSpecialFlagLabel(key, version);
  cell.append(chk, lbl);
  return cell;
}

// --- Modified Display ---

// The tooltip controller is initialized after the first calculation. Until then this is a no-op;
// afterwards it keeps a tooltip already open on a calculated output synchronized with that
// output's dynamic trace.
let refreshVisibleTooltipForElement = () => {};

// The chain presentation, for both kinds of chain the engine port publishes: a card stat's, read
// back from the write log (`dosStatChains`, `dos_prepare.js`), and a rider histogram's effective
// resistance or defense, read back from the native trace of the attack routine that computed it
// (`dosNativeClickChains`, `dos_card.js`; `renderRiderPanels`, `ui.js`).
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
