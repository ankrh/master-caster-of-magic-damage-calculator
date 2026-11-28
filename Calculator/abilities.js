// --- Ability Definitions ---
// Each ability: { key, type: 'bool'|'num'|'numcheck', match, group }. A version's label for it is
// its control table's (`control_tables.js`), and so is its control type there (`controlType`,
// `ability_gating.js`); `type` is the type where the table's row does not fix one.

const ABILITY_DEFS = [
  // Abilities — gaze (left col) | touch (right col); the Exorcise/Destruction touch pair is last.
  { key: 'stoningGaze', type: 'numcheck', match: 'StoningGaze', group: 'Abilities' },
  { key: 'stoningTouch', type: 'numcheck', match: 'StoningTouch', group: 'Abilities' },
  { key: 'deathGaze', type: 'numcheck', match: 'DeathGaze', group: 'Abilities' },
  { key: 'deathTouch', type: 'numcheck', match: 'DeathTouch', group: 'Abilities' },
  { key: 'doomGaze', type: 'num', match: 'DoomGaze', group: 'Abilities' },
  { key: 'createUndead', type: 'bool', match: 'CreateUndead', group: 'Abilities' },
  { key: 'lifeSteal', type: 'numcheck', match: 'LifeSteal', group: 'Abilities' },
  { key: 'poison', type: 'num', match: 'PoisonTouch', group: 'Abilities' },
  { key: 'holyBonus', type: 'num', match: 'HolyBonus', group: 'Abilities' },
  // `match` is the roster token with spaces stripped and case untouched, so the interior
  // "to" stays lowercase — the rosters name this "Resistance to All".
  { key: 'resistanceToAll', type: 'num', match: 'ResistancetoAll', group: 'Abilities' },
  { key: 'exorcise', type: 'numcheck', match: 'Exorcise', group: 'Abilities' },
  { key: 'destruction', type: 'numcheck', match: 'Destruction', group: 'Abilities' },
  // Bool abilities, in column-major alphabetical order of their labels: the UI grid flows
  // row-first.
  ...twoColumnMajor([
    { key: 'armorPiercing', type: 'bool', match: 'ArmorPiercing', group: 'Abilities' },
    // The DOS rosters name the unit type's Caster bit, `USA_CASTER_20` or `USA_CASTER_40`
    // (`dos_globals.h`), as the Tweaker export spells it; the modern rosters state `Caster=<mana>`.
    { key: 'caster', type: 'bool', match: 'Caster', rosterTokens: ['Caster 20 MP', 'Caster 40 MP'], group: 'Abilities' },
    { key: 'fear', type: 'bool', match: 'CauseFear', group: 'Abilities' },
    { key: 'charmed', type: 'bool', match: 'Charmed', group: 'Abilities' },
    { key: 'coldImmunity', type: 'bool', match: 'ColdImmunity', group: 'Abilities' },
    { key: 'deathImmunity', type: 'bool', match: 'DeathImmunity', group: 'Abilities' },
    { key: 'dispelEvil', type: 'bool', match: 'DispelEvil', group: 'Abilities' },
    { key: 'doom', type: 'bool', match: 'Doom', group: 'Abilities' },
    { key: 'fireImmunity', type: 'bool', match: 'FireImmunity', group: 'Abilities' },
    { key: 'firstStrike', type: 'bool', match: 'FirstStrike', group: 'Abilities' },
    { key: 'flying', type: 'bool', match: 'Flight', group: 'Abilities' },
    { key: 'illusion', type: 'bool', match: 'Illusion', group: 'Abilities' },
    { key: 'illusionImmunity', type: 'bool', match: 'IllusionImmunity', group: 'Abilities' },
    { key: 'immolation', type: 'bool', match: 'Immolation', group: 'Abilities' },
    { key: 'invisibility', type: 'bool', match: 'Invisibility', group: 'Abilities' },
    { key: 'largeShield', type: 'bool', match: 'LargeShield', group: 'Abilities' },
    { key: 'lightningResist', type: 'bool', match: 'LightningResist', group: 'Abilities' },
    { key: 'longRange', type: 'bool', match: 'LongRange', group: 'Abilities' },
    { key: 'lucky', type: 'bool', match: 'Lucky', group: 'Abilities' },
    { key: 'magicImmunity', type: 'bool', match: 'MagicImmunity', group: 'Abilities' },
    { key: 'missileImmunity', type: 'bool', match: 'MissileImmunity', group: 'Abilities' },
    { key: 'merging', type: 'bool', match: 'Merging', group: 'Abilities' },
    { key: 'negateFirstStrike', type: 'bool', match: 'NegateFirstStrike', group: 'Abilities' },
    { key: 'nonCorporeal', type: 'bool', match: 'Non-Corporeal', group: 'Abilities' },
    { key: 'poisonImmunity', type: 'bool', match: 'PoisonImmunity', group: 'Abilities' },
    { key: 'stoningImmunity', type: 'bool', match: 'StoningImmunity', group: 'Abilities' },
    { key: 'supernatural', type: 'bool', match: 'Supernatural', group: 'Abilities' },
    { key: 'teleporting', type: 'bool', match: 'Teleporting', group: 'Abilities' },
    { key: 'undead', type: 'bool', match: 'Undead', group: 'Abilities', realm: 'death' },
    { key: 'weaponImmunity', type: 'bool', match: 'WeaponImmunity', group: 'Abilities' },
  ]),
  // Modern-version unit tags, in column-major alphabetical order of their labels.
  ...twoColumnMajor([
    { key: 'amplifier', type: 'bool', match: 'Amplifier', group: 'Abilities' },
    { key: 'bloodSucker', type: 'bool', match: 'BloodSucker', group: 'Abilities' },
    // `UNITS.INI`'s `DarkForce`, which CoM2's `RecalculateUnits` reads ($0059DEE6). Its key is
    // not `darkForce`, Warlord's enchantment-group control.
    { key: 'innateDarkForce', type: 'bool', match: 'DarkForce', group: 'Abilities' },
    // The three terrain flags are `UNITS.INI`'s `Forester`, `Mountainwalk` and `Waterwalking`,
    // the record's AForester, AMountaineer and AWaterwalking (`MASTER.CAS`). Warlord's one modelled
    // reader is Favored Terrain (`UnitCalc.CAS!NOTANGLINGROOT!`), which fires only on a unit
    // carrying one; CoM2 offers Water Walking alone, which `Seaworthy` reads on water
    // (`Caster binary/F459.1.evidence.md`, R13 and R15).
    { key: 'forester', type: 'bool', match: 'Forester', group: 'Abilities' },
    // `UNITS.INI` `Custom2`, which `MASTER.CAS` names `SLordOfStorm` (stat 101). Its one
    // modelled reader is the Hurricane block's skip (`UnitCalc.CAS`, ending at UnitCalc.CAS!NOHURRICANE!).
    { key: 'lordOfStorm', type: 'bool', match: 'LordofStorm', group: 'Abilities' },
    // Artificer's resistance write is `GetStat(U,SResist,1)+2` (CreateUnit.CAS!NOLOGISTIC!+13 "SETSTAT(U,SResist,1,(GetStat(U,SResist,1)+2));");
    // the Magic Weapons half is the `SETENCHANTMENTFLAG(U,EncMagic,1,1)`
    // at `CreateUnit.CAS!NOLOGISTIC!+9 "SETENCHANTMENTFLAG(U,EncMagic,1,1);"`, the weapon material the unit is built with. Artificer applies at
    // training: CreateUnit.CAS runs when the city builds the unit, so it cannot see the cast-time
    // flag Rebuild writes.
    { key: 'mountaineer', type: 'bool', match: 'Mountaineer', group: 'Abilities' },
    // Warlord: `UNITS.INI` `Custom19` (`SCustomAttribute`), one value of four, whose roster tokens
    // are Mechanical and Clergy; and `Custom1` (`SMariner`).
    { key: 'customAttribute', type: 'select', options: [['none', 'None'],
      ['mechanical', 'Mechanical'], ['clergy', 'Clergy'], ['tanglingRoot', 'Tangling Root']],
    rosterOptions: { Mechanical: 'mechanical', Clergy: 'clergy' }, group: 'Abilities' },
    { key: 'mariner', type: 'select', options: [['none', 'None'], ['mariner', 'Mariner'],
      ['echoOfAbyss', 'Echo of Abyss']], rosterOptions: {}, group: 'Abilities' },
    // `UNITS.INI`'s `NoHealing`, `Transport` and `WallCrusher`, which CoM2's `CanHealNaturally`,
    // `InitIncombatStatus` and `CrushWall` read
    // (`Reference docs/Caster binary/CoM2 custom-card keys.md`).
    { key: 'noHealing', type: 'bool', match: 'NoHealing', group: 'Abilities' },
    { key: 'rage', type: 'bool', match: 'Rage', group: 'Abilities' },
    { key: 'sailing', type: 'bool', match: 'Sailing', group: 'Abilities' },
    { key: 'sapiens', type: 'bool', match: 'Sapiens', group: 'Abilities' },
    { key: 'transport', type: 'bool', match: 'Transport', group: 'Abilities' },
    { key: 'wallCrusher', type: 'bool', match: 'WallCrusher', group: 'Abilities' },
    { key: 'waterWalking', type: 'bool', match: 'WaterWalking', group: 'Abilities' },
    // `UNITS.INI`'s `Windwalking`, which CoM2's `InitIncombatStatus` and `Seaworthy` read on water
    // (`Caster binary/F459.1.evidence.md`, R13 and R15). Its key is not `windWalking`, the Wind
    // Walking spell's control.
    { key: 'innateWindWalking', type: 'bool', match: 'WindWalking', group: 'Abilities' },
  ]),
];

// Lookup by key over the definitions above, as `abilityUiDefs` (`ability_gating.js`) states them.
// Callers that need a def hold only its key, so the scan belongs with the array rather than being
// re-spelled beside each asker.
function abilityDefByKey(key) {
  return abilityUiDefs().find(a => a.source === 'ability' && a.key === key);
}
