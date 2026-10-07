// --- UI Layer: ability and enchantment controls ---
// Builds the two ability panels and reads and writes their values, and applies the version
// gating and show-inactive rules deciding which controls a version may display. The gating
// rules themselves live in `ability_gating.js` (`data-scope="core"`); this file only applies
// them to the DOM.


function abilityControlId(prefix, abil) {
  return prefix + 'Abil_' + (abil.uiKey || abil.key);
}

function abilityDisplayLabel(abil) {
  return abil.label;
}

// Stable control vocabulary; per-hero choices come from the native initializer's profile.
// Casting increments use the union of the native roster's offered outcomes, not a UI limit.
let _heroExtraControlDefs = null;
function heroExtraControlDefs() {
  if (_heroExtraControlDefs) return _heroExtraControlDefs;
  const casting = new Set([0]);
  for (const unit of rosterRecordsForVersion(V_MOM_131)) {
    const identity = rosterCardIdentity(unit, V_MOM_131);
    if (!identity.isHero) continue;
    const option = dosHeroTalentOptions(identity.heroTypeId).find(def => def.id === 'casting');
    if (option) for (const [value] of option.options) casting.add(value);
  }
  _heroExtraControlDefs = [
    ...DOS_HERO_TALENTS.map(def => ({ ...def, options: [
      [0, 'None'], [1, '+1 talent step'], ...(def.superLabel ? [[2, '+2 talent steps']] : []),
    ] })),
    { id: 'casting', label: 'Casting skill', tooltip: DOS_HERO_CASTING_TOOLTIP,
      options: [...casting].sort((a, b) => a - b)
      .map(value => [value, value ? `+${value}` : 'None']) },
  ];
  return _heroExtraControlDefs;
}

function heroExtraControlId(prefix, id) { return prefix + 'HeroExtra_' + id; }

function heroTalentTooltip(def) {
  const version = document.getElementById('gameVersion').value;
  const tooltip = def.tooltip || controlTooltip(abilityDefByKey(def.id), version);
  if (!tooltip) throw new Error(`Hero talent '${def.id}' states no modeled-effect tooltip.`);
  return tooltip;
}

function heroStateFromControlValues(prefix, ids) {
  const defaults = defaultCardHeroState();
  const extraTalents = {};
  for (const def of heroExtraControlDefs()) {
    const text = ids[heroExtraControlId(prefix, def.id)] ?? '0';
    const value = Number(text);
    if (text === '' || !Number.isInteger(value)
        || !def.options.some(([option]) => option === value)) {
      throw new TypeError(`Hero extra '${def.id}'=${JSON.stringify(text)} names no control value.`);
    }
    if (value) extraTalents[def.id] = value;
  }
  return { rank: ids[prefix + 'HeroRank'] ?? defaults.rank, extraTalents };
}

function readCardHeroState(prefix) {
  const ids = {};
  for (const id of [prefix + 'HeroRank',
    ...heroExtraControlDefs().map(def => heroExtraControlId(prefix, def.id))]) {
    const control = document.getElementById(id);
    if (!control) throw new Error(`readCardHeroState: missing #${id}.`);
    ids[id] = control.value;
  }
  return heroStateFromControlValues(prefix, ids);
}

function buildHeroControls(prefix) {
  const rank = document.getElementById(prefix + 'HeroRank');
  for (const def of DOS_HERO_RANKS) {
    const option = document.createElement('option');
    option.value = def.id;
    option.textContent = def.label;
    rank.appendChild(option);
  }
  const section = document.createElement('div');
  section.id = prefix + 'HeroTalents';
  section.className = 'hero-talents';
  section.hidden = true;
  const heading = document.createElement('div');
  heading.className = 'abil-group-header';
  heading.textContent = 'Hero talents';
  const fixed = document.createElement('div');
  fixed.id = prefix + 'HeroFixed';
  fixed.className = 'hero-fixed';
  const hint = document.createElement('p');
  hint.className = 'hero-talents-hint';
  hint.textContent = 'Fixed talents are locked. Choose the additional talents for this hero; '
    + 'a combination unavailable in the game cannot be calculated.';
  const extras = document.createElement('div');
  extras.className = 'hero-extras';
  for (const def of heroExtraControlDefs()) {
    const label = document.createElement('label');
    label.htmlFor = heroExtraControlId(prefix, def.id);
    label.textContent = 'Extra ' + def.label;
    label.dataset.tooltip = heroTalentTooltip(def) + '\n\nAdded above this hero’s fixed talent. '
      + 'The choices offered for one talent still require a complete native combination.';
    const select = document.createElement('select');
    select.id = label.htmlFor;
    select.dataset.tooltip = label.dataset.tooltip;
    extras.append(label, select);
  }
  section.append(heading, fixed, hint, extras);
  document.getElementById(prefix + 'Abilities').prepend(section);
  refreshHeroControls(prefix, defaultCardHeroState());
}

function refreshHeroControls(prefix, heroState) {
  const version = document.getElementById('gameVersion').value;
  const identity = cardIdentity(prefix);
  const hero = heroState || readCardHeroState(prefix);
  const visible = isMoM131Version(version) && identity.isHero;
  const known = visible && Number.isInteger(identity.heroTypeId);
  const profile = known ? dosHeroProfile(identity.heroTypeId) : null;
  const offered = known ? dosHeroTalentOptions(identity.heroTypeId) : heroExtraControlDefs();
  const rank = document.getElementById(prefix + 'HeroRank');
  if (!DOS_HERO_RANKS.some(def => def.id === hero.rank)) {
    throw new TypeError(`Hero rank '${hero.rank}' is not offered.`);
  }
  rank.value = hero.rank;
  rank.disabled = !visible;
  rank.classList.toggle('version-hidden', !visible);
  document.querySelector(`label[for="${prefix}HeroRank"]`).classList.toggle('version-hidden', !visible);
  for (const suffix of ['Level']) {
    document.getElementById(prefix + suffix).classList.toggle('version-hidden', visible);
    document.querySelector(`label[for="${prefix}${suffix}"]`).classList.toggle('version-hidden', visible);
  }
  const section = document.getElementById(prefix + 'HeroTalents');
  section.hidden = !known;
  const fixed = document.getElementById(prefix + 'HeroFixed');
  fixed.textContent = '';
  if (profile) {
    for (const def of DOS_HERO_TALENTS) {
      const tier = profile.talents[def.id] || 0;
      if (!tier) continue;
      const input = document.createElement('input');
      input.value = tier === 2 ? def.superLabel : def.label;
      input.size = input.value.length;
      input.disabled = true;
      input.setAttribute('aria-label', 'Fixed hero talent');
      input.dataset.tooltip = 'Fixed starting talent, locked.\n\n' + heroTalentTooltip(def);
      fixed.appendChild(input);
    }
    if (profile.casting) {
      const input = document.createElement('input');
      input.value = `Casting skill ${profile.casting}`;
      input.size = input.value.length;
      input.disabled = true;
      input.setAttribute('aria-label', 'Fixed hero casting skill');
      input.dataset.tooltip = 'Fixed starting casting skill, locked.\n\n' + DOS_HERO_CASTING_TOOLTIP;
      fixed.appendChild(input);
    }
  }
  for (const def of heroExtraControlDefs()) {
    const select = document.getElementById(heroExtraControlId(prefix, def.id));
    const choices = offered.find(option => option.id === def.id);
    const options = choices ? [...choices.options] : [[0, 'None']];
    const value = hero.extraTalents[def.id] || 0;
    if (!options.some(([option]) => option === value)) {
      const universal = def.options.find(([option]) => option === value);
      if (!universal) {
        throw new TypeError(`Hero extra '${def.id}'=${value} is outside the control vocabulary.`);
      }
      // A mixed matrix can state a native-impossible combination for this particular hero.
      // Keep it visible and let the core publish its reason, rather than clear the state.
      options.push([value, universal[1] + ' (unavailable)']);
    }
    select.textContent = '';
    for (const [value, label] of options) {
      const option = document.createElement('option');
      option.value = String(value);
      option.textContent = label;
      select.appendChild(option);
    }
    select.value = String(value);
    select.disabled = !known || options.length === 1;
    const label = document.querySelector(`label[for="${select.id}"]`);
    label.classList.toggle('disabled-field', select.disabled);
    select.hidden = label.hidden = known && !choices && value === 0;
  }
}

// Card sections are titled by what the engine lets you change, not by def group. The
// `group` string stays the internal key (dataset.abilGroup drives version gating and
// group hiding); only the visible heading differs. "Enchantments" also heads the level,
// weapon and armor selects, which is why its heading names conditions too.
const ABIL_GROUP_HEADINGS = {
  Enchantments: 'Enchantments and conditions',
};

// The def groups that get their own show-all toggle.
const ABIL_TOGGLE_GROUPS = ['Abilities', 'Enchantments'];

// Each group hides its inactive items independently, tracked by a class on the section so
// both panels stay in step. Version-gated items are never revealed by either toggle.
function groupHidingClass(group) {
  return 'hide-inactive-' + group.toLowerCase().replace(/[^a-z]+/g, '-');
}

function isGroupHiding(section, group) {
  return section.classList.contains(groupHidingClass(group));
}

function buildAbilitiesUI(prefix) {
  const container = document.getElementById(prefix + 'Abilities');
  let gridDiv = null;
  // Enchantments render in two stacked blocks: a single-column block for selects/number
  // inputs, then a two-column block for the bool checkboxes (realm-ordered).
  let enchSelectRowDiv = null;
  let enchControlsDiv = null;
  let enchBoolsDiv = null;
  let currentGroup = '';
  let currentGroupClass = '';
  let currentSubgroup = '';
  for (const abil of abilityUiDefs()) {
    if (abil.group && abil.group !== currentGroup) {
      currentGroup = abil.group;
      currentGroupClass = 'group-' + currentGroup.toLowerCase().replace(/[^a-z]+/g, '-');
      currentSubgroup = '';
      gridDiv = null;
      enchSelectRowDiv = null;
      enchControlsDiv = null;
      enchBoolsDiv = null;
      const header = document.createElement('div');
      header.className = 'abil-group-header';
      header.dataset.abilGroup = currentGroup;
      // The heading carries the group's own show-all toggle, so it must render even when the
      // group has nothing visible — otherwise a roster unit with no abilities would offer no
      // way to reveal its greyed-out remainder.
      const title = document.createElement('span');
      title.textContent = ABIL_GROUP_HEADINGS[currentGroup] || currentGroup;
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'toggle-abil-btn';
      toggle.dataset.abilGroup = currentGroup;
      toggle.title = 'Show/hide inactive ' + (ABIL_GROUP_HEADINGS[currentGroup] || currentGroup).toLowerCase();
      header.append(title, toggle);
      container.appendChild(header);
      if (currentGroup === 'Enchantments') {
        // Level/weapon/armor are selectable pre-combat conditions, not roster-locked base
        // stats, so they belong under this heading rather than above the ability list.
        const section = container.closest('.abilities-section');
        const loadout = section && section.querySelector('.loadout-fields');
        if (loadout) container.appendChild(loadout);
        // Checkbox block first (two columns), then the controls below it: a three-column row for
        // the Elements/Discipline/Breakthrough dropdowns, then the remaining controls.
        enchBoolsDiv = document.createElement('div');
        enchBoolsDiv.className = 'abil-grid ' + currentGroupClass + ' ench-bools';
        enchBoolsDiv.dataset.abilGroup = currentGroup;
        container.appendChild(enchBoolsDiv);
        enchSelectRowDiv = document.createElement('div');
        enchSelectRowDiv.className = 'abil-grid ' + currentGroupClass + ' ench-select-row';
        enchSelectRowDiv.dataset.abilGroup = currentGroup;
        container.appendChild(enchSelectRowDiv);
        enchControlsDiv = document.createElement('div');
        enchControlsDiv.className = 'abil-grid ' + currentGroupClass + ' ench-controls';
        enchControlsDiv.dataset.abilGroup = currentGroup;
        container.appendChild(enchControlsDiv);
      }
    }
    if (abil.subgroup && abil.subgroup !== currentSubgroup) {
      currentSubgroup = abil.subgroup;
      // Enchantments render as one flat list: the subgroup is retained on each item (it still
      // drives version gating via subgroupAllowedForVersion), but we don't split into separate grids or
      // emit "All versions / Warlord only / ..." subgroup headers.
      if (currentGroup !== 'Enchantments') {
        gridDiv = null;
        if (!abil.subgroup.startsWith('_')) {
          const subheader = document.createElement('div');
          subheader.className = 'abil-subgroup-header';
          subheader.dataset.abilGroup = currentGroup;
          subheader.dataset.abilSubgroup = currentSubgroup;
          subheader.textContent = currentSubgroup;
          container.appendChild(subheader);
        }
      }
    }
    if (!gridDiv && currentGroup !== 'Enchantments') {
      gridDiv = document.createElement('div');
      gridDiv.className = 'abil-grid ' + currentGroupClass;
      gridDiv.dataset.abilGroup = currentGroup;
      if (currentSubgroup) gridDiv.dataset.abilSubgroup = currentSubgroup;
      container.appendChild(gridDiv);
    }
    // Most selects/number inputs live in the single-column controls block, but a few simple
    // numeric enchantments read better inline with the checkbox grid (they get realm-sorted
    // alongside it like any other entry).
    const inGridNumKeys = new Set(['resistanceToAll', 'holyBonus', 'pillarOfFaithRes']);
    const selectRowKeys = new Set(['discipline', 'disciplineWarlord', 'breakthrough']);
    const inBoolGrid = abil.type === 'bool' || inGridNumKeys.has(abil.key);
    let itemParent;
    if (currentGroup === 'Enchantments') {
      itemParent = selectRowKeys.has(abil.key) ? enchSelectRowDiv
        : inBoolGrid ? enchBoolsDiv
        : enchControlsDiv;
    } else {
      itemParent = gridDiv;
    }
    const id = abilityControlId(prefix, abil);
    const realmCls = abil.realm ? 'realm-' + abil.realm : '';
    const displayLabel = abilityDisplayLabel(abil);
    // Color only spell-name text: for dual-name ability/spell labels, wrap the spell part after '/'
    let labelHtml;
    if (realmCls && displayLabel.includes('/')) {
      const slashIdx = displayLabel.indexOf('/');
      labelHtml = displayLabel.slice(0, slashIdx + 1) + `<span class="${realmCls}">${displayLabel.slice(slashIdx + 1)}</span>`;
    } else if (realmCls) {
      labelHtml = `<span class="${realmCls}">${displayLabel}</span>`;
    } else {
      labelHtml = displayLabel;
    }
    if (abil.type === 'bool') {
      const lbl = document.createElement('label');
      lbl.className = 'abil-check abil-item';
      lbl.dataset.abilKey = abil.uiKey || abil.key;
      lbl.dataset.calcKey = abil.calcKey || abil.key;
      lbl.dataset.abilSource = abil.source || '';
      lbl.dataset.abilGroup = currentGroup;
      if (abil.alwaysVisible) lbl.dataset.alwaysVisible = 'true';
      if (currentSubgroup) lbl.dataset.abilSubgroup = currentSubgroup;
      if (abil.realm) lbl.dataset.realm = abil.realm;
      if (abil.tooltip) lbl.dataset.tooltip = controlTooltip(abil, document.getElementById('gameVersion').value);
      lbl.innerHTML = `<input type="checkbox" id="${id}"> ${labelHtml}`;
      itemParent.appendChild(lbl);
    } else if (abil.type === 'select') {
      const row = document.createElement('div');
      row.className = 'abil-num-row abil-item';
      row.dataset.abilKey = abil.uiKey || abil.key;
      row.dataset.calcKey = abil.calcKey || abil.key;
      row.dataset.abilSource = abil.source || '';
      row.dataset.abilGroup = currentGroup;
      if (abil.alwaysVisible) row.dataset.alwaysVisible = 'true';
      if (currentSubgroup) row.dataset.abilSubgroup = currentSubgroup;
      row.dataset.abilDefault = abil.options[0][0];
      if (abil.tooltip) row.dataset.tooltip = controlTooltip(abil, document.getElementById('gameVersion').value);
      const opts = abil.options.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
      row.innerHTML = `<label for="${id}">${labelHtml}</label><select id="${id}">${opts}</select>`;
      itemParent.appendChild(row);
    } else if (abil.type === 'numcheck') {
      const row = document.createElement('div');
      row.className = 'abil-num-row abil-item';
      row.dataset.abilKey = abil.uiKey || abil.key;
      row.dataset.calcKey = abil.calcKey || abil.key;
      row.dataset.abilSource = abil.source || '';
      row.dataset.abilGroup = currentGroup;
      if (abil.alwaysVisible) row.dataset.alwaysVisible = 'true';
      if (currentSubgroup) row.dataset.abilSubgroup = currentSubgroup;
      if (abil.tooltip) row.dataset.tooltip = controlTooltip(abil, document.getElementById('gameVersion').value);
      const { min, max } = abilityNumberRange(abil);
      row.innerHTML = `<input type="checkbox" id="${id}_on"><label for="${id}">${labelHtml}</label><input type="number" id="${id}" value="0" min="${min}" max="${max}" step="1">`;
      itemParent.appendChild(row);
    } else {
      const row = document.createElement('div');
      row.className = 'abil-num-row abil-item';
      row.dataset.abilKey = abil.uiKey || abil.key;
      row.dataset.calcKey = abil.calcKey || abil.key;
      row.dataset.abilSource = abil.source || '';
      row.dataset.abilGroup = currentGroup;
      if (abil.alwaysVisible) row.dataset.alwaysVisible = 'true';
      if (currentSubgroup) row.dataset.abilSubgroup = currentSubgroup;
      if (abil.realm) row.dataset.realm = abil.realm;
      if (abil.tooltip) row.dataset.tooltip = controlTooltip(abil, document.getElementById('gameVersion').value);
      const { min, max } = abilityNumberRange(abil);
      row.innerHTML = `<label for="${id}">${labelHtml}</label><input type="number" id="${id}" value="0" min="${min}" max="${max}" step="1">`;
      itemParent.appendChild(row);
    }
  }

  // The enchantment grid items come from several version subgroups. Sort the merged list so it
  // reads primarily by realm (non-realm → arcane → life → death → chaos → nature → sorcery) and
  // alphabetically by label within each realm.
  if (enchBoolsDiv) {
    const REALM_RANK = { '': 0, arcane: 1, life: 2, death: 3, chaos: 4, nature: 5, sorcery: 6 };
    // Within the non-realm group, keep the "Received" number controls above the retort
    // checkboxes (num rows sort before checkboxes); other realms keep plain alpha order.
    [...enchBoolsDiv.children]
      .map(el => {
        const rank = REALM_RANK[el.dataset.realm || ''] ?? 0;
        const subRank = rank === 0 && !el.classList.contains('abil-num-row') ? 1 : 0;
        return [el, rank, subRank, el.textContent.trim().toLowerCase()];
      })
      .sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3].localeCompare(b[3]))
      .forEach(([el]) => enchBoolsDiv.appendChild(el));
  }
}

// One ability's control projection, shared by direct edits and the complete card writer.
// Presence is independent of magnitude: an enabled numcheck with value zero stays enabled.
function abilityControlValues(prefix, abil, val, source) {
  const id = abilityControlId(prefix, abil);
  const value = abilityControlValueRoundTrip(abil, val, source);
  if (abil.type === 'bool') return { [id]: value };
  return {
    [id]: String(value == null ? 0 : value),
    ...(abil.type === 'numcheck' ? { [id + '_on']: value != null } : {}),
  };
}

function setAbilityControlValue(prefix, abil, val) {
  const id = abilityControlId(prefix, abil);
  if (!document.getElementById(id)) return;
  for (const [controlId, value] of Object.entries(abilityControlValues(prefix, abil, val,
    `Ability control '${id}'`))) {
    const el = document.getElementById(controlId);
    if (!el) continue;
    if (el.type === 'checkbox') el.checked = !!value;
    else el.value = value;
  }
}

function getAbilityControlValue(prefix, abil) {
  const el = document.getElementById(abilityControlId(prefix, abil));
  if (!el) return undefined;
  if (abil.type === 'bool') return el.checked;
  if (abil.type === 'select') return el.value;
  if (abil.type === 'numcheck') {
    const chk = document.getElementById(abilityControlId(prefix, abil) + '_on');
    return chk && chk.checked ? (parseInt(el.value) || 0) : null;
  }
  return parseInt(el.value) || 0;
}

// The optional `source` narrowing the bulk apply/clear pair shares: an absent filter admits
// every def, a present one admits only its own source. One rule, so the pair cannot drift into
// applying over a wider set than it clears.
function abilitySourceExcluded(abil, sourceFilter) {
  return !!sourceFilter && abil.source !== sourceFilter;
}

function applyAbilities(prefix, abilValues, sourceFilter) {
  for (const abil of abilityUiDefs()) {
    if (abilitySourceExcluded(abil, sourceFilter)) continue;
    const val = presetAbilityStatedValue(abil, abilValues);
    setAbilityControlValue(prefix, abil, val);
  }
}

function clearAbilities(prefix, sourceFilter) {
  for (const abil of abilityUiDefs()) {
    if (abilitySourceExcluded(abil, sourceFilter)) continue;
    const defaultValue = abil.type === 'select' ? abil.options[0][0]
      : abil.type === 'numcheck' ? null
      : abil.type === 'bool' ? false
      : 0;
    setAbilityControlValue(prefix, abil, defaultValue);
  }
}

// --- Visibility ---

// Show/hide (and reset when hidden) the version-restricted controls in the global-enchantment
// frame. Safe to call repeatedly; invoked on version change, reset, and state restore.
// The one DOM home for a battlefield enchantment the selected version does not have: the row is
// hidden, the control is disabled, and its value is cleared. The clearing is not decided here —
// `applyGlobalVersionGating` (`card_state.js`) is its one implementation, and this writes back only
// what that pass changed, exactly as the ability loop in `updateTypeVisibility` does.
//
// Until F260.7 the rule had three statements: this function cleared four ids, a second block in
// `updateTypeVisibility` cleared three of them (never `chaosConjunction`) and also disabled them,
// and `applyGlobalVersionGating` decided the values for a globals object built without the page.
// Nothing had moved, because every path that could set a disallowed global ran one of the two
// blocks — but which of the four ids got which half of the treatment was an accident of the two
// lists, and a fifth enchantment would have had to be added to both. `updateTypeVisibility` now
// calls this instead of restating it (F260.3's close block, question 2).
function updateGlobalEnchantmentVisibility(version) {
  const globals = { ...collectGlobals(), version };
  const gated = applyGlobalVersionGating(globals);
  for (const id of GLOBAL_ENCHANTMENT_CONTROL_IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    // A tick sits in a `.check-label`; a count (`GLOBAL_VALUE_CONTROL_OFF_VALUES`) is a number
    // input in a `.field-group` beside its label.
    const wrapper = el.closest('.check-label') || el.closest('.field-group') || el;
    const allowed = globalEnchantmentAllowedForVersion(id, version);
    wrapper.classList.toggle('version-hidden', !allowed);
    wrapper.classList.toggle('disabled-field', !allowed);
    el.disabled = !allowed;
    if (gated[id] === globals[id]) continue;
    if (el.type === 'checkbox') el.checked = gated[id]; else el.value = gated[id];
  }
}

// Which of the level/weapon/armor selects the engine disregards for the current unit:
// fantastic units lock all three — except Zombies' weapons and,
// in Warlord, level while Spirit Link is active — heroes lock level+weapon, and armor
// additionally doesn't exist in MoM versions.
// The rule itself is `cardStateLoadoutLocks` (`card_state.js`, `data-scope="core"`), so the page
// and the preset applier lock the same fields; what stays here is the DOM half — which of the two
// identity sources speaks, and the Spirit Link tick.
function loadoutLockState(prefix) {
  const version = document.getElementById('gameVersion').value;
  const unitSel = document.getElementById(prefix + 'Unit');
  const identity = unitSel.value === 'custom'
    ? readIdentityControls(prefix)
    : createRosterUnitIdentity(version,
      (unitDatabases[version] || []).find(u => u.id === parseInt(unitSel.value)));
  const spiritLinkEl = document.getElementById(prefix + 'Abil_spiritLink');
  return cardStateLoadoutLocks(identity, spiritLinkEl && spiritLinkEl.checked, version);
}

// Single owner of the disabled + greyed-label styling for the three loadout selects,
// so all three rows grey out consistently. Values are deliberately NOT reset here
// (selection-time resets live in updateUnitLock / updateCustomLevelState) so state
// restores and presets never get clobbered — except MoM armor, where the control
// doesn't exist and a leftover orihalcon value would still reach the engine.
function updateLoadoutLocks(prefix) {
  const locks = loadoutLockState(prefix);
  for (const [field, locked] of [['Level', locks.level], ['Weapon', locks.weapon], ['Armor', locks.armor]]) {
    const sel = document.getElementById(prefix + field);
    const label = document.querySelector(`label[for="${prefix + field}"]`);
    sel.disabled = locked;
    if (label) label.classList.toggle('disabled-field', locked);
  }
  // Armor quality doesn't exist in MoM: hide the row entirely (and reset the value so
  // a leftover orihalcon never reaches the engine).
  const armorSel = document.getElementById(prefix + 'Armor');
  const armorLabel = document.querySelector(`label[for="${prefix}Armor"]`);
  // `versionHasArmorQuality` (`ability_gating.js`) is the rule's one home, so this reset and the
  // one `applyVersionGating` performs on a card state cannot drift apart.
  const noArmor = !versionHasArmorQuality(document.getElementById('gameVersion').value);
  armorSel.classList.toggle('version-hidden', noArmor);
  if (armorLabel) armorLabel.classList.toggle('version-hidden', noArmor);
  if (noArmor) armorSel.value = 'normal';
  refreshHeroControls(prefix);
}

function updateTypeVisibility() {
  ['aRtbType', 'bRtbType'].forEach(id => {
    const sel = document.getElementById(id);
    const input = sel.nextElementSibling;
    if (input) input.classList.toggle('disabled-field', sel.value === 'none');
  });

  const version = document.getElementById('gameVersion').value;
  const modern = isModernVersion(version);
  document.querySelectorAll('.dos-special-attack').forEach(el => el.classList.toggle('version-hidden', modern));
  document.querySelectorAll('.modern-attack').forEach(el => el.classList.toggle('version-hidden', !modern));
  // The two engine families keep different To-Hit records: DOS the unit type's one To_Hit, modern
  // one common `hitchance` plus four channel modifiers (Units.RecalculateUnits.pas:203-219), and
  // only the modern record has a To Block. The card shows the record the version has.
  document.querySelectorAll('.dos-chance').forEach(el => el.classList.toggle('version-hidden', modern));
  document.querySelectorAll('.modern-chance').forEach(el => el.classList.toggle('version-hidden', !modern));
  document.querySelectorAll('.modern-special').forEach(el => el.classList.toggle('version-hidden', !modern));
  updateModernSpecialDuplicates(modern);
  updateDosSpecialDuplicates(!modern);
  updateLoadoutLocks('a');
  updateLoadoutLocks('b');

  // Version restrictions on enchantments. The clearing is not done here: `applyVersionGating`
  // (`card_state.js`, `data-scope="core"`) is its one implementation, and the panel writes back
  // the values it decided. Anything the pure pass leaves alone is left alone here too, so the
  // page and a control-free card state are gated by the same code rather than by two rules that
  // agree until they don't (F260.3). What stays here is the DOM half: the classes and the
  // disabled attribute, neither of which is state.
  for (const prefix of ['a', 'b']) {
    // A roster (non-custom) unit locks its panel: its innate ability controls become
    // read-only. We disable them so they get the same native disabled styling as the
    // version-gated controls below — but unlike version gating we must NOT clear their
    // value, since those checkboxes carry the unit's innate abilities for the calculation.
    const panelLocked = document.getElementById(prefix + 'Abilities').classList.contains('locked');
    const cardState = collectCardState(prefix);
    const gatedState = applyVersionGating(cardState, version);
    for (const abil of abilityUiDefs()) {
      const el = document.getElementById(abilityControlId(prefix, abil));
      if (!el) continue;
      const versionGated = abilityVersionGated(abil, version);
      // Recorded on the item because updateAbilityVisibility must tell "impossible in this
      // version" (never shown) apart from "locked by a roster unit" (shown when the group's
      // toggle is on) — both of which merely set the control's disabled attribute.
      const gatedItem = el.closest('.abil-item');
      if (gatedItem) gatedItem.classList.toggle('abil-version-gated', versionGated);
      if (versionGated) {
        // Effect cannot exist in this version: disable, and write back whatever the gating pass
        // cleared. Only a value it actually changed is written, so a control the pass leaves
        // alone — a `num` input, a `numcheck` pair — keeps the number in its box exactly as the
        // page left it before F260.3.
        const uiKey = cardStateAbilityUiKey(abil);
        if (gatedState.abilities[uiKey] !== cardState.abilities[uiKey]) {
          setAbilityControlValue(prefix, abil, gatedState.abilities[uiKey]);
        }
        el.disabled = true;
      } else if (abil.source === 'ability') {
        // Innate ability of a roster unit: lock (value preserved). Enchantments stay
        // editable on roster units, so they are intentionally not locked here.
        el.disabled = panelLocked;
      } else {
        el.disabled = false;
      }
      // Keep a numcheck's on/off checkbox in lockstep with its number input (value preserved).
      const onChk = document.getElementById(abilityControlId(prefix, abil) + '_on');
      if (onChk) onChk.disabled = el.disabled;
    }
    // The modern To Block, which a DOS card does not offer: the gating pass states it 0 there.
    if (gatedState.toBlkMod !== cardState.toBlkMod) {
      document.getElementById(prefix + 'ToBlkMod').value = gatedState.toBlkMod;
    }
  }

  // Version restrictions on global combat enchantments, stated once in
  // `updateGlobalEnchantmentVisibility` above.
  updateGlobalEnchantmentVisibility(version);

  // The attacker's prepared record decides; a card the port does not prepare publishes none,
  // and then the control stays as the user left it.
  const stats = readCardStats(undefined, false);
  const hasRanged = !stats.supported || hasConventionalRangedAttack(stats.a);
  const rangedCheckLabel = document.getElementById('rangedCheckLabel');
  const rangedCheck = document.getElementById('rangedCheck');
  const rangedDist = document.getElementById('rangedDist');
  rangedCheckLabel.classList.toggle('disabled-field', !hasRanged);
  rangedCheck.disabled = !hasRanged;
  if (!hasRanged) rangedCheck.checked = false;

  document.getElementById('rangedDistLabel').classList.remove('disabled-field');
  rangedDist.classList.remove('disabled-field');
  rangedDist.disabled = false;
}

function refreshAbilityFieldVisibility() {
  updateTypeVisibility();
  updateAbilityVisibility();
  refreshControlTooltips();
}

// Globals and matrix rows share these explicitly authored descriptions.
// The HTML descriptions remain source material for deferred ports.
const MOM131_GLOBAL_TOOLTIPS = {
  trueLight: 'Life units: +1 positive melee and shared ranged/thrown/breath/gaze,\n+1 defense and +1 Resistance. Death units lose 1 from those stats.\nStates True Light for the whole battle, from any source.\nTrue Light and Darkness may both hold.',
  darkness: 'Death units: +1 positive melee and shared ranged/thrown/breath/gaze,\n+1 defense and +1 Resistance. Life units lose 1 from those stats.\nStates Darkness for the whole battle, from any source.\nTrue Light and Darkness may both hold.',
  wallOfFire: 'The city has Wall of Fire; ignored in water combat.\nA ground attacker crossing the fire line receives a strength-5\nfire area attack at 30% To Hit before melee. Flying, Teleporting\nand Merging units avoid it. Magic Immunity and Righteousness\nprevent its damage; Fire Immunity supplies 50 defense dice.',
  wallOfDarkness: 'The city has Wall of Darkness; ignored in water combat.\nRanged attacks from outside against units inside are refused,\nunless the attacker has True Sight. Illusion Immunity alone\ndoes not see through it.',
  heavenlyLight: 'The city has Heavenly Light; ignored in water combat.\nProvides True Light for the whole battle. Stops Eternal Night\nfrom supplying Darkness; the Darkness control states whether\nDarkness holds anyway.',
  cloudOfShadow: 'The city has Cloud of Shadow; ignored in water combat.\nProvides Darkness for the whole battle.',
  warpReality: 'Non-Chaos units: −20% common To Hit, affecting melee and the\nshared ranged/thrown/breath/gaze attack. Chaos units are exempt.',
  chaosSurgeHeld: 'Card A’s wizard, player 0, holds Chaos Surge.\nMoM 1.31 bug: that wizard’s flag affects Chaos units on both sides.\n+2 positive melee and shared ranged/thrown/breath/gaze strength.\nNo Resistance bonus. Chaos Channels assigns Fire Breath 2\nafterward, replacing that slot’s bonus.',
  nodeAura: 'Units of the node’s realm: +2 melee, +2 positive shared\nranged/thrown/breath/gaze, +2 defense and +2 Resistance.\nFantastic status is not required.',
  rangedCheck: 'Requests a ranged click at the stated distance.\nThe engine decides whether it is ranged, melee or refused.',
  rangedDist: 'Distance between the units’ squares. Missile and boulder attacks\nlose 10% To Hit per full 3 tiles; magical ranged has no penalty.\nLong Range caps the penalty at 10%. Heroes still pay it.\nIf no valid pair of squares can realize the distance and\npositions, the click is refused with zero damage.',
  cityWalls: 'The city’s walls; ignored in water combat.\nA unit inside gets extra defense against an attacker outside:\n+3 on an intact wall square; +1 on a damaged wall or inner square.\nDamaged means every segment was damaged by Wall Crusher.\nMoM 1.31: when a Wall Crusher clicks an invisible unit hidden on an intact wall, the click can target the wall instead; neither unit takes damage.',
  strategicDefender: 'The side defending the combat square owns its city.\nThe other side is the strategic attacker.\nCard A always makes the click being calculated.',
};
function globalControlTooltip(key, version) {
  if (!isMoM131Version(version)) return UNPORTED_CONTROL_TOOLTIP;
  if (Object.hasOwn(MOM131_GLOBAL_TOOLTIPS, key)) return MOM131_GLOBAL_TOOLTIPS[key];
  if (!globalEnchantmentAllowedForVersion(key, version)) return '';
  throw new Error(`Global '${key}' has no tooltip for ${version}.`);
}

// Card conditions have one description for both cards and matrix rows.
const MOM131_CONDITION_TOOLTIPS = {
  Level: 'The unit’s experience before Heroism, Crusade and Warlord.\n'
    + 'Fantastic units do not receive ordinary level bonuses.\n'
    + 'Regular: +1 attack and Resistance.\n'
    + 'Veteran: also +1 defense and another +1 Resistance.\n'
    + 'Elite: also +1 attack, Resistance and HP, and +10% To Hit.\n'
    + 'Crusade and Warlord can raise the effective level further.\n'
    + 'Attack bonuses require positive melee or shared attack strength.',
  HeroRank: 'The hero’s base experience rank. Heroism, Crusade and the\n'
    + 'owning wizard’s Warlord retort affect the resulting level.',
  Weapon: 'Base normal units can receive weapon material bonuses.\n'
    + 'Magic: +10% To Hit. Mithril also adds +1 attack and defense;\n'
    + 'Adamantium adds +2 attack and defense instead.\n'
    + 'Attack bonuses apply to positive melee and to missile,\n'
    + 'boulder and thrown; defense always receives the material bonus.\n'
    + 'All three materials bypass Weapon Immunity.\n'
    + 'Hero equipment is not modeled.',
  CityPosition: 'Where the unit stands: outside the city, on a wall square,\n'
    + 'or on one of the four inner squares. Wall defense applies\n'
    + 'only against an attacker outside. Ignored in water combat.\n'
    + 'The calculator chooses a legal pair of squares of these kinds\n'
    + 'at the stated distance. If none exists, the click is refused.',
  Dmg: 'Regular damage already taken when the click is made.\n'
    + 'Healing before the click does not reduce this stated damage.',
  BaseRace: 'The unit’s race or magical realm before enchantments.\n'
    + 'Some effects change it; eligibility follows the race or realm\n'
    + 'present when that effect is attempted.\n'
    + 'Undead: the Fantastic race of no realm. The unit’s attacks bypass\n'
    + 'Weapon Immunity, Leadership does not raise them, and spells that\n'
    + 'target only normal units refuse it. No effect for the units of a\n'
    + 'realm applies to it. No MoM 1.31 spell gives a unit this race; the\n'
    + 'Undead ability makes the unit Death instead.',
};
function conditionControlTooltip(key, version) {
  if (!isMoM131Version(version)) return UNPORTED_CONTROL_TOOLTIP;
  return MOM131_CONDITION_TOOLTIPS[key] || '';
}

function refreshControlTooltips() {
  const version = document.getElementById('gameVersion').value;
  const write = (element, text) => {
    if (!element) return;
    if (text) element.dataset.tooltip = text;
    else delete element.dataset.tooltip;
    refreshVisibleTooltipForElement(element);
  };
  for (const def of abilityUiDefs()) {
    const text = controlTooltip(def, version);
    for (const prefix of ['a', 'b']) {
      const control = document.getElementById(abilityControlId(prefix, def));
      if (control) {
        const row = control.closest('.abil-item');
        write(row, text);
        if (row) for (const child of row.querySelectorAll('input, select, label')) write(child, text);
      }
      if (def.source === 'ability') {
        const flag = document.getElementById(prefix + 'DosFlag_' + def.key);
        write(flag && flag.closest('.dos-special-label'), text);
      }
    }
  }
  for (const element of document.querySelectorAll('[data-tooltip-ability-key]')) {
    write(element, controlTooltip(abilityDefByKey(element.dataset.tooltipAbilityKey), version));
  }
  for (const element of document.querySelectorAll('.dos-special-magnitude')) {
    write(element, dosSpecialControlTooltip(version));
  }
  for (const key of new Set([...Object.keys(MOM131_GLOBAL_TOOLTIPS),
    ...GLOBAL_ENCHANTMENT_CONTROL_IDS])) {
    const text = globalControlTooltip(key, version);
    const control = document.getElementById(key);
    write(control, text);
    write(document.querySelector(`label[for="${key}"]`)
      || (control && control.closest('label')), text);
  }
  for (const key of Object.keys(MOM131_CONDITION_TOOLTIPS)) {
    const text = conditionControlTooltip(key, version);
    for (const prefix of ['a', 'b']) {
      write(document.getElementById(prefix + key), text);
      write(document.querySelector(`label[for="${prefix + key}"]`), text);
    }
  }
}

// --- Ability Visibility ---

// Check if a single ability item is "active" (non-default value)
function isAbilityActive(item) {
  const key = item.dataset.abilKey;
  if (!key) return false;
  const chk = item.querySelector('input[type="checkbox"]');
  const numInput = item.querySelector('input[type="number"]');
  const sel = item.querySelector('select');

  // numcheck: has a _on checkbox and a number input
  if (chk && numInput) return chk.checked;
  // bool: just a checkbox
  if (chk) return chk.checked;
  // select: non-default value
  if (sel) return sel.value !== (item.dataset.abilDefault || sel.options[0].value);
  // num: non-zero
  if (numInput) return parseInt(numInput.value) !== 0;
  return false;
}

// Update which abilities are shown based on active state.
// Hides inactive items, group headers, and empty grid containers when in hide-inactive mode.
// An item is on screen only if neither hiding rule applies: abil-hidden (inactive/disabled,
// owned by updateAbilityVisibility) or abil-duplicate (shown on the stat card instead).
function isAbilityItemVisible(item) {
  return !item.classList.contains('abil-hidden') && !item.classList.contains('abil-duplicate');
}

function updateAbilityVisibility() {
  for (const prefix of ['a', 'b']) {
    const section = document.getElementById(prefix + 'Abilities').closest('.abilities-section');
    if (!section) continue;
    const items = section.querySelectorAll('.abil-item');

    items.forEach(item => {
      const active = isAbilityActive(item);
      const focused = item.contains(document.activeElement);
      const alwaysVisible = item.dataset.alwaysVisible === 'true';
      // An effect the selected version cannot have is never shown; neither toggle reveals it.
      // Everything else follows its own group's toggle, so "show all" on Abilities reveals a
      // roster unit's greyed-out, locked remainder as well as its inactive ones.
      const gated = item.classList.contains('abil-version-gated');
      const hiding = isGroupHiding(section, item.dataset.abilGroup || '');
      item.classList.toggle('abil-hidden', gated || (hiding && !active && !focused && !alwaysVisible));
    });

    // Hide subgroup headers when all their children are hidden
    section.querySelectorAll('.abil-subgroup-header').forEach(header => {
      const group = header.dataset.abilGroup;
      const subgroup = header.dataset.abilSubgroup;
      const subgroupItems = section.querySelectorAll(
        `.abil-item[data-abil-group="${group}"][data-abil-subgroup="${subgroup}"]`
      );
      const anyVisible = [...subgroupItems].some(isAbilityItemVisible);
      header.classList.toggle('abil-hidden', !anyVisible);
    });

    // Group headers always render: each carries its group's toggle, and its label text is
    // how the card's two sections are named. An empty group looks no different.
    section.querySelectorAll('.abil-group-header').forEach(header => {
      header.classList.remove('abil-hidden');
      const btn = header.querySelector('.toggle-abil-btn');
      if (btn) btn.textContent = isGroupHiding(section, header.dataset.abilGroup) ? 'Show all' : 'Hide inactive';
    });

    // Hide empty grid containers
    section.querySelectorAll('.abil-grid').forEach(grid => {
      const items = grid.querySelectorAll('.abil-item');
      let anyVisible = false;
      items.forEach(item => {
        if (isAbilityItemVisible(item)) anyVisible = true;
      });
      grid.classList.toggle('abil-hidden', !anyVisible);
    });

  }
}

// Toggle one group's inactive items, in one panel. Each panel keeps its own state per
// group, so the attacker and defender cards can be expanded independently.
function toggleGroupInactive(group, section) {
  if (!section || !group) return;
  section.classList.toggle(groupHidingClass(group));
  updateAbilityVisibility();
}

