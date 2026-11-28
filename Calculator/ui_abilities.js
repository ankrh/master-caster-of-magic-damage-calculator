// --- UI Layer: ability and enchantment controls ---
// Builds the two ability panels and reads and writes their values, and applies the version
// gating and show-inactive rules deciding which controls a version may display. The gating
// rules themselves live in `ability_gating.js` (`data-scope="core"`); this file only applies
// them to the DOM.


function abilityControlId(prefix, abil) {
  return prefix + 'Abil_' + (abil.uiKey || abil.key);
}

// Writes the version's card label (`cardControlLabel`) into the control's item, in the
// normal text colour: the card's realm headings carry the realm. A checkbox's label text follows
// its box inside the item's name cell; the other controls have a `<label for>` of their own. A
// control the version does not offer is hidden (`abilityVersionGated`) and shows no label.
function writeAbilityLabel(control, abil, version) {
  const text = cardControlLabel(abil, version);
  if (controlType(abil, version) === 'bool') {
    while (control.nextSibling) control.nextSibling.remove();
    control.after(' ' + text);
    return;
  }
  const label = document.querySelector(`label[for="${control.id}"]`);
  if (!label) throw new Error(`writeAbilityLabel: #${control.id} has no label.`);
  label.textContent = text;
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

// A hero talent control's description under `version`.
function heroTalentTooltip(def, version) {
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
    label.dataset.tooltip = heroTalentTooltip(def, document.getElementById('gameVersion').value) + '\n\nAdded above this hero’s fixed talent. '
      + 'Only a combination of talents the game can roll for this hero can be calculated.';
    const select = document.createElement('select');
    select.id = label.htmlFor;
    select.dataset.tooltip = label.dataset.tooltip;
    extras.append(label, select);
  }
  section.append(heading, fixed, hint, extras);
  document.getElementById(prefix + 'Abilities').prepend(section);
  refreshHeroControls(prefix, defaultCardHeroState(), { isHero: false });
}

// Side `prefix`'s hero controls holding `hero`, for a card of identity `identity` under the
// selected version: the rank shown for a hero in a version that offers heroes
// (`dosHeroesOffered`, `dos_translate.js`), and the talents section filled with that
// hero type's fixed talents and the additions it offers, shown where the version offers it
// (`heroTalentControlsOffered`, `ability_gating.js`). A roster hero's fixed talents apply whether
// or not the section is shown (`dosHeroResolve`, `dos_heroes.js`).
function refreshHeroControls(prefix, hero, identity) {
  const version = document.getElementById('gameVersion').value;
  const visible = dosHeroesOffered(version) && identity.isHero;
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
  section.hidden = !known || !heroTalentControlsOffered(version);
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
      input.dataset.tooltip = 'Fixed starting talent, locked.\n\n' + heroTalentTooltip(def, version);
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

// The card's two show-all groups are the defs' `group`s. The `group` string stays the internal key
// (dataset.abilGroup drives version gating and group hiding); only the visible heading differs.
// "Enchantments" also heads the owning wizard's and the off-card allies' rows, which is why its
// heading names conditions too.
const ABIL_GROUP_HEADINGS = {
  Enchantments: 'Enchantments and conditions',
};

// The def groups that get their own show-all toggle.
const ABIL_TOGGLE_GROUPS = ['Abilities', 'Enchantments'];

// Under its group's heading, each def sits in one subgroup, in this order. Abilities are grouped
// by meaning; the special attacks and values subgroup also holds the unit type's special values
// (`buildDosSpecialCard`, `buildModernSpecialCard`, `ui_card.js`). Every ability def is named in
// exactly one list. A def stating the unit's own record in the selected version sits beside the
// level instead (`placeAbilityItems`).
const ABILITY_SUBGROUPS = Object.freeze([
  { key: 'attacks', heading: 'Special attacks and values', special: true },
  { key: 'immunities', heading: 'Immunities' },
  { key: 'other', heading: 'Other' },
]);
const ABILITY_SUBGROUP_KEYS = Object.freeze({
  attacks: ['stoningGaze', 'stoningTouch', 'deathGaze', 'deathTouch', 'doomGaze',
    'lifeSteal', 'poison', 'holyBonus', 'resistanceToAll', 'exorcise', 'destruction',
    'dispelEvil', 'doom', 'amplifier', 'bloodSucker', 'rage'],
  immunities: ['coldImmunity', 'magicImmunity', 'deathImmunity', 'missileImmunity', 'fireImmunity',
    'poisonImmunity', 'stoningImmunity', 'illusionImmunity', 'weaponImmunity', 'lightningResist'],
  other: ['armorPiercing', 'fear', 'createUndead', 'firstStrike', 'illusion', 'immolation',
    'longRange', 'largeShield', 'lucky', 'negateFirstStrike', 'invisibility', 'caster', 'charmed',
    'merging', 'nonCorporeal', 'flying', 'supernatural', 'teleporting', 'undead', 'mountaineer',
    'customAttribute', 'sailing', 'forester', 'sapiens', 'lordOfStorm', 'waterWalking',
    'innateWindWalking', 'mariner', 'transport', 'wallCrusher', 'noHealing', 'innateDarkForce'],
});

// Enchantments and conditions sit in three sections: Unit, the spells cast on the unit itself and
// the states it is in; Combat, the combat enchantments on its side and what the side's other
// units supply; Global, the owning wizard's overland enchantments and retorts. Each section's
// controls sit in leaves: Unit's spells by where they can be cast, its states apart, and every
// section's curses, cast by the enemy, apart.
const ENCHANTMENT_SECTIONS = Object.freeze([
  { key: 'unit', heading: 'Unit', leaves: [
    { key: 'overland', heading: 'Overland only' },
    { key: 'both', heading: 'Overland or combat' },
    { key: 'combat', heading: 'Combat only' },
    { key: 'curses', heading: 'Curses' },
    { key: 'state', heading: 'Conditions' },
  ] },
  { key: 'combat', heading: 'Combat', leaves: [
    { key: 'beneficial', heading: 'Beneficial', implied: true },
    { key: 'curses', heading: 'Curses' },
  ] },
  { key: 'global', heading: 'Global', leaves: [
    { key: 'beneficial', heading: 'Beneficial', implied: true },
    { key: 'curses', heading: 'Curses' },
  ] },
]);
// A realm subgroup's sections, after its unheaded `flat` one, which holds the rows whose version
// states no data to place them by (a paused version's `unportedPanel` row, or a control the
// version does not offer), so a paused version's panel is one flat list per realm,
// and Other for no realm. Other's sections have one leaf each.
const FLAT_SECTION = Object.freeze({ key: 'flat', leaves: [{ key: 'all' }] });
const REALM_SECTIONS = Object.freeze([FLAT_SECTION, ...ENCHANTMENT_SECTIONS]);
const OTHER_SECTIONS = Object.freeze([FLAT_SECTION,
  ...ENCHANTMENT_SECTIONS.map(sec => ({ key: sec.key, heading: sec.heading, leaves: [{ key: 'all' }] }))]);

// The Creation city section: what a Warlord card states of the city that built its unit
// (`creationCityLeaf`). It is one section in both layouts, after the rest, each row carrying its
// realm's colour; its labels drop the headings they would repeat, the section's at their start and
// a leaf's `labelSuffix` at their end (`cardControlLabel`).
const CREATION_CITY_SECTION = Object.freeze({ key: 'creation', heading: 'Creation city', leaves: [
  { key: 'city', heading: 'City' },
  { key: 'buildings', heading: 'Buildings' },
  { key: 'enchantments', heading: 'City enchantments' },
  { key: 'ores', heading: 'Resources in range', labelSuffix: ' in range' },
] });

// The card's enchantment subgroups, in order. Each panel shows its controls in one of two layouts,
// by its Group by realm toggle (`setGroupByRealm`): by default in the three sections, each row
// carrying its realm's colour (`style.css`) and each leaf's rows read by realm; grouped by realm,
// under each realm's heading in that realm's sections, and Other's for no realm. The subgroups of
// the layout not shown hold nothing, and do not render. The Creation city section is shown in
// both.
const ENCHANTMENT_SUBGROUPS = Object.freeze([
  ...ENCHANTMENT_SECTIONS.map(sec => ({ ...sec, section: true })),
  ...[['life', 'Life'], ['death', 'Death'], ['chaos', 'Chaos'], ['nature', 'Nature'],
    ['sorcery', 'Sorcery'], ['arcane', 'Arcane']]
    .map(([key, heading]) => ({ key, heading, realm: key, sections: REALM_SECTIONS })),
  { key: 'other', heading: 'Other', sections: OTHER_SECTIONS },
  { ...CREATION_CITY_SECTION, section: true },
]);
const ENCHANTMENT_REALMS = Object.freeze(ENCHANTMENT_SUBGROUPS
  .filter(sub => sub.realm).map(sub => sub.realm));

// The section and leaf of each panel kind whose place its row alone decides; a DOS `request` row's
// place is its SPELLDAT record's (`enchantmentPlace`).
//   wizardGlobal, perSide  the owning wizard's overland global enchantment;
//   retort                 the owning wizard's retort;
//   receivedBonus, ally    what off-card units of the card's side supply in this combat;
//   mutation, summon       a state of the unit (a conversion it underwent, how it was summoned),
//                          not a cast the card attempts.
// A `creationCity` row's place is the Creation city section's (`creationCityLeaf`).
const ENCHANTMENT_KIND_SECTIONS = Object.freeze({
  wizardGlobal: { section: 'global', leaf: 'beneficial' },
  perSide: { section: 'global', leaf: 'beneficial' },
  retort: { section: 'global', leaf: 'beneficial' },
  research: { section: 'global', leaf: 'beneficial' },
  receivedBonus: { section: 'combat', leaf: 'beneficial' },
  ally: { section: 'combat', leaf: 'beneficial' },
  mutation: { section: 'unit', leaf: 'state' },
  summon: { section: 'unit', leaf: 'state' },
});

// The Creation city leaf of each `creationCity` row's `role` (`control_tables.js`), and of the
// creation-city rows whose effect is not ported yet, which carry no role.
const CREATION_CITY_ROLE_LEAVES = Object.freeze({
  built: 'city', race: 'city', fortress: 'city', famine: 'city',
  building: 'buildings', racial: 'buildings', enchantment: 'enchantments', drawn: 'enchantments',
  ore: 'ores',
});

// The Creation city leaf `abil`'s row in `version` sits in, or null where the version offers no
// creation-city row for it. Halts on a role no leaf takes.
function creationCityLeaf(abil, version) {
  const row = controlTable(version).panel.get(abil.uiKey);
  if (!row) return null;
  if (row.kind === 'creationCity') {
    const leaf = CREATION_CITY_ROLE_LEAVES[row.role];
    if (!leaf) throw new Error(`Creation city row '${abil.uiKey}' has role '${row.role}', which no leaf takes.`);
    return leaf;
  }
  return null;
}

// The label `abil`'s card item shows in `version`: its control label (`controlLabel`), less the
// Creation city headings it repeats where the item sits under them (`CREATION_CITY_SECTION`).
function cardControlLabel(abil, version) {
  const label = controlLabel(abil, version);
  const leafKey = label && creationCityLeaf(abil, version);
  if (!leafKey) return label;
  const heading = CREATION_CITY_SECTION.heading;
  const suffix = CREATION_CITY_SECTION.leaves.find(leaf => leaf.key === leafKey).labelSuffix;
  let rest = label;
  if (rest.toLowerCase().startsWith(heading.toLowerCase())) {
    rest = rest.slice(heading.length).replace(/^:?\s+/, '');
  }
  if (suffix && rest.endsWith(suffix)) rest = rest.slice(0, -suffix.length);
  return rest ? rest[0].toUpperCase() + rest.slice(1) : label;
}

// A SPELLDAT eligibility byte's spellbooks (`eligibility`, dos_records.js; F405): a record is in the
// overland book when it is 0..4 and not 5, and in the combat book when it is not 1 or 5
// (`DOS_ELIGIBILITY_NO_BOOK`, `DOS_ELIGIBILITY_OVERLAND_ONLY`, native/engine_constants.h).
function spellCastingLeaf(spell, where) {
  const e = spell.eligibility;
  if (!Number.isInteger(e)) throw new Error(`${where}: its SPELLDAT record states no eligibility.`);
  const overland = e >= 0 && e !== 5;
  const combat = e !== 1 && e !== 5;
  if (overland && combat) return 'both';
  if (overland) return 'overland';
  if (combat) return 'combat';
  throw new Error(`${where}: its SPELLDAT record is in no spellbook.`);
}

// A CoM2 `spells.ini` spell's spellbooks (COM2_INI): it is in the overland book when its
// `castinglocation` (`Loc`) is below 8 (`IsOverlandSpell`, native/caster/spelltargeting.c), and in
// the combat book when it is 0, 2, 3, 4, 6, 7, 254 or 255 (`IsCombatSpell`,
// native/caster/combat_spells.c).
function com2SpellCastingLeaf(spell, where) {
  const loc = Number(spell.castinglocation);
  if (!Number.isInteger(loc)) throw new Error(`${where}: its spells.ini record states no castinglocation.`);
  const overland = loc < 8;
  const combat = [0, 2, 3, 4, 6, 7, 254, 255].includes(loc);
  if (overland && combat) return 'both';
  if (overland) return 'overland';
  if (combat) return 'combat';
  throw new Error(`${where}: its spells.ini record is in no spellbook.`);
}

// Where an enchantment-group control, or a def stating the unit's own record, sits under
// `version`: its section and leaf, or no section where its row states nothing to place it by, and
// the realm it shows, its def's. A DOS request row is a combat enchantment on the card's side
// when its record is of the combat-enchantment class (`SPELL_CLASS_UNKNOWN_0A`, F402) and a spell
// on the unit otherwise, a curse when the row says so (`curse`, control_tables.js), and otherwise
// in the leaf its record's spellbooks name. A CoM2 or Warlord request row is placed alike by its
// version's request list entry (`casterVersionData`, caster_translate.js), with the spell its
// version's `spells.ini` states: a combat enchantment when its spell's `spelltypegroup` is 10, a
// curse when it addresses the enemy, otherwise in the leaf its spell's spellbooks name; a row
// casting no spell (Undead earlier, a card statement) is a condition. A creation-city row is in
// the Creation city section (`creationCityLeaf`). Halts on a def no place takes.
function enchantmentPlace(abil, version) {
  const realm = abil.realm || null;
  if (realm && !ENCHANTMENT_REALMS.includes(realm)) {
    throw new Error(`Enchantment '${abil.uiKey}' names realm '${realm}', which has no heading.`);
  }
  const creation = creationCityLeaf(abil, version);
  if (creation) return { section: CREATION_CITY_SECTION.key, leaf: creation, realm };
  const row = controlTable(version).panel.get(abil.uiKey);
  if (row && row.kind === 'request' && isDOSVersion(version)) {
    const where = `Enchantment '${abil.uiKey}' in ${version}`;
    const spell = (DOS_SPELL_DATA[version] || {})[row.request.spell];
    if (!spell) throw new Error(`${where}: its version states no SPELLDAT record ${row.request.spell}.`);
    const combat = spell.type === SPELL_CLASS_UNKNOWN_0A;
    const leaf = row.curse ? 'curses' : combat ? 'beneficial' : spellCastingLeaf(spell, where);
    return { section: combat ? 'combat' : 'unit', leaf, realm };
  }
  if (row && row.kind === 'request' && !isDOSVersion(version)) {
    const where = `Enchantment '${abil.uiKey}' in ${version}`;
    const { requests, ini } = casterVersionData(version);
    const entry = requests.find(e => e.key === abil.uiKey);
    if (!entry) throw new Error(`${where}: the request list has no entry for it.`);
    if (entry.spell === 0) return { section: 'unit', leaf: 'state', realm };
    const spell = ini['spells.ini'][entry.spell];
    if (!spell) throw new Error(`${where}: spells.ini has no record ${entry.spell}.`);
    const combat = Number(spell.spelltypegroup) === 10;
    const leaf = entry.addresses === 'enemy' ? 'curses'
      : combat ? 'beneficial' : com2SpellCastingLeaf(spell, where);
    return { section: combat ? 'combat' : 'unit', leaf, realm };
  }
  const kind = row && ENCHANTMENT_KIND_SECTIONS[row.kind];
  if (kind) return { section: kind.section, leaf: kind.leaf, realm };
  return { section: null, leaf: 'all', realm };
}

// The key of the grid that holds an enchantment at `place` (`enchantmentPlace`), in the realm
// layout when `byRealm` and in the section layout otherwise (`ENCHANTMENT_SUBGROUPS`); the
// Creation city section's in both.
function enchantmentPlaceKey(place, byRealm) {
  if (place.section === CREATION_CITY_SECTION.key) {
    return abilityPlaceKey('Enchantments', CREATION_CITY_SECTION.key, place.leaf);
  }
  const realm = place.realm || 'other';
  if (!place.section) return abilityPlaceKey('Enchantments', realm, 'flat', 'all');
  if (byRealm) {
    return abilityPlaceKey('Enchantments', realm, place.section, place.realm ? place.leaf : 'all');
  }
  return abilityPlaceKey('Enchantments', place.section, place.leaf);
}

// The place key of a grid: its group and the keys of the subgroup, section and leaf it is in.
function abilityPlaceKey(...parts) {
  return parts.join('|');
}

// The ability subgroup key of an Abilities `abilityUiDefs` entry. Halts on a def no subgroup takes.
function abilitySubgroupKey(abil) {
  if (abil.group !== 'Abilities') {
    throw new Error(`Control def '${abil.uiKey}' is in group '${abil.group}', not Abilities.`);
  }
  const keys = Object.keys(ABILITY_SUBGROUP_KEYS)
    .filter(key => ABILITY_SUBGROUP_KEYS[key].includes(abil.uiKey));
  if (keys.length !== 1) {
    throw new Error(`Ability '${abil.uiKey}' is in ${keys.length} card subgroups, not one.`);
  }
  return keys[0];
}

// --- The card view ---
//
// How the cards show their panels: whether each group hides its inactive items, and whether the
// enchantments are grouped by realm. It is the viewer's preference, not calculator state, as the
// colour scheme is (`ui_scheme.js`; CLAUDE.md, Input/output contract): one view for both cards,
// stored under its own key apart from the page state, so a share link does not carry it and Reset
// keeps it. A stored view this build cannot read (a field it does not have, or lacks, or a value
// that is not a boolean) is discarded.
const CARD_VIEW_KEY = 'cardView_v1';
const DEFAULT_CARD_VIEW = Object.freeze({
  hideInactive: Object.freeze(Object.fromEntries(ABIL_TOGGLE_GROUPS.map(group => [group, false]))),
  groupByRealm: false,
});

function isCardView(view) {
  const keys = (object, expected) => object !== null && typeof object === 'object'
    && !Array.isArray(object) && Object.keys(object).sort().join() === [...expected].sort().join();
  return keys(view, Object.keys(DEFAULT_CARD_VIEW))
    && keys(view.hideInactive, ABIL_TOGGLE_GROUPS)
    && ABIL_TOGGLE_GROUPS.every(group => typeof view.hideInactive[group] === 'boolean')
    && typeof view.groupByRealm === 'boolean';
}

// The stored view, or the default.
function storedCardView() {
  let stored = null;
  try { stored = localStorage.getItem(CARD_VIEW_KEY); } catch (err) { return DEFAULT_CARD_VIEW; }
  if (stored === null) return DEFAULT_CARD_VIEW;
  let view = null;
  try { view = JSON.parse(stored); } catch (err) { view = null; }
  if (isCardView(view)) return view;
  try { localStorage.removeItem(CARD_VIEW_KEY); } catch (err) { /* ignore */ }
  return DEFAULT_CARD_VIEW;
}

let cardView = null;
function currentCardView() {
  if (!cardView) cardView = storedCardView();
  return cardView;
}

// The panel `section` showing the card view: its groups' hiding classes, its Group by realm class
// and switch. Its items are placed by the caller.
function applyCardViewClasses(section) {
  const view = currentCardView();
  for (const group of ABIL_TOGGLE_GROUPS) {
    section.classList.toggle(groupHidingClass(group), view.hideInactive[group]);
  }
  section.classList.toggle('group-by-realm', view.groupByRealm);
  const toggle = section.querySelector('.group-by-realm-toggle input');
  if (toggle) toggle.checked = view.groupByRealm;
}

// The card view `next` stored and shown on both cards: each panel's classes, its items placed
// again where the realm grouping changed, and their visibility applied.
function setCardView(next) {
  if (!isCardView(next)) throw new Error(`setCardView: ${JSON.stringify(next)} is no card view.`);
  const regroup = next.groupByRealm !== currentCardView().groupByRealm;
  cardView = next;
  try { localStorage.setItem(CARD_VIEW_KEY, JSON.stringify(next)); } catch (err) { /* ignore */ }
  const version = document.getElementById('gameVersion').value;
  for (const prefix of ['a', 'b']) {
    applyCardViewClasses(document.getElementById(prefix + 'Abilities').closest('.abilities-section'));
    if (regroup) placeAbilityItems(prefix, version);
  }
  updateAbilityVisibility();
}

// Each group's hiding is tracked by a class on each panel's section, which the card view sets
// (`applyCardViewClasses`). Version-gated items are never revealed by either toggle.
function groupHidingClass(group) {
  return 'hide-inactive-' + group.toLowerCase().replace(/[^a-z]+/g, '-');
}

function isGroupHiding(section, group) {
  return section.classList.contains(groupHidingClass(group));
}

// A group's heading, which carries the group's own show-all toggle, so it renders even when the
// group has nothing visible: otherwise a roster unit with no abilities would offer no way to reveal
// its greyed-out remainder.
function abilityGroupHeader(group) {
  const header = document.createElement('div');
  header.className = 'abil-group-header';
  header.dataset.abilGroup = group;
  const title = document.createElement('span');
  title.textContent = ABIL_GROUP_HEADINGS[group] || group;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'toggle-abil-btn';
  toggle.dataset.abilGroup = group;
  toggle.title = 'Show/hide inactive ' + (ABIL_GROUP_HEADINGS[group] || group).toLowerCase();
  header.append(title, toggle);
  return header;
}

// One def's item, at its control type in `version` (`controlType`, `ability_gating.js`), which
// the item records: a table row of the card (`--row-columns`, `style.css`). A checkbox and its
// name fill the first column; a numeric def's strength stands in the third, a select spans the
// base and calculated columns; the last column is the "no effect" mark's (`renderNoEffectMarks`,
// `ui.js`).
function abilityItemElement(prefix, abil, version) {
  const id = abilityControlId(prefix, abil);
  const text = escHtmlAttr(cardControlLabel(abil, version));
  const type = controlType(abil, version);
  const item = document.createElement(type === 'bool' ? 'label' : 'div');
  item.className = 'abil-item ' + (type === 'bool' ? 'abil-check' : 'abil-num-row');
  item.dataset.controlType = type;
  item.dataset.abilKey = abil.uiKey;
  item.dataset.calcKey = abil.calcKey;
  item.dataset.abilSource = abil.source;
  item.dataset.abilGroup = abil.group;
  if (abil.alwaysVisible) item.dataset.alwaysVisible = 'true';
  if (abil.realm) item.dataset.realm = abil.realm;
  item.dataset.tooltip = controlTooltip(abil, version);
  if (type === 'bool') {
    item.innerHTML = `<span class="row-name row-name-full"><input type="checkbox" id="${id}"> ${text}</span>`;
  } else if (type === 'select') {
    item.dataset.abilDefault = abil.options[0][0];
    const opts = abil.options.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
    item.innerHTML = `<span class="row-name"><label for="${id}">${text}</label></span>`
      + `<select id="${id}" class="cell-select">${opts}</select>`;
  } else {
    const { min, max } = abilityNumberRange(abil);
    const chk = type === 'numcheck' ? `<input type="checkbox" id="${id}_on">` : '';
    item.innerHTML = `<span class="row-name row-name-wide">${chk}<label for="${id}">${text}</label></span>`
      + `<input type="number" id="${id}" class="cell-strength" value="0" min="${min}" max="${max}" step="1">`;
  }
  return item;
}

// One grid of items, at place `key` (`abilityPlaceKey`). Its checkbox rows flow into two table
// columns where the card is wide enough (`.abil-checks`, set by `layoutEnchantmentSections`); a
// row too wide for a column follows them across both (`.abil-wide`).
function abilityGrid(group, key) {
  const grid = document.createElement('div');
  grid.className = `abil-grid group-${group.toLowerCase()}`;
  grid.dataset.abilGroup = group;
  grid.dataset.place = key;
  return grid;
}

// A section's element, its heading (whose suffix `layoutEnchantmentSections` writes) and its
// leaves, each with its grid at `keyOf(leaf)`.
function enchantmentSectionElement(element, sec, keyOf, heading) {
  element.dataset.section = sec.key;
  if (sec.heading) {
    const head = heading(element.classList.contains('abil-subgroup')
      ? 'abil-subgroup-header' : 'abil-section-header', sec.heading);
    const suffix = document.createElement('span');
    suffix.className = 'abil-section-suffix';
    head.append(suffix);
    element.append(head);
  }
  for (const leafDef of sec.leaves) {
    const leaf = document.createElement('div');
    leaf.className = 'abil-leaf';
    leaf.dataset.leaf = leafDef.key;
    if (leafDef.heading) {
      leaf.dataset.heading = leafDef.heading;
      if (leafDef.implied) leaf.dataset.implied = 'true';
      leaf.append(heading('abil-leaf-header', leafDef.heading));
    }
    leaf.append(abilityGrid('Enchantments', keyOf(leafDef)));
    element.append(leaf);
  }
  return element;
}

// The Enchantments group's Group by realm switch (`setGroupByRealm`): a checkbox with the switch
// role, drawn as a track and knob (`style.css`). It has no id, so the calculator's control
// listener (`onCalculatorControl`, `ui.js`) does not read it: it is the card view, not page state.
function groupByRealmToggle(prefix) {
  const label = document.createElement('label');
  label.className = 'group-by-realm-toggle';
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.className = 'switch-input';
  box.setAttribute('role', 'switch');
  box.addEventListener('change', () => setGroupByRealm(box.checked));
  const track = document.createElement('span');
  track.className = 'switch-track';
  track.setAttribute('aria-hidden', 'true');
  label.append(box, track, 'Group by realm');
  label.dataset.prefix = prefix;
  return label;
}

// Both groups' headings and subgroups, in order, and in each enchantment subgroup its sections
// and leaves, each leaf with its grid; then each def's item, placed for the selected version
// (`placeAbilityItems`).
function buildAbilitiesUI(prefix) {
  const container = document.getElementById(prefix + 'Abilities');
  const version = document.getElementById('gameVersion').value;
  const heading = (className, text) => {
    const el = document.createElement('div');
    el.className = className;
    el.textContent = text;
    return el;
  };
  let firstGrid = null;
  for (const [group, subgroups] of [['Abilities', ABILITY_SUBGROUPS],
    ['Enchantments', ENCHANTMENT_SUBGROUPS]]) {
    container.appendChild(abilityGroupHeader(group));
    if (group === 'Enchantments') container.appendChild(groupByRealmToggle(prefix));
    for (const sub of subgroups) {
      const subgroup = document.createElement('div');
      subgroup.className = 'abil-subgroup';
      subgroup.dataset.abilGroup = group;
      subgroup.dataset.heading = sub.heading;
      if (sub.realm) subgroup.dataset.realm = sub.realm;
      if (sub.section) {
        enchantmentSectionElement(subgroup, sub,
          leaf => abilityPlaceKey(group, sub.key, leaf.key), heading);
        container.append(subgroup);
        continue;
      }
      subgroup.append(heading('abil-subgroup-header', sub.heading));
      if (sub.special) {
        const slot = document.createElement('div');
        slot.id = prefix + 'SpecialValues';
        subgroup.append(slot);
      }
      if (sub.sections) {
        for (const sec of sub.sections) {
          const section = document.createElement('div');
          section.className = 'abil-section';
          subgroup.append(enchantmentSectionElement(section, sec,
            leaf => abilityPlaceKey(group, sub.key, sec.key, leaf.key), heading));
        }
      } else {
        const grid = abilityGrid(group, abilityPlaceKey(group, sub.key));
        subgroup.append(grid);
        firstGrid = firstGrid || grid;
      }
      container.append(subgroup);
    }
  }
  // Every item starts in one grid; `placeAbilityItems` moves each to its place in the card view.
  for (const abil of abilityUiDefs()) firstGrid.appendChild(abilityItemElement(prefix, abil, version));
  applyCardViewClasses(container.closest('.abilities-section'));
  placeAbilityItems(prefix, version);
}

// Side `prefix`'s item for `abil`, wherever it is placed. Halts where the card has none.
function abilityItem(prefix, abil) {
  const item = document.getElementById(abilityControlId(prefix, abil))?.closest('.abil-item');
  if (!item) throw new Error(`Side ${prefix} has no item for '${abil.uiKey}'.`);
  return item;
}

// Whether side `prefix`'s panel shows its enchantments grouped by realm (`setGroupByRealm`).
function isGroupingByRealm(prefix) {
  return document.getElementById(prefix + 'Abilities').closest('.abilities-section')
    .classList.contains('group-by-realm');
}

// Both cards' enchantments shown grouped by realm, or not (the card view, `setCardView`).
function setGroupByRealm(on) {
  setCardView({ ...currentCardView(), groupByRealm: on });
}

// Each item of side `prefix` in its place under `version`: an enchantment, or a def stating the
// unit's own record (`abilityStatesUnitRecord`, `card_state.js`), at its `enchantmentPlace` in the
// panel's layout (`enchantmentPlaceKey`), as an enchantment whose group's toggle hides it when
// inactive; every other def in its own ability subgroup's grid. Then each grid's order, its column
// count, and each section's leaf headings follow what the version offers there
// (`sortAbilityGrids`, `layoutEnchantmentSections`). The Group by realm toggle shows where some
// offered control has a section to group.
function placeAbilityItems(prefix, version) {
  const byRealm = isGroupingByRealm(prefix);
  let sectioned = false;
  for (const abil of abilityUiDefs()) {
    const item = abilityItem(prefix, abil);
    const unitRecord = abilityStatesUnitRecord(abil, version);
    let key;
    let realm = null;
    if (abil.group === 'Enchantments' || unitRecord) {
      const place = enchantmentPlace(abil, version);
      key = enchantmentPlaceKey(place, byRealm);
      realm = place.realm;
      if (place.section) sectioned = true;
      item.dataset.abilGroup = 'Enchantments';
    } else {
      key = abilityPlaceKey(abil.group, abilitySubgroupKey(abil));
      realm = abil.realm || null;
      item.dataset.abilGroup = abil.group;
    }
    if (realm) item.dataset.realm = realm;
    else delete item.dataset.realm;
    const place = document.querySelector(`#${prefix}Abilities .abil-grid[data-place="${key}"]`);
    if (!place) throw new Error(`Side ${prefix} has no place '${key}' for '${abil.uiKey}'.`);
    if (item.parentElement === place) continue;
    item.classList.remove('abil-hidden');
    place.appendChild(item);
  }
  document.querySelector(`#${prefix}Abilities .group-by-realm-toggle`).hidden = !sectioned;
  sortAbilityGrids(prefix, version);
  layoutEnchantmentSections(prefix, version);
}

// Whether `el`, an ability grid item, is too wide for one of its two columns: a row that is neither a
// checkbox nor a number, whose compact row fits a column (`style.css`).
function abilityRowIsWide(el) {
  return !['bool', 'num', 'numcheck'].includes(el.dataset.controlType);
}

// What side `prefix`'s grids and sections offer under `version`, counting only the items the
// version offers (`abilityVersionGated`): a grid takes two columns when it offers a row that fits
// one, and its wide rows (`abilityRowIsWide`, sorted last by `sortAbilityGrids`) span both; a
// section that offers one leaf drops that leaf's heading, and its own
// heading names the leaf instead ("Combat · curses"), except a leaf the section's name already
// implies (Beneficial).
function layoutEnchantmentSections(prefix, version) {
  const defs = new Map(abilityUiDefs().map(def => [def.uiKey, def]));
  const offered = grid => [...grid.children]
    .filter(el => !abilityVersionGated(defs.get(el.dataset.abilKey), version));
  for (const grid of document.querySelectorAll(`#${prefix}Abilities .abil-grid`)) {
    for (const el of grid.children) el.classList.toggle('abil-wide', abilityRowIsWide(el));
    grid.classList.toggle('abil-checks', offered(grid).some(el => !el.classList.contains('abil-wide')));
  }
  for (const section of document.querySelectorAll(`#${prefix}Abilities [data-section]`)) {
    const suffix = section.querySelector(':scope > * > .abil-section-suffix');
    if (!suffix) continue;
    const leaves = [...section.querySelectorAll('.abil-leaf')]
      .filter(leaf => offered(leaf.querySelector('.abil-grid')).length);
    const lone = leaves.length === 1 ? leaves[0] : null;
    for (const leaf of section.querySelectorAll('.abil-leaf')) {
      leaf.classList.toggle('abil-leaf-lone', leaf === lone);
    }
    suffix.textContent = lone && lone.dataset.heading && !lone.dataset.implied
      ? ' · ' + lone.dataset.heading.toLowerCase() : '';
  }
}

// Each item whose control type differs in `version` (`controlType`) rebuilt in its place at that
// type, then each item placed for `version` (`placeAbilityItems`). The panels' controls are
// listened to at the document (`onCalculatorControl`, `ui.js`), so a rebuilt item needs no wiring;
// its value, visibility and marks are written after.
function rebuildAbilityItemsForVersion(version) {
  for (const prefix of ['a', 'b']) {
    for (const abil of abilityUiDefs()) {
      const item = abilityItem(prefix, abil);
      if (item.dataset.controlType === controlType(abil, version)) continue;
      item.replaceWith(abilityItemElement(prefix, abil, version));
    }
    placeAbilityItems(prefix, version);
  }
}

// Each place's items (`placeAbilityItems`) read alphabetically by `version`'s labels, the rows
// too wide for a column (`abilityRowIsWide`) after the rest; within each, a section layout's
// leaves read by realm first (`ENCHANTMENT_REALMS`, then no realm).
function sortAbilityGrids(prefix, version) {
  const defs = new Map(abilityUiDefs().map(def => [def.uiKey, def]));
  const realmRank = el => el.closest('.abil-subgroup[data-section]')
    ? (el.dataset.realm ? ENCHANTMENT_REALMS.indexOf(el.dataset.realm) : ENCHANTMENT_REALMS.length)
    : 0;
  for (const grid of document.querySelectorAll(`#${prefix}Abilities .abil-grid`)) {
    [...grid.children]
      .map(el => [el, realmRank(el), +abilityRowIsWide(el),
        cardControlLabel(defs.get(el.dataset.abilKey), version).toLowerCase()])
      .sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[3].localeCompare(b[3]))
      .forEach(([el]) => grid.appendChild(el));
  }
}

// One ability's control projection under `version`, for the card writer (`cardStateControlValues`,
// `ui_card.js`). Presence is independent of magnitude: an enabled numcheck with value zero stays
// enabled.
function abilityControlValues(prefix, abil, val, version, source) {
  const id = abilityControlId(prefix, abil);
  const value = abilityControlValueRoundTrip(abil, val, version, source);
  const type = controlType(abil, version);
  if (type === 'bool') return { [id]: value };
  return {
    [id]: String(value == null ? 0 : value),
    ...(type === 'numcheck' ? { [id + '_on']: value != null } : {}),
  };
}

// What an ability control holds, read at the type its item was built for (`abilityItemElement`).
function getAbilityControlValue(prefix, abil) {
  const el = document.getElementById(abilityControlId(prefix, abil));
  if (!el) return undefined;
  const type = el.closest('.abil-item').dataset.controlType;
  if (type === 'bool') return el.checked;
  if (type === 'select') return el.value;
  if (type === 'numcheck') {
    const chk = document.getElementById(abilityControlId(prefix, abil) + '_on');
    return chk && chk.checked ? (parseInt(el.value) || 0) : null;
  }
  return parseInt(el.value) || 0;
}

// --- Visibility ---

// The globals frame under `version`: a global the version's control table has no row for is
// hidden and disabled. Its value is the gating pass's (`applyGlobalVersionGating`, `card_state.js`).
function updateGlobalEnchantmentVisibility(version) {
  for (const id of GLOBAL_ENCHANTMENT_CONTROL_IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    // The control and its label sit in one wrapper (`buildGlobalsFrame`, `ui_card.js`).
    const wrapper = document.getElementById(id + 'Field');
    const allowed = globalEnchantmentAllowedForVersion(id, version);
    wrapper.classList.toggle('version-hidden', !allowed);
    wrapper.classList.toggle('disabled-field', !allowed);
    el.disabled = !allowed;
  }
}

// The Armor row of side `prefix`, hidden under the page state `state` in a version without armor
// quality (`versionHasArmorQuality`, `ability_gating.js`).
function updateArmorVisibility(prefix, state) {
  const noArmor = !versionHasArmorQuality(state.version);
  document.getElementById(prefix + 'Armor').classList.toggle('version-hidden', noArmor);
  const armorLabel = document.querySelector(`label[for="${prefix}Armor"]`);
  if (armorLabel) armorLabel.classList.toggle('version-hidden', noArmor);
}

// The Hero row of side `prefix` under the page state `state`. A version with a support table
// that offers no heroes (`dosHeroesOffered`, dos_translate.js; no Caster table offers them) does
// not offer it, and a card there that states a hero is unsupported (`dosTranslateCard`,
// `casterTranslateCard`); a version without a support table, which executes nothing, keeps it.
// The row still shows while the card states one, which a version switch, a saved state, a share
// link or a fixture can bring, so that the hero the card is refused for is shown and can be
// unticked.
function updateHeroIdentityVisibility(prefix, state) {
  const table = dosSupportTable(state.version) || casterSupportTable(state.version);
  const offered = !table || dosHeroesOffered(state.version) || state[prefix].identity.isHero;
  document.getElementById(prefix + 'BaseHero').closest('.card-row')
    .classList.toggle('version-hidden', !offered);
}

// The DOM half of the version gating and the record shapes, under the page state `state`: which
// engine family's attack and To-Hit rows show, which ability controls are hidden for the version
// (`abilityVersionGated`) or locked by a roster record, and which globals show. No value is
// written: the gating pass (`pageStateGated`, `page_state.js`) has decided them.
function updateTypeVisibility(state) {
  for (const prefix of ['a', 'b']) {
    const sel = document.getElementById(prefix + 'RtbType');
    document.getElementById(prefix + 'Rtb').classList.toggle('disabled-field', sel.value === 'none');
  }

  const version = state.version;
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

  for (const prefix of ['a', 'b']) {
    updateHeroIdentityVisibility(prefix, state);
    // A roster (non-custom) unit locks the ability rows its record states
    // (`rosterRecordStatesAbility`, `card_state.js`): they are disabled, with the same native
    // styling as the version-gated ones, and keep the record's values.
    const panelLocked = state.selections[prefix] !== 'custom';
    for (const abil of abilityUiDefs()) {
      const el = document.getElementById(abilityControlId(prefix, abil));
      if (!el) continue;
      const versionGated = abilityVersionGated(abil, version);
      // Recorded on the item because updateAbilityVisibility must tell a control the version
      // cannot have (never shown) apart from one a roster unit locks (shown when the group's
      // toggle is on): both merely set the control's disabled attribute.
      const gatedItem = el.closest('.abil-item');
      if (gatedItem) gatedItem.classList.toggle('abil-version-gated', versionGated);
      el.disabled = versionGated || (rosterRecordStatesAbility(abil, version) && panelLocked);
      // Keep a numcheck's on/off checkbox in lockstep with its number input.
      const onChk = document.getElementById(abilityControlId(prefix, abil) + '_on');
      if (onChk) onChk.disabled = el.disabled;
    }
  }

  updateGlobalEnchantmentVisibility(version);
}

// Each control's label is `version`'s (`control_tables.js`): the globals frame's labels, each
// into its `data-global-label` element, the ability and enchantment labels and the DOS special
// block's, and the enchantment grid re-sorted by them.
function refreshControlLabels(version) {
  for (const key of REQUIRED_GLOBAL_FIELDS) {
    if (key === 'version') continue;
    const label = document.querySelector(`[data-global-label="${key}"]`);
    if (!label) throw new Error(`refreshControlLabels: the globals frame has no label for '${key}'.`);
    label.textContent = globalControlLabel(key, version);
  }
  for (const prefix of ['a', 'b']) {
    for (const abil of abilityUiDefs()) {
      const control = document.getElementById(abilityControlId(prefix, abil));
      if (control) writeAbilityLabel(control, abil, version);
    }
    for (const key of DOS_SPECIAL_CONSUMERS) {
      const label = document.querySelector(`label[for="${prefix}DosFlag_${key}"]`);
      if (label) label.textContent = dosSpecialFlagLabel(key, version);
    }
    sortAbilityGrids(prefix, version);
  }
}

// Card conditions have one description for both cards and matrix rows: MoM 1.31's, MoM CP 1.60's,
// CoM 6.08's and CoM2 1.05.11's (below), and the unported text in the other versions. The Level
// and Weapon descriptions are column tables, which the monospace tooltip aligns.
// The weapon quality table, the same in the three DOS builds: the block adds quality − 1 to melee
// where melee is positive, to the ranged strength of a missile, boulder or Thrown type and to
// defense, and 1 to `melee_tohit` and `ranged_tohit` on the same tests (131:0x8F035..0x8F10F,
// 160:0x8F048..0x8F10F, com1:0x8F02F..0x8F0D2); Magic, Mithril and Adamantium are qualities 1..3
// (`DOS_SUPPORT_VALUES`, dos_translate.js), and each stores `Weapon_Plus1`. CoM2's
// `ApplyMagicWeapons` gives the same numbers (`COM2_CONDITION_TOOLTIPS`).
const DOS_WEAPON_TABLE = '            To hit  Strength  Defense\n'
  + 'Magic:      +10%    —         —\n'
  + 'Mithril:    +10%    +1        +1\n'
  + 'Adamantium: +10%    +2        +2\n';
// MoM 1.31's: the normal ladder of `BU_Apply_Level_Bonus` (131:0x8FA80..0x8FB3B) raises the one
// ranged strength every ranged, thrown, breath and gaze type stores, and `tohit`, which every
// attack reads; `BU_HitPoints` adds 1 HP above level 2 and above level 4 (131:0x8E7EE, 0x8E7F5).
// Only the ranged call adds `ranged_tohit` (131:0x99B82..0x99B87), so a Thrown attack loses the
// weapon's To hit.
const MOM131_CONDITION_TOOLTIPS = {
  Level: '             Melee,\n'
    + '             ranged  Resistance  Defense  HP  To hit\n'
    + 'Regular:     +1      +1          —        —   —\n'
    + 'Veteran:     +1      +2          +1       —   —\n'
    + 'Elite:       +2      +3          +1       +1  +10%\n'
    + 'Ultra Elite: +2      +4          +2       +1  +20%\n'
    + 'Champion:    +3      +5          +2       +2  +30%\n'
    + '"Ranged" includes thrown, breath and gaze strength.\n'
    + 'Warlord and Crusade each add a level (see their tooltips).\n'
    + 'Has no effect on Fantastic units, which the game creates at level 0.\n'
    + 'Units made Fantastic by Chaos Channels, Black Channels or Undead keep\n'
    + 'their level.',
  HeroRank: 'Each rank above Hero: +1 melee, ranged, thrown, breath and gaze strength,\n'
    + '+1 resistance and +1 HP.\n'
    + 'Myrmidon, Commander, Lord and Super Hero: also +1 defense.\n'
    + 'Captain, Lord and Demi-God: also +10% To hit.',
  Weapon: DOS_WEAPON_TABLE
    + 'All three give magical weapons.\n'
    + 'To hit and strength: melee, thrown, missile and boulder attacks only.\n'
    + 'Has no effect on Fantastic units except Zombies and Werewolves.\n'
    + 'Units made Fantastic by Chaos Channels, Black Channels or Undead keep\n'
    + 'their weapons.\n'
    + 'MoM 1.31 bug: thrown attacks do not get the +10% To hit.',
  CityPosition: 'Where the unit stands in a city combat: outside the city, on one of the\n'
    + "twelve wall squares along the city's edge, or on one of the four inner\n"
    + 'squares.\n'
    + 'Has no effect unless City walls or a city enchantment is set.',
  Dmg: 'Regular damage the unit has taken before the click, in total over all its\n'
    + 'figures.',
  BaseRace: "The unit's race or realm, before Undead or a spell changes the race.\n"
    + 'Death units have Death Immunity.',
};
// CoM 6.08's, from what its port runs (native/unitcalc.c, native/overland.c, native/translate.c;
// `Reference docs/DOS reconstructed/` F449.5a, F449.5c, F290): the Level states the base
// experience, Normal to Elite, and the stored level adds Warlord and Crusade (`DOS_SUPPORT_TABLES`,
// dos_translate.js); `BU_Apply_Level_Bonus` walks its five-row table (com1:0x8FACA), whose ranged
// column a Thrown, breath or gaze type takes at the second step alone (com1:0x8FA9F..0x8FAA9), and
// stores level 0 for a type at or above row 0x97 without Heroism (com1:0x8F8E3..0x8F8EE);
// `BU_HitPoints` adds 1 HP above level 2 and above level 4 (com1:0x8E759, 0x8E760); the weapon
// quality block (com1:0x8F02F..0x8F0D2) gives melee To hit where melee is positive and ranged To hit
// to a missile, boulder or Thrown type, which every call other than melee adds (com1:0x99B49);
// Lycanthropy clears the weapon quality (com1:0xADA77) and Zombie Mastery keeps it; Orihalcon gives
// +1 resistance and +2 magical ranged strength (com1:0x8F853..0x8F879), is refused on a unit with
// no weapon quality (`native/translate.c`) and is cleared by Lycanthropy (com1:0xADA71) and by
// Raise Dead's and Animate Dead's stores (com1:0xAB32A, 0xAB724) and Animated earlier's stage,
// which makes the latter (`animated_earlier`, native/prepare.c); a type with the Fantastic bit or a race from Arcane up gets magical weapons
// (com1:0x8F1DB..0x8F1FA), and no race grants Death Immunity.
const COM1_CONDITION_TOOLTIPS = Object.freeze({
  Level: '             Melee,  Thrown,\n'
    + '             ranged  breath, gaze  Resistance  Defense  HP  To hit\n'
    + 'Regular:     +1      —             +1          —        —   —\n'
    + 'Veteran:     +2      +1            +1          +1       —   —\n'
    + 'Elite:       +2      +1            +2          +2       +1  —\n'
    + 'Ultra Elite: +3      +1            +2          +3       +1  —\n'
    + 'Champion:    +3      +1            +2          +3       +2  +10%\n'
    + '"Ranged" here means missile, boulder and magical ranged strength.\n'
    + 'Warlord and Crusade each add a level (see their tooltips); only they\n'
    + 'reach Ultra Elite and Champion.\n'
    + 'Has no effect on Fantastic units, which the game creates at level 0.\n'
    + 'Units made Fantastic by a spell keep their level.',
  Weapon: DOS_WEAPON_TABLE
    + 'All three give magical weapons.\n'
    + 'To hit and strength: melee, thrown, missile and boulder attacks only.\n'
    + 'Has no effect on Fantastic units except Zombies.\n'
    + 'Units made Fantastic by a spell keep their weapons.',
  Armor: 'Orihalcon: +1 resistance and +2 magical ranged strength.\n'
    + 'Only with Magic, Mithril or Adamantium weapons.\n'
    + 'Has no effect on Fantastic units except Zombies.\n'
    + 'Raise Dead, Animate Dead and Animated earlier remove it.',
  CityPosition: MOM131_CONDITION_TOOLTIPS.CityPosition,
  Dmg: MOM131_CONDITION_TOOLTIPS.Dmg,
  BaseRace: "The unit's race or realm, before Undead or a spell changes the race.\n"
    + 'Units of a realm, or Fantastic with no realm, have magical weapons.',
});
// MoM CP 1.60's, from what its port runs (native/unitcalc.c, native/attack_calls.c,
// native/translate.c; `Reference docs/DOS reconstructed/F789.cp160-diff-map.md`). The Level is
// 1.31's: `BU_Apply_Level_Bonus` and `Calc_Unit_Level` are identical, and `BU_HitPoints` and
// `BU_Recompute_Hit_Points` differ outside their level terms (the missing Crusade block,
// 160:0x8E8C3..0x8E8FD, is Crusade's). The weapon quality block gives melee To hit where melee is
// positive and ranged To hit to a missile, boulder or Thrown type (160:0x8F053..0x8F0EC); the to-hit
// normalisation moves their common part into `tohit` (160:0x8F23A..0x8F266), and every call other
// than melee adds the ranged To hit (160:0x99B71), so Thrown takes it. Lycanthropy and Zombie
// Mastery keep the weapon quality (CLAUDE.md, *Rulings*). A Death-race unit gets Death, Poison,
// Cold and Illusion Immunity (160:0x8F817; Cold Immunity is not offered), and a Fantastic unit or
// one of a race from Arcane up gets magical weapons (160:0x8F216, 0x8F221). City position and
// Damage are 1.31's: the CLAUDE.md *Rulings* state them for every DOS version.
const CP160_CONDITION_TOOLTIPS = Object.freeze({
  Level: MOM131_CONDITION_TOOLTIPS.Level,
  Weapon: DOS_WEAPON_TABLE
    + 'All three give magical weapons.\n'
    + 'To hit and strength: melee, thrown, missile and boulder attacks only.\n'
    + 'Has no effect on Fantastic units except Zombies and Werewolves.\n'
    + 'Units made Fantastic by Chaos Channels, Black Channels or Undead keep\n'
    + 'their weapons.',
  CityPosition: MOM131_CONDITION_TOOLTIPS.CityPosition,
  Dmg: MOM131_CONDITION_TOOLTIPS.Dmg,
  BaseRace: "The unit's race or realm, before Undead or a spell changes the race.\n"
    + 'Death units have Death, Poison and Illusion Immunity.\n'
    + 'Units of a realm, or Fantastic with no realm, have magical weapons.',
});
// CoM2 1.05.11's, from what its port runs (native/caster/recalculate.c, units.c, scripts.c;
// `casterTranslateCard`, `casterCityBuild`, caster_translate.js; `Reference docs/Caster binary/`
// D21.evidence.md, D33.evidence.md, F854.1.evidence.md). The Level states the experience of levels
// 1..4, Normal to Elite (CASTER_SUPPORT_TABLES), and Crusade and the Warlord retort add a level to
// a unit whose persistent record is not Fantastic ($0059A196..$0059A2D0). `ApplyLevelBonus`
// ($005981F8..$00598D86) adds `@Vars@LevelBonusNormal*[level]` (COM2_VARS, ini_com2.js): melee
// where the persistent melee is positive, the ranged column to any ranged type (MissileRanged and
// MagicRanged hold the same values), Thrown and Breath to those the persistent record has,
// defense, resistance, HP and the common To hit; its MP column changes no number a click reads.
// `UnitEXPToLevel` stores level 1 for a persistent Fantastic record ($005A802B), and the
// recalculation sets it without Heroism ($0059A13C); the spells that make a unit Fantastic set the
// calculated record's flag, but Destiny, which sets the persistent one and level 1 ($0059A3E3,
// $0059A469). `ApplyMagicWeapons` ($00598D88..$005992CC) reads the persistent record's Magic,
// Mithril and Adamantium flags, which `CreateUnit.CAS` sets for a unit the Philosopher's Stone
// city builds (scripts.c): the magic-weapon flag, `MagicWeaponBonusHit` (10) To hit to a positive
// persistent melee, a physical ranged type and a positive thrown, and the material's 0, 1 or 2 to
// the same strengths and to defense; no Fantastic unit, Werewolf or combat summon is city-built
// (`casterCityBuild`), and no conversion clears those flags. Orihalcon ($005A0E6F..$005A1005)
// gives +1 resistance and +2 to a magical ranged type, and the city grants it only beside a
// weapon. City position (click.c, `city_position_square`) and Damage Taken (prepare.c,
// `apply_card_damage`: `Dealdamage`'s normal damage) are stated as in the DOS versions (CLAUDE.md,
// *Rulings*). No race grants an immunity or magical weapons; the realm tests read the calculated
// race (`IsChaosUnit`, `IsDeathUnit`).
const COM2_CONDITION_TOOLTIPS = Object.freeze({
  Level: '             Melee,  Thrown,\n'
    + '             ranged  breath  Resistance  Defense  HP  To hit\n'
    + 'Regular:     +1      —       +1          —        —   —\n'
    + 'Veteran:     +2      +1      +1          +1       —   —\n'
    + 'Elite:       +2      +1      +2          +2       +1  —\n'
    + 'Ultra Elite: +3      +1      +2          +3       +1  —\n'
    + 'Champion:    +3      +1      +2          +3       +2  +10%\n'
    + 'Warlord and Crusade each add a level (see their tooltips); only they\n'
    + 'reach Ultra Elite and Champion.\n'
    + 'Has no effect on Fantastic units, which the game keeps at Recruit.\n'
    + 'Units made undead or Fantastic keep their level (except by Destiny).',
  Weapon: DOS_WEAPON_TABLE
    + 'All three give magical weapons.\n'
    + 'To hit and strength: melee, thrown, missile and boulder attacks only.\n'
    + 'Has no effect on Fantastic units.\n'
    + 'Units made undead or Fantastic keep their weapons.',
  Armor: 'Orihalcon: +1 resistance and +2 magical ranged strength.\n'
    + 'Only with Magic, Mithril or Adamantium weapons.\n'
    + 'Has no effect on Fantastic units.\n'
    + 'Units made undead or Fantastic keep their Orihalcon.',
  CityPosition: MOM131_CONDITION_TOOLTIPS.CityPosition,
  Dmg: MOM131_CONDITION_TOOLTIPS.Dmg,
  BaseRace: "The unit's race or realm, before Undead or a spell changes the race.",
});
// Warlord 1.5.12.9's Weapon and Armor, the grants of the city that built the unit (CLAUDE.md,
// *Rulings*: the city-build Ruling; casterCreationCompletion, caster_translate.js):
// `CreateUnit.CAS`'s Magic, Mithril and Adamantium weapons and Orihalcon, which the compiled
// `ApplyMagicWeapons` and Orihalcon block read as in CoM2, with `MODDING.INI`'s `MagicWeaponBonusHit` 10, as CoM2's. The
// translation completes the city, Built in a city and ores in range among it; the grant has no
// effect on a unit no city builds, under Evil Presence, which skips the Magic Perimeter and
// Sorcerer's Stone or Alchemist's Guild blocks, where the marked buildings (Lava Smelter and Tree
// of Magic need the Alchemist's Guild), ores in range or the Artificer retort force another grant,
// and where every completion also changes the unit otherwise. Its other conditions are not
// described.
const WARLORD_CONDITION_TOOLTIPS = Object.freeze({
  Weapon: DOS_WEAPON_TABLE
    + 'All three give magical weapons.\n'
    + 'To hit and strength: melee, thrown, missile and boulder attacks only.\n'
    + 'The unit was built in a city that gives these weapons (see Built in a\n'
    + 'city tooltip). No effect on units no city builds, under Evil Presence,\n'
    + 'where the buildings, ores in range or the Artificer retort the card\n'
    + 'marks give other weapons, or where every such city would also change\n'
    + 'the unit otherwise (see their tooltips).',
  Armor: 'Orihalcon: +1 resistance and +2 magical ranged strength.\n'
    + 'Needs Magic, Mithril or Adamantium weapons: the unit was built in a\n'
    + 'city that gives them with Orihalcon (see Weapon tooltip).',
});
// A version's condition descriptions, or none where its port does not run them.
function conditionTooltipTable(version) {
  if (isMoM131Version(version)) return MOM131_CONDITION_TOOLTIPS;
  if (isMoMCPVersion(version)) return CP160_CONDITION_TOOLTIPS;
  if (isCoM1Version(version)) return COM1_CONDITION_TOOLTIPS;
  if (version === V_COM2) return COM2_CONDITION_TOOLTIPS;
  if (version === V_WARLORD) return WARLORD_CONDITION_TOOLTIPS;
  return null;
}
const CONDITION_TOOLTIP_KEYS = Object.freeze([...new Set([
  ...Object.keys(MOM131_CONDITION_TOOLTIPS), ...Object.keys(CP160_CONDITION_TOOLTIPS),
  ...Object.keys(COM1_CONDITION_TOOLTIPS), ...Object.keys(COM2_CONDITION_TOOLTIPS)])]);
// Warlord describes only its Weapon and Armor: its other conditions keep the unported text.
function conditionControlTooltip(key, version) {
  const table = conditionTooltipTable(version);
  if (!table) return UNPORTED_CONTROL_TOOLTIP;
  if (table === WARLORD_CONDITION_TOOLTIPS && !Object.hasOwn(table, key)) {
    return UNPORTED_CONTROL_TOOLTIP;
  }
  return table[key] || '';
}

// The Ranged/special type and strength rows' descriptions: MoM 1.31, MoM CP 1.60 and CoM 6.08
// give each row their own; CoM2 1.05.11 has no such rows, its attacks having a row each
// (`cardPanelHtml`, ui_card.js); and the other versions show the unported text.
const MOM131_RANGED_SPECIAL_TOOLTIPS = Object.freeze({
  RtbType: "The unit's ranged, thrown, breath or gaze attack type.\n"
    + 'Thrown and breath attacks are made only when the unit attacks in melee.\n'
    + 'Lightning breath has Armor Piercing.\n'
    + 'Stoning or Death Gaze: each opposing figure makes a resistance check\n'
    + 'vs Nature or Death at −X (the Special value); each failure destroys one\n'
    + 'figure. The gaze also makes a hidden attack at the gaze strength.\n'
    + 'Multiple Gaze: Stoning, Death and Doom gaze. Doom gaze deals the gaze\n'
    + 'strength in damage, with no To hit or defense rolls.\n'
    + 'MoM 1.31 bug: a gaze lowered to strength 0 is not performed.',
  Rtb: 'Ranged, thrown, breath or gaze attack strength. For Stoning or Death\n'
    + "Gaze, this is the gaze's hidden attack strength. For Multiple Gaze,\n"
    + 'this is the Doom gaze strength.',
});
// CoM 6.08's (native/attack_calls.c, native/plan.c): a Multiple Gaze call's automatic damage is
// its full strength (com1:0x99B37, 0x9A1ED..0x9A201), and no call aborts on its strength, so a
// Stoning or Death Gaze runs its checks at any strength (com1:0x99ED2; `plan_phase`).
const COM1_RANGED_SPECIAL_TOOLTIPS = Object.freeze({
  RtbType: "The unit's ranged, thrown, breath or gaze attack type.\n"
    + 'Thrown and breath attacks are made only when the unit attacks in melee.\n'
    + 'Lightning breath has Armor Piercing.\n'
    + 'Stoning or Death Gaze: each opposing figure makes a resistance check\n'
    + 'vs Nature or Death at −X (the Special value); each failure destroys one\n'
    + 'figure. The gaze also makes a hidden attack at the gaze strength.\n'
    + 'Multiple Gaze: Stoning, Death and Doom gaze. Doom gaze deals the full\n'
    + 'gaze strength in damage, with no To hit or defense rolls.',
  Rtb: MOM131_RANGED_SPECIAL_TOOLTIPS.Rtb,
});
// MoM CP 1.60's (native/attack_calls.c, native/plan.c): 1.31's, without its strength abort
// (160:0x99ED2), so every call goes on to its rolls and the thrown phase runs at any strength
// (`plan_build`). The dispatch, the gaze loops, Multiple Gaze's Doom at full strength and the
// lightning breath's Armor Piercing run 1.31's code (131:0x99499, 0x99D73..0x99ED4, 0x9A1E6).
const CP160_RANGED_SPECIAL_TOOLTIPS = Object.freeze({
  RtbType: "The unit's ranged, thrown, breath or gaze attack type.\n"
    + 'Thrown and breath attacks are made only when the unit attacks in melee.\n'
    + 'Lightning breath has Armor Piercing.\n'
    + 'Stoning or Death Gaze: each opposing figure makes a resistance check\n'
    + 'vs Nature or Death at −X (the Special value); each failure destroys one\n'
    + 'figure. The gaze also makes a hidden attack at the gaze strength.\n'
    + 'Multiple Gaze: Stoning, Death and Doom gaze. Doom gaze deals the gaze\n'
    + 'strength in damage, with no To hit or defense rolls.',
  Rtb: MOM131_RANGED_SPECIAL_TOOLTIPS.Rtb,
});
// `control` is the row's control id without its side prefix: 'RtbType' or 'Rtb'.
function rangedSpecialTooltip(control, version) {
  if (!Object.hasOwn(MOM131_RANGED_SPECIAL_TOOLTIPS, control)) {
    throw new Error(`rangedSpecialTooltip: ${JSON.stringify(control)} is not a Ranged/special row.`);
  }
  if (isMoM131Version(version)) return MOM131_RANGED_SPECIAL_TOOLTIPS[control];
  if (isMoMCPVersion(version)) return CP160_RANGED_SPECIAL_TOOLTIPS[control];
  if (isCoM1Version(version)) return COM1_RANGED_SPECIAL_TOOLTIPS[control];
  if (version === V_COM2) return '';
  return UNPORTED_CONTROL_TOOLTIP;
}

// The identity and chance rows' descriptions, keyed by the `data-card-row-tooltip` of the row's
// label (`cardPanelHtml`, `ui_card.js`): MoM 1.31's own, MoM CP 1.60's own, CoM 6.08's own and
// CoM2 1.05.11's own, and the unported text in the other versions. CP 1.60's chances (`DOS_STAT_CHAINS`,
// dos_prepare.js) are 1.31's records read by its own `BU_ProcessAttack`: melee adds `melee_tohit` and no defender To
// Block (160:0x99C34), every other call adds `ranged_tohit` (160:0x99B71), so no attack uses
// `tohit` alone; the type's To hit enters `tohit` (160:0x8EE1F) and `CMB_DefenseRoll` is identical. Its heroes are not
// ported (`DOS_SUPPORT_TABLES`, dos_translate.js). CoM 1's chances are CP 1.60's: melee adds
// `melee_tohit` and no defender To Block (com1:0x99C0A..0x99C11), every other call adds
// `ranged_tohit` (com1:0x99B49..0x99B4E), and the type's To hit enters `tohit` (com1:0x8EE47). Its
// `CMB_DefenseRoll` lowers the block threshold by To Block for the first 15 dice alone
// (`COM1_TOBLOCK_DIE_LIMIT`, com1:0x9A8CA..0x9A8CF; F449.5d), and its heroes are not ported.
// CoM2's card has no To hit rows of the DOS kind (`com2` null): its chances are each attack's
// (`HitMelee` to `HitBreath`), from the To hit bonus (`HitChance`). Its `DefenseRoll` rolls the
// dice past `ToDefendCap` (15) at `ToDefendCappedValue` (30) where To Defend exceeds it (`defense_pmf`,
// native/caster/frontier_steps.c, $00595E9E..$00595EBD), and its heroes are not ported
// (`CASTER_SUPPORT_TABLES`, caster_translate.js).
// CoM2's attack rows are `ApplyAttack`'s ($005B1A22..$005B1F9F, native/caster/apply_attack.c):
// each attack's To Hit is the common `hitchance` plus its own modifier, the ranged one less
// `RangedPenalty`; breath is magical ranged and lightning breath Armor Piercing ($005B1D9A); a
// ranged type is magical by `Ismagicalranged`, and the lightning bolt's is Armor Piercing
// ($005B1B5D..$005B1BD9; `CASTER_LIGHTNING_RANGED_TYPE`, caster_translate.js). Breath and thrown
// attacks are made only by `PerformMeleeAttack`'s attacker ($005B35A4..$005B3ECB,
// native/caster/click.c). The DOS versions do not show these rows (`null`).
// `CARD_ROW_MOM131` keeps MoM 1.31's text, `CARD_ROW_CP160` MoM CP 1.60's.
const CARD_ROW_MOM131 = Symbol('MoM 1.31 card-row description');
const CARD_ROW_CP160 = Symbol('MoM CP 1.60 card-row description');
const CARD_ROW_TOOLTIPS = Object.freeze({
  BaseHero: { mom131: 'The unit is a hero.',
    cp160: 'Not yet supported on MoM CP 1.60: a card that marks it shows no result.',
    com1: 'Not yet supported on CoM 6.08: a card that marks it shows no result.',
    com2: 'Not yet supported on CoM2 1.05.11: a card that marks it shows no result.' },
  BaseFantastic: { mom131: 'The unit is a Fantastic unit.',
    cp160: CARD_ROW_MOM131, com1: CARD_ROW_MOM131, com2: CARD_ROW_MOM131 },
  ToHitMod: { mom131: "The unit type's To hit, added to the 30% chance per die to score a hit\n"
      + 'with every attack.',
    cp160: CARD_ROW_MOM131, com1: CARD_ROW_MOM131, com2: null },
  ToHitGen: { mom131: 'The chance per die to score a hit with thrown, breath and gaze attacks.',
    cp160: "The chance per die to score a hit, before each attack's own bonus (see\n"
      + 'To hit, melee and To hit, ranged).',
    com1: CARD_ROW_CP160, com2: null },
  ToHitMelee: { mom131: 'The chance per die to score a hit with melee attacks.',
    cp160: CARD_ROW_MOM131, com1: CARD_ROW_MOM131, com2: null },
  ToHitRtb: { mom131: 'The chance per die to score a hit with ranged attacks.',
    cp160: 'The chance per die to score a hit with ranged, thrown, breath and gaze\n'
      + 'attacks.',
    com1: CARD_ROW_CP160, com2: null },
  ToBlkMod: { mom131: 'The chance per defense die to block a hit.',
    cp160: CARD_ROW_MOM131,
    com1: 'The chance per defense die to block a hit, for the first 15 dice;\n'
      + 'each further die blocks at 30%.',
    com2: 'The chance per defense die to block a hit, for the first 15 dice;\n'
      + 'each further die blocks at no more than 30%.' },
  ToBlkBonus: { mom131: null, cp160: null, com1: null,
    com2: "The unit type's To block, added to the 30% chance per defense die\n"
      + 'to block a hit.' },
  ModernRangedType: { mom131: null, cp160: null, com1: null,
    com2: "The unit's ranged attack type.\n"
      + 'Magic and Magic lightning are magical ranged attacks.\n'
      + 'Magic lightning has Armor Piercing.' },
  ModernRanged: { mom131: null, cp160: null, com1: null,
    com2: 'Ranged attack strength — number of dice rolled per figure.' },
  ModernThrown: { mom131: null, cp160: null, com1: null,
    com2: 'Thrown attack strength — number of dice rolled per figure.\n'
      + 'Made only when the unit attacks in melee.' },
  ModernFireBreath: { mom131: null, cp160: null, com1: null,
    com2: 'Fire breath strength — number of dice rolled per figure.\n'
      + 'Made only when the unit attacks in melee.' },
  ModernLightningBreath: { mom131: null, cp160: null, com1: null,
    com2: 'Lightning breath strength — number of dice rolled per figure.\n'
      + 'Made only when the unit attacks in melee.\n'
      + 'Has Armor Piercing.' },
  HitChance: { mom131: null, cp160: null, com1: null,
    com2: "The unit type's To hit, added to the 30% chance per die to score a hit\n"
      + 'with every attack.' },
  HitMelee: { mom131: null, cp160: null, com1: null,
    com2: 'The chance per die to score a hit with melee attacks.' },
  HitRanged: { mom131: null, cp160: null, com1: null,
    com2: 'The chance per die to score a hit with ranged attacks, before the\n'
      + 'distance penalty.' },
  HitThrown: { mom131: null, cp160: null, com1: null,
    com2: 'The chance per die to score a hit with thrown attacks.' },
  HitBreath: { mom131: null, cp160: null, com1: null,
    com2: 'The chance per die to score a hit with breath attacks.' },
});
function cardRowTooltip(key, version) {
  if (!Object.hasOwn(CARD_ROW_TOOLTIPS, key)) {
    throw new Error(`cardRowTooltip: ${JSON.stringify(key)} is not a described card row.`);
  }
  const row = CARD_ROW_TOOLTIPS[key];
  const resolve = text => text === CARD_ROW_CP160 ? resolve(row.cp160)
    : text === CARD_ROW_MOM131 ? row.mom131 : text;
  if (isMoM131Version(version)) return row.mom131;
  if (isMoMCPVersion(version)) return resolve(row.cp160);
  if (isCoM1Version(version)) return resolve(row.com1);
  if (version === V_COM2) return row.com2 === null ? '' : resolve(row.com2);
  return UNPORTED_CONTROL_TOOLTIP;
}

// Each control's description is `version`'s.
function refreshControlTooltips(version) {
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
    }
  }
  for (const element of document.querySelectorAll('[data-tooltip-ability-key]')) {
    write(element, controlTooltip(abilityDefByKey(element.dataset.tooltipAbilityKey), version));
  }
  for (const element of document.querySelectorAll('[data-tooltip-dos-flag]')) {
    write(element, dosSpecialFlagTooltip(element.dataset.tooltipDosFlag, version));
  }
  for (const element of document.querySelectorAll('.dos-special-magnitude')) {
    write(element, dosSpecialControlTooltip(version));
  }
  for (const key of REQUIRED_GLOBAL_FIELDS) {
    if (key === 'version') continue;
    const text = globalControlTooltip(key, version);
    const control = document.getElementById(key);
    write(control, text);
    write(document.querySelector(`label[for="${key}"]`)
      || (control && control.closest('label')), text);
  }
  for (const key of CONDITION_TOOLTIP_KEYS) {
    const text = conditionControlTooltip(key, version);
    for (const prefix of ['a', 'b']) {
      write(document.getElementById(prefix + key), text);
      write(document.querySelector(`label[for="${prefix + key}"]`), text);
    }
  }
  for (const control of Object.keys(MOM131_RANGED_SPECIAL_TOOLTIPS)) {
    const text = rangedSpecialTooltip(control, version);
    for (const prefix of ['a', 'b']) {
      write(document.getElementById(prefix + control), text);
      write(document.querySelector(`label[for="${prefix + control}"]`), text);
    }
  }
  for (const label of document.querySelectorAll('[data-card-row-tooltip]')) {
    const text = cardRowTooltip(label.dataset.cardRowTooltip, version);
    write(label, text);
    if (label.htmlFor) write(document.getElementById(label.htmlFor), text);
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
// Hides inactive items, and the grids and subgroups left with nothing shown, in hide-inactive mode.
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
      // A roster unit's locked rows show what the record states at full strength (`style.css`).
      item.classList.toggle('abil-active', active);
    });

    // Group headers always render: each carries its group's toggle, and its label text is
    // how the card's two sections are named. An empty group looks no different.
    section.querySelectorAll('.abil-group-header').forEach(header => {
      header.classList.remove('abil-hidden');
      const btn = header.querySelector('.toggle-abil-btn');
      if (btn) btn.textContent = isGroupHiding(section, header.dataset.abilGroup) ? 'Show all' : 'Hide inactive';
    });

    // The special values' rows follow the Abilities group's toggle: a row is active when its
    // checkbox is ticked or, without one, when its number is not 0; the DOS Special value, which
    // the block's checkboxes read, also stays while any of them is ticked.
    // A roster unit's locked inactive rows recede (`style.css`).
    const hidingAbilities = isGroupHiding(section, 'Abilities');
    section.querySelectorAll('.special-block').forEach(block => {
      const rows = [...block.querySelectorAll('.special-row')];
      const ticked = row => {
        const chk = row.querySelector('input[type="checkbox"]');
        return !!chk && chk.checked;
      };
      const anyTicked = rows.some(ticked);
      rows.forEach(row => {
        const chk = row.querySelector('input[type="checkbox"]');
        const num = row.querySelector('input[type="number"]');
        const readByTicked = row.classList.contains('dos-special-magnitude') && anyTicked;
        const active = chk ? chk.checked : (!!num && (parseInt(num.value) !== 0 || readByTicked));
        const focused = row.contains(document.activeElement);
        row.classList.toggle('abil-hidden', hidingAbilities && !active && !focused);
        row.classList.toggle('abil-active', active);
      });
    });

    // Hide empty grid containers, and the enchantment leaves and sections left with no shown
    // item, and a subgroup with neither a shown item nor a shown special value row (whose block's
    // version visibility `updateTypeVisibility` has already set).
    section.querySelectorAll('.abil-grid, .abil-leaf, .abil-section').forEach(grid => {
      const anyVisible = [...grid.querySelectorAll('.abil-item')].some(isAbilityItemVisible);
      grid.classList.toggle('abil-hidden', !anyVisible);
    });
    section.querySelectorAll('.abil-subgroup').forEach(sub => {
      const shown = [...sub.querySelectorAll('.abil-item')].some(isAbilityItemVisible)
        || [...sub.querySelectorAll('.special-block')].some(block => !block.classList.contains('version-hidden')
          && [...block.querySelectorAll('.special-row')].some(row => !row.classList.contains('abil-hidden')));
      sub.classList.toggle('abil-hidden', !shown);
    });

  }
}

// Toggle one group's inactive items, on both cards (the card view, `setCardView`).
function toggleGroupInactive(group) {
  if (!ABIL_TOGGLE_GROUPS.includes(group)) throw new Error(`toggleGroupInactive: no group '${group}'.`);
  const view = currentCardView();
  setCardView({ ...view, hideInactive: { ...view.hideInactive, [group]: !view.hideInactive[group] } });
}

