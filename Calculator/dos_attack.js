// --- The deterministic parts of the DOS attack routines, ported from `combat.c` ---
//
// Conventions are `dos_unitcalc.js`'s: one function per routine, the MoM 1.31 arm only, every
// record write through `put`. The attack routines build most of what they compute in locals —
// a defense, a resistance — and return it; those figures go through `portValue`, so the chain of
// each is read back from the routine that computed it.
//
// The engine's rolls are not ported: combat resolution replaces `CMB_AttackRoll`,
// `CMB_DefenseRoll`, `Combat_Resistance_Check`'s d10 and the Blur loop by exact distributions.
// `BU_ProcessAttack` below is therefore ported up to its rolls: it runs the routine's
// deterministic statements and returns, in place of the damage the rolls would produce, what
// each roll is made with — the attack strength and To Hit, the defense and To Block, and for
// every resistance roll the rider, its save modifier, realm, the target's effective resistance
// and the damage kind a failure books. Combat resolution (`dos_run.js`, `dosCombatUnitViews`)
// calls it once per attack call the click makes and reads nothing else of the attack.

// --- Range_To_Battle_Unit(first_idx, second_idx) -- combat.c:2776 [R6.2] ---
const Range_To_Battle_Unit = portRoutine('Range_To_Battle_Unit', (g, first_idx, second_idx) => {
  const first = g.BATTLE_UNIT[first_idx];
  const second = g.BATTLE_UNIT[second_idx];
  const dx = Math.abs(first.cgx - second.cgx);                 // call at 131:0x9B53F
  const dy = Math.abs(first.cgy - second.cgy);                 // call at 131:0x9B56D
  if (dx > dy) return dx;                                      // 131:0x9B57C, 0x9B57E
  return dy;                                                   // 131:0x9B585
});

// --- Battle_Unit_Has_Ranged_Attack(battle_unit_idx) -- combat.c:2788 [R6.2] ---
const Battle_Unit_Has_Ranged_Attack = portRoutine('Battle_Unit_Has_Ranged_Attack', (g, idx) => {
  const type = g.BATTLE_UNIT[idx].ranged_type;
  if (type > RAT_RANGED_FLOOR && type < RAT_THROWN) return 1;  // 131:0x9BB1E, 0x9BB32, 0x9BB34
  return 0;                                                    // 131:0x9BB0A, 0x9BB37
});

// --- Battle_Unit_In_City_Wall_Box(battle_unit_idx) -- combat.c:3063 [F413] ---
// Whether the unit's current square is in the city's 4x4. Far `03E0:0052` resolves to it.
const Battle_Unit_In_City_Wall_Box = portRoutine('Battle_Unit_In_City_Wall_Box', (g, idx) => {
  const bu = g.BATTLE_UNIT[idx];
  if (bu.cgx < CITY_WALL_BOX_CGX_FIRST) return 0;              // 131:0x9EFF6..0x9EFFB
  if (bu.cgy < CITY_WALL_BOX_CGY_FIRST) return 0;              // 131:0x9EFFD..0x9F00F
  if (bu.cgx > CITY_WALL_BOX_CGX_LAST) return 0;               // 131:0x9F011..0x9F023
  if (bu.cgy > CITY_WALL_BOX_CGY_LAST) return 0;               // 131:0x9F025..0x9F037
  return 1;                                                    // 131:0x9F039..0x9F045
});

// --- Combat_Grid_Cell_Has_City_Wall(cgx, cgy) -- combat.c:4178 [F413] ---
// Whether a square of the 4x4 other than the inner four carries an intact wall.
// Far `03E0:0057` resolves to it.
const Combat_Grid_Cell_Has_City_Wall = portRoutine('Combat_Grid_Cell_Has_City_Wall',
  (g, cgx, cgy) => {
    const bf = g.battlefield;
    if (bf.walled !== ST_TRUE) return ST_FALSE;                // 131:0x9F05D
    if (cgx < CITY_WALL_BOX_CGX_FIRST || cgx > CITY_WALL_BOX_CGX_LAST) { // 131:0x9F062, 0x9F067
      return ST_FALSE;
    }
    if (cgy < CITY_WALL_BOX_CGY_FIRST || cgy > CITY_WALL_BOX_CGY_LAST) { // 131:0x9F06C, 0x9F071
      return ST_FALSE;
    }
    if ((cgx === WALL_PATCH_X_FIRST || cgx === WALL_PATCH_X_LAST)      // 131:0x9F076, 0x9F07B
        && (cgy === WALL_PATCH_Y_FIRST || cgy === WALL_PATCH_Y_LAST)) { // 131:0x9F080, 0x9F085
      return ST_FALSE;
    }
    // Row stride 8 bytes, column stride 2 (131:0x9F087..0x9F0A5).
    const word = bf.walls[dosWallIndex(cgy - CITY_WALL_BOX_CGY_FIRST,
      cgx - CITY_WALL_BOX_CGX_FIRST)];
    return word === WALLS_CELL_UNKNOWN_1 ? ST_TRUE : ST_FALSE;  // 131:0x9F09F..0x9F0AA
  });

// The merged 32-bit enchantment set the attack routines test: the persistent unit record's,
// the battle unit's own and its item enchantments (`combat.c`, `BU_ProcessAttack`,
// its `enchantments` local).
function dosMergedEnchantments(g, bu) {
  return (g._UNITS[bu.unit_idx].enchantments | bu.enchantments | bu.item_enchantments) >>> 0;
}

// --- Check_Attack_Ranged(attacker, defender) -- combat.c:4090 [R6.2f] ---
// Whether the attacker can see the defender to shoot it.
const Check_Attack_Ranged = portRoutine('Check_Attack_Ranged', (g, attacker_idx, defender_idx) => {
  dosAssertBuild(g, 'Check_Attack_Ranged');
  const D = g.BATTLE_UNIT[defender_idx];
  const A = g.BATTLE_UNIT[attacker_idx];
  const defender_enchantments = dosMergedEnchantments(g, D);       // 131:0x876CE..0x87726
  const attacker_enchantments = dosMergedEnchantments(g, A);       // 131:0x87729..0x87781
  let result = CHECK_RANGED_VISIBLE;
  if ((attacker_enchantments & UE_TRUE_SIGHT)                      // 131:0x87797
      || (A.Attribs_1 & USA_IMMUNITY_ILLUSION)) {                  // 131:0x877AC
    result = CHECK_RANGED_VISIBLE;
  } else if ((defender_enchantments & UE_INVISIBILITY)             // 131:0x877C4
             || (D.Abilities & UA_INVISIBILITY)) {                 // 131:0x877D9
    result = CHECK_RANGED_INVISIBLE;
  }
  if (g.battlefield.wall_of_darkness === ST_TRUE                   // 131:0x877EA
      && !(attacker_enchantments & UE_TRUE_SIGHT)                  // 131:0x877FA
      && Battle_Unit_In_City_Wall_Box(g, defender_idx) === ST_TRUE  // 131:0x877FD
      && Battle_Unit_In_City_Wall_Box(g, attacker_idx) === ST_FALSE) { // 131:0x87809
    result = CHECK_RANGED_DARKNESS;
  }
  return result;
});

// --- Combat_Effective_Resistance(target, magic_realm) -- combat.c:2585 [R6.2d] ---
// The engine passes the target by value; nothing here writes it.
const Combat_Effective_Resistance = portRoutine('Combat_Effective_Resistance',
  (g, target, magic_realm) => {
    dosAssertBuild(g, 'Combat_Effective_Resistance');
    const S = 'Combat_Effective_Resistance@mom131:';
    const enchantments = dosMergedEnchantments(g, target);       // 131:0x99015..0x99039
    let resistance = portValue('resistance', target.resist, S + '0x9903C');
    const unit = g._UNITS[target.unit_idx];
    // ENGINE-CLAIM[heroCharmedResistance]
    // PROVENANCE[heroCharmedResistance]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:10:74ef0dc0feb25f1dee8657e4
    if (unit.Hero_Slot > HERO_SLOT_NONE                        // 131:0x9905A
        && (dosHeroRecord(g, unit.owner_idx, unit.type).abilities & HA_CHARMED)) { // 131:0x9905C..0x990A4
      resistance = portValue('resistance', resistance + 30, S + '0x990A6');
    }
    if ((target.Attribs_1 & USA_IMMUNITY_MAGIC) && magic_realm >= sbr_Nature) { // 131:0x990AE, 0x990B4
      resistance = portValue('resistance', resistance + 30, S + '0x990B6');
    }
    if ((enchantments & UE_RIGHTEOUSNESS)
        && (magic_realm === sbr_Chaos || magic_realm === sbr_Death)) { // 131:0x990C7..0x990D3
      resistance = portValue('resistance', resistance + 30, S + '0x990D5');
    }
    if (magic_realm === sbr_Chaos || magic_realm === sbr_Nature) {  // 131:0x990D8..0x990E2
      if (enchantments & UE_ELEMENTAL_ARMOR) {                     // 131:0x990F3
        resistance = portValue('resistance', resistance + 10, S + '0x990F5');
      } else if (enchantments & UE_RESIST_ELEMENTS) {              // 131:0x99109
        resistance = portValue('resistance', resistance + 3, S + '0x9910B');
      }
    }
    if ((enchantments & UE_BLESS)
        && (magic_realm === sbr_Chaos || magic_realm === sbr_Death)) { // 131:0x9911C..0x99128
      resistance = portValue('resistance', resistance + 3, S + '0x9912A');
    }
    if ((enchantments & UE_RESIST_MAGIC) && magic_realm >= sbr_Nature) { // 131:0x9913B, 0x99141
      resistance = portValue('resistance', resistance + 5, S + '0x99143');
    }
    return resistance;                                             // 131:0x99146
  });

// --- Combat_Resistance_Check(target, resistance_modifier, magic_realm) -- combat.c:2576 ---
// The engine's d10 (`Random(D10_SIDES)`, 00B0:00D8 at 131:0x98FF1) is the caller's: `roll` is a
// function of the resistance the check reaches, returning the die the caller states. The
// attack's rolls do not come here; combat resolution takes their distributions over
// `Combat_Effective_Resistance` directly. A cast's roll is the curse Ruling's (`dosCurseRoll`,
// `dos_combat.js`). Returns the roll's margin over the resistance, 0 when it does not exceed it.
const Combat_Resistance_Check = portRoutine('Combat_Resistance_Check',
  (g, target, resistance_modifier, magic_realm, roll) => {
    dosAssertBuild(g, 'Combat_Resistance_Check');
    let resistance = Combat_Effective_Resistance(g, target, magic_realm); // 131:0x98FDB, 0x98FE2
    resistance += resistance_modifier;                             // 131:0x98FE8
    const die = roll(resistance);                                  // 131:0x98FF1
    if (!Number.isInteger(die) || die < 1 || die > D10_SIDES) {
      throw new Error(`Combat_Resistance_Check: the stated die ${die} is not a d10 face.`);
    }
    if (die > resistance) return die - resistance;                 // 131:0x98FFB..0x99001
    return 0;                                                      // 131:0x99005
  });

// --- Battle_Unit_Attack_Immunities(battle_unit_idx, attack_mode) -- combat.c:2661 [R6.2d] ---
const Battle_Unit_Attack_Immunities = portRoutine('Battle_Unit_Attack_Immunities',
  (g, idx, attack_mode) => {
    dosAssertBuild(g, 'Battle_Unit_Attack_Immunities');
    const bu = g.BATTLE_UNIT[idx];
    let mask = 0;                                                  // 131:0x99157
    const ranged_type = bu.ranged_type;
    if (bu.attack_attributes & ATT_ILLUSIONARY) mask |= USA_IMMUNITY_ILLUSION; // 131:0x9916C, 0x9916E
    if (attack_mode > am_Melee) {                                  // 131:0x99179
      if (bu.ranged_attack_attributes & ATT_ILLUSIONARY) {         // 131:0x99191
        mask |= USA_IMMUNITY_ILLUSION;                             // 131:0x99193
      }
      if (RAT_CLASS(ranged_type) === RAT_CLASS_MISSILE) mask |= USA_IMMUNITY_MISSILES; // 131:0x991B7
      if (ranged_type === RAT_FIRE_BREATH) mask |= USA_IMMUNITY_FIRE; // 131:0x991D0, 0x991D2
      if (RAT_CLASS(ranged_type) === RAT_CLASS_MAGIC) mask |= USA_IMMUNITY_MAGIC; // 131:0x991F6
      // 1.31's second test divides the type by ten again, so `RAT_CLASS(type) == 100` never
      // holds and Thrown is not admitted here (131:0x99218, 0x99235).
      if (RAT_CLASS(ranged_type) < RAT_CLASS_MAGIC || RAT_CLASS(ranged_type) === RAT_THROWN) {
        if (bu.Weapon_Plus1 === 0) mask |= USA_IMMUNITY_WEAPON;    // 131:0x99249, 0x9924B
      }
    } else {
      if (bu.Weapon_Plus1 === 0) mask |= USA_IMMUNITY_WEAPON;      // 131:0x99266, 0x99268
      if (bu.melee_attack_attributes & ATT_ILLUSIONARY) {          // 131:0x99282
        mask |= USA_IMMUNITY_ILLUSION;                             // 131:0x99284
      }
    }
    return mask;                                                   // 131:0x9928B
  });

// --- Battle_Unit_Attack_Magic_Realm(ranged_type_key, battle_unit_idx) -- combat.c:2714 [R6.2d] ---
// Borland's value-table search (131:0x9A7B2..0x9A7C5) over the 21 keys below; a key it does not
// hold leaves the initial `sbr_NONE` (131:0x9A7A9).
const Battle_Unit_Attack_Magic_Realm = portRoutine('Battle_Unit_Attack_Magic_Realm',
  (g, ranged_type_key, idx) => {
    dosAssertBuild(g, 'Battle_Unit_Attack_Magic_Realm');
    const bu = g.BATTLE_UNIT[idx];
    switch (ranged_type_key) {
      case RAT_MELEE_CHANNEL:
        if (bu.race < RACE_FIRST_FANTASTIC) return sbr_NONE;       // 131:0x9A7DE, 0x9A7E0
        if (bu.race === RACE_FIRST_FANTASTIC) return sbr_Arcane;   // 131:0x9A7F7, 0x9A7F9
        return bu.race - RACE_REALM_BIAS;                          // 131:0x9A7FE..0x9A813
      case RAT_ROCK: case RAT_CANNON: case RAT_BOW: case RAT_SLING: case RAT_UNKNOWN: case RAT_THROWN:
        return sbr_NONE;                                           // 131:0x9A817..0x9A822, 0x9A839
      case RAT_LIGHTNING: case RAT_FIREBALL: case RAT_DEATH_BOLT: case RAT_DROW:
      case RAT_FIRE_BREATH: case RAT_LIGHTNING_BREATH: case RAT_MULTIPLE_GAZE:
        return sbr_Chaos;                                          // 131:0x9A824..0x9A843
      case RAT_SORCERY:
        return sbr_Sorcery;                                        // 131:0x9A828
      case RAT_ICE_BOLT:
        return sbr_Nature;                                         // 131:0x9A82F
      case RAT_PRIEST_SHAMAN: case RAT_SPRITE: case RAT_NATURE_BOLT: case RAT_STONING_GAZE:
        return sbr_Nature;                                         // 131:0x9A831, 0x9A835..0x9A83F
      case RAT_DEATH_GAZE:
        return sbr_Death;                                          // 131:0x9A848
      default:
        return sbr_NONE;                                           // 131:0x9A7A9
    }
  });

// --- BU_CauseFear(fear_source_idx, target_idx) -- combat.c:2800 [R6.2d] ---
// Ported up to its roll: one `Combat_Resistance_Check` per target figure, which combat
// resolution takes over the target's figures in each joint cell. Returns whether the source
// carries Cause Fear, and the per-figure roll the loop would make, or none where the target's
// Death Immunity returns first.
const BU_CauseFear = portRoutine('BU_CauseFear', (g, fear_source_idx, target_idx) => {
  dosAssertBuild(g, 'BU_CauseFear');
  const source = g.BATTLE_UNIT[fear_source_idx];
  const target = g.BATTLE_UNIT[target_idx];
  if (!((source.Attribs_2 & USA2_CAUSE_FEAR)                       // 131:0x9BB63
        || (source.enchantments & UE_CLOAK_OF_FEAR)                // 131:0x9BB82
        || (source.item_enchantments & UE_CLOAK_OF_FEAR)           // 131:0x9BBA1
        || (g._UNITS[source.unit_idx].enchantments & UE_CLOAK_OF_FEAR))) { // 131:0x9BBCE
    return { fears: false, roll: null };
  }
  if (target.Attribs_1 & USA_IMMUNITY_DEATH) return { fears: true, roll: null }; // 131:0x9BBE3
  // PUSH 0 at 131:0x9BBF0; the copy and resistance calls at 131:0x9BC08, 0x9BC0E.
  return {
    fears: true,
    roll: { save_modifier: 0, magic_realm: sbr_Death,
      resistance: Combat_Effective_Resistance(g, target, sbr_Death) },
  };
});

// --- Battle_Unit_Defense_Special(defender, ranged_type, immunities, flags, realm) -- combat.c:2841 [R6.2e] ---
const Battle_Unit_Defense_Special = portRoutine('Battle_Unit_Defense_Special',
  (g, defender_idx, attack_ranged_type, attack_immunities, attack_flags, attack_magic_realm) => {
    dosAssertBuild(g, 'Battle_Unit_Defense_Special');
    const S = 'Battle_Unit_Defense_Special@mom131:';
    const bu = g.BATTLE_UNIT[defender_idx];                        // 131:0x9A58F
    let defense_special = DEF_SPECIAL_NONE;                        // 131:0x9A592
    const enchantments = dosMergedEnchantments(g, bu);             // 131:0x9A597..0x9A5EF
    let defense = portValue('defense', bu.defense, S + '0x9A5F2');
    if (attack_immunities & bu.Attribs_1 & USA_IMMUNITY_ILLUSION) { // 131:0x9A613..0x9A61D
      attack_immunities ^= USA_IMMUNITY_ILLUSION;                  // 131:0x9A61F..0x9A625
    }
    if (attack_immunities & USA_IMMUNITY_ILLUSION) {               // 131:0x9A628..0x9A62D
      return portValue('defense', 0, S + '0x9A62F');
    }
    if ((bu.Abilities & UA_LARGE_SHIELD) > 0                       // 131:0x9A634..0x9A647
        && attack_ranged_type !== RAT_MELEE_CHANNEL) {             // 131:0x9A649..0x9A64D
      defense = portValue('defense', defense + MOM_LARGE_SHIELD_DEFENSE, S + '0x9A64F');
    }
    if ((bu.Attribs_1 & attack_immunities) !== 0                   // 131:0x9A652..0x9A666
        && attack_ranged_type !== RAT_MELEE_CHANNEL) {             // 131:0x9A668..0x9A66C
      defense_special = DEF_SPECIAL_FULL;                          // 131:0x9A66E
    }
    if (attack_immunities & bu.Attribs_1 & USA_IMMUNITY_WEAPON) {  // 131:0x9A673..0x9A68A
      defense_special = DEF_SPECIAL_WEAPON_IMMUNITY;               // 131:0x9A68C
    }
    if ((bu.Attribs_1 & USA_IMMUNITY_MAGIC)                        // 131:0x9A691..0x9A6A4
        && attack_magic_realm > sbr_NONE                           // 131:0x9A6A6..0x9A6AA
        && attack_ranged_type !== RAT_MELEE_CHANNEL) {             // 131:0x9A6AC..0x9A6B0
      defense_special = DEF_SPECIAL_FULL;                          // 131:0x9A6B2
    }
    if (attack_magic_realm === sbr_Chaos || attack_magic_realm === sbr_Death) { // 131:0x9A6B7..0x9A6C1
      if (enchantments & UE_BLESS) {                               // 131:0x9A6C3..0x9A6D1
        defense = portValue('defense', defense + MOM_BLESS_DEFENSE, S + '0x9A6D3');
      }
      if ((g._UNITS[bu.unit_idx].enchantments & UE_RIGHTEOUSNESS)  // 131:0x9A6D6..0x9A701
          || (bu.enchantments & UE_RIGHTEOUSNESS)) {               // 131:0x9A703..0x9A720
        if (attack_ranged_type !== RAT_MELEE_CHANNEL) {            // 131:0x9A722..0x9A726
          defense_special = DEF_SPECIAL_FULL;                      // 131:0x9A728
        }
      }
    }
    if ((attack_magic_realm === sbr_Chaos || attack_magic_realm === sbr_Nature) // 131:0x9A72D..0x9A737
        && attack_ranged_type !== RAT_MELEE_CHANNEL) {             // 131:0x9A739..0x9A73D
      if (enchantments & UE_ELEMENTAL_ARMOR) {                     // 131:0x9A73F..0x9A74E
        defense = portValue('defense', defense + MOM_ELEMENTAL_ARMOR_DEFENSE, S + '0x9A750');
      } else if (enchantments & UE_RESIST_ELEMENTS) {              // 131:0x9A764
        defense = portValue('defense', defense + MOM_RESIST_ELEMENTS_DEFENSE, S + '0x9A766');
      }
    }
    if (attack_flags & ATT_ARMOR_PIERCING) {                       // 131:0x9A769..0x9A76E
      // Signed truncation toward zero (131:0x9A770..0x9A778).
      defense = portValue('defense', Math.trunc(defense / 2), S + '0x9A770');
    }
    if (defense_special === DEF_SPECIAL_WEAPON_IMMUNITY) {         // 131:0x9A779..0x9A77D
      if (defense < MOM_WEAPON_IMMUNITY_FLOOR) {                   // 131:0x9A77F..0x9A782
        defense = portValue('defense', MOM_WEAPON_IMMUNITY_FLOOR, S + '0x9A784');
      }
    }
    if (defense_special === DEF_SPECIAL_FULL) {                    // 131:0x9A787..0x9A78B
      return portValue('defense', MOM_DEFENSE_SPECIAL_VALUE, S + '0x9A78D');
    }
    return defense;                                                // 131:0x9A793..0x9A79D
  });

// --- Apply_Battle_Unit_Damage_From_Spell(spell_idx, battle_unit_idx, damage_types, strength_override) -- combat.c:3167 [R6.2f] ---
// Far `0388:0039` resolves to it (`R6.version-differences.md`). Ported up to its rolls, as
// `BU_ProcessAttack` is: the routine clears the caller's three damage kinds (131:0x870B9) and
// books the total its loop rolls as regular damage (131:0x8737B..0x87381), so it returns, in
// place of that total, what the rolls are made with. `exit` names an early return, after which
// the kinds stay 0; otherwise the strength, the flags the loop reads, and the defense and To
// Block of the target's defense rolls, and whether Invulnerability takes 2 off after each. How
// many times the loop runs, and the front figure's damage and the `hits` it caps each figure's
// damage at, are the target record's `Cur_Figures`, `front_figure_damage` and `hits` when the
// call is made (131:0x8711A..0x8712C, 0x871CB..0x871E2, 0x872B4); combat resolution reads them
// off the joint cell (`dosSpellDamageDist`, `combat_phases.js`).
const Apply_Battle_Unit_Damage_From_Spell = portRoutine('Apply_Battle_Unit_Damage_From_Spell',
  (g, spell_idx, battle_unit_idx, attack_strength_override) => {
    dosAssertBuild(g, 'Apply_Battle_Unit_Damage_From_Spell');
    const bu = g.BATTLE_UNIT[battle_unit_idx];
    const magic_realm = dosSpellField(g, spell_idx, 'magic_realm');
    const enchantments = dosMergedEnchantments(g, bu);             // 131:0x87048..0x870A0
    const call = { spell: dosSpellField(g, spell_idx, 'name'), target: battle_unit_idx,
      damage_kind: DMG_REGULAR, exit: null };
    if ((enchantments & UE_RIGHTEOUSNESS)                          // 131:0x870D4
        && (magic_realm === sbr_Chaos || magic_realm === sbr_Death)) { // 131:0x870E9, 0x870FE
      return { ...call, exit: 'Righteousness against a Chaos or Death spell (131:0x870FE)' };
    }
    if (bu.Attribs_1 & USA_IMMUNITY_MAGIC) {                       // 131:0x87113
      return { ...call, exit: 'Magic Immunity (131:0x87113)' };
    }
    let attack_flags = dosSpellField(g, spell_idx, 'attributes');  // 131:0x8712F..0x87141
    let to_block = bu.toblock;                                     // 131:0x87144..0x87156
    if (attack_flags & ATT_ELDRITCH_WEAPON) --to_block;            // 131:0x8715E
    const attack_immunities = dosSpellField(g, spell_idx, 'immunities'); // 131:0x87163..0x87177
    const attack_strength = attack_strength_override > 0           // 131:0x8717E
      ? attack_strength_override
      : dosSpellField(g, spell_idx, 'strength');                   // 131:0x87185..0x87199
    const defense = Battle_Unit_Defense_Special(g, battle_unit_idx,  // 131:0x871BB
      SPELL_DAMAGE_RANGED_TYPE_MOM, attack_immunities, attack_flags, magic_realm);
    // The Area arm counts the target's figures and caps each at its `hits` (131:0x871CB,
    // 0x871E2); Warp Lightning's counts the strength down, and any other spell makes one attack
    // that carries over figures (131:0x871F2).
    if (attack_flags & ATT_AREA) attack_flags |= ATT_DAMAGE_LIMIT; // 131:0x871E2
    if (bu.Combat_Effects & BUE_BLACK_SLEEP) {                     // 131:0x87214
      attack_flags |= ATT_AUTOMATIC_DAMAGE;                        // 131:0x87216
    }
    return {
      ...call,
      attack_strength,
      attack_flags,
      // The two flag tests the loop makes (131:0x871CB, 0x8722C, 0x8729E), for combat resolution,
      // which does not load this file's constants.
      area: !!(attack_flags & ATT_AREA),
      automatic: !!(attack_flags & ATT_AUTOMATIC_DAMAGE),
      defense,
      to_block,
      // The 2 after each defense roll (131:0x8725F, 0x872FA).
      invulnerability: !!(enchantments & UE_INVULNERABILITY),
    };
  });

// --- BU_ProcessAttack(attacker, Figs, defender, attack_mode, damage_types, counterattack, SpFx) -- combat.c:4637 [R6.2b, R6.2c] ---
// Ported up to its rolls (see the header). Returns the attack call: `exit` names the early
// return the routine takes, if it takes one, and the call deals nothing but what it made before
// returning; otherwise the frame's figures and, per rider block the per-figure loop reaches, the
// roll it makes. `immolation` is the Immolation spell call it makes on the defender ahead of the
// gaze kill loops (131:0x99D6B), or null.
const BU_PA_EXIT_FLYING_DEFENDER = 'a flying defender out of reach (131:0x99D2F)';
const BU_ProcessAttack = portRoutine('BU_ProcessAttack',
  (g, attacker_idx, Figs, defender_idx, attack_mode, counterattack_flag, SpFx) => {
    dosAssertBuild(g, 'BU_ProcessAttack');
    const S = 'BU_ProcessAttack@mom131:';
    const A = g.BATTLE_UNIT[attacker_idx];
    const D = g.BATTLE_UNIT[defender_idx];
    const call = { attack_mode, counterattack_flag, exit: null };
    const defender_all_enchantments = dosMergedEnchantments(g, D);
    let attack_strength = 0;                                       // 131:0x99A4C
    let to_hit = A.tohit;
    if (Figs <= 0) return { ...call, exit: 'Figs <= 0 (131:0x99A89)' };
    let attack_flags = A.attack_attributes;
    let defender_to_block = D.toblock;
    const attack_immunities = Battle_Unit_Attack_Immunities(g, attacker_idx, attack_mode);
    let channel_attack_flags;
    let attack_magic_realm;
    let attack_ranged_type;
    if (attack_mode > am_Melee) {                                  // 131:0x99ACA..0x99AD0
      attack_flags |= A.ranged_attack_attributes;
      channel_attack_flags = A.ranged_attack_attributes;
      attack_strength = A.ranged;
      attack_magic_realm = Battle_Unit_Attack_Magic_Realm(g, A.ranged_type, attacker_idx); // 131:0x99B29
      attack_ranged_type = A.ranged_type;
      if (attack_ranged_type === RAT_LIGHTNING_BREATH) attack_flags |= ATT_ARMOR_PIERCING;
      if (attack_ranged_type === RAT_MULTIPLE_GAZE) attack_flags |= ATT_DOOM_DAMAGE;
      if (attack_mode === am_Ranged) {
        if (Battle_Unit_Has_Ranged_Attack(g, attacker_idx) === 0) {
          attack_strength = 0;                                     // 131:0x99BE1
        } else {
          to_hit += A.ranged_tohit;
          if (RAT_CLASS(A.ranged_type) !== RAT_CLASS_MAGIC) {
            let distance_penalty = Math.trunc(Range_To_Battle_Unit(g, attacker_idx, defender_idx)
              / MOM_RANGED_DISTANCE_DIVISOR);
            if ((A.Abilities & UA_LONG_RANGE) && distance_penalty > 0) {
              distance_penalty = LONG_RANGE_DISTANCE_PENALTY;
            }
            to_hit -= distance_penalty;
          }
        }
      }
    } else {
      attack_flags |= A.melee_attack_attributes;
      channel_attack_flags = A.melee_attack_attributes;
      to_hit += A.melee_tohit - D.toblock;
      attack_strength = A.melee;
      attack_magic_realm = Battle_Unit_Attack_Magic_Realm(g, RAT_MELEE_CHANNEL, attacker_idx);
      attack_ranged_type = RAT_MELEE_CHANNEL;                      // 131:0x99C66
    }
    if (((defender_all_enchantments & UE_INVISIBILITY) || (D.Abilities & UA_INVISIBILITY))
        && !(A.Attribs_1 & USA_IMMUNITY_ILLUSION)) {
      --to_hit;                                                    // 131:0x99CC4
    }
    if (counterattack_flag === BU_PA_COUNTERATTACK) to_hit -= Math.trunc(A.Suppression / 2);
    if ((D.Move_Flags & MV_FLYING) && attack_mode === am_Melee     // 131:0x99CFB..0x99CFF
        && !(A.Move_Flags & MV_FLYING)
        && counterattack_flag !== BU_PA_COUNTERATTACK
        && A.ranged_type < RAT_THROWN) {                           // 131:0x99D28..0x99D2D
      return { ...call, exit: BU_PA_EXIT_FLYING_DEFENDER };
    }
    const gazeKills = [];
    let immolation = null;
    if (!(D.Attribs_1 & USA_IMMUNITY_MAGIC)) {                     // 131:0x99D3F..0x99D47
      if (A.Attribs_2 & USA2_IMMOLATION) {                         // 131:0x99D57..0x99D5C
        // `local_damage`, which the routine cleared at 131:0x99C7C, is the spell's kinds.
        immolation = Apply_Battle_Unit_Damage_From_Spell(g, SPELL_FIREBALL, defender_idx,
          MOM_IMMOLATION_STRENGTH);                                // 131:0x99D5E..0x99D70
      }
      const gazeModifier = -Math.abs(A.Spec_Att_Attrib);
      if (attack_ranged_type === RAT_STONING_GAZE || attack_ranged_type === RAT_MULTIPLE_GAZE) {
        if (!(D.Attribs_1 & USA_IMMUNITY_STONING)) {
          gazeKills.push({ key: 'stoningGaze', save_modifier: gazeModifier, magic_realm: sbr_Nature,
            resistance: Combat_Effective_Resistance(g, D, sbr_Nature), damage_kind: DMG_IRREVERSIBLE });
        }
      }
      if (attack_ranged_type === RAT_MULTIPLE_GAZE || attack_ranged_type === RAT_DEATH_GAZE) {
        if (!(D.Attribs_1 & USA_IMMUNITY_DEATH)) {
          gazeKills.push({ key: 'deathGaze', save_modifier: gazeModifier, magic_realm: sbr_Death,
            resistance: Combat_Effective_Resistance(g, D, sbr_Death), damage_kind: DMG_REGULAR });
        }
      }
    }
    if (D.Combat_Effects & BUE_BLACK_SLEEP) attack_flags |= ATT_DOOM_DAMAGE; // 131:0x99EBD..0x99ECB
    if (attack_strength <= 0) {                                    // 131:0x99ECE..0x99ED2
      // The gaze kill loops above have run; nothing after them does.
      return { ...call, attack_ranged_type, immolation, gazeKills,
        exit: 'attack strength 0 (131:0x99ED4)' };
    }
    let defense_special = portValue('defense', Battle_Unit_Defense_Special(g, defender_idx,
      attack_ranged_type, attack_immunities, attack_flags, attack_magic_realm), S + '0x99EEC');
    if (attack_flags & ATT_ELDRITCH_WEAPON) --defender_to_block;   // 131:0x99EEF, 0x99EF6
    // The city-wall bonus: each point is one more defence draw, added after the helper's floors
// (`Reference docs/DOS reconstructed/F413.city-wall-tests.evidence.md`,
// *The call site in `BU_ProcessAttack`*).
    if (Battle_Unit_In_City_Wall_Box(g, defender_idx) === 1        // 131:0x99EFA, 0x99F03
        && Battle_Unit_In_City_Wall_Box(g, attacker_idx) === 0     // 131:0x99F06, 0x99F0E
        && g.battlefield.walled !== 0) {                           // 131:0x99F14..0x99F1A
      if (Combat_Grid_Cell_Has_City_Wall(g, D.cgx, D.cgy) !== 0) { // 131:0x99F3E, 0x99F47
        defense_special = portValue('defense', defense_special + 3, S + '0x99F49');
      } else {
        defense_special = portValue('defense', defense_special + 1, S + '0x99F4F');
      }
    }
    // The per-figure loop (131:0x99F52..0x9A57E). Its deterministic content, figure by figure:
    // the rider blocks the defender's Magic Immunity gate admits, each with its roll; then either
    // the automatic damage or the attack and defense rolls; then Poison.
    const riders = [];
    if (!(D.Attribs_1 & USA_IMMUNITY_MAGIC)) {                     // 131:0x99F67..0x99F6D
      if (attack_flags & ATT_DISPEL_EVIL) {                        // 131:0x99F72
        if (D.race === rt_Chaos || D.race === rt_Death) {          // 131:0x99F7C..0x99FA2
          let save_modifier = -4;                                  // 131:0x99FA4
          if (g._UNITS[D.unit_idx].mutations & UM_UNDEAD) save_modifier -= 5; // 131:0x99FC9, 0x99FCB
          riders.push({ key: 'dispelEvil', save_modifier, magic_realm: sbr_Life,
            resistance: Combat_Effective_Resistance(g, D, sbr_Life), damage_kind: DMG_IRREVERSIBLE });
        }
      }
      if ((attack_flags & ATT_STONING_TOUCH)                       // 131:0x9A010..0x9A015
          && !(D.Attribs_1 & USA_IMMUNITY_STONING)) {              // 131:0x9A024..0x9A02A
        let save_modifier = -Math.abs(A.Spec_Att_Attrib);          // 131:0x9A03F..0x9A047
        if (channel_attack_flags & ATT_STONING_TOUCH) --save_modifier; // 131:0x9A04A..0x9A051
        riders.push({ key: 'stoningTouch', save_modifier, magic_realm: sbr_Nature,
          resistance: Combat_Effective_Resistance(g, D, sbr_Nature), damage_kind: DMG_IRREVERSIBLE });
      }
      if ((attack_flags & ATT_DEATH_TOUCH)                         // 131:0x9A094..0x9A09B
          && !(D.Attribs_1 & USA_IMMUNITY_DEATH)) {                // 131:0x9A0AB..0x9A0B1
        let save_modifier = -Math.abs(A.Spec_Att_Attrib);          // 131:0x9A0C6..0x9A0CE
        if (channel_attack_flags & ATT_DEATH_TOUCH) save_modifier -= 3; // 131:0x9A0D1..0x9A0D8
        riders.push({ key: 'deathTouch', save_modifier, magic_realm: sbr_Death,
          resistance: Combat_Effective_Resistance(g, D, sbr_Death), damage_kind: DMG_REGULAR });
      }
      if ((attack_flags & ATT_LIFE_STEAL)                          // 131:0x9A11D..0x9A122
          && !(D.Attribs_1 & USA_IMMUNITY_DEATH)) {                // 131:0x9A131..0x9A137
        // The margin `Combat_Resistance_Check` returns is the undeath damage, and the attacker
        // heals it when `SpFx` is set (131:0x9A188..0x9A196).
        riders.push({ key: 'lifeSteal', save_modifier: -Math.abs(A.Spec_Att_Attrib),
          magic_realm: sbr_Death, resistance: Combat_Effective_Resistance(g, D, sbr_Death),
          damage_kind: DMG_UNDEATH, heals: SpFx !== 0 });
      }
      if (attack_flags & ATT_DESTRUCTION) {                        // 131:0x9A19E..0x9A1A3
        riders.push({ key: 'destruction', save_modifier: 0, magic_realm: sbr_Chaos,
          resistance: Combat_Effective_Resistance(g, D, sbr_Chaos), damage_kind: DMG_IRREVERSIBLE });
      }
    }
    // Create Undead books the conventional and Poison damage as undeath unless 1.31's block bit
    // is set (131:0x9A348..0x9A363, 0x9A3DC..0x9A3F7, 0x9A44B..0x9A466, 0x9A4FA..0x9A515).
    const conventional_kind = ((A.Abilities & UA_CREATE_UNDEAD)
      && !(D.Attribs_1 & USA_CREATE_UNDEAD_BLOCK_131)) ? DMG_UNDEATH : DMG_REGULAR;
    let automatic_damage = null;
    if (attack_flags & ATT_AUTOMATIC_DAMAGE) {                     // 131:0x9A1E6..0x9A1EB
      automatic_damage = (channel_attack_flags & ATT_AUTOMATIC_DAMAGE) // 131:0x9A1ED..0x9A1F2
        ? Math.trunc(attack_strength / 2)                          // 131:0x9A1F4..0x9A1FA
        : attack_strength;                                         // 131:0x9A1FE
    }
    // Blur (131:0x9A223..0x9A284): the defender's side slot, and 1.31 tests the defender's
    // Illusion Immunity where the builds after it test the attacker's.
    const CE = g.combat_enchantments.CE;
    const blur = (D.controller_idx === g.DGROUP._combat_attacker_player && CE[0x1C] > 0
        && !(D.Attribs_1 & USA_IMMUNITY_ILLUSION))
      || (D.controller_idx === g.DGROUP._combat_defender_player && CE[0x1D] > 0
        && !(D.Attribs_1 & USA_IMMUNITY_ILLUSION));
    let poison = null;
    if ((A.attack_attributes & ATT_POISON)                         // 131:0x9A2D8..0x9A2EB
        && !(D.Attribs_1 & USA_IMMUNITY_POISON)) {                 // 131:0x9A2F0..0x9A303
      // Poison_Strength rolls with modifier 0 and no realm (131:0x9A30F..0x9A315, 0x9A385).
      poison = { rolls: A.Poison_Strength, save_modifier: 0, magic_realm: sbr_NONE,
        resistance: Combat_Effective_Resistance(g, D, sbr_NONE), damage_kind: conventional_kind };
    }
    return {
      ...call,
      to_hit,
      attack_strength,
      attack_flags,
      channel_attack_flags,
      attack_ranged_type,
      attack_magic_realm,
      attack_immunities,
      defender_to_block,
      defense_special,
      // The -2 after each defense roll (131:0x9A2B9..0x9A2C9, 0x9A4AF..0x9A4BF).
      invulnerability: !!(defender_all_enchantments & UE_INVULNERABILITY),
      immolation,
      gazeKills,
      riders,
      automatic_damage,
      conventional_kind,
      blur,
      poison,
    };
  });

// --- Battle_Unit_Heal(battle_unit_idx, healing, temp_hits) -- combat.c:3451 [R6.5b] ---
const Battle_Unit_Heal = portRoutine('Battle_Unit_Heal', (g, idx, healing, temp_hits) => {
  dosAssertBuild(g, 'Battle_Unit_Heal');
  const S = 'Battle_Unit_Heal@mom131:';
  const bu = g.BATTLE_UNIT[idx];                                   // 131:0x7FCC2
  const byte = value => value & 0xFF;
  const healable_damage = byte(bu.damage[DMG_UNDEATH]) + byte(bu.damage[DMG_REGULAR]); // 131:0x7FCC5..0x7FCF2
  let top_figure_damage = 0;                                       // 131:0x7FCF2
  if (temp_hits === TEMP_HITS_DISABLED) {                          // 131:0x7FCF7
    if (healing > healable_damage) healing = healable_damage;      // 131:0x7FCFD, 0x7FD05
  }
  const damages = [byte(bu.damage[DMG_REGULAR]), byte(bu.damage[DMG_UNDEATH]),
    byte(bu.damage[DMG_IRREVERSIBLE])];                            // 131:0x7FD0B..0x7FD4D
  damages[DMG_REGULAR] -= healing;                                 // 131:0x7FD4D
  if (damages[DMG_REGULAR] < 0) {                                  // 131:0x7FD53
    damages[DMG_UNDEATH] += damages[DMG_REGULAR];                  // 131:0x7FD59
    damages[DMG_REGULAR] = 0;                                      // 131:0x7FD5F
    if (damages[DMG_UNDEATH] < 0) damages[DMG_UNDEATH] = 0;        // 131:0x7FD64, 0x7FD6A
  }
  for (let i = 0; i < BATTLE_DAMAGE_KIND_COUNT; ++i) {             // 131:0x7FD6F, 0x7FD94
    put(bu, 'damage', byte(damages[i]), S + '0x7FD73', i);          // low byte, 0x7FD73..0x7FD93
  }
  // Deliberate HP deviation: retain the subtraction as an integer instead of the
  // native signed-byte wrap (131:0x7FD99..0x7FDC0). Negative values are surplus healing.
  put(bu, 'front_figure_damage', bu.front_figure_damage - healing, S + '0x7FD99');
  if (bu.front_figure_damage < 0) {                                // 131:0x7FDC0
    top_figure_damage = bu.front_figure_damage;                    // 131:0x7FDD7..0x7FDEC
    put(bu, 'front_figure_damage', 0, S + '0x7FDEC');
    for (;;) {                                                     // 131:0x7FDFE, 0x7FE50
      if (top_figure_damage >= 0) break;                           // 131:0x7FE26
      if (bu.Max_Figures <= bu.Cur_Figures) break;                 // 131:0x7FE2C..0x7FE52
      put(bu, 'Cur_Figures', bu.Cur_Figures + 1, S + '0x7FE00');
      top_figure_damage += bu.hits;                                // 131:0x7FE11..0x7FE26
    }
    if (top_figure_damage > 0) {                                   // 131:0x7FE52
      put(bu, 'front_figure_damage', top_figure_damage, S + '0x7FE58');
    }
  }
  if (temp_hits === TEMP_HITS_DISABLED) {                          // 131:0x7FE6C
    if (top_figure_damage < 0) top_figure_damage = 0;              // 131:0x7FE72, 0x7FE78
  }
  top_figure_damage = Math.abs(top_figure_damage);                 // 131:0x7FE7D..0x7FE89
  if (bu.Max_Figures <= top_figure_damage) {                       // 131:0x7FE89..0x7FEA0
    const extra_per_figure = Math.trunc(top_figure_damage / bu.Max_Figures); // 131:0x7FEA0..0x7FEC8
    // CLAUDE.md, Deliberate deviations: accumulated Extra_Hits retains its integer sum.
    put(bu, 'Extra_Hits', bu.Extra_Hits + extra_per_figure, S + '0x7FEC8');
  }
  // 131:0x7FEE2..0x7FEF7 and 0x7FF29..0x7FF3D save and restore `movement_points` around the
  // rebuild. Movement is out of scope and the ported rebuild does not store it.
  BU_Construct(g, bu);                                             // 131:0x7FEF7..0x7FF10
  BU_Apply_Battlefield_Effects(g, bu);                             // 131:0x7FF10..0x7FF29
});

// --- Check_Wall_Of_Fire_Attack(battle_unit_idx) -- combat.c:3083 [R6.2e] ---
// Returns null where the routine returns without burning the unit, and otherwise its Fireball
// call (131:0x9EE6C), ported up to its rolls. The routine then applies the call's damage to the
// unit's record at once, through `BU_ApplyDamage` (far `0388:003E`, 131:0x9EE79), where
// `BU_AttackTarget` collects the attack calls' damage and applies none of it; combat resolution
// makes that application on the joint cell's record (`buildWallOfFirePhase`, `combat_phases.js`).
const Check_Wall_Of_Fire_Attack = portRoutine('Check_Wall_Of_Fire_Attack', (g, idx) => {
  dosAssertBuild(g, 'Check_Wall_Of_Fire_Attack');
  if (g.battlefield.wall_of_fire <= 0) return null;                // 131:0x9EDB1..0x9EDC0
  const bu = g.BATTLE_UNIT[idx];
  if (bu.Move_Flags & MV_FLYING) return null;                      // 131:0x9EDD0..0x9EDD7
  if (bu.Move_Flags & MV_TELEPORT) return null;                    // 131:0x9EDDA..0x9EDEE
  if (bu.Move_Flags & MV_MERGING) return null;                     // 131:0x9EDF1..0x9EE03
  if (Battle_Unit_In_City_Wall_Box(g, idx) !== 0) return null;     // 131:0x9EE08..0x9EE0E
  if (bu.target_cgx < CITY_WALL_BOX_CGX_FIRST) return null;        // 131:0x9EE10..0x9EE22
  if (bu.target_cgx > CITY_WALL_BOX_CGX_LAST) return null;         // 131:0x9EE24..0x9EE36
  if (bu.target_cgy < CITY_WALL_BOX_CGY_FIRST) return null;        // 131:0x9EE38..0x9EE4A
  if (bu.target_cgy > CITY_WALL_BOX_CGY_LAST) return null;         // 131:0x9EE4C..0x9EE5E
  return Apply_Battle_Unit_Damage_From_Spell(g, SPELL_FIREBALL, idx,
    MOM_WALL_OF_FIRE_STRENGTH);                                    // 131:0x9EE60..0x9EE6C
});

// --- BU_ApplyDamage(battle_unit_idx, damage_types) -- combat.c:3296 [R6.2f] ---
// Up to the return of a unit left with a figure standing. The tail that eliminates a unit
// (131:0x8751B..0x876B5: `Eliminated_Opponent`, the summon test and the status by damage kind)
// is not ported.
const BU_ApplyDamage = portRoutine('BU_ApplyDamage', (g, idx, damage_types) => {
  dosAssertBuild(g, 'BU_ApplyDamage');
  const S = 'BU_ApplyDamage@mom131:';
  const bu = g.BATTLE_UNIT[idx];
  let total = 0;
  for (let i = 0; i < BATTLE_DAMAGE_KIND_COUNT; ++i) {
    total = mom131AttackWord(total + damage_types[i]);             // 131:0x873AF
  }
  if (total <= 0) return;                                          // 131:0x873B7
  if (bu.status !== bus_Active) return;                            // 131:0x873CE
  for (let i = 0; i < BATTLE_DAMAGE_KIND_COUNT; ++i) {             // 131:0x87447
    if (mom131AttackWord((bu.damage[i] & 0xFF) + damage_types[i]) > BU_DAMAGE_CEILING) { // 131:0x873F8
      put(bu, 'damage', BU_DAMAGE_CEILING, S + '0x87409', i);
    } else {
      put(bu, 'damage', ((bu.damage[i] & 0xFF) + (damage_types[i] & 0xFF)) & 0xFF, S + '0x8743F', i);
    }
  }
  total = mom131AttackWord(total + bu.front_figure_damage);
  if (total > 0) {                                                 // 131:0x87464
    if (bu.hits === 0) {
      combatSupportGap('BU_ApplyDamage (MoM 1.31 0x8747E) reaches a signed division by zero hits.');
    }
    // Two signed divide idioms, `cwd / idiv`: C's truncating `/` and `%`.
    let figures_lost = Math.trunc(total / bu.hits);                // 131:0x8747E
    if (bu.Cur_Figures < figures_lost) figures_lost = bu.Cur_Figures;
    put(bu, 'Cur_Figures', bu.Cur_Figures - figures_lost, S + '0x874D3');
    put(bu, 'front_figure_damage', total % bu.hits, S + '0x87500');
  }
  if (bu.Cur_Figures > 0) return;                                  // 131:0x87518
  portNotPorted('BU_ApplyDamage\'s elimination tail (131:0x8751B..0x876B5)');
});

// --- The click on a combat square: combat.c, section F442 ---
//
// The click handler, the tests it asks whether an attack can be made, and `Battle_Unit_Attack`
// up to its `BU_AttackTarget` call. The handler returns nothing and ignores what
// `Battle_Unit_Attack` returns, so each port returns the path it took instead:
// `Combat_Click_Grid_Square` the `Battle_Unit_Attack` call it made, or the test after which it
// made none; `Battle_Unit_Attack` the ranged flag it passes `BU_AttackTarget` with the statement
// that set it, or its refusal. `BU_AttackTarget` is combat resolution's (`dosCombatUnitViews`,
// `dos_run.js`).

// --- Battle_Unit_Is_Flying(battle_unit_idx, unused_arg) -- combat.c, section F442 ---
// The second argument is never read; both callers push 1.
const Battle_Unit_Is_Flying = portRoutine('Battle_Unit_Is_Flying', (g, idx, unused_arg) => {
  dosAssertBuild(g, 'Battle_Unit_Is_Flying');
  const bu = g.BATTLE_UNIT[idx];
  let flying = ST_FALSE;                                             // 131:0x7635B
  const enchantments = dosMergedEnchantments(g, bu);                 // 131:0x7636A..0x763B5
  if (enchantments & UE_WIND_WALKING) flying = ST_TRUE;              // 131:0x763BE, 0x763C8
  if (enchantments & UE_FLIGHT) flying = ST_TRUE;                    // 131:0x763D1, 0x763DB
  if (g.unit_types[g._UNITS[bu.unit_idx].type].Move_Flags & MV_FLYING) { // 131:0x76406
    flying = ST_TRUE;                                                // 131:0x7640D
  }
  if (bu.Move_Flags & MV_FLYING) flying = ST_TRUE;                   // 131:0x7641D, 0x76424
  if (bu.Combat_Effects & BUE_WEB) flying = ST_FALSE;                // 131:0x76434, 0x7643C
  if (bu.Combat_Effects & BUE_BLACK_SLEEP) flying = ST_FALSE;        // 131:0x7644B, 0x76453
  return flying;                                                     // 131:0x76455
});

// --- BU_Can_Reach_Target(attacker_idx, defender_idx) -- combat.c, section F442 ---
const BU_Can_Reach_Target = portRoutine('BU_Can_Reach_Target', (g, attacker_idx, defender_idx) => {
  dosAssertBuild(g, 'BU_Can_Reach_Target');
  const unused_arg = 1;
  const attacker_flying = Battle_Unit_Is_Flying(g, attacker_idx, unused_arg); // 131:0x76472
  const defender_flying = Battle_Unit_Is_Flying(g, defender_idx, unused_arg); // 131:0x76482
  if (attacker_flying === ST_TRUE) return ST_TRUE;                   // 131:0x7648A, 0x76490
  if (defender_flying === ST_TRUE) {                                 // 131:0x76495
    if (g.BATTLE_UNIT[attacker_idx].ranged_type > 0) return ST_TRUE; // 131:0x764A8, 0x764AF
    return ST_FALSE;                                                 // 131:0x764B4
  }
  return ST_TRUE;                                                    // 131:0x764B8
});

// --- BU_Can_Melee_Across_City_Wall(attacker_idx, defender_idx) -- combat.c, section F442 ---
// ST_FALSE for one conjunction alone: a walled city; an attacker whose own `Move_Flags` (not
// `Battle_Unit_Is_Flying`) neither fly, teleport nor merge, and which is not Non Corporeal, outside
// the city's 4x4; and a defender inside it, other than on the gate (8,12), on a square with an
// intact wall.
const BU_Can_Melee_Across_City_Wall = portRoutine('BU_Can_Melee_Across_City_Wall',
  (g, attacker_idx, defender_idx) => {
    dosAssertBuild(g, 'BU_Can_Melee_Across_City_Wall');
    const A = g.BATTLE_UNIT[attacker_idx];
    const D = g.BATTLE_UNIT[defender_idx];
    if (g.battlefield.walled !== ST_TRUE) return ST_TRUE;            // 131:0x87D3C, 0x87D44
    if (A.Move_Flags & MV_FLYING) return ST_TRUE;                    // 131:0x87D54, 0x87D5B
    if (A.Move_Flags & MV_TELEPORT) return ST_TRUE;                  // 131:0x87D6B, 0x87D72
    if (A.Move_Flags & MV_MERGING) return ST_TRUE;                   // 131:0x87D82, 0x87D89
    if (A.Abilities & UA_NONCORPOREAL) return ST_TRUE;               // 131:0x87D99, 0x87D9F
    if (Battle_Unit_In_City_Wall_Box(g, defender_idx) !== ST_TRUE) return ST_TRUE; // 131:0x87DA2
    if (Battle_Unit_In_City_Wall_Box(g, attacker_idx) !== ST_FALSE) return ST_TRUE; // 131:0x87DAE
    if (D.cgx === CITY_GATE_CGX && D.cgy === CITY_GATE_CGY) {       // 131:0x87DC5, 0x87DD9
      return ST_TRUE;                                                // 131:0x87DDE
    }
    if (Combat_Grid_Cell_Has_City_Wall(g, D.cgx, D.cgy) !== ST_TRUE) return ST_TRUE; // 131:0x87E02
    return ST_FALSE;                                                 // 131:0x87E0E
  });

// --- Battle_Unit_Attack(attacker_idx, defender_idx, cgx, cgy) -- combat.c, section F442 ---
// To its `BU_AttackTarget` call (131:0x9AF40). Returns `{ refused, ranged_block }`, the return
// that makes no call, or `{ ranged_attack, decided }`: the call's ranged flag (its argument 5)
// and the statement that decided it. A distant wall target returns `{ wall, admitted, decided }`
// without a unit attack call. The call's SpFx is 1 (`DOS_CLICK_SPFX`, `dos_run.js`).
const Battle_Unit_Attack = portRoutine('Battle_Unit_Attack', (g, attacker_idx, defender_idx,
  cgx, cgy) => {
  dosAssertBuild(g, 'Battle_Unit_Attack');
  const S = 'Battle_Unit_Attack@mom131:';
  const A = g.BATTLE_UNIT[attacker_idx];
  if (A.controller_idx !== HUMAN_PLAYER_IDX) {                       // 131:0x9AD1F
    put(g.DGROUP, 'g_C8B0', -1, S + '0x9AD26');
  }
  if (defender_idx === CMB_GRID_WALL_CELL) {                         // 131:0x9AD2C
    // F549/F572/F579: this arm never calls BU_AttackTarget. The returned wall
    // descriptor projects that control flow; its wall roll changes only walls[],
    // and its resource/animation continuation has no later unit attack admission.
    // Views remain records at the click, as on the ordinary-target path below.
    if (!(A.Abilities & UA_WALL_CRUSHER)) {                         // 131:0x9B20E
      return { wall: true, admitted: false, decided: S + '0x9B20E' };
    }
    if (A.controller_idx === g.DGROUP._combat_defender_player) {    // 131:0x9B229
      return { wall: true, admitted: false, decided: S + '0x9B229' };
    }
    if (Combat_Grid_Cell_Has_City_Wall(g, cgx, cgy) === ST_FALSE) { // 131:0x9B23B
      return { wall: true, admitted: false, decided: S + '0x9B23B' };
    }
    const distant = Math.abs(A.cgx - cgx) > 1 || Math.abs(A.cgy - cgy) > 1;
                                                                    // 131:0x9B266, 0x9B286
    if (!distant) {
      // The two-card redraw reveals an adjacent active opposing unit (F509),
      // so a click on that unit cannot reach this animation's stale payload.
      portNotPorted('the adjacent wall animation (131:0x9B427)');
    }
    return { wall: true, admitted: true, decided: S + '0x9B28F' }; // wall roll, no unit attack
  }
  const D = g.BATTLE_UNIT[defender_idx];
  cgx = D.cgx;                                                       // 131:0x9AD41
  cgy = D.cgy;                                                       // 131:0x9AD55
  const ranged_block = Check_Attack_Ranged(g, attacker_idx, defender_idx); // 131:0x9AD5E
  let ranged_attack = Range_To_Battle_Unit(g, attacker_idx, defender_idx); // 131:0x9AD6C
  let decided;
  if (ranged_attack > 1) {                                           // 131:0x9AD74
    if (ranged_block === CHECK_RANGED_VISIBLE) {                     // 131:0x9AD7D
      ranged_attack = ST_TRUE;
      decided = S + '0x9AE23';
    } else if (ranged_block === CHECK_RANGED_INVISIBLE               // 131:0x9AD86
               || ranged_block === CHECK_RANGED_DARKNESS) {          // 131:0x9ADD5
      // Player 0's message while g_C432 is 0 (MESSAGE.LBX record 3 or 4, 131:0x9ADBE..0x9ADCA,
      // 0x9AE0D..0x9AE19) writes nothing the click reads.
      if (A.controller_idx === HUMAN_PLAYER_IDX && g.DGROUP.g_C432 === 0) { // 131:0x9AD99, 0x9ADE8
        dosOpaqueCall('LBX_Load_Data_Static and Message_Box_CF622');
      }
      return { refused: S + '0x9ADD0', ranged_block };
    } else {
      throw new Error(`Battle_Unit_Attack: Check_Attack_Ranged returned ${ranged_block}, which `
        + 'none of its returns can (131:0x9AE21 is unreachable).');
    }
  } else if (A.ranged > Math.trunc(A.melee / 2)                      // 131:0x9AE55
             && Battle_Unit_Has_Ranged_Attack(g, attacker_idx) !== ST_FALSE) { // 131:0x9AE5C
    if (RAT_CLASS(A.ranged_type) === RAT_CLASS_MISSILE               // 131:0x9AE7C
        && (D.Attribs_1 & USA_IMMUNITY_MISSILES)) {                  // 131:0x9AE8E
      ranged_attack = ST_FALSE;
      decided = S + '0x9AE8E';
    } else if (RAT_CLASS(A.ranged_type) === RAT_CLASS_MAGIC          // 131:0x9AEAE
               && (D.Attribs_1 & USA_IMMUNITY_MAGIC)) {              // 131:0x9AEC0
      ranged_attack = ST_FALSE;
      decided = S + '0x9AEC0';
    } else {
      ranged_attack = ST_TRUE;
      decided = S + '0x9AECF';
    }
  } else {
    ranged_attack = ST_FALSE;                                        // 131:0x9AED6
    decided = A.ranged > Math.trunc(A.melee / 2) ? S + '0x9AE5C' : S + '0x9AE55';
  }
  if (ranged_block > CHECK_RANGED_VISIBLE) {                         // 131:0x9AEDB
    if (ranged_attack !== ST_FALSE) decided = S + '0x9AEE1';
    ranged_attack = ST_FALSE;                                        // 131:0x9AEE1
  }
  put(A, 'target_cgx', D.cgx, S + '0x9AF06');
  put(A, 'target_cgy', D.cgy, S + '0x9AF2A');
  return { ranged_attack, decided };                                 // 131:0x9AF40
});

// --- Combat_Click_Grid_Square(battle_unit_idx, cgx, cgy) -- combat.c, section F442 ---
// Returns `{ attack }`, what its `Battle_Unit_Attack` call returned, or `{ attack: null, stopped }`,
// the test after which it made no call.
const Combat_Click_Grid_Square = portRoutine('Combat_Click_Grid_Square',
  (g, battle_unit_idx, cgx, cgy) => {
    dosAssertBuild(g, 'Combat_Click_Grid_Square');
    const S = 'Combat_Click_Grid_Square@mom131:';
    const A = g.BATTLE_UNIT[battle_unit_idx];
    const target_idx = g.combat_grid[cgy].cell[cgx];                // 131:0x6D1B6
    if (!Number.isInteger(target_idx)) {
      throw new Error(`Combat_Click_Grid_Square: the grid cell (${cgx},${cgy}) is not stated: `
        + 'the port states only the clicked cell, and does not run the fill FUN_6D3EE.');
    }
    const rangedClassFires = () => {
      const ranged_class = RAT_CLASS(A.ranged_type);
      return ranged_class === RAT_CLASS_BOULDER || ranged_class === RAT_CLASS_MISSILE
        || ranged_class === RAT_CLASS_MAGIC;
    };
    if (target_idx !== CMB_GRID_WALL_CELL) {                         // 131:0x6D1C7
      if (target_idx < 0) {                                          // 131:0x6D1CC
        if (target_idx === CMB_GRID_MOVE_TARGET && A.movement_points > 0) { // 131:0x6D3C1, 0x6D3D3
          portNotPorted('the move routine 0x6CC78 (131:0x6D3E2)');
        }
        return { attack: null, stopped: S + '0x6D3C1' };
      }
      const T = g.BATTLE_UNIT[target_idx];
      if (T.controller_idx === A.controller_idx) return { attack: null, stopped: S + '0x6D1F3' };
      if (T.status !== bus_Active) return { attack: null, stopped: S + '0x6D209' };
    }
    const wall_cell = target_idx === CMB_GRID_WALL_CELL;
    const target_cgx = wall_cell ? cgx : g.BATTLE_UNIT[target_idx].cgx; // 131:0x6D218, 0x6D230
    const target_cgy = wall_cell ? cgy : g.BATTLE_UNIT[target_idx].cgy; // 131:0x6D21E, 0x6D244
    const dist_x = Math.abs(target_cgx - A.cgx);                     // 131:0x6D260
    const dist_y = Math.abs(target_cgy - A.cgy);                     // 131:0x6D27E
    const adjacent = dist_x <= 1 && dist_y <= 1;
    if (!(A.movement_points > 0)) return { attack: null, stopped: S + '0x6D299' };
    const attack = () => ({ attack: Battle_Unit_Attack(g, battle_unit_idx, target_idx,
      target_cgx, target_cgy) });
    if (wall_cell) {                                                 // 131:0x6D2A3
      if (adjacent) return attack();                                 // 131:0x6D2A8, 0x6D2BC
      if (rangedClassFires()) return attack();                       // 131:0x6D2E1..0x6D2ED, 0x6D2FB
      return { attack: null, stopped: S + '0x6D2ED' };
    }
    if (BU_Can_Reach_Target(g, battle_unit_idx, target_idx) !== ST_TRUE) { // 131:0x6D308
      return { attack: null, stopped: S + '0x6D30F' };
    }
    if (adjacent) {                                                  // 131:0x6D317
      if (BU_Can_Melee_Across_City_Wall(g, battle_unit_idx, target_idx) === ST_TRUE) { // 131:0x6D325
        return attack();                                             // 131:0x6D339
      }
      if (rangedClassFires()) return attack();                       // 131:0x6D35E..0x6D36A, 0x6D378
      return { attack: null, stopped: S + '0x6D36A' };
    }
    if (rangedClassFires()) return attack();                         // 131:0x6D39D..0x6D3A9, 0x6D3B7
    return { attack: null, stopped: S + '0x6D3A9' };
  });
