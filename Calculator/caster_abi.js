// The Caster native engine module's interface: the declarations tools/build_native.js generates
// the module's C header, native/caster/caster_native.h, from — the engine records with their field
// descriptors, the write causes, the unit templates and loaded globals the module reads, the
// script constants its ported scripts read, and the preparation input and engine state — collected
// in CASTER_NATIVE_DECLARATIONS and fingerprinted with the shared declarations (nativeFingerprint,
// `native_abi.js`).
'use strict';

// --- The engine records and their recorder ---
//
// The module's records, each family a record of Caster.exe (CASTER_RECORD_LAYOUTS,
// `caster_records.js`) or a group of its globals, and the recorder every store into one goes
// through (native/common/record_store.c). tools/build_native.js declares them to C:
// - CASTER_NATIVE_RECORD_FAMILIES: the families, RECORD_<family>, from 1, so a zeroed record
//   names none: `BaseUnits` and `Units`, `GD.BaseUnits[u]` and `GD.Units[u]`, each a whole
//   `unitT` (every member but its strings: `NewUnit` copies the whole template); `Unittable`,
//   `@Vars@Unittable[t]` for the one row t the card's own `UNITS.INI` section states, a whole
//   `unitT` as `BaseUnits`, which `@Init@LoadUnitsINI` builds (native/caster/init.c); `Cities`,
//   `Wizards` and `Map`, the members of `CityT`, `WizardT` and `MapTileT` the ported routines
//   read; `GD`, the `GameDataType` scalars they read; `TileCityCount`, `@Vars@TileCityCount`'s
//   element for a tile; `Vars`, the combat square's cells (`F852.evidence.md`, the data
//   symbols); `CD`, the members of `CombatdataT` they read, `@Vars@CD^`
//   (`Units.RecalculateUnits.pas`, `global_CombatStatePtr`); and `NodeAuraOn`,
//   `@Vars@NodeAuraOn`'s element for a tile, which `@Map@NodeAuraType` reads
//   (`F459.1.evidence.md`, R11); and `Aura`, an entry of the aura table `BuildAuraTable` fills,
//   `[$00709BF4]^[j]` (`Units.RecalculateUnits.pas`, `inferred_AuraEntryT`), whose count is
//   `Vars.AuraCount`, `[$00707FA8]^`. `Vars.DebugInvis` is `[$00709BD8]^`, which region e reads;
//   `Vars.Attacker`, `Defender`, `CombatCity`, `CombatNode` and `Destructionrate` are
//   `[$007092AC]^`, `[$0070A22C]^`, `[$00709F14]^`, `[$00709124]^` and `[$0070965C]^`, which the
//   combat start writes (`F459.1.evidence.md`); `GD.options` is `array[1..100] of Boolean` from
//   GD+`$AFB8410`, of which `IsStrategic` reads the first and region c's combat tail the sixth
//   (`Units.RecalculateUnits.pas`, `inferred_StrategicSuppressAirAndInvisibility`) and the
//   script function `SCORINGOPTION` any (`F929.evidence.md`), and
//   `GD.TimeStopCounter`, GD+`$AF90AC8`, which `TimeStop` clears, and `GD.MaxTowers`, GD+`$1AB7038`,
//   which `CentralStructure` reads (`F459.6.evidence.md` T2); `Vars.SpellTargetUnit` and
//   `SpellHadEffect` are `[$0070802C]^` and `[$007096E4]^`, which `SpellEffect` reads and writes
//   (`F250.2.truesight-continuation.reconstruction.md`, `F273.1b.reconstruction.md`), and
//   `Vars.Caster`, `[$007084BC]^`, the caster `MainCaster` reads (`F856.1.evidence.md`), and
//   `Vars.SpellTargetX` and `SpellTargetY`, `[$007085B8]^` and `[$007082F8]^`, the square a combat
//   summon is placed on (`Spells.CombatSummonUnit.pas`); and `Master`, the `MASTER.CAS` master
//   variables a ported script reads, each the integer its level-0 variable holds
//   (`F854.3a.evidence.md` E5-E12): `OVERLANDACTIVEPLAYER`, `ETERNALNIGHTCOUNT`,
//   `TACTICALCOMBAT`, `ICEAGECOUNT`, `TIMESTOPCOUNT`, `COMBATTURN`, `SNEAKATTACK`, the combat-map
//   switches `EnterCombat.CAS` raises and `UnitCalc.CAS` clears (`ROCKYHILLCOMBAT` to
//   `BARAYCOMBAT`) and `COMBATACTIVESIDE`, which `EnterCombat.CAS` and `CombatEndTurn.CAS` store;
//   `GD.Climate`, GD+`$4`, a byte, which `CLIMATE()` reads (`F929.evidence.md` T3). A field is
//   named by its C identifier: the layout's member path with each `[k].` and
//   `.` written `_k_` and `_` (`equip[1].it` is `equip_1_it`), and keeps the path as `path`.
// - CASTER_NATIVE_RECORD_STRUCTS: one struct per family, Rec_<family>: its head (RecordHead) at
//   offset 0, then its fields, each typed by its width and signedness.
// - CASTER_NATIVE_RECORD_FIELDS: the field descriptors (RecordField), families in their order,
//   which a store names by index; the header states them as RECORD_FIELDS for the one build.
const CASTER_NATIVE_RECORD_FAMILIES = Object.freeze(['BaseUnits', 'Units', 'Cities', 'Wizards',
  'Map', 'GD', 'TileCityCount', 'Vars', 'CD', 'Unittable', 'NodeAuraOn', 'Aura', 'Master']);
// Each family's fields, as [path, layout field] pairs: a layout's members, or the globals' stated
// here with their `GameDataType` offset (`caster_record_layout.py`, GAMEDATA; F852) or, for a
// global outside it, offset 0.
const CASTER_NATIVE_FAMILY_FIELDS = (() => {
  const from = (record, paths = null) => {
    const fields = CASTER_RECORD_LAYOUTS[record].fields;
    const chosen = paths || Object.keys(fields);
    return chosen.map(path => {
      if (!fields[path]) throw new Error(`Native records: ${record} has no member ${path}.`);
      return [path, fields[path]];
    });
  };
  const global = (path, offset, width, sign, count = 0) => [path, { offset, width, sign, count }];
  return Object.freeze({
    BaseUnits: from('unitT'),
    Units: from('unitT'),
    Cities: from('CityT', ['Race', 'plane', 'Owner', 'x', 'y', 'Population', 'Buildings',
      'Enchantments', 'RallyX', 'RallyY', 'Custom']),
    Wizards: from('WizardT', ['Retorts', 'GlobalEnchantments', 'CurrentCasting', 'FortressCity',
      'banished', 'defeated', 'Diplomacy[0].Hostility', 'Diplomacy[1].Hostility',
      'Diplomacy[0].Treaty', 'Diplomacy[1].Treaty', 'Spells', 'Custom', 'StartingRace']),
    Map: from('MapTileT', ['LandType', 'Corruption', 'OreType', 'Road']),
    GD: [global('Maxwizards', 0x3, 1, 'u'), global('Climate', 0x4, 1, 'u'),
      global('Maxunits', 0x1AC1F18, 4, 's'),
      global('PlaneSizeX', 0x1AB7018, 2, 's', 2), global('PlaneSizeY', 0x1AB701C, 2, 's', 2),
      global('Events[2].startturn', 0xAF90AE0, 4, 's'),
      global('Events[3].startturn', 0xAF90AF0, 4, 's'),
      global('Events[4].startturn', 0xAF90B00, 4, 's'),
      global('Events[5].startturn', 0xAF90B10, 4, 's'),
      global('Events[15].startturn', 0xAF90BB0, 4, 's'), global('Events[15].val1', 0xAF90BB4, 4, 's'),
      global('options', 0xAFB8410, 1, 'u', 100), global('TimeStopCounter', 0xAF90AC8, 4, 's'),
      global('CurrentTurn', 0xAF90ACC, 4, 's'),
      global('MaxTowers', 0x1AB7038, 4, 's')],
    TileCityCount: [global('count', 0, 4, 's')],
    Vars: [global('CombatX', 0, 4, 's'), global('CombatY', 0, 4, 's'),
      global('CombatPlane', 0, 4, 's'), global('AuraCount', 0, 4, 's'),
      global('DebugInvis', 0, 1, 'u'), global('Attacker', 0, 4, 's'),
      global('Defender', 0, 4, 's'), global('CombatCity', 0, 4, 's'),
      global('CombatNode', 0, 4, 's'), global('Destructionrate', 0, 4, 's'),
      global('SpellTargetUnit', 0, 4, 's'), global('SpellHadEffect', 0, 1, 'u'),
      global('Caster', 0, 4, 's'), global('SpellTargetX', 0, 4, 's'),
      global('SpellTargetY', 0, 4, 's')],
    CD: from('CombatdataT', ['CombatEnchantments', 'DefenderIsland', 'Attackerisland',
      'DefenderSight', 'AttackerSight', 'CastingAvailable', 'Terrain', 'Turn', 'LastAIAction',
      'attackerturn', 'Selectedunit', 'allimmobilized', 'Wallstate', 'CombatEndPhase', 'HadesID',
      'VortexCounter', 'VortexStepCounter', 'NofVortex', 'Aiturninit', 'Auto', 'LastAISpellTurn',
      'Skyfire']),
    Unittable: from('unitT'),
    NodeAuraOn: [global('value', 0, 4, 's')],
    Aura: [global('plane', 0x0, 4, 's'), global('x', 0x4, 4, 's'), global('y', 0x8, 4, 's'),
      global('kind', 0xC, 4, 's'), global('value', 0x10, 4, 's'), global('owner', 0x14, 4, 's')],
    Master: [global('OVERLANDACTIVEPLAYER', 0, 4, 's'), global('ETERNALNIGHTCOUNT', 0, 4, 's'),
      global('TACTICALCOMBAT', 0, 4, 's'), global('ICEAGECOUNT', 0, 4, 's'),
      ...['TIMESTOPCOUNT', 'COMBATTURN', 'SNEAKATTACK', 'ROCKYHILLCOMBAT', 'SWAMPYRIVERCOMBAT',
        'WETGRASSLANDCOMBAT', 'WETFORESTCOMBAT', 'ICYSEACOMBAT', 'ICYMOUNTAINCOMBAT',
        'GREENVOLCANOCOMBAT', 'DEADLYVOLCANOCOMBAT', 'WINTERFOREST', 'CORRUPTTILECOMBAT',
        'MOATCOMBAT', 'HILLFORTCOMBAT', 'BARAYCOMBAT', 'COMBATACTIVESIDE']
        .map(name => global(name, 0, 4, 's'))],
  });
})();
// The C identifier of the layout member path `path`.
function casterNativeFieldName(path) {
  const name = path.replace(/\[(\d+)\]\./g, '_$1_').replace(/\./g, '_');
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) || name === 'head') {
    throw new Error(`Native records: ${path} has no C name.`);
  }
  return name;
}
const CASTER_NATIVE_RECORD_STRUCTS = Object.freeze(CASTER_NATIVE_RECORD_FAMILIES.map(family =>
  nativeLayout({ name: `Rec_${family}`, members: [
    nativeStructMember('head', NATIVE_RECORD_HEAD, 'the record\'s family and instance'),
    ...CASTER_NATIVE_FAMILY_FIELDS[family].map(([path, field]) => nativeField(
      casterNativeFieldName(path), `${field.sign === 's' ? 'int' : 'uint'}${8 * field.width}`,
      { about: `${family}.${path}`, count: field.count || null })),
  ] })));
const CASTER_NATIVE_RECORD_FIELDS = Object.freeze(CASTER_NATIVE_RECORD_FAMILIES.flatMap((family,
  f) => CASTER_NATIVE_FAMILY_FIELDS[family].map(([path, field]) => {
  const name = casterNativeFieldName(path);
  const member = CASTER_NATIVE_RECORD_STRUCTS[f].members.find(entry => entry.name === name);
  return Object.freeze({ family, name, path, offset: member.offset,
    bytes: NATIVE_TYPES[member.type].bytes, count: member.count || 0, width: field.width,
    store: field.sign === 's' ? 'SIGNED' : 'UNSIGNED', layout_offset: field.offset });
})));
// The field descriptor of `family`'s field at layout path `path`, and its index; halts on none.
function casterNativeRecordField(family, path) {
  const code = CASTER_NATIVE_RECORD_FIELDS.findIndex(field => field.family === family
    && field.path === path);
  if (code < 0) throw new Error(`Native records: ${family} has no field ${path}.`);
  return { code, field: CASTER_NATIVE_RECORD_FIELDS[code] };
}

// The write causes (CASTER_WRITE_CAUSES, `caster_write_causes.js`), CAUSE_<name> in C, numbered
// from 1; none is inactive.
const CASTER_NATIVE_WRITE_CAUSES = Object.freeze(CASTER_WRITE_CAUSES.map(cause => Object.freeze({
  name: casterWriteCauseName(cause.key), halt: null })));

// --- The unit templates and the loaded globals ---
//
// Each is stated for each version (CASTER_VERSION_DATA, `caster_translate.js`), and the header states
// each build's under its `#if BUILD`.
// - CASTER_NATIVE_UNIT_TEMPLATES: `@Vars@Unittable[t]` for each template t (the version's
//   `unitTypes`, `unit_types_<v>.js`, the build product of the executable's own `UNITS.INI`
//   loader), which
//   `NewUnit` copies whole (`$005968CC`): for each row, the BaseUnits field descriptor, element
//   (0 for a scalar) and value of each member it lists, every member it does not list 0. A
//   template's `name`, a string, is no field. The header states them as UNIT_TEMPLATE_ENTRIES,
//   row t's from UNIT_TEMPLATE_START[t] to UNIT_TEMPLATE_START[t + 1].
// - CASTER_NATIVE_VARS: the startup globals the ported routines read (the version's `vars`,
//   `ini_<v>.js`):
//   `@Vars@Maxlevel` and `@Vars@MaxNormalLevel` ([Gameplay] MaxHeroLevel and MaxUnitLevel), and
//   `@Vars@ExpToLevel[1..20]` ([Gameplay] ExpForLevel1..20), F854.1.evidence.md,
//   `@Init@GameInitialize`; the level-bonus tables `ApplyLevelBonus` and `SetMaxMp` read that are
//   no hero's, `@Vars@LevelBonusNormal*[1..20]` (D21.evidence.md), as VAR_LEVELBONUS_<KEY>;
//   `@Vars@MagicWeaponBonusHit`, which `ApplyMagicWeapons` reads (D33.evidence.md);
//   `@Vars@UnitRecalculateScriptEnabled`, the gate of `RecalculateUnits`' two script hooks;
//   `@Vars@Rangedtypedata[1..100].Ismagic` and `.IsMissile`, which `Ismagicalranged` and
//   `Ismissileranged` read; the globals region c reads: `@Vars@AbsoluteMaxLevel`, its level
//   cap, `@Vars@UnitChosen` ([System] ChosenUnitID), and the configured Endurance, Flame Blade,
//   Lionheart, Blazing March, Breakthrough, Entangle and Terror magnitudes
//   (`Units.RecalculateUnits.pas`, region c); `@Vars@MaxCombatEnchantments` and
//   `@Vars@ShipNonCorporealWalk`, which `CombatInitialize` and `InitIncombatStatus` read
//   (`F459.1.evidence.md`, R10, R13); and `@Vars@ImmolationWebBurn`,
//   `@Vars@HerbMasteryCombatHeal` and `@Vars@ManaLeakMpDrainFromUnit`, which `CombatEndTurn` reads
//   (`F857.1.evidence.md`);
//   `@Vars@RoadCompleted`, `GenerateCombatTerrain`'s road gate (`F459.4.evidence.md`);
//   `@Vars@Maxspells`, which `UnitEnchantmentToSpellID` reads, and `@Vars@ExaltationHealedamount`,
//   which `CombatSpellEffect`'s Exaltation arm reads (F856.1.evidence.md); and the globals the click's
//   routines read (`Combat.ApplyAttack.pas`, `Combat.ResolutionHelpers.pas` and
//   `Combat.DamageHandling.pas`, var sections), and
//   `@Vars@SpellTable[0..400]`'s members CASTER_SPELL_TABLE_MEMBERS, which `SpellEffect`,
//   `OverlandBaseCost`, `IsOverlandSpell`, the admission screens, `GetSpellSaveModifier` and
//   `CombatSpellEffect`'s resistance roll, `CombatSummonUnit`, the click's `DamageSpell`, and
//   `IsUnitCurse` and `IsUnitBuff` read (native/caster/spelleffect.c,
//   native/caster/spelltargeting.c, native/caster/combat_spells.c, native/caster/apply_attack.c),
//   as VAR_SPELLTABLE_<MEMBER>[sp]; and `@Vars@Maxbuildings` and
//   `@Vars@BuildingTable[1..100].Replaces`, which `@City@refreshreplacedbuildings` reads
//   (F938.evidence.md, NB and BT), as VAR_MAXBUILDINGS and VAR_BUILDINGTABLE_REPLACES[b - 1].
const CASTER_SPELL_TABLE_MEMBERS = Object.freeze(['SpellGroup', 'Loc', 'CCost', 'Illusion',
  'Poison', 'Fire', 'Cold', 'Missile', 'Stoning', 'Death', 'Nonmagic', 'Corporeal', 'Nonhero',
  'EnchantmentID', 'savepen', 'Undeadpen', 'fantasticpen', 'normalpen', 'Realm', 'summonedunit',
  'Attack', 'Doom', 'Piercing', 'Lightning', 'Area', 'hitchance', 'irrecoverable', 'undeaddamage',
  'iscustom']);
function casterNativeUnitTemplates(unitTypes) {
  const rows = unitTypes.map((row, t) => {
    if (row.type !== t) throw new Error(`Native templates: row ${t} is type ${row.type}.`);
    const entries = [];
    for (const [path, value] of Object.entries(row.fields)) {
      if (path === 'name') continue;
      const { code, field } = casterNativeRecordField('BaseUnits', path);
      const elements = typeof value === 'object' ? Object.entries(value)
        .map(([k, v]) => [Number(k) - 1, v]) : [[0, value]];
      for (const [element, v] of elements) {
        if (!Number.isInteger(v) || !Number.isInteger(element) || element < 0
            || element >= (field.count || 1)) {
          throw new Error(`Native templates: row ${t} ${path}[${element}] = ${v} is no element.`);
        }
        entries.push(Object.freeze([code, element, v]));
      }
    }
    return Object.freeze(entries);
  });
  return Object.freeze(rows);
}
function casterNativeVars(vars) {
  const scalar = name => {
    const value = vars[name];
    if (!Number.isInteger(value)) throw new Error(`Native vars: ${name} is not an integer.`);
    return value;
  };
  const table = vars['@Vars@ExpToLevel'];
  if (!Array.isArray(table) || table.length !== 20 || !table.every(Number.isInteger)) {
    throw new Error('Native vars: @Vars@ExpToLevel is not 20 integers.');
  }
  const list = (name, length) => {
    const value = vars[name];
    if (!Array.isArray(value) || value.length !== length || !value.every(Number.isInteger)) {
      throw new Error(`Native vars: ${name} is not ${length} integers.`);
    }
    return Object.freeze([...value]);
  };
  const levelBonus = Object.fromEntries(['Attack', 'MissileRanged', 'MagicRanged', 'Defense',
    'Resist', 'Thrown', 'Breath', 'HP', 'Hit', 'ToDef', 'MP'].map(key => [
    `VAR_LEVELBONUS_NORMAL_${key.toUpperCase()}`, list(`@Vars@LevelBonusNormal${key}`, 20)]));
  return Object.freeze({ VAR_MAXLEVEL: scalar('@Vars@Maxlevel'),
    VAR_MAXNORMALLEVEL: scalar('@Vars@MaxNormalLevel'), VAR_EXPTOLEVEL: Object.freeze([...table]),
    ...levelBonus, VAR_MAGICWEAPONBONUSHIT: scalar('@Vars@MagicWeaponBonusHit'),
    VAR_UNITRECALCULATESCRIPTENABLED: scalar('@Vars@UnitRecalculateScriptEnabled'),
    VAR_RANGEDTYPE_ISMAGIC: list('@Vars@Rangedtypedata.Ismagic', 100),
    VAR_RANGEDTYPE_ISMISSILE: list('@Vars@Rangedtypedata.IsMissile', 100),
    VAR_ABSOLUTEMAXLEVEL: scalar('@Vars@AbsoluteMaxLevel'), VAR_UNITCHOSEN: scalar('@Vars@UnitChosen'),
    VAR_ENDURANCEHPBONUS: scalar('@Vars@EnduranceHpBonus'),
    VAR_FLAMEBLADEATTACKBONUS: scalar('@Vars@FlameBladeAttackBonus'),
    VAR_FLAMEBLADETHROWNBONUS: scalar('@Vars@FlameBladeThrownBonus'),
    VAR_FLAMEBLADEMISSILERANGEDBONUS: scalar('@Vars@FlameBladeMissileRangedBonus'),
    VAR_LIONHEARTHPBONUS: scalar('@Vars@LionheartHpBonus'),
    VAR_LIONHEARTOLDHPBONUS: scalar('@Vars@LionheartoldHPBonus'),
    VAR_CCRANGEDFBALLOWED: scalar('@Vars@CCRangedFBAllowed'),
    VAR_MAXSPELLS: scalar('@Vars@Maxspells'),
    VAR_EXALTATIONHEALEDAMOUNT: scalar('@Vars@ExaltationHealedamount'),
    ...Object.fromEntries(['BlazingMarchAttackBonus', 'BlazingMarchThrownBonus',
      'BlazingMarchBreathBonus', 'BlazingMarchMissileRangedBonus', 'BreakthroughAffectRanged',
      'BreakthroughAttackBonus', 'BreakthroughDefenseBonus', 'BreakthroughAttackBonus2',
      'BreakthroughDefenseBonus2', 'BreakthroughAttackBonus3', 'BreakthroughDefenseBonus3',
      'EntangleMovePenalty', 'TerrorHitchancePenalty', 'MaxCombatEnchantments',
      'ShipNonCorporealWalk', 'ImmolationWebBurn', 'HerbMasteryCombatHeal',
      'ManaLeakMpDrainFromUnit', 'RoadCompleted', 'CracksCallDestroyWall'].map(name =>
      [`VAR_${name.toUpperCase()}`, scalar(`@Vars@${name}`)])),
    ...Object.fromEntries(['PoisonSavePenalty', 'DoomDamagePercentage', 'SupernaturalStarts',
      'SupernaturalRatio', 'MysticSurgeToDefPenalty', 'BlurDamageReduction',
      'InvisibilitydamageReduction', 'BlurInvisibilityTotalReduction',
      'InvulnerabilityDamagereduction', 'BloodsuckerDamage', 'BloodsuckerHealing',
      'CityWallDefBonus', 'CityWallBrokenDefBonus', 'WeaponImmunityDefenseBonus', 'ToDefendCap',
      'ToDefendCappedValue', 'ResistElementsResistBonus', 'BlessResistBonus', 'ResistMagicBonus',
      'LargeShieldBonus', 'ResistElementsDefenseBonus', 'ElementalArmorDefenseBonus',
      'CCIrrecoverable', 'DebugGod', 'FirstStrikeCap', 'RangedPenaltyStarts', 'RangedPenaltyGap',
      'RangedPenaltyGrowth', 'RangedPenaltyBase', 'HeroNoRangePenalty', 'MagicNoRangePenalty',
      'BlessDefenseBonus'].map(name => [`VAR_${name.toUpperCase()}`,
      scalar(`@Vars@${name}`)])),
    ...Object.fromEntries(CASTER_SPELL_TABLE_MEMBERS.map(member => [
      `VAR_SPELLTABLE_${member.toUpperCase()}`, list(`@Vars@SpellTable.${member}`, 401)])),
    VAR_MAXBUILDINGS: scalar('@Vars@Maxbuildings'),
    VAR_BUILDINGTABLE_REPLACES: list('@Vars@BuildingTable.Replaces', 100) });
}
const casterByVersion = make => Object.freeze(Object.fromEntries(Object.entries(CASTER_VERSION_DATA)
  .map(([version, data]) => [version, make(data)])));
const CASTER_NATIVE_UNIT_TEMPLATES = casterByVersion(data => casterNativeUnitTemplates(data.unitTypes));
const CASTER_NATIVE_VARS = casterByVersion(data => casterNativeVars(data.vars));

// --- The script constants ---
//
// The `MASTER.CAS` constants each version's ported scripts and its translation read, CAS_<NAME> in
// C, each the value its version's `MASTER.CAS` line assigns; F854.3a and F854.3c read CoM2's from
// the post-startup machine.
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"Alchemy=1;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"RCBarbarian = 0;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"GEDoomMastery = 12;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"BAlchemistguild=19;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"CEPhilStone = 27;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"ABase=1;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"ALevel=26;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"CEEvilPresence = 4;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"CEAltarofBattle = 25;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"BWarCollege=7;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"BBarracks=3;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"EncMagic = 1;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"EncMithril = 2;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"EncAdamant = 3;"
// - Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"EncOrihalcon = 4;"
// The three ores, which `MASTER.CAS` assigns twice each, are F854.3c.evidence.md's (*Findings*).
// Warlord's translation reads the three ores, which its `MASTER.CAS` assigns twice each with CoM2's
// values, and Philosopher's Stone:
// - Reference docs/Script source/Warlord 1.5.12.9/MASTER.CAS~"CEPhilStone = 27;"
// Its ported scripts read the rest, each the value its `MASTER.CAS` assigns; `SRegeneration`, which
// it assigns twice, the spell's 31 and then the stat's 41, holds the later when the scripts run:
// - Reference docs/Script source/Warlord 1.5.12.9/MASTER.CAS~"SRegeneration=41;"
const CASTER_NATIVE_SCRIPT_CONSTANTS = Object.freeze({
  'com2_1.05.11': Object.freeze({
    CAS_ALCHEMY: 1, CAS_RCBARBARIAN: 0, CAS_CEPHILSTONE: 27, CAS_CEEVILPRESENCE: 4,
    CAS_BALCHEMISTGUILD: 19, CAS_OREMITHRIL: 4, CAS_OREADAMANTIUM: 3, CAS_OREORIHALCON: 5,
    CAS_GEDOOMMASTERY: 12, CAS_CEALTAROFBATTLE: 25, CAS_BWARCOLLEGE: 7, CAS_BBARRACKS: 3,
    CAS_ENCMAGIC: 1, CAS_ENCMITHRIL: 2, CAS_ENCADAMANT: 3, CAS_ENCORIHALCON: 4, CAS_ABASE: 1,
    CAS_ALEVEL: 26, CAS_ENCNOHEAL: 62, CAS_AMERGING: 1, CAS_AFLYING: 2, CAS_ANONCORPOREAL: 3,
    CAS_ENCBURIED: 60,
  }),
  'com2_warlord_1.5.12.9': Object.freeze({
    CAS_CEPHILSTONE: 27, CAS_OREMITHRIL: 4, CAS_OREADAMANTIUM: 3, CAS_OREORIHALCON: 5,
    CAS_SOWNER: 80, CAS_SPLANE: 72, CAS_SOLX: 73, CAS_SOLY: 74, CAS_ENCDUMMYARMOR: 96,
    CAS_ENCHOLYARMOR: 38, CAS_ENCSPIRITLINK: 95, CAS_AFANTASTIC: 77,
    CAS_ENCTRANSMUTEEQUIPMENT: 69, CAS_ENCREBUILD: 70, CAS_ENCVAMPIRISM: 80,
    CAS_ENCFIERYFURY: 84, CAS_AFIRSTSTRIKE: 44, CAS_SRACE: 9, CAS_RCCHAOS: 18,
    CAS_ENCFLAMEBLADE: 31, CAS_SRANGEDTYPE: 27, CAS_SRANGED: 14, CAS_SRANGEDBUFF: 34,
    CAS_ENCINSULATION: 76, CAS_AFIREIMMUNITY: 49, CAS_ALIGHTNINGRESISTANCE: 53,
    CAS_ACOLDIMMUNITY: 67, CAS_ENCDISCIPLINE: 87, CAS_ENCDISCIPLINEOLD: 56,
    CAS_SKHANTHECONQUEROR: 37, CAS_NEUTRALPLAYERID: 15, CAS_ALEVEL: 26,
    CAS_ENCDIVINEPROTECTION: 86, CAS_ADEATHIMMUNITY: 48, CAS_ALUCKY: 25, CAS_ENCLANDLINK: 19,
    CAS_SRESIST: 17, CAS_SRESISTBUFF: 32, CAS_GEZOMBIEMASTERY: 3, CAS_ENCUNDEAD: 5,
    CAS_STYPEID: 82, CAS_SATTACK: 12, CAS_SATTACKBONUS: 28, CAS_SOLMAXMOVES: 21,
    CAS_SOLMOVESLEFT: 22, CAS_SCOMBATMAXMOVES: 23, CAS_SCOMBATMOVESLEFT: 24,
    CAS_WDMUGGLEWIZARD: 7, CAS_STMAGITEKANTIGRAVITYDRIVE: 397, CAS_ASAILING: 79,
    CAS_ASTEALTH: 85, CAS_AILLUSIONIMMUNITY: 47, CAS_ENCPOWERENGINE: 99, CAS_ENCHASTE: 15,
    CAS_STNURSINGANDSURGERY: 382, CAS_AHEALER: 86, CAS_SCOX: 75, CAS_SCOY: 76,
    CAS_HAELEMENTALMASTER: 32, CAS_HAIRRESISTIBLECHARGE: 33, CAS_ENCLUCKYSTAR: 93,
    CAS_ENCHEROISM: 40, CAS_WARLORD: 4, CAS_GECRUSADE: 18, CAS_STMAGITEKXENOVETERINARY: 396,
    CAS_SHP: 10, CAS_SHPBUFF: 91, CAS_STOHIT: 15, CAS_STMAGITEKPOWERENGINE: 395,
    CAS_STODEFEND: 16, CAS_ALARGESHIELD: 89, CAS_SMULTILABEL: 112, CAS_STEXPLOSIVE: 386,
    CAS_AFLYING: 2, CAS_STHROWN: 40, CAS_SFIGURES: 88, CAS_AWALLCRUSHER: 97,
    CAS_SBLACKPOWDERUPGRADE: 111, CAS_SFIREBREATH: 36, CAS_STBALLISTICSTRAINING: 387,
    CAS_STORANGED: 18, CAS_STOBREATH: 19, CAS_STOTHROWN: 20, CAS_STXENOPSYCHOLOGY: 377,
    CAS_STRADIO: 379, CAS_STARMORCLAD: 391, CAS_ENCARMORCLAD: 100, CAS_SCUSTOMATTRIBUTE: 118,
    CAS_SDEFENSE: 13, CAS_SDEFENSEBUFF: 30, CAS_ENCBERSERK: 85, CAS_SDEFENSEPENALTY: 31,
    CAS_ENCCONJURINGPACT: 94, CAS_ENCCREATUREBINDING: 53, CAS_SUPHILLBATTLE: 35,
    CAS_RCDEATH: 20, CAS_CGDARKNESS: 11, CAS_GEDOOMMASTERY: 12, CAS_ENCWARPATTACK: 6,
    CAS_ENCWARPDEFENSE: 7, CAS_ENCWARPRESIST: 8, CAS_GEETERNALNIGHT: 1,
    CAS_GEDOMAINOFENCHANTER: 53, CAS_ENCSTASISCOMBAT: 9, CAS_ENCSTASISOVERLAND: 10,
    CAS_ENCSHATTER: 11, CAS_ENCCONFUSION: 12, CAS_ENCWEAKNESS: 13, CAS_ENCMINDSTORM: 14,
    CAS_ENCWEB: 17, CAS_ENCVERTIGO: 25, CAS_ENCBLACKSLEEP: 46, CAS_ENCHIEROPHANY: 72,
    CAS_ENCSOULFLAY: 82, CAS_ENCRUST: 83, CAS_ENCSANCTIFY: 42, CAS_RCLIFE: 19, CAS_SMARINER: 100,
    CAS_CTSEA: 2, CAS_LTSORCERYNODE: 15, CAS_ENCINVISIBILITY: 28, CAS_ANONCORPOREAL: 3,
    CAS_ENCWRAITHFORM: 47, CAS_GEKINGOFUNDERWORLD: 30, CAS_AWEAPONIMMUNITY: 50,
    CAS_AMISSILEIMMUNITY: 51, CAS_SATTACKPENALTY: 29, CAS_SRANGEDPENALTY: 35,
    CAS_SRESISTPENALTY: 33, CAS_GEBLOODANDIRON: 46, CAS_ENCCCBREATH: 33, CAS_ENCCCFLIGHT: 34,
    CAS_ENCCCARMOR: 35, CAS_GEGREATUNBINDING: 50, CAS_ENCNECROMANCY: 55, CAS_ENCREVENANT: 79,
    CAS_SRAGE: 116, CAS_CGPRAYER: 8, CAS_CGHIGHPRAYER: 10, CAS_CGRALLY: 26, CAS_CGTRUELIGHT: 19,
    CAS_AFILLUSION: 60, CAS_CGPLAGUE: 22, CAS_CGGOBLINPOX: 25, CAS_RCGOBLIN: 25, CAS_SPECIALIST: 3,
    CAS_SGAIAMASTERY: 320, CAS_SAETHERMASTERY: 321, CAS_SCHAOSMASTERY: 322,
    CAS_SLIFEMASTERY: 323, CAS_SDEATHMASTERY: 324, CAS_RCNATURE: 16, CAS_RCSORCERY: 17,
    CAS_GUARDIAN: 8, CAS_SLORDPROTECTOR: 332, CAS_CEDISHEARTENPROPHESY: 40, CAS_CEWALLOFFIRE: 1,
    CAS_ENCMAGIC: 1, CAS_CEGOSPELOFEVANGELISM: 38, CAS_CDUNREST: 11, CAS_SLORDLIBERATOR: 331,
    CAS_SGODSPLAYDICES: 36, CAS_ENCDICE1: 65, CAS_ENCDICE2: 66, CAS_ENCDICE3: 67,
    CAS_ENCDICE4: 68, CAS_CTICE: 4, CAS_CTSWAMP: 10, CAS_CTFLOATING: 12, CAS_GEINNERPOWER: 33,
    CAS_AMOUNTAINEER: 6, CAS_ENCEYEOFSTORM: 91, CAS_SLORDOFSTORM: 101, CAS_AFDEATHTOUCH: 59,
    CAS_SREGENERATION: 41, CAS_GEMARINERMASTERY: 42, CAS_AWATERWALKING: 4,
    CAS_ENCWATERWALKING: 18, CAS_LTSWAMP: 9, CAS_LTTUNDRA: 10, CAS_LTRIVER: 11,
    CAS_LTRIVERSTART: 16, CAS_TACTICIAN: 6, CAS_BMOATS: 41, CAS_BHILLFORT: 50,
    CAS_CGEYEOFHEAVEN: 21, CAS_ENCTRUESIGHT: 41, CAS_ENCSTRATEGICRECALL: 97,
    CAS_ENCPLANECARRY: 90, CAS_APLANESHIFTING: 98, CAS_ENCWINDWALKING: 29,
    CAS_SCARAVANLOGISTIC: 117, CAS_ENCGUARDIANWIND: 24,
    CAS_ENCPLANEWALKING: 81, CAS_ATELEPORTING: 8, CAS_ENCVENOM: 74, CAS_APOISONIMMUNITY: 45,
    CAS_AFPOISON: 61, CAS_ENCFOCUSMAGIC: 49, CAS_SSPELLCHARGES: 95, CAS_SMAXMP: 70,
    CAS_SSPELLABILITY: 94, CAS_ENCLIFTEDSHIP: 92, CAS_HAMECHANICALMASTER: 31,
    CAS_HACHOSENOFGAIA: 26, CAS_HACHOSENOFAETHER: 27, CAS_HACHOSENOFCHAOS: 28,
    CAS_HACHOSENOFLIFE: 29, CAS_HACHOSENOFDEATH: 30, CAS_SLIGHTNINGBREATH: 37,
    CAS_ANEGATEFIRSTSTRIKE: 54, CAS_ENCZEAL: 73, CAS_GEANGELICGUARDIANS: 45, CAS_AFEXORCISE: 66,
    CAS_BTREEOFLIFE: 46, CAS_AREGENERATION: 11, CAS_BHIVENETWORK: 48, CAS_AMERGING: 1,
    CAS_BBARAY: 49, CAS_CECLOUDOFSHADOW: 7, CAS_AFSTONINGTOUCH: 58, CAS_ENCFRENZY: 71,
    CAS_ENCBLOODLUST: 48, CAS_ENCNOHEAL: 62, CAS_ENCBURIED: 60, CAS_CGAETHERSURGE: 18,
    CAS_ENCINCOMBAT: 63, CAS_SSPELLRECHARGE: 115, CAS_CGHURRICANE: 24, CAS_CGTEMPORALTWIST: 20,
    CAS_CGENTANGLE: 2, CAS_CTFOREST: 3, CAS_CTPINE: 5, CAS_CTROCK2: 7, CAS_CTMOUNTAIN: 8,
    CAS_AFORESTER: 5, CAS_GEWINDMASTERY: 27, CAS_ENCFLIGHT: 27, CAS_ENCCOLOSSALSTRENGTH: 75,
    CAS_ACREATEUNDEAD: 42, CAS_ABLOODSUCKER: 43, CAS_ENCSHADOWSTRIKE: 78, CAS_ENCDESTINY: 57,
    CAS_ANOHEALING: 87, CAS_GEICEAGE: 51,
    CAS_CTGRASS: 1, CAS_CTROCK: 6, CAS_CTDESERT: 9, CAS_CTCENTER: 11, CAS_CLIWET: 3,
    CAS_CLINORMAL: 1, CAS_LTOCEAN: 0, CAS_LTGRASSLAND: 4, CAS_LTHILL: 5, CAS_LTDESERT: 8, CAS_LTFOREST: 12, CAS_LTCHAOSNODE: 13,
    CAS_LTNATURENODE: 14,
    CAS_CEASTRALGATE: 36, CAS_LTRIVERMOUTH: 3, CAS_AWINDWALKING: 7,
    CAS_SEOTHEALPERC: 93, CAS_STMAGITEKBEAMWEAPON: 398, CAS_AFDOOM: 64,
    CAS_STMAGITEKPSYCHEFORCECONVERTER: 399, CAS_STMAGITEKPNEUMAREACTOR: 400, CAS_AFLIFESTEAL: 63,
    CAS_AFDESTRUCTION: 65, CAS_SUNSTOPPABLESTAMPEDE: 31, CAS_GESTATEOFROT: 47,
    CAS_ENCSUPREMELIGHTREGEN: 54, CAS_SSTONINGGAZE: 38, CAS_SDEATHGAZE: 39, CAS_SDOOMGAZE: 57,
    CAS_ENCBLAZEOFGLORY: 77, CAS_SAMMO: 56, CAS_AFARMORPIERCING: 62, CAS_CGBEATOFSWIFTNESS: 17,
    CAS_ASTONINGIMMUNITY: 46, CAS_AMAGICIMMUNITY: 52, CAS_ENCTRAPPED: 64, CAS_ENCFAIRYMAZE: 89,
    CAS_SCHARGESLEFT: 96, CAS_STACTICALRETREAT: 300, CAS_ENCTACTICALRETREAT: 88,
    CAS_ABASE: 1, CAS_STTATTOOMAGIC: 347, CAS_STSTRATEGICLOGISTIC: 383, CAS_ORECRYSX: 11,
    CAS_ALCHEMIST: 1,
    CAS_RCBARBARIAN: 0, CAS_ARTIFICER: 13, CAS_CEEVILPRESENCE: 4, CAS_CEMAGICPERIMETER: 42,
    CAS_CESORCERERSTONE: 33, CAS_BALCHEMISTGUILD: 19, CAS_BLAVASMELTER: 45, CAS_ENCMITHRIL: 2,
    CAS_ENCADAMANT: 3, CAS_ENCORIHALCON: 4, CAS_RCGENERIC: 14, CAS_RCBEASTMEN: 1, CAS_RCDARKELF: 2,
    CAS_RCDRACONIAN: 3, CAS_RCDWARF: 4, CAS_RCGNOLL: 5, CAS_RCHALFLING: 6, CAS_RCHIGHELF: 7,
    CAS_RCHIGHMEN: 8, CAS_RCKLACKON: 9, CAS_RCLIZARD: 10, CAS_RCNOMAD: 11, CAS_RCORC: 12,
    CAS_RCTROLL: 13, CAS_RCXUANYUAN: 22, CAS_RCRAKHSHASA: 23, CAS_RCHAWKMEN: 24, CAS_SMAXAMMO: 55,
    CAS_SFIREBALL: 96, CAS_BCARAVANSERAI: 47, CAS_BMILITARYWORKSHOP: 54, CAS_STROCKETRY: 390,
    CAS_BALTAROFSTORM: 59, CAS_BIDOLOFHEAVENLYBULL: 55, CAS_BPOOLOFREPENTANCE: 57,
    CAS_BDRAGONMOUND: 58, CAS_BAGOGE: 60, CAS_BALTAROFTHESUN: 61, CAS_BALTAROFTHEMOON: 62,
    CAS_BFROSTCLUB: 63, CAS_BBASILICA: 64, CAS_BMOTHERFUNGUS: 65, CAS_BACADEMY: 53,
    CAS_BTREEOFMAGIC: 56, CAS_SCUSTOMTUTITION: 119, CAS_ARCHMAGE: 10, CAS_SARCHMAGESTUTITION: 333,
    CAS_OREGEMS: 10, CAS_OREGOLD: 9, CAS_ORESILVER: 8, CAS_GESURVIVALINSTINCT: 24,
    CAS_SGUILED: 107, CAS_GENATURALSELECTION: 44, CAS_OREQUORK: 12, CAS_SIMMUNIZED: 106,
    CAS_ORENIGHTSHADE: 2, CAS_SNATURALRESIST: 105, CAS_OREWILDGAME: 1, CAS_SHUNTER: 102,
    CAS_ORECOAL: 7, CAS_SGIANTSTRENGTH: 103, CAS_OREIRON: 6, CAS_STOUGHSKIN: 104,
    CAS_SMMASTERY: 110, CAS_CEPILLAROFFAITH: 31, CAS_CEHEAVENLYLIGHT: 22, CAS_BSHRINE: 22,
    CAS_BPARTHENON: 24, CAS_BWITCHESCONVENT: 52, CAS_BCATHEDRAL: 25, CAS_BTEMPLE: 40,
    CAS_BORACLE: 18, CAS_SPOWEROFFAITH: 109, CAS_CDFOOD: 9, CAS_SMALNOURISHED: 108,
    CAS_GECALLTHEWILD: 28, CAS_BANIMISTGUILD: 10, CAS_ENCRESISTELEMENTS: 16,
    CAS_CECONSECRATION: 23, CAS_ENCBLESS: 51, CAS_BARMORERGUILD: 6, CAS_GEENLIGHTENMENT: 16,
    CAS_STMILITARYDRILLING: 389, CAS_CECHAOSBLESS: 29, CAS_STHEATPOWERENGINE: 385,
    CAS_STOBSOLESCENCEREARMAMENT: 384,
    CAS_STMAGITEKMATERIALSCIENCE: 394, CAS_ENCRESISTMAGIC: 23, CAS_CECHAOSRIFT: 2,
    CAS_CEALTAROFBATTLE: 25, CAS_BWARCOLLEGE: 7, CAS_BBARRACKS: 3, CAS_CENECROPOLIS: 32,
    CAS_ENCELEMENTALARMOR: 20,
    CAS_SSTRATEGICCOMBAT: 1, CAS_SNODEBORNESOULS: 33, CAS_LTMOUNTAIN: 6, CAS_LTVOLCANO: 7,
    CAS_CLIDRY: 2, CAS_CLIFROZEN: 5, CAS_CGCALLLIGHTNING: 1, CAS_CGBLUR: 3,
    CAS_CGMASSINVISIBILITY: 4, CAS_CGCOUNTERMAGIC: 5, CAS_CGBLAZINGMARCH: 6, CAS_CGWARPREALITY: 7,
    CAS_CGSUPREMELIGHT: 9, CAS_CGMANALEAK: 12, CAS_CGTERROR: 13, CAS_CGGATEOFHADES: 14,
    CAS_CGBLACKPRAYER: 15, CAS_CGBREAKTHROUGH: 16, CAS_CGFREEZINGRAIN: 23, CAS_CGTABULARASA: 27,
    CAS_CGFORCEOFNATURE: 28, CAS_CGMYSTERYOFSORCERY: 29, CAS_CGCONDUITOFCHAOS: 30,
    CAS_CGDAYOFLIFE: 31, CAS_CGNIGHTOFDEATH: 32, CAS_CEPESTILENCE: 6, CAS_EVPLAGUE: 15,
    CAS_GETIMESTOP: 7, CAS_GEDEATHRECKONING: 49, CAS_BCITYWALLS: 37, CAS_SMP: 69,
    CAS_SCREATEPOWER: 78, CAS_SENABLER: 113, CAS_SRECHARGECOUNTER: 114, CAS_ENCIMMOLATION: 36,
    CAS_ENCFROZEN: 61, CAS_CTTRAP: 13,
    CAS_SSPELLOFRETURN: 214, CAS_SSTASIS: 68, CAS_SRESISTELEMENTS: 2, CAS_SWATERWALKING: 8,
    CAS_SRESISTMAGIC: 41, CAS_SGUARDIANWIND: 44, CAS_SFIERYFURY: 86, CAS_SBLESS: 121,
    CAS_SHOLYWEAPON: 124, CAS_SHOLYARMOR: 126, CAS_SHEROISM: 130, CAS_SCLOAKOFFEAR: 164,
    CAS_SWRAITHFORM: 168, CAS_STACTICALDRILL: 221, CAS_SMARIONETTESUMMON: 329,
    CAS_SRESURRECTION: 133, CAS_STAIRSUPPORTDOCTRINE: 380, CAS_SSPIRITLINK: 344,
    CAS_SDIVINEJUDGEMENT: 356, CAS_SDENOUCEMENT: 357, CAS_SWALLOFSTONE: 325,
    CAS_SMARKOFCONQUEROR: 326, CAS_SREBUILD: 338, CAS_SSTRATEGICRECALL: 349,
    CAS_SRAISEVOLCANO: 98, CAS_STIMESTOP: 80, CAS_SCHAOSCHANNELS: 93,
    CAS_STRANSMUTEEQUIPMENT: 264, CAS_SVAMPIRISM: 257, CAS_SFLOATINGISLAND: 43,
    CAS_SEARTHELEMENTAL: 30, CAS_SBLIZZARD: 25, CAS_SFIRESTORM: 97, CAS_SARMAGEDDON: 120,
    CAS_SDOOMSDAY: 114, CAS_SBLAZINGEYES: 227, CAS_SETERNALNIGHT: 197, CAS_SEVILOMENS: 198,
    CAS_SDARKESTHOUR: 218, CAS_SDIVINEORDER: 135, CAS_SDISJUNCTION: 210, CAS_SICEAGE: 303,
    CAS_ENCHOLYWEAPON: 39, CAS_ENCCLOAKOFFEAR: 45,
    CAS_SBUDDINGSPEARMEN: 286, CAS_SBUDDINGHOBGOBLINS: 289, CAS_SFORCEOFNATURE: 359,
    CAS_SMYSTERYOFSORCERY: 360, CAS_SCONDUITOFCHAOS: 361, CAS_SDAYOFLIFE: 362,
    CAS_SNIGHTOFDEATH: 363, CAS_SPOWEROFNATURE: 364, CAS_SPOWEROFSORCERY: 365,
    CAS_SPOWEROFCHAOS: 366, CAS_SPOWEROFLIFE: 367, CAS_SPOWEROFDEATH: 368, CAS_SFOCUSMAGIC: 47,
    CAS_SSEASERPENT: 293, CAS_SREVENANT: 256, CAS_SPERSUASIVEWHISPERER: 346,
    CAS_SHIEROPHANY: 239, CAS_SRUST: 88, CAS_SFAIRYDUST: 7, CAS_SREAPERSLASH: 177,
    CAS_SICEBOLT: 13, CAS_SICECOMET: 296, CAS_SINCINERATE: 297, CAS_SINSTALLTRAP: 283,
    CAS_SDISRUPT: 82, CAS_SDISRUPTION: 340, CAS_SFIREBOLT: 83, CAS_SFLAMESTRIKE: 109,
    CAS_SLIGHTNINGBOLT: 91, CAS_SCHAINLIGHTNING: 235, CAS_SWARPLIGHTNING: 274,
    CAS_SCORROSIVEBLAST: 285, CAS_SREDBOTTON: 294, CAS_STACTICALRECALL: 328,
    CAS_SRAISEDEAD: 137, CAS_SANIMATEDEAD: 195, CAS_GEFATEMASTERY: 35, CAS_ENCIRONSKIN: 21,
  }),
});
for (const version of Object.keys(CASTER_VERSION_DATA)) {
  if (!CASTER_NATIVE_SCRIPT_CONSTANTS[version]) {
    throw new Error(`Native script constants: ${version} states none.`);
  }
}

// --- A `UNITS.INI` section ---
//
// The keys `@Init@LoadUnitsINI` reads from a unit's section (F273.1e.reconstruction.md), in its
// order, each [key, kind]: an `integer` key the INI object's integer read takes, with the
// loader's default where the section does not state it; a `boolean` key `booleanload` reads,
// whose byte is 1 exactly where the section states it `Yes`; `Custom` is the twenty integer keys
// `Custom1`..`Custom20`. A key's C member is its text with each space written `_`.
const CASTER_UNITS_INI_KEYS = Object.freeze([
  ...['Attack', 'Ranged', 'RangedType', 'Thrown', 'Firebreath', 'LightningBreath', 'StoningGaze',
    'DeathGaze', 'DoomGaze', 'Ammo', 'Hit', 'ToDefend', 'Defense', 'Resistance', 'Moves', 'Cost',
    'LairCost', 'Race', 'Building1', 'Building2', 'Building3', 'HP', 'Scouting', 'Transport',
    'Figures', 'Roadbuilding', 'AIProduction', 'AIgarrsion', 'Sound', 'Caster',
    'Resistance To All', 'HolyBonus', 'Regeneration', 'Createpower', 'Ignorepact', 'Poison',
    'Life Steal', 'Destruction', 'StoningTouch', 'DeathTouch', 'Exorcise']
    .map(key => [key, 'integer']),
  ...['Sailing', 'Waterwalking', 'Flying', 'Teleporting', 'Forester', 'Mountainwalk', 'Merging',
    'LightningResist', 'Bloodsucker', 'HealingAura', 'FireImmunity', 'StoningImmunity',
    'MissileImmunity', 'IllusionImmunity', 'ColdImmunity', 'MagicImmunity', 'DeathImmunity',
    'PoisonImmunity', 'WeaponImmunity', 'MultipleHeads', 'Lucky', 'DisplayRace', 'LairInvalid',
    'RampageInvalid', 'CounterImmunity'].map(key => [key, 'boolean']),
  ['Custom', 'integer', 20],
  ...['Herotype', 'SpellAbility', 'SpellCharges'].map(key => [key, 'integer']),
  ...['Immolation', 'Fear', 'Fantastic', 'LargeShield', 'PlaneShifting', 'WallCrusher', 'Healer',
    'CreateOutpost', 'Invisibility', 'CreateUndead', 'LongRange', 'QuickCasting', 'Meld',
    'Noncorporeal', 'Windwalking', 'Purify', 'NegateFirstStrike', 'Egoism', 'Stealth',
    'DarkForce', 'Amplifier', 'ArmorPiercing', 'FirstStrike', 'Doom', 'Illusion', 'Supernatural',
    'NoHealing'].map(key => [key, 'boolean']),
  ...['Upkeep', 'Foodupkeep'].map(key => [key, 'integer']),
].map(([key, kind, count = null]) => Object.freeze({ key, kind, count,
  member: key.replace(/ /g, '_') })));

// --- The preparation input and the engine state ---
//
// One card's preparation (native/caster/translate.c, native/caster/prepare.c) reads one
// CasterPreparation, which JavaScript packs from the translated card (casterPreparationInput,
// `caster_translate.js`), and states its engine state, CasterEngineState, from it.
// CasterPreparation's members:
// - card: the card's index, 0 for a and 1 for b, which is also its owner's player;
// - type: the template row the unit is created from; experience: the experience the card states;
// - damage: the card's Damage Taken, the damage its unit has at the click (CLAUDE.md, *Rulings*);
// - section: whether row `type` is the card's own `UNITS.INI` section, units_ini
//   (CasterUnitsSection: each integer key's value and whether the section states it, `<key>` and
//   `<key>_stated`, and each boolean key's `Yes`), which `@Init@LoadUnitsINI` builds the row from;
// - werewolf: whether the unit created from row `type` is then the one `WereWolfEffect` makes of
//   it;
// - summon: the spell whose combat cast created the card's unit, a Combat Summoned card's
//   (CLAUDE.md, *Rulings*), whose `summonedunit` is row `type`; 0 where no summon made it; and
//   summon_caster: the type of the off-card unit of the card's side that cast it, which no record
//   holds, 0 where the side's wizard cast it: the Demon Lord's for the card's Combat Summoned
//   Yes, by a Demon Lord, and in Warlord the Mechaniacs' for Construct Catapult (CLAUDE.md, *Rulings*);
// - water: whether the combat square is water: in CoM2 where no city is stated and either card
//   has Sailing, in Warlord where the stated Combat tile is Water (CLAUDE.md, *Rulings*);
// - city: whether the unit was built in a city, `Cities[1]`, through `Newunitfromcity`,
//   and that city's race, owner, plane, square, the CASTER_CITY_BUILDINGS indices of its
//   buildings (building_count of them) and of its enchantments (enchantment_count of them, each
//   stated with its value), and the map tiles stated around it, each its plane, square, ore and
//   corruption (tile_count of them, at most CASTER_STATED_TILES - 1: the combat square is the
//   engine state's first stated tile), with the plane sizes `PlaneSizeX`/`PlaneSizeY` of its plane;
// - strategic_defender: the strategic defender's player, card B's side's (1) unless the Overland
//   defender control states card A's (0) (CLAUDE.md, *Rulings*); the other card's side is the
//   strategic attacker, whose unit moved onto the combat square;
// - combat_city: whether the globals state a city on the combat square (CLAUDE.md, *Rulings*), the
//   combat city, `Cities[2]`, the strategic defender's; city_walls, its City walls, 0 none,
//   1 damaged and 2 intact (CASTER_CITY_WALLS, `caster_translate.js`); and its enchantments'
//   holders, combat_city_enchantment_holders[k] the player holding MASTER.CAS's enchantment k + 1,
//   -1 where the city lacks it (CASTER_CITY_ENCHANTMENT_GLOBALS, `caster_translate.js`);
// - city_position: the card's City position, 0 outside, 1 a wall square and 2 an inner square
//   (CASTER_CITY_POSITIONS, `caster_translate.js`), 0 where no combat city is stated;
// - retorts and globals: each player's `Retorts[1..18]` and `GlobalEnchantments[1..100]`, a byte
//   each, for the players 0..CASTER_PLAYERS-1: the cards' sides and the other holders the globals
//   state;
// - requests: the card's requests and the marked globals' (casterOrderedRequests,
//   `caster_translate.js`), request_count of them, in the order of the version's request list
//   (CASTER_VERSION_DATA), the rest zero requests; each a CasterRequest: its spell (0 for the Undead
//   marker), the side it targets, 0 for card a's and 1 for card b's, or for a marked global -1
//   where card a's side casts it and -2 where card b's does (CASTER_GLOBAL_SIDES),
//   whether it is beneficial (cast by the targeted side's player) or a curse (cast by the other),
//   whether it is a conversion, whether it is the Undead marker, which way of Animated earlier it
//   states (0 none, 1 Necromancy, 2 Animate Dead), the write cause its effect's stores name
//   (CASTER_REQUEST_CAUSES, `caster_translate.js`), CAUSE_<name>, whether its card states it cast
//   in combat where the spell can also be cast overland, and, for a row marking an outcome of a
//   spell drawn at random, the enchantment its outcome stores, which the effect's draw is taken to
//   have picked (CASTER_DRAWN_OUTCOMES, `caster_translate.js`), else 0, whether an off-card
//   unit of its caster's side casts it (a Warlord `unit` row, WARLORD_REQUEST_ROWS), and for a
//   Warlord `statement` row which state it states, 1 Frozen
//   (CASTER_STATEMENTS, `caster_translate.js`), else 0. A request's key
//   stays in JavaScript, which names an outcome by its request's index;
// - bad_moon, good_moon, nature_conjunction and chaos_conjunction: whether each of those events is
//   under way (`GD.Events[5]`, `[4]`, `[3]` and `[2]`);
// - received: the card's stated strongest contributions of the off-card units of its original side
//   (CLAUDE.md, *Rulings*), its Received holy bonus and its Received res. to all, in that order;
// - ally_wind_walking: whether another unit of the card's original side on the combat square holds
//   Wind Walking (CLAUDE.md, *Rulings*: the Ally has Wind Walking control).
// - node_aura: the aura of the combat square, `NodeAuraOn` on its tile, 0 none, 1 Nature,
//   2 Sorcery and 3 Chaos (CASTER_NODE_AURAS, `caster_translate.js`; user, 2026-11-04).
// - research: whether the card's side's wizard has researched each spell 1..400, its
//   `Spells[k]` 2 (`SPELLSTATE`, F929.evidence.md T5); wizard_data: its `Custom[1..100]`, which
//   `GETWIZARDDATA` reads (T11); options: the game options the globals state, `GD.options[1..100]`,
//   which `SCORINGOPTION` reads (T8).
// - home_race and other_home_race: the card's side's wizard's home race and the other card's
//   wizard's, each its `StartingRace`, which `HOMERACE` reads (F929.evidence.md T4), a MASTER.CAS
//   `RC…` id, the other card's a fixed setting (CLAUDE.md, *Rulings*: in Warlord a script's read
//   of the other card's wizard); combat_city_race and combat_city_unrest: the
//   combat city's race and its `Custom[CDUNREST]`, which `CITYRACE` and `GETCITYDATA` read
//   (F854.3c.evidence.md T8, F929.evidence.md T10), the unrest the one Gospel of Evangelism
//   states (CASTER_GOSPEL_OF_EVANGELISM, `caster_translate.js`). Warlord states them; CoM2 offers no control
//   for them, and its preparation states neither.
// - combat_city_buildings: the buildings of the combat city the globals state beside its City
//   Walls (combat_city_building_count of them), by MASTER.CAS `B…` id: Warlord's Moats, Hive
//   Network, Baray and Hillfort.
// - combat_tile and square_kind: the terrain CLAUDE.md's Warlord terrain Ruling states. The combat
//   tile (CASTER_COMBAT_TILES, `caster_translate.js`): 1 Land, 2 Water or 3 Sorcery Node; and the
//   kind of the card's unit's square on the tactical map (`CT…`, 1..12). CoM2 states neither: both
//   0.
// - combat_mineral and summon_square_kind: in Warlord, the ore on the combat tile's overland
//   square (`Ore…`, 0 none), and the kind of the tactical square (`CT…`) the card's Earth Elemental
//   summon targeted, 0 on any other card (the Warlord terrain Ruling). CoM2 states neither.
// - city_famine, pillar_lucky and chaos_rift_warp: in Warlord, of the city that built the unit:
//   whether it starves (its `Custom[CDFOOD]` below twice `POPUNITS`),
//   and the outcomes the card states for `CreateUnit.CAS`'s two draws: whether Pillar of Faith's
//   `RND(5)` made the unit Lucky, and the warp Chaos Rift's `RND(30)` stored, 0 none, 1 Attack,
//   2 Defense and 3 Resistance. CoM2 states none of them.
// - dice: in Warlord, the dice flag the card states Gods Play Dices' hash stored on its unit at
//   combat entry (CLAUDE.md, *Rulings*: the hashed-outcomes Ruling), 0 none and k `EncDICEk`.
//   CoM2 states none.
// - poxbearers: in Warlord, by the player of each card's side, whether that side has a Poxbearers
//   unit (type 358) in the combat that the preparation's records do not hold: the other card's
//   unit, or the off-card unit the globals state on card A's side (CLAUDE.md, *Rulings*: in
//   Warlord Goblin Pox is a fixed setting). CoM2 states none.
// - ally_lucky_star, ally_goblins, ally_warboss and ally_engineer: in Warlord, the off-card units
//   of the card's original side in the combat that its ally controls state (CLAUDE.md, *Rulings*:
//   a Warlord script's loop over the units on the combat tile): a unit with Lucky Star, that many
//   Goblins, a Goblin Warboss (type 350) and an engineer. CoM2 states none.
// - hurricane_holders: in Warlord, the number of `CGHurricane` slots (0 to 2) the globals' Hurricane
//   holders state (CLAUDE.md, *Rulings*: the storm's Hurricane is stated by the Hurricane holders).
//   CoM2 states none.
// - uphill_battle: in Warlord, the strategic side the globals' Uphill Battle names as the
//   computer's against a human, 0 none, 1 the strategic attacker and 2 the strategic defender
//   (CLAUDE.md, *Rulings*; CASTER_UPHILL_BATTLE_SIDES, `caster_translate.js`). CoM2 states none.
// CasterEngineState holds the records the translation states and preparation leaves, each the
// instance of its family its index names: `GD`, `Vars`, `CD`, `BaseUnits[1..2]` and `Units[1..2]`
// (instances 1 and 2, the units' indices), `Unittable` (instance t; a record of no family where
// no section is stated), `Cities[1..2]`, the city that built the unit and the combat city, each
// stated where its `plane` is not 0, `Wizards[0..CASTER_PLAYERS-1]` and the stated tiles of
// `Map`, `TileCityCount` and `NodeAuraOn` (instance p*40000 + x*200 + y), tile_count of them,
// `Master`, the master variables a ported script reads,
// `Aura[1..CASTER_AURA_ENTRIES]`, the aura table's entries (instance j): three per unit that is no
// hero, the most `BuildAuraTable` adds for the two units, and the card's two received
// contributions; by request index, each request's outcome (CASTER_REQUEST_OUTCOMES), the caster
// player of one the module ran, whether it ran as an overland cast, the address of the site that
// refused one an admission screen refused, and the stage its outcome is from: the number of
// conversions admitted before that stage; whether each conversion request was admitted at its
// stage (native/caster/requests.c); and `received`, each unit's received contributions (unit u's
// at 2*(u-1)), which `BuildAuraTable` enters (native/caster/recalculate.c); and `summon_site`, 0
// where the card's summon placed its unit or no summon made it, else the address of the last
// placement test that refused it on the last square of its side (native/caster/requests.c); and
// `ally_wind_walking`, whether each unit's card states the Wind Walking ally (unit u's at u-1),
// which `InitIncombatStatus` reads (native/caster/combat_start.c) and in Warlord the scripts' loops
// visit (ally_units, native/caster/scripts_warlord.c); and `city_position`, each unit's
// card's City position (unit u's at u-1), which the click reads (native/caster/click.c); and
// `home_races_stated`, whether the translation states the `StartingRace` of the cards' sides'
// wizards, players 0 and 1, which `HOMERACE` reads (native/caster/scripts.c); and in Warlord
// `square_kind`, the kind of square each unit's card states (unit u's at u-1, 0 where none), which
// the scripts read as the unit's square (native/caster/scripts_warlord.c), `summon_square_kind`,
// the kind of the square the card's Earth Elemental summon targeted, which `COSpell.CAS` reads
// there, `placement_kind`, the kind of the square the card's summon or return targets while its
// placement screen runs, 0 otherwise (native/caster/requests.c), `city_square_kinds`,
// the kinds each of the combat city's sixteen squares (`InsideWallCoordinates`, by x then y) can
// hold after `GenerateCombatCity` and the combat-map rewrites run so far, a bit per kind, and
// `terrain_refusal`, 0, or the rewrite after which no square of the card's City position can hold
// its stated kind, and `aura_refusal`, whether on a Sorcery Node tile under a stated aura that is not
// Sorcery the node aura's test of a unit would have applied its bonus otherwise under the Sorcery
// aura the node's tile has (native/caster/recalculate.c), and `city_placed`, whether a placement (`CombatUnitStartingPosition`, a summon
// or a return) has stood each unit on a square of its card's City position in a stated city (unit
// u's at u-1; city_position_stand, native/caster/combat_start.c)
// (TERRAIN_REFUSAL_*, CASTER_TERRAIN_REFUSALS); and in Warlord `pillar_lucky` and `chaos_rift_warp`,
// the card's outcomes of its unit's creation draws, which `CreateUnit.CAS`'s `RND`s return
// (native/caster/scripts_warlord.c), and `dice`, the card's dice flag, which `EnterCombat.CAS`'s
// Gods Play Dices hash reads for its unit (native/caster/scripts_warlord.c), and `poxbearers`, the
// translation's, which `CombatInitialize`'s Goblin Pox statement and `CombatEndTurn.CAS`'s count
// read (native/caster/scripts_warlord.c), and `ally_lucky_star`, `ally_goblins`, `ally_warboss`
// and `ally_engineer`, the translation's, which the scripts' loops over the combat tile's units
// and over every unit visit (ally_units, native/caster/scripts_warlord.c), and
// `hurricane_holders`, the translation's, which `EnterCombat.CAS`'s Hurricane statement reads
// (hurricane_stated, native/caster/scripts_warlord.c), and `uphill_battle`, the translation's,
// which `UnitCalcPre.CAS`'s Uphill Battle block reads (native/caster/scripts_warlord.c); and
// `card`, the card's side's player, which tells a script's read of the other card's wizard from
// its own (`EnterCombat_CAS`, native/caster/scripts_warlord.c).
const CASTER_CITY_BUILDINGS = 100;
const CASTER_CITY_ENCHANTMENTS = 100;
const CASTER_STATED_TILES = 22;
const CASTER_PLAYERS = 14;
const CASTER_AURA_ENTRIES = 8;
// The most requests a card's preparation can carry: every row of the request list.
const CASTER_REQUESTS = Math.max(...Object.values(CASTER_VERSION_DATA)
  .map(data => data.requests.length));
// What the module reports for each request (CasterEngineState's `outcome`),
// REQUEST_OUTCOME_<name>: a request it did not run, one whose effect routine stored its effect,
// one an admission screen refused, whose site is the refusing test's address, and one the
// Combat Summoned Ruling refused: a spell that cannot be cast in combat, on a unit summoned during
// the combat (CLAUDE.md, *Rulings*).
const CASTER_REQUEST_OUTCOMES = Object.freeze(['NOT_RUN', 'STORED', 'REFUSED', 'RULED_OUT']);
// The Warlord combat-map rewrites after which a card's stated square kind can stand on no square of
// its City position (CasterEngineState's `terrain_refusal`, TERRAIN_REFUSAL_<name>, numbered from
// 1; CLAUDE.md, *Rulings*: the Warlord terrain Ruling), by the `UnitCalc.CAS` label that ends
// each: [name, label]; and GENERATION, with no label, the preparation's end, after
// `GenerateCombatCity` and every rewrite.
const CASTER_TERRAIN_REFUSALS = Object.freeze([['WINTERHILL', 'NOTWINTERHILL'],
  ['WINTERRIVER', 'NOTWINTERRIVER'], ['ICYSEA', 'NOTICYSEA'], ['ICYMOUNTAIN', 'NOTICYMOUNTAIN'],
  ['GREENVOLCANO', 'NOTGREENVOLCANO'], ['DEADLYVOLCANO', 'NOTDEADLYVOLCANO'],
  ['WINTERFOREST', 'NOTWINTERFOREST'], ['BARAY', 'NOBARAY'], ['GENERATION', null]]
  .map(Object.freeze));
const CASTER_NATIVE_PREPARATION_STRUCTS = (() => {
  const at = (name, type, options = {}) => nativeField(name, type, { about: name, ...options });
  const flag = name => at(name, 'uint8', { encode: 'flag' });
  const section = nativeLayout({ name: 'CasterUnitsSection', members:
    CASTER_UNITS_INI_KEYS.flatMap(({ member, kind, count }) => (kind === 'boolean'
      ? [at(member, 'uint8', { encode: 'flag' })]
      : [at(member, 'int32', { count }), at(`${member}_stated`, 'uint8',
        { encode: 'flag', count })])) });
  const tile = nativeLayout({ name: 'CasterTile', members: [
    at('plane', 'int8', { min: 1, max: 2 }), at('x', 'int16', { min: 1, max: 200 }),
    at('y', 'int16', { min: 1, max: 200 }), at('ore', 'int32'), flag('corrupted'),
    at('city_count', 'int32', { min: 0 }),
  ] });
  const request = nativeLayout({ name: 'CasterRequest', members: [
    at('spell', 'int16', { min: 0, max: 400 }), at('side', 'int8', { min: -2, max: 1 }),
    flag('beneficial'), flag('conversion'), flag('undead_marker'),
    at('animated_earlier', 'uint8', { max: 2 }),
    at('cause', 'uint16', { min: 1, max: CASTER_NATIVE_WRITE_CAUSES.length }), flag('combat'),
    at('drawn', 'uint8', { max: 100 }), flag('unit_cast'), at('statement', 'uint8', { max: 3 }),
  ] });
  const input = nativeLayout({ name: 'CasterPreparation', members: [
    at('card', 'uint8', { max: 1 }), at('type', 'int16', { min: 0,
      max: 400 }),
    at('experience', 'int32', { min: 0, max: 0x7FFF }),
    at('damage', 'int16', { min: 0, max: 0x7FFF }),
    flag('section'), nativeStructMember('units_ini', section, "the card's UNITS.INI section"),
    flag('werewolf'), flag('water'),
    at('summon', 'int16', { min: 0, max: 400 }),
    at('summon_caster', 'int16', { min: 0, max: 400 }),
    flag('city'), at('city_race', 'int8'), at('city_owner', 'int8'),
    at('city_plane', 'int8', { min: 1, max: 2 }), at('city_x', 'int16', { min: 1, max: 200 }),
    at('city_y', 'int16', { min: 1, max: 200 }),
    at('plane_size_x', 'int16', { min: 0, max: 200 }),
    at('plane_size_y', 'int16', { min: 0, max: 200 }),
    at('building_count', 'uint8', { max: CASTER_CITY_BUILDINGS }),
    at('buildings', 'uint8', { count: CASTER_CITY_BUILDINGS, max: CASTER_CITY_BUILDINGS }),
    at('enchantment_count', 'uint8', { max: CASTER_CITY_ENCHANTMENTS }),
    at('enchantments', 'uint8', { count: CASTER_CITY_ENCHANTMENTS,
      max: CASTER_CITY_ENCHANTMENTS }),
    at('enchantment_values', 'int8', { count: CASTER_CITY_ENCHANTMENTS }),
    at('tile_count', 'uint8', { max: CASTER_STATED_TILES }),
    nativeStructMember('tiles', tile, 'tiles', CASTER_STATED_TILES),
    at('retorts', 'uint8', { count: CASTER_PLAYERS * 18, max: 1 }),
    at('globals', 'uint8', { count: CASTER_PLAYERS * 100, max: 1 }),
    at('request_count', 'uint8', { max: CASTER_REQUESTS }),
    nativeStructMember('requests', request, 'requests', CASTER_REQUESTS),
    flag('bad_moon'), flag('good_moon'), flag('nature_conjunction'), flag('chaos_conjunction'),
    at('received', 'int16', { count: 2, min: -0x8000, max: 0x7FFF }),
    flag('ally_wind_walking'),
    at('strategic_defender', 'int8', { min: 0, max: 1 }), flag('combat_city'),
    at('city_walls', 'uint8', { max: 2 }),
    at('combat_city_enchantment_holders', 'int8', { count: CASTER_CITY_ENCHANTMENTS, min: -1,
      max: CASTER_PLAYERS - 1 }),
    at('city_position', 'uint8', { max: 2 }),
    at('node_aura', 'uint8', { max: 3 }),
    at('research', 'uint8', { count: 400, max: 1 }),
    at('wizard_data', 'int32', { count: 100 }),
    at('options', 'uint8', { count: 100, max: 1 }),
    at('home_race', 'int8', { min: 0, max: 25 }),
    at('other_home_race', 'int8', { min: 0, max: 25 }),
    at('combat_city_race', 'int8', { min: 0, max: 25 }),
    at('combat_city_unrest', 'int32'),
    at('combat_city_building_count', 'uint8', { max: CASTER_CITY_BUILDINGS }),
    at('combat_city_buildings', 'uint8', { count: CASTER_CITY_BUILDINGS,
      max: CASTER_CITY_BUILDINGS }),
    at('combat_tile', 'uint8', { max: 3 }), at('square_kind', 'uint8', { max: 12 }),
    at('combat_mineral', 'uint8', { max: 12 }), at('summon_square_kind', 'uint8', { max: 12 }),
    flag('city_famine'), flag('pillar_lucky'),
    at('chaos_rift_warp', 'uint8', { max: 3 }), at('dice', 'uint8', { max: 4 }),
    at('poxbearers', 'uint8', { count: 2, max: 1 }),
    flag('ally_lucky_star'), at('ally_goblins', 'uint8', { max: 6 }), flag('ally_warboss'),
    flag('ally_engineer'), at('hurricane_holders', 'uint8', { max: 2 }),
    at('uphill_battle', 'uint8', { max: 2 }),
  ] });
  const record = (name, family, about, count = null) => nativeStructMember(name,
    CASTER_NATIVE_RECORD_STRUCTS[CASTER_NATIVE_RECORD_FAMILIES.indexOf(family)], about, count);
  const state = nativeLayout({ name: 'CasterEngineState', members: [
    record('GD', 'GD', 'GD'), record('Vars', 'Vars', 'the combat square cells'),
    record('CD', 'CD', 'the combat data, @Vars@CD^'),
    record('Unittable', 'Unittable', "@Vars@Unittable[t], the card's section's row t"),
    record('BaseUnits', 'BaseUnits', 'GD.BaseUnits[1..2]', 2),
    record('Units', 'Units', 'GD.Units[1..2]', 2),
    record('Cities', 'Cities', 'GD.Cities[1..2]', 2),
    record('Wizards', 'Wizards', 'GD.Wizards[0..13]', CASTER_PLAYERS),
    record('Map', 'Map', 'the stated tiles of GD.Map', CASTER_STATED_TILES),
    record('TileCityCount', 'TileCityCount', 'the stated tiles of @Vars@TileCityCount',
      CASTER_STATED_TILES),
    record('NodeAuraOn', 'NodeAuraOn', 'the stated tiles of @Vars@NodeAuraOn',
      CASTER_STATED_TILES),
    record('Aura', 'Aura', 'the aura table entries 1..CASTER_AURA_ENTRIES', CASTER_AURA_ENTRIES),
    record('Master', 'Master', 'the MASTER.CAS master variables'),
    nativeField('tile_count', 'int32', { about: 'the stated tiles' }),
    nativeField('outcome', 'uint8', { about: "each request's outcome, REQUEST_OUTCOME_*",
      count: CASTER_REQUESTS }),
    nativeField('outcome_caster', 'int8', { about: "each run request's caster player",
      count: CASTER_REQUESTS }),
    nativeField('outcome_overland', 'uint8', { about: 'whether each run request is overland',
      encode: 'flag', count: CASTER_REQUESTS }),
    nativeField('outcome_site', 'uint32', {
      about: 'the address of the test that refused each refused request',
      count: CASTER_REQUESTS }),
    nativeField('outcome_stage', 'uint8', {
      about: "the number of conversions admitted before each run request's outcome stage",
      count: CASTER_REQUESTS }),
    nativeField('outcome_admitted', 'uint8', {
      about: 'whether each conversion request was admitted at its stage',
      encode: 'flag', count: CASTER_REQUESTS }),
    nativeField('received', 'int32', { about: "the units' received contributions", count: 4 }),
    nativeField('summon_site', 'uint32', {
      about: "the address of the placement test that refused the card's summon on every square" }),
    nativeField('ally_wind_walking', 'uint8', {
      about: "whether each unit's card states the Wind Walking ally", encode: 'flag', count: 2 }),
    nativeField('city_position', 'uint8', { about: "each unit's card's City position",
      count: 2 }),
    nativeField('home_races_stated', 'uint8', {
      about: "whether the cards' wizards' home races are stated", encode: 'flag' }),
    nativeField('square_kind', 'uint8', { about: "the kind of square each unit's card states",
      count: 2 }),
    nativeField('summon_square_kind', 'uint8', {
      about: "the kind of the square the card's Earth Elemental summon targeted, 0 where none" }),
    nativeField('placement_kind', 'uint8', {
      about: "the kind of the square the card's summon or return places its unit on, 0 outside "
        + 'its placement' }),
    nativeField('city_square_kinds', 'uint32', {
      about: "the kinds each of the combat city's squares can hold, a bit per kind", count: 16 }),
    nativeField('terrain_refusal', 'uint8', {
      about: "the rewrite that leaves no square of the card's City position its stated kind" }),
    nativeField('aura_refusal', 'uint8', {
      about: "whether a Sorcery Node's own aura would change the node aura's bonus to the unit",
      encode: 'flag' }),
    nativeField('city_placed', 'uint8', {
      about: "whether a placement has stood each unit on a square of its card's City position",
      encode: 'flag', count: 2 }),
    nativeField('pillar_lucky', 'uint8', {
      about: "whether the Pillar of Faith draw of the unit's creation made it Lucky",
      encode: 'flag' }),
    nativeField('chaos_rift_warp', 'uint8', {
      about: "the warp the Chaos Rift draw of the unit's creation stored, 0 none" }),
    nativeField('dice', 'uint8', {
      about: "the dice flag Gods Play Dices' hash stored on the card's unit, 0 none" }),
    nativeField('poxbearers', 'uint8', {
      about: "whether each card's side has a Poxbearers unit in the combat the records do not hold",
      encode: 'flag', count: 2 }),
    nativeField('ally_lucky_star', 'uint8', {
      about: "whether an off-card unit of the card's side with Lucky Star is in the combat",
      encode: 'flag' }),
    nativeField('ally_goblins', 'uint8', {
      about: "the off-card Goblin units of the card's side in the combat" }),
    nativeField('ally_warboss', 'uint8', {
      about: "whether an off-card Goblin Warboss of the card's side is in the combat",
      encode: 'flag' }),
    nativeField('ally_engineer', 'uint8', {
      about: "whether an off-card engineer of the card's side is in the combat", encode: 'flag' }),
    nativeField('hurricane_holders', 'uint8', {
      about: "the slots of CGHurricane the globals' Hurricane holders state" }),
    nativeField('uphill_battle', 'uint8', {
      about: "the strategic side Uphill Battle names as the computer's, 0 none, 1 attacker, 2 defender" }),
    nativeField('card', 'uint8', { about: "the card's side's player, 0 for card a and 1 for b" }),
  ] });
  return Object.freeze([section, tile, request, input, state]);
})();
const CASTER_NATIVE_PREPARATION = CASTER_NATIVE_PREPARATION_STRUCTS[3];
const CASTER_NATIVE_ENGINE_STATE = CASTER_NATIVE_PREPARATION_STRUCTS[4];

// --- The card result ---
//
// What `native_click_card` publishes for one card click: the planned click (native/caster/click.c)
// run once over the frontier into the card sink (native/solver_core/card.c and
// native/caster/card_sink.c), with no deadline. tools/build_native.js declares the tables to C as
// enums in their order (CARD_METRIC_<name>, CARD_PHASE_<name>, CARD_RIDER_<name>),
// CASTER_NATIVE_CARD_INDEX as macros, and the result as the CasterCardResult struct.
// - CASTER_NATIVE_CARD_METRICS: each side's distributions at the end of the click. `damage` is the
//   published cumulative total, the side's net HP loss: its `TotalHpLeft` at the start of the
//   attack less its `TotalHpLeft` on the record the routine's closing `RecalculateUnits` leaves,
//   each floored at zero (CLAUDE.md, *Architecture*); `regular`, `undead` and `irreversible` are
//   the record's `Totaldamage` less the other two, `Undeaddamage` and `Irrecoverabledamage`, and
//   `extra_hits` its `bonushp`, as the routine leaves them; `raw_drain` and `healed` are the summed
//   Life Steal margins the side's heals drained and the HP its heals restored, each call's heals
//   read as the difference of the side's `TotalHpLeft`, floored at zero, on the record the closing
//   recalculation would leave from its row words after and before them.
// - CASTER_NATIVE_CARD_PHASES: the kind of each phase record. A call record is one step of the
//   click's plan, a call of the routine (`wall_of_fire` Wall of Fire's `ApplyDamageSpell`; `gaze`,
//   `breath`, `thrown` and `ranged` an `ApplyAttack` dealt at once, `ranged` a volley;
//   `first_strike` the melee `dam` dealt at once where First Strike's record terms pass), or the
//   melee exchange's steps together (`exchange`: the melee `dam` outside First Strike, the Haste
//   repeat `dam3` and the counterattack `dam2`, which `PerformMeleeAttack` computes before it deals
//   any of them, `Combat.PerformAttacks.pas` $005B3B4B..$005B3BEE). A `fear` record holds the Cause
//   Fear draws inside one call, the figures they remove from its attacker; it comes before its
//   call's record, and the exchange's are all before the exchange's, in its calls' order. A call
//   record's marginal on its target is the result it books, capped at the target's remaining HP on
//   entry, read as the call reads the target; the exchange's on B is `dam` and `dam3` together,
//   capped at B's remaining HP on entry to its first call on B, with a First Strike step's held
//   `dam` dealt before the Haste repeat's entry; on A it is `dam2`. The side a record does not
//   strike has none (no bins). The record's `phase_attacker` is the call's attacking side (0 card
//   A's; the exchange's, card A's), `phase_at` its attack type (`Combat.ApplyAttack.pas`'s const
//   section; 0 for Wall of Fire) and `phase_repeat` its place among the Haste repeats of its call
//   (0 or 1; the exchange's 0). `step_record` is the call record each step of the plan books into,
//   -1 past the plan's steps.
// - CASTER_NATIVE_CARD_RIDERS: the riders of a step's call, in the page's display order. Each step
//   has a distribution per rider of its attacking side: the uncapped damage the call books by that
//   rider (`melee` the figures' strikes, the Doom arm's included; `lifeSteal` the drain;
//   `destruction` the 150 its assignment leaves, and each touch the damage left after the last
//   assignment), or `lifeStealHeal`, the HP the heals restored to the attacker, read as `healed`
//   is. A row whose call does not place a placed rider folds in at 0. `rider_present` marks, per
//   step k and side s at 2 * k + s, the riders placed. `panel` and `title` are as
//   DOS_NATIVE_CARD_RIDERS' (`dos_abi.js`).
// Distribution i is laid out as DOS_NATIVE_CARD_RESULT's, with the riders by step: side s's metric
// m at s * CARD_METRIC_COUNT + m, record j's marginal on side s at CARD_DIST_PHASE + 2 * j + s, and
// step k's rider r of side s at CARD_DIST_RIDER + (2 * k + s) * CARD_RIDER_COUNT + r. `destroyed`
// holds each side's probability of being `dead` at the end of the click (index s) and after record
// j (CARD_DESTROYED_PHASE + 2 * j + s), the exchange's once its deals are made. `figures`, `hits`,
// `damage` and `start_hp` are each side's `BaseUnits.figures`,
// `HpPerFigure`, `Totaldamage` and `TotalHpLeft` at the click. `status` is the solve's
// (NATIVE_STATUS.solve).
const CASTER_NATIVE_CARD_METRICS = Object.freeze(['damage', 'regular', 'undead', 'irreversible',
  'extra_hits', 'raw_drain', 'healed']);
const CASTER_NATIVE_CARD_PHASES = Object.freeze(['wall_of_fire', 'gaze', 'breath', 'thrown',
  'ranged', 'first_strike', 'exchange', 'fear']);
const CASTER_NATIVE_CARD_RIDERS = Object.freeze([
  ['immolation', 'Immolation', 'Immolation'],
  ['stoningGaze', 'Stoning Gaze', 'Stoning Gaze'],
  ['deathGaze', 'Death Gaze', 'Death Gaze'],
  ['exorcise', 'Exorcise', 'Exorcise'],
  ['stoningTouch', 'Stoning Touch', 'Stoning Touch'],
  ['deathTouch', 'Death Touch', 'Death Touch'],
  ['lifeSteal', 'Life Steal drain', 'Life Steal'],
  ['destruction', 'Destruction', 'Destruction'],
  ['poison', 'Poison', 'Poison'],
  ['bloodSucker', 'Blood Sucker', 'Blood Sucker'],
  ['melee', null, null],
  ['lifeStealHeal', 'Life Steal healing', null],
].map(([key, panel, title]) => Object.freeze({ key, panel, title })));
// The plan's steps (CLICK_MAX_STEPS, native/caster/click.c), each a rider slot, at most one Cause
// Fear record and a call record or a share of the exchange's.
const CASTER_CLICK_MAX_STEPS = 24;
const CASTER_NATIVE_CARD_INDEX = (() => {
  const records = 2 * CASTER_CLICK_MAX_STEPS;
  const riders = CASTER_NATIVE_CARD_RIDERS.length;
  const distPhase = 2 * CASTER_NATIVE_CARD_METRICS.length;
  const distRider = distPhase + 2 * records;
  return Object.freeze({ CARD_PHASE_CAP: records, CARD_DIST_PHASE: distPhase,
    CARD_DIST_RIDER: distRider, CARD_DIST_COUNT: distRider + 2 * records * riders,
    CARD_DESTROYED_PHASE: 2, CARD_DESTROYED_COUNT: 2 + 2 * records,
    // The riders before lifeStealHeal are the target's; it is the attacking side's.
    CARD_RIDER_TARGETS: CASTER_NATIVE_CARD_RIDERS.findIndex(({ key }) => key === 'lifeStealHeal'),
    CLICK_MAX_STEPS: CASTER_CLICK_MAX_STEPS });
})();
const CASTER_NATIVE_CARD_RESULT = (() => {
  const { CARD_PHASE_CAP, CARD_DIST_COUNT, CARD_DESTROYED_COUNT, CLICK_MAX_STEPS } =
    CASTER_NATIVE_CARD_INDEX;
  const field = (name, type, about, count = null) => nativeField(name, type, { about, count });
  return nativeLayout({ name: 'CasterCardResult', members: [
    field('status', 'int32', 'the solve status'),
    field('phase_count', 'int32', 'the phase records'),
    field('phase_kind', 'int32', 'each phase record\'s CARD_PHASE_*', CARD_PHASE_CAP),
    field('phase_attacker', 'int32', 'each phase record\'s attacking side', CARD_PHASE_CAP),
    field('phase_at', 'int32', 'each phase record\'s attack type', CARD_PHASE_CAP),
    field('phase_repeat', 'int32', 'each phase record\'s Haste repeat', CARD_PHASE_CAP),
    field('figures', 'int32', 'each side\'s BaseUnits.figures', 2),
    field('hits', 'int32', 'each side\'s HpPerFigure', 2),
    field('damage', 'int32', 'each side\'s Totaldamage', 2),
    field('start_hp', 'int32', 'each side\'s TotalHpLeft at the click', 2),
    field('step_record', 'int32', 'each step\'s call record', CLICK_MAX_STEPS),
    field('rider_present', 'int32', 'each step\'s placed riders per side', 2 * CARD_PHASE_CAP),
    field('dist_low', 'int32', 'each distribution\'s lowest value', CARD_DIST_COUNT),
    field('dist_count', 'int32', 'each distribution\'s bins', CARD_DIST_COUNT),
    field('dist_bins', 'int32', 'each distribution\'s bins\' address', CARD_DIST_COUNT),
    field('destroyed', 'float64', 'the destroyed probabilities', CARD_DESTROYED_COUNT),
  ] });
})();

// --- The matrix batch ---
//
// What `native_click_matrix_cells` (native/caster/matrix.c) runs: a batch of the matrix's cells in
// the module's batch area (`native_click_matrix_batch`), each a CasterMatrixCell, run as
// casterNativeMatrixCells (`caster_card.js`) states. The loader writes each cell's input: its two
// rows' engine states in the input region (`attacker`, `defender`) and the rows' keys, from which
// the module derives a sampled cell's seed (`seed`). The module writes the rest as the cell runs:
// the plan's status (CLICK_REFUSED or CLICK_ADMITTED; 0 before the plan is made), a refused plan's
// site and an admitted one's ranged flag; then the status of the exact solve of the means, and
// where it stops at the deadline or at memory, of the sample and of the means over its bank, each
// MATRIX_NOT_RUN until its call returns (NATIVE_STATUS.solve); the milliseconds on the module's
// clock (`frontier_clock_now`) of the exact solve and of the sample with the means over its bank,
// each 0 until its calls return; and each side's mean net HP loss and HP at the start of the
// attack where the last of those is SOLVE_OK. MATRIX_BATCH_CAP is the area's cells.
const CASTER_NATIVE_MATRIX_INDEX = Object.freeze({ MATRIX_BATCH_CAP: 256, MATRIX_NOT_RUN: -1 });
const CASTER_NATIVE_MATRIX_CELL = (() => {
  const field = (name, type, about, count = null) => nativeField(name, type, { about, count });
  return nativeLayout({ name: 'CasterMatrixCell', members: [
    field('attacker', 'int32', 'the attacker row\'s engine state in the input region'),
    field('defender', 'int32', 'the defender row\'s engine state in the input region'),
    field('attacker_key', 'uint32', 'the attacker row\'s key'),
    field('defender_key', 'uint32', 'the defender row\'s key'),
    field('plan', 'int32', 'the plan\'s status, CLICK_*'),
    field('refusal_site', 'uint32', 'a refused plan\'s engine test, as its address'),
    field('ranged', 'int32', 'an admitted plan\'s ranged flag'),
    field('solve', 'int32', 'the exact solve\'s status'),
    field('sample_status', 'int32', 'the sample\'s status'),
    field('means_status', 'int32', 'the status of the means over the sampled bank'),
    field('seed', 'uint32', 'the sample\'s seed'),
    field('solve_ms', 'float64', 'the exact solve\'s milliseconds'),
    field('sample_ms', 'float64', 'the milliseconds of the sample and the means over its bank'),
    field('start_hp', 'int32', 'each side\'s HP at the start of the attack', 2),
    field('mean', 'float64', 'each side\'s mean net HP loss', 2),
  ] });
})();

// --- The declarations and their fingerprint ---
//
// Every table tools/build_native.js declares to C in the Caster header, under the name it reads it
// by; the generator reads no other, and halts on one here it does not emit.
const CASTER_NATIVE_DECLARATIONS = Object.freeze({
  recordFamilies: CASTER_NATIVE_RECORD_FAMILIES, recordStructs: CASTER_NATIVE_RECORD_STRUCTS,
  recordFields: Object.freeze(Object.keys(CASTER_VERSION_DATA)
    .map(version => Object.freeze([version, CASTER_NATIVE_RECORD_FIELDS]))),
  writeCauses: CASTER_NATIVE_WRITE_CAUSES, unitTemplates: CASTER_NATIVE_UNIT_TEMPLATES,
  vars: CASTER_NATIVE_VARS, scriptConstants: CASTER_NATIVE_SCRIPT_CONSTANTS,
  limits: Object.freeze({ CASTER_CITY_BUILDINGS, CASTER_CITY_ENCHANTMENTS, CASTER_STATED_TILES,
    CASTER_PLAYERS, CASTER_AURA_ENTRIES, CASTER_REQUESTS }),
  requestOutcomes: CASTER_REQUEST_OUTCOMES,
  terrainRefusals: CASTER_TERRAIN_REFUSALS.map(([name]) => name),
  preparationStructs: CASTER_NATIVE_PREPARATION_STRUCTS,
  cardMetrics: CASTER_NATIVE_CARD_METRICS, cardPhases: CASTER_NATIVE_CARD_PHASES,
  cardRiders: CASTER_NATIVE_CARD_RIDERS.map(({ key }) => key),
  cardIndex: CASTER_NATIVE_CARD_INDEX, card: CASTER_NATIVE_CARD_RESULT,
  matrixIndex: CASTER_NATIVE_MATRIX_INDEX, matrixCell: CASTER_NATIVE_MATRIX_CELL,
});
const CASTER_NATIVE_FINGERPRINT = nativeFingerprint(CASTER_NATIVE_DECLARATIONS);
