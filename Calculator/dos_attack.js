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
// Whether the unit's current square is in the city's 4x4. `overlay_03E0_0052` resolves to it.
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
// `overlay_03E0_0057` resolves to it.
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
// the battle unit's own and its item enchantments.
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
    if (unit.Hero_Slot > HERO_SLOT_NONE) {                         // 131:0x9905A
      portNotPorted('Combat_Effective_Resistance\'s hero Charmed test (131:0x9905A..0x990A6)');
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

// --- BU_ProcessAttack(attacker, Figs, defender, attack_mode, damage_types, counterattack, SpFx) -- combat.c:4637 [R6.2b, R6.2c] ---
// Ported up to its rolls (see the header). Returns the attack call: `exit` names the early
// return the routine takes, if it takes one, and the call deals nothing; otherwise the frame's
// figures and, per rider block the per-figure loop reaches, the roll it makes. The Immolation
// spell call it makes first (131:0x99D5F) is not ported; the translation's support table
// refuses the Immolation ability, and reaching it halts.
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
    if (!(D.Attribs_1 & USA_IMMUNITY_MAGIC)) {                     // 131:0x99D3F..0x99D47
      if (A.Attribs_2 & USA2_IMMOLATION) {
        portNotPorted('BU_ProcessAttack\'s Immolation spell call (131:0x99D5F)');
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
      return { ...call, attack_ranged_type, gazeKills, exit: 'attack strength 0 (131:0x99ED4)' };
    }
    let defense_special = portValue('defense', Battle_Unit_Defense_Special(g, defender_idx,
      attack_ranged_type, attack_immunities, attack_flags, attack_magic_realm), S + '0x99EEC');
    if (attack_flags & ATT_ELDRITCH_WEAPON) --defender_to_block;   // 131:0x99EEF, 0x99EF6
    // The city-wall bonus: each point is one more defence draw, added after the helper's floors
    // (F413, *The call site in `BU_ProcessAttack`*).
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
  // Byte subtraction and byte store, then a signed test (131:0x7FD99..0x7FDC0). The field is
  // signed, so `put` wraps the byte into it.
  put(bu, 'front_figure_damage', byte(byte(bu.front_figure_damage) - byte(healing)), S + '0x7FD99');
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
      put(bu, 'front_figure_damage', byte(top_figure_damage), S + '0x7FE58');
    }
  }
  if (temp_hits === TEMP_HITS_DISABLED) {                          // 131:0x7FE6C
    if (top_figure_damage < 0) top_figure_damage = 0;              // 131:0x7FE72, 0x7FE78
  }
  top_figure_damage = Math.abs(top_figure_damage);                 // 131:0x7FE7D..0x7FE89
  if (bu.Max_Figures <= top_figure_damage) {                       // 131:0x7FE89..0x7FEA0
    const extra_per_figure = Math.trunc(top_figure_damage / bu.Max_Figures); // 131:0x7FEA0..0x7FEC8
    put(bu, 'Extra_Hits', byte(bu.Extra_Hits + extra_per_figure), S + '0x7FEC8');
  }
  // 131:0x7FEE2..0x7FEF7 and 0x7FF29..0x7FF3D save and restore `movement_points` around the
  // rebuild. Movement is out of scope and the ported rebuild does not store it.
  BU_Construct(g, bu);                                             // 131:0x7FEF7..0x7FF10
  BU_Apply_Battlefield_Effects(g, bu);                             // 131:0x7FF10..0x7FF29
});

// --- Check_Wall_Of_Fire_Attack(battle_unit_idx) -- combat.c:3083 [R6.2e] ---
// Ported up to its Fireball call: it returns null where the routine returns without burning the
// unit, and the call it would make otherwise (131:0x9EE6C), which is not ported
// (`Apply_Battle_Unit_Damage_From_Spell` and SPELLDAT's Fireball record, as for Immolation).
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
  return { spell: 'Fireball', site: 'Check_Wall_Of_Fire_Attack@mom131:0x9EE6C' };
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
  for (let i = 0; i < BATTLE_DAMAGE_KIND_COUNT; ++i) total += damage_types[i]; // 131:0x873AF
  if (total <= 0) return;                                          // 131:0x873B7
  if (bu.status !== bus_Active) return;                            // 131:0x873CE
  for (let i = 0; i < BATTLE_DAMAGE_KIND_COUNT; ++i) {             // 131:0x87447
    if ((bu.damage[i] & 0xFF) + damage_types[i] > BU_DAMAGE_CEILING) { // 131:0x873F8
      put(bu, 'damage', BU_DAMAGE_CEILING, S + '0x87409', i);
    } else {
      put(bu, 'damage', ((bu.damage[i] & 0xFF) + (damage_types[i] & 0xFF)) & 0xFF, S + '0x8743F', i);
    }
  }
  total += bu.front_figure_damage;
  if (total > 0) {                                                 // 131:0x87464
    if (bu.hits <= 0) {
      throw new Error(`BU_ApplyDamage: the record's hits is ${bu.hits}, and the engine divides by `
        + 'it (131:0x8747E).');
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
