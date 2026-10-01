// --- Combat Resolution: phase builders and their contexts ---
// The rolls of the attack calls the engine port publishes, the context `resolveCombat` reads
// from them, and the builders for each combat phase it runs.

// --- The DOS attack calls ---
//
// A DOS click publishes, for each side, the attack calls it makes, each ported up to its rolls
// (`BU_ProcessAttack`, `Calculator/dos_attack.js`; the calls are listed at `dosCombatUnitViews`,
// `Calculator/dos_run.js`). Everything combat resolution needs of a call is in it: the attack
// strength and To Hit, the defense and To Block, whether the damage is automatic, and each
// resistance roll with its rider, save modifier, realm and the target's effective resistance.
// What the helpers below add is only the distribution of each roll.

// The helpers sum the faces accepted by each roll using `mom131RandomChance` (engine.js).
// MoM 1.31 CMB_AttackRoll counts a d10 at least 8 - to_hit, and always counts 10.
// PROVENANCE[phaseHitRoll]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:881150149b6fcaddd2698f7b
// ENGINE-CLAIM[phaseHitRoll]
function dosHitChance(to_hit) {
  return mom131RandomChance(10, die => die >= 8 - to_hit || die === 10);
}

// MoM 1.31 CMB_DefenseRoll rolls defense dice and counts each d10 at least 8 - to_block;
// defense below 1 rolls no dice (131:0x98FA6..0x98FC1).
// PROVENANCE[phaseBlockRoll]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:23:7cfe6bf43ec5e2a8156d7fa8
// ENGINE-CLAIM[phaseBlockRoll]
function dosBlockChance(to_block) {
  return mom131RandomChance(10, die => die >= 8 - to_block);
}

// MoM 1.31 Combat_Resistance_Check fails when the d10 exceeds effective resistance
// plus the save modifier (131:0x98FE8..0x98FFB). This helper returns that chance.
// PROVENANCE[phaseResistanceRoll]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:15:0156ae3b61d6f7c5b6a5f25f
// ENGINE-CLAIM[phaseResistanceRoll]
function dosResistanceFailChance(roll) {
  const threshold = roll.resistance + roll.save_modifier;
  return mom131RandomChance(10, die => die > threshold);
}

// MoM 1.31 Apply_Battle_Unit_Damage_From_Spell makes one Area iteration per Cur_Figures.
// Automatic damage uses strength; otherwise it rolls CMB_AttackRoll(strength, 0),
// subtracts defense and Invulnerability's 2, and floors at 0. The first iteration adds
// nonnegative front_figure_damage; the Area limit caps each iteration at hits, and the
// final total subtracts the record's front_figure_damage (131:0x871C6..0x87381).
// PROVENANCE[phaseAreaSpell]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:8:c7eba2818c8a1ec2a8b280d8 | Reference docs/DOS reconstructed/combat.c@span:24:8fec43b9d83cadd1f8a05340 | Reference docs/DOS reconstructed/combat.c@span:31:b8b4d3ab896a5f0cf6cfa31d | Reference docs/DOS reconstructed/combat.c@span:7:a37415c9bc80b9f2af4a709d
// ENGINE-CLAIM[phaseAreaSpell]
// The port's spell calls expose this Area arm. targetState supplies the joint cell's
// record; its separately pending click damage is not applied to that record here.
function dosSpellDamageDist(spell, targetState) {
  if (spell.exit) return [1];
  if (!isMoM131CellState(targetState)) {
    throw new Error('dosSpellDamageDist: the joint cell carries no MoM 1.31 record for the '
      + `${spell.spell} call to read.`);
  }
  if (!spell.area) {
    throw new Error(`dosSpellDamageDist: the ${spell.spell} call takes a non-Area arm, which `
      + 'combat resolution does not model.');
  }
  const { Cur_Figures: figures, front_figure_damage: front, hits } = targetState.record;
  if (figures <= 0) return [1];
  const strength = spell.attack_strength;
  if (front < 0 || hits <= 0) {
    // The Area arm's signed limit and final floor, 131:0x8726A..0x872B9,
    // 0x8731B..0x87381. Carry a negative front figure's debt between iterations.
    const rolled = spell.automatic ? calcDoomDist(1, strength) : (() => {
      const result = [0];
      const attacks = binomialPMF(strength, dosHitChance(0));
      const blocks = defenseBlockPMF(Math.max(0, spell.defense), dosBlockChance(spell.to_block));
      for (let attack = 0; attack < attacks.length; attack++) {
        for (let block = 0; block < blocks.length; block++) {
          const probability = attacks[attack] * blocks[block];
          if (!(probability > 0)) continue;
          addDistProbability(result, Math.max(0, attack - block - (spell.invulnerability ? 2 : 0)),
            probability);
        }
      }
      return result;
    })();
    let paths = [{ figureDamage: front, total: 0, probability: 1 }];
    for (let figure = 0; figure < figures; figure++) {
      const next = new Map();
      for (const path of paths) {
        for (let roll = 0; roll < rolled.length; roll++) {
          if (!(rolled[roll] > 0)) continue;
          let carry = roll;
          let figureDamage = path.figureDamage;
          if (figure === 0 && figureDamage >= 0) {
            carry = mom131AttackWord(carry + figureDamage);
            figureDamage = 0;
          }
          if (figureDamage < 0) {
            figureDamage = mom131AttackWord(figureDamage + carry);
            carry = figureDamage > 0 ? figureDamage : 0;
            if (figureDamage > 0) figureDamage = 0;
          }
          const total = mom131AttackWord(path.total + (hits < carry ? hits : carry));
          const probability = path.probability * rolled[roll];
          const key = `${figureDamage}|${total}`;
          const prior = next.get(key);
          if (prior) prior.probability += probability;
          else next.set(key, { figureDamage, total, probability });
        }
      }
      paths = Array.from(next.values());
    }
    const dist = [0];
    for (const path of paths) {
      addDistProbability(dist, Math.max(0, mom131AttackWord(path.total - front)), path.probability);
    }
    return dist;
  }
  if (spell.automatic) {
    const total = Math.min(strength, hits - front) + (figures - 1) * Math.min(strength, hits);
    const dist = new Array(total + 1).fill(0);
    dist[total] = 1;
    return dist;
  }
  return calcAreaDamageDist(figures, strength, dosHitChance(0), Math.max(0, spell.defense),
    dosBlockChance(spell.to_block), hits, spell.invulnerability ? 2 : 0, hits - front);
}

// A published call delivers when it has no exit. Its non-null automatic_damage overrides
// attack_strength when projecting the per-figure damage.
function dosCallDelivers(call) {
  return !!call && !call.exit;
}
function dosCallStrength(call) {
  if (!dosCallDelivers(call)) return 0;
  return call.automatic_damage !== null ? call.automatic_damage : call.attack_strength;
}
function dosCallAutomatic(call) {
  return dosCallDelivers(call) && call.automatic_damage !== null;
}

// Use the target cell's current record hits as the PMF's per-figure HP. Life Steal's
// published heal table can rebuild that field (`dosRunLifeStealHeal`, dos_run.js).
function cellTarget(unit, context) {
  const hits = context.targetState.record.hits;
  return hits === unit.hp ? unit : { ...unit, hp: hits };
}

// Project the published call's rider list, poison rolls and chains into the touch helpers'
// input shape. A listed rider is placed even when its failure chance is zero.
function dosTouchParams(call, wantChains) {
  const delivers = dosCallDelivers(call);
  const riders = delivers ? call.riders : [];
  const rider = key => riders.find(entry => entry.key === key) || null;
  const failOf = entry => (entry ? dosResistanceFailChance(entry) : 0);
  const lifeSteal = rider('lifeSteal');
  const poison = delivers ? call.poison : null;
  const chains = {};
  if (wantChains) {
    const hang = (key, entry) => {
      if (!entry) return;
      if (!entry.chain) {
        throw new Error('dosTouchParams: rider chains were asked of a click the port ran '
          + 'untraced.');
      }
      (chains[key] = chains[key] || []).push(entry.chain);
    };
    hang('dispelEvil', rider('dispelEvil'));
    hang('stoningTouch', rider('stoningTouch'));
    hang('deathTouch', rider('deathTouch'));
    hang('lifeSteal', lifeSteal);
    hang('lifeStealHeal', lifeSteal);
    hang('destruction', rider('destruction'));
    hang('poison', poison);
  }
  const poisonStr = poison ? poison.rolls : 0;
  return {
    iterates: delivers,
    automatic: delivers && call.automatic_damage !== null,
    conventionalKind: delivers ? call.conventional_kind : DMG_REGULAR,
    poisonKind: poison ? poison.damage_kind : DMG_REGULAR,
    poisonStr,
    poisonFail: poison ? dosResistanceFailChance(poison) : 0,
    stoningFail: failOf(rider('stoningTouch')),
    deathTouchFail: failOf(rider('deathTouch')),
    dispelEvilFail: failOf(rider('dispelEvil')),
    destructionFail: failOf(rider('destruction')),
    // Null selects no drain distribution when failure chance is zero; placement still
    // records the rider for its histogram.
    lifeStealMod: lifeSteal && lifeSteal.resistance + lifeSteal.save_modifier < 10
      ? lifeSteal.save_modifier : null,
    lifeStealRes: lifeSteal ? lifeSteal.resistance : null,
    chains,
    placed: {
      poison: poisonStr > 0,
      stoningTouch: !!rider('stoningTouch'),
      deathTouch: !!rider('deathTouch'),
      dispelEvil: !!rider('dispelEvil'),
      lifeSteal: !!lifeSteal,
      destruction: !!rider('destruction'),
    },
  };
}

// MoM 1.31 BU_ProcessAttack runs Stoning/Death Gaze loops over the target's unchanged
// Cur_Figures; failed saves add hits to local_damage[2]/[0]. Magic Immunity skips both
// loops; each loop also tests its own immunity. The strength <= 0 exit follows them,
// before the per-Figs loop can flush local_damage (131:0x99D3F..0x99ED4, 0x9A544).
// PROVENANCE[phaseGazeBooking]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:11:22a5ea1bca15238894533419 | Reference docs/DOS reconstructed/combat.c@span:23:2b170fa08a32c36d1dd53439 | Reference docs/DOS reconstructed/combat.c@span:24:54c7896836675be6b5a5f1cc | Reference docs/DOS reconstructed/combat.c@span:12:765c61dc39c98e7efba714b8 | Reference docs/DOS reconstructed/combat.c@span:18:ccbd40be96f75abedba14a9a
// ENGINE-CLAIM[phaseGazeBooking]
// Keep placement separate from booked failure chance: a reached roll draws at zero
// when its call exits without booking damage. The stoning chain names its own rider.
function dosGazeKillParams(call, wantChains) {
  const type = call ? call.attack_ranged_type : null;
  const kill = key => (call && call.gazeKills.find(entry => entry.key === key)) || null;
  const stoning = kill('stoningGaze');
  const death = kill('deathGaze');
  const booked = entry => (entry && dosCallDelivers(call) ? dosResistanceFailChance(entry) : 0);
  const chainOf = entry => {
    if (!wantChains || !entry) return null;
    if (!entry.chain) {
      throw new Error('dosGazeKillParams: rider chains were asked of a click the port ran '
        + 'untraced.');
    }
    return entry.chain;
  };
  return {
    stoningActive: type === 103 || type === 104,
    deathActive: type === 104 || type === 105,
    stoningReaches: !!stoning,
    stoningFail: booked(stoning),
    deathFail: booked(death),
    // Stoning has its own histogram; Death stays in the base-roll slot.
    chains: {
      stoningGaze: stoning && chainOf(stoning) ? { ...chainOf(stoning), riderKey: 'stoningGaze' }
        : null,
      deathGaze: chainOf(death),
    },
  };
}

// The touch spec `convolveTouchAttacks` reads, from one call's rider group (`dosTouchParams`).
function dosTouchSpec(touch) {
  return {
    iterates: touch.iterates,
    conventionalKind: touch.conventionalKind,
    poisonKind: touch.poisonKind,
    poisonStr: touch.poisonStr,
    poisonFail: touch.poisonFail,
    stoningFail: touch.stoningFail,
    deathTouchFail: touch.deathTouchFail,
    dispelEvilFail: touch.dispelEvilFail,
    destructionFail: touch.destructionFail,
    lifeStealMod: touch.lifeStealMod,
    lifeStealRes: touch.lifeStealRes,
    placed: touch.placed,
  };
}

// Assign the chains collected by the attack queries to this row's rider histograms.
// `melee` is the base-roll slot in every phase. A record's riderKey instead selects
// its named histogram; Immolation receives its separate effective-defense chain.
function rowRiderChains(touchChains, baseDefenseChain, immolationChain, baseResistanceChains) {
  const chains = { ...(touchChains || {}) };
  const base = [];
  // dosGazeKillParams marks Stoning with a riderKey so its chain follows its histogram.
  for (const record of baseResistanceChains || []) {
    if (!record) continue;
    if (record.riderKey) {
      (chains[record.riderKey] = chains[record.riderKey] || []).push(record);
    } else {
      base.push(record);
    }
  }
  if (baseDefenseChain) base.push(baseDefenseChain);
  if (base.length) chains.melee = base;
  if (immolationChain) chains.immolation = [immolationChain];
  return chains;
}

// MoM 1.31 BU_ProcessAttack merges ranged_attack_attributes into attack_flags for
// every non-melee call, including a gaze (131:0x99ACA..0x99AE7).
// PROVENANCE[phaseGazeRangedFlags]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:15:07ba7e21f174e7e6ad95ee8b
// ENGINE-CLAIM[phaseGazeRangedFlags]
// Project that call's touch parameters; `*With` and placement share the active gate.
function gazeTouchParams(dosCall, gazeActive, selfSleep, wantChains) {
  const active = !selfSleep && gazeActive;
  const touch = dosTouchParams(active ? dosCall : null, wantChains);
  return {
    ...touch,
    poisonWith:     active && touch.poisonFail > 0,
    stoningWith:    active && touch.stoningFail > 0,
    deathTouchWith: active && touch.deathTouchFail > 0,
    dispelEvilWith: active && touch.dispelEvilFail > 0,
    destructionWith: active && touch.destructionFail > 0,
    lifeStealWith:  active && touch.lifeStealMod !== null,
    // The gaze call's placement map, narrowed by the same `active` gate the `*With` booleans
    // use.
    placed: Object.fromEntries(Object.entries(touch.placed)
      .map(([key, value]) => [key, active && value])),
  };
}

// The combat-time field `resolveCombat` adds to each unit before its phases run: the version it
// resolves under. Calculator orchestration, not an engine routine.
function normalizeCombatUnit(unit, version) {
  return Object.assign({}, unit, { combatVersion: version });
}

// The battle record the port published for this side at the click (`dosCombatUnitViews`), with
// the click's damage so far pending as regular damage.
function combatHealStateFromUnit(unit, additionalDamage = 0) {
  if (!isMoM131Version(unit.combatVersion) || !unit.dos || !unit.dos.record) {
    throw new Error('combatHealStateFromUnit: a unit reaches combat resolution without the '
      + 'MoM 1.31 battle record the engine port publishes (`portResolveCards`).');
  }
  return mom131CellState(unit.dos.record,
    [Math.max(0, Math.trunc(Number(additionalDamage) || 0)), 0, 0], unit.dos.lifeStealHeal);
}

function remainingUnitState(unit) {
  const totalHP = unit.figs * unit.hp;
  return {
    totalHP,
    alive: Math.max(0, unit.figs - Math.floor(unit.dmg / unit.hp)),
    remHP: Math.max(0, totalHP - unit.dmg),
  };
}

// MoM 1.31 Check_Wall_Of_Fire_Attack calls Fireball on the attacker, then immediately
// calls BU_ApplyDamage on its record (131:0x9EE6C, 0x9EE79).
// PROVENANCE[phaseWallOfFireApply]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:34:bdab6d9787f362772e5e8190
// ENGINE-CLAIM[phaseWallOfFireApply]
// appliesToRecord asks the joint pipeline to apply the burn to the cell at this phase.
function buildWallOfFirePhase(wofSpell) {
  return {
    kind: 'damage',
    source: 'a',
    target: 'a',
    appliesToRecord: true,
    compute: (_sAlive, _tAlive, _cap, context) => ({
      dist: dosSpellDamageDist(wofSpell, context.targetState) }),
  };
}

function buildThrownPhase(active, params) {
  if (!active) return null;
  const {
    a,
    b,
    aDoomsB,
    bDefForThrown,
    bToBlockVsAShared,
    bInvulnBonus,
    bBlurChance,
    aImmSpell,
    aTouch,
    aHaste,
  } = params;

  // This A->B phase folds the touch distributions into the shared attack and repeats for Haste.
  return {
    kind: 'damage',
    source: 'a',
    target: 'b',
    compute: (sAlive, tAlive, cap, context) => {
      const tgt = cellTarget(b, context);
      if (sAlive <= 0) return { dist: [1] };
      const tFigs = callTargetFigures(context.targetState);
      let dist = a.rtb > 0
        ? (aDoomsB ? calcDoomDist(sAlive, a.rtb)
          : calcTotalDamageDist(sAlive, a.rtb, a.toHitRtb, bDefForThrown, bToBlockVsAShared,
            tgt.hp, bInvulnBonus, bBlurChance))
        : [1];
      const aImmTDist = !(aImmSpell && tFigs > 0) ? null
        : dosSpellDamageDist(aImmSpell, context.targetState);
      const touchSpec = {
        ...dosTouchSpec(aTouch),
        targetHP: tgt.hp,
        immDist: aImmTDist,
        sourceState: context.sourceState,
      };
      let t = convolveTouchAttacks(dist, sAlive, touchSpec);
      if (aHaste) t = repeatTouchAttack(t, dist, sAlive, touchSpec);
      return t;
    },
  };
}

// One A->B melee strike: the ordinary melee, and each of the First Strike block's strikes.
// `fearFor` maps (sAlive, target figures) to the fear PMF over A's unfeared count, or null for
// no fear. The attacker is not Black-Sleeping here: `resolveCombat` returns before any phase for
// one.
function meleeStrikeCompute(params, fearFor, doubleStrike) {
  const {
    a,
    b,
    aImmSpell,
    bInvulnBonus,
    aDoomsB,
    bDefVsA,
    bToBlockVsAMelee,
    aTouch,
    bBlurChance,
  } = params;
  return (sAlive, tAlive, cap, context) => {
    if (sAlive <= 0) return { dist: [1] };
    const tgt = cellTarget(b, context);
    const tFigs = callTargetFigures(context.targetState);
    const aImmMDist = !(aImmSpell && tFigs > 0) ? null
      : dosSpellDamageDist(aImmSpell, context.targetState);
    const o = calcMeleeTouchOutcome(fearFor(sAlive, tFigs), sAlive, aDoomsB, a.atk,
      a.toHitMelee, bDefVsA, bToBlockVsAMelee,
      { ...dosTouchSpec(aTouch), targetHP: tgt.hp, immDist: aImmMDist,
        targetFront: context.targetState.record.front_figure_damage,
        sourceState: context.sourceState },
      bInvulnBonus, bBlurChance, doubleStrike);
    return { ...o, dist: o.damageDist };
  };
}

function buildMeleePhase(params) {
  return {
    kind: 'damage',
    source: 'a',
    target: 'b',
    compute: meleeStrikeCompute(params, params.aFearForCell,
      params.aHaste ? 'rereadsFigures' : false),
  };
}

function buildCounterPhase(params) {
  const {
    a,
    b,
    bImmSpell,
    aInvulnBonus,
    bFearForCell,
    bDoomsA,
    bBlackSleep,
    aDefVsB,
    aToBlockVsBMelee,
    bTouch,
    aBlurChance,
    bCounterHaste,
  } = params;

  return {
    kind: 'damage',
    source: 'b',
    target: 'a',
    compute: (sAlive, tAlive, cap, context) => {
      if (sAlive <= 0) return { dist: [1] };
      const tgt = cellTarget(a, context);
      const bImmMDist = !(bImmSpell && callTargetFigures(context.targetState) > 0)
        ? null
        : dosSpellDamageDist(bImmSpell, context.targetState);
      // MoM 1.31's counterattack subtracts BU_CauseFear(attacker, defender) from
      // the defender's remaining Figs (131:0x997FB..0x99800).
      // PROVENANCE[phaseCounterFear]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:12:8d850c29e94dcf12a2986840
      // ENGINE-CLAIM[phaseCounterFear]
      const bFear = bFearForCell(sAlive, callTargetFigures(context.sourceState));
      const o = calcMeleeTouchOutcome(bFear, sAlive, bDoomsA,
        bBlackSleep ? 0 : b.atk, b.toHitMelee, aDefVsB, aToBlockVsBMelee,
        { ...dosTouchSpec(bTouch), targetHP: tgt.hp, immDist: bImmMDist,
          targetFront: context.targetState.record.front_figure_damage,
          sourceState: context.sourceState },
        aInvulnBonus, aBlurChance, bCounterHaste ? 'sameFigures' : false);
      return { ...o, dist: o.damageDist };
    },
  };
}

function buildFirstStrikeComputes(params) {
  const { aFearForCell } = params;
  // All three FS-block strike computes are the same single A→B melee strike
  // (no doubleStrike — the FS block sequences strikes itself); they differ only
  // in which fear distribution applies.
  return {
    // MoM 1.31's First Strike block stores BU_CauseFear(attacker, defender) in
    // Feared_Figures before computing the strike's figure count (131:0x996CA).
    // PROVENANCE[phaseFirstStrikeFear]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:17:e1390492fcea3ecd3481da5e
    // ENGINE-CLAIM[phaseFirstStrikeFear]
    fsStrikeCompute: meleeStrikeCompute(params, aFearForCell, false),
    // No-fear strike: caller passes in k_a as sAlive (fear pre-sampled). Used when
    // FS+Haste shares one pre-sampled fear count across both strikes.
    aStrikeNoFear: meleeStrikeCompute(params, () => null, false),
  };
}

// A gaze phase combines the base distribution with the touch channels.
// buildGazeDist supplies the base damage; dosGazeKillParams owns the kill-loop gates. Route
// Stoning through its separate irreversible-damage histogram; keep Death on the base.
// A gated-off Stoning loop supplies no histogram; a placed zero-chance roll draws at 0.
function gazeCallCompute(gazer, target, params) {
  const {
    gazeKill,
    doomStr,
    targetDefense,
    targetInvulnBonus,
    targetBlurChance,
    targetBlackSleep,
    targetToBlock,
    immSpell,
    touch,
  } = params;
  return (sAlive, tAlive, cap, context) => {
    const tgt = cellTarget(target, context);
    if (sAlive <= 0 || (cap <= 0 && tgt.hp > 0)) return { dist: [1] };
    const wrappedTarget = tgt.hp <= 0;
    const stoningReaches = !!gazeKill.stoningActive && gazeKill.stoningReaches;
    const stoningKillDist = stoningReaches
      ? (wrappedTarget
        ? calcFigureKillDmgDist(callTargetFigures(context.targetState), gazeKill.stoningFail, tgt.hp)
        : buildGazeKillDist(tgt, tAlive, cap, gazeKill.stoningFail)) : null;
    const deathKillDist = gazeKill.deathFail > 0
      ? (wrappedTarget
        ? calcFigureKillDmgDist(callTargetFigures(context.targetState), gazeKill.deathFail, tgt.hp)
        : buildGazeKillDist(tgt, tAlive, cap, gazeKill.deathFail)) : null;
    const immDist = !(immSpell && callTargetFigures(context.targetState) > 0) ? null
      : dosSpellDamageDist(immSpell, context.targetState);
    const spec = {
      conventionalKind: touch.conventionalKind,
      poisonKind: touch.poisonKind,
      poisonStr: touch.poisonWith ? touch.poisonStr : 0, poisonFail: touch.poisonFail,
      stoningFail: touch.stoningWith ? touch.stoningFail : 0,
      deathTouchFail: touch.deathTouchWith ? touch.deathTouchFail : 0,
      dispelEvilFail: touch.dispelEvilWith ? touch.dispelEvilFail : 0,
      destructionFail: touch.destructionWith ? touch.destructionFail : 0,
      targetHP: tgt.hp,
      targetFront: context.targetState.record.front_figure_damage,
      lifeStealMod: touch.lifeStealWith ? touch.lifeStealMod : null,
      lifeStealRes: touch.lifeStealRes,
      stoningGazeDist: stoningKillDist,
      deathGazeDist: deathKillDist,
      placed: { ...touch.placed, stoningGaze: stoningReaches },
      immDist,
      sourceState: context.sourceState,
    };
    if (wrappedTarget && touch.iterates) {
      return dosNonpositiveTouchAttack(sAlive, spec, {
        atk: touch.automatic ? doomStr : gazer.effectiveGazeRanged,
        toHit: gazer.toHitRtb, def: targetDefense, toBlock: targetToBlock,
        inv: targetInvulnBonus, blur: targetBlurChance, automatic: touch.automatic,
      });
    }
    const dist = wrappedTarget ? [1]
      : buildGazeDist(gazer, tgt, sAlive, tAlive, cap, 0, doomStr,
        targetDefense, targetInvulnBonus, targetBlurChance, targetBlackSleep, targetToBlock,
        sAlive);
    return convolveTouchAttacks(dist, sAlive, spec);
  };
}

// Attacker gaze A->B. Source = A's surviving figs; target = B.
function buildAttackerGazePhase(active, params) {
  if (!active) return null;
  return {
    kind: 'damage',
    source: 'a',
    target: 'b',
    compute: gazeCallCompute(params.a, params.b, {
      gazeKill: params.aGazeKill,
      doomStr: params.aGazeDoomStrP,
      targetDefense: params.bDefForGaze,
      targetInvulnBonus: params.bInvulnBonus,
      targetBlurChance: params.bBlurChance,
      targetBlackSleep: params.bBlackSleep,
      targetToBlock: params.bToBlockVsAAll,
      immSpell: params.aImmSpell,
      touch: params.aTouch,
    }),
  };
}

// Defender gaze B->A; `sAlive` is the gazing defender's figures.
function buildDefenderGazePhase(active, params) {
  if (!active) return null;
  return {
    kind: 'damage',
    source: 'b',
    target: 'a',
    compute: gazeCallCompute(params.b, params.a, {
      gazeKill: params.bGazeKill,
      doomStr: params.bGazeDoomStrP,
      targetDefense: params.aDefForGaze,
      targetInvulnBonus: params.aInvulnBonus,
      targetBlurChance: params.aBlurChance,
      targetBlackSleep: params.aBlackSleep,
      targetToBlock: params.aToBlockVsBAll,
      immSpell: params.bImmSpell,
      touch: params.bTouch,
    }),
  };
}

// Read the exchange selected by the published click (`dosClickExchange`, dos_run.js).
function dosClickIsRanged(a) {
  if (!a.dos) {
    throw new Error('dosClickIsRanged: a DOS unit reaches combat resolution without the click '
      + 'the engine port publishes (`portResolveCards`).');
  }
  return !!(a.dos.exchange && a.dos.exchange.ranged);
}

function dosClickContext(a, b, isRanged, wantChains) {
  if (!a.dos || !b.dos) {
    throw new Error('dosClickContext: a DOS unit reaches combat resolution without the attack '
      + 'calls the engine port publishes (`portResolveCards`).');
  }
  const aMelee = a.dos.calls.melee || null;
  const bMelee = b.dos.calls.melee || null;
  const aShared = (isRanged ? a.dos.calls.ranged : a.dos.calls.shared) || null;
  const bShared = b.dos.calls.shared || null;
  const gazeOf = call => (call && call.attack_ranged_type >= 103 ? call : null);
  const aGaze = isRanged ? null : gazeOf(aShared);
  const bGaze = gazeOf(bShared);
  // dosBlockChance documents the defense-roll bound; PMF inputs use zero for negative defense.
  const defense = call => (dosCallDelivers(call) ? Math.max(0, call.defense_special) : 0);
  const block = call => (dosCallDelivers(call) ? dosBlockChance(call.defender_to_block) : 0);
  const hit = call => (dosCallDelivers(call) ? dosHitChance(call.to_hit) : 0);
  const against = (...calls) => calls.find(call => dosCallDelivers(call)) || null;
  const callsOnB = against(aMelee, aShared);
  const callsOnA = against(bMelee, bShared);
  const gazeComponents = call => {
    if (!dosCallDelivers(call)) return { effectiveGazeRanged: 0, effectiveDoomGaze: 0 };
    return call.attack_ranged_type === 104
      ? { effectiveGazeRanged: 0, effectiveDoomGaze: call.automatic_damage }
      : { effectiveGazeRanged: call.attack_strength, effectiveDoomGaze: 0 };
  };
  const unit = (self, melee, shared, gaze) => ({
    ...self,
    atk: dosCallStrength(melee),
    rtb: dosCallStrength(shared),
    toHitMelee: hit(melee),
    toHitRtb: hit(shared),
    ...gazeComponents(gaze),
  });
  const defChains = {};
  if (wantChains) {
    const keyed = { bDefVsA: aMelee, bDefVsARanged: isRanged ? aShared : null,
      bDefForThrown: aShared, bDefForGaze: aGaze, aDefVsB: bMelee, aDefForGaze: bGaze };
    for (const [key, call] of Object.entries(keyed)) {
      if (!dosCallDelivers(call)) continue;
      if (!call.defenseChain) {
        throw new Error('dosClickContext: rider chains were asked of a click the port ran '
          + 'untraced.');
      }
      defChains[key] = call.defenseChain;
    }
  }
  const fearChance = fear => (fear && fear.roll ? dosResistanceFailChance(fear.roll) : 0);
  // MoM 1.31 BU_ProcessAttack's Immolation Fireball call writes local_damage before
  // the strength <= 0 exit. The per-Figs loop flushes those buckets into damage_types,
  // so that early exit books none of the spell damage (131:0x99D6B, 0x99ED4, 0x9A544).
  // PROVENANCE[phaseImmolationBooking]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:11:22a5ea1bca15238894533419 | Reference docs/DOS reconstructed/combat.c@span:12:765c61dc39c98e7efba714b8 | Reference docs/DOS reconstructed/combat.c@span:18:ccbd40be96f75abedba14a9a
  // ENGINE-CLAIM[phaseImmolationBooking]
  // Mark a published spell with its enclosing call's exit. One target's published spell
  // queries use the same defense inputs, so the first live chain serves its phases.
  const immolationOf = call => {
    if (!call || !call.immolation) return null;
    return dosCallDelivers(call) ? call.immolation : { ...call.immolation, exit: call.exit };
  };
  const aThrown = !isRanged && aShared && !aGaze ? aShared : null;
  const immChain = (...spells) => {
    if (!wantChains) return null;
    const spell = spells.find(entry => entry && !entry.exit);
    if (!spell) return null;
    if (!spell.defenseChain) {
      throw new Error('dosClickContext: rider chains were asked of a click the port ran '
        + 'untraced.');
    }
    // phaseAreaSpell documents the automatic arm; that arm exposes no defense chain.
    return spell.automatic ? null : spell.defenseChain;
  };
  const aImm = { thrown: immolationOf(aThrown), gaze: immolationOf(aGaze),
    melee: immolationOf(aMelee), ranged: isRanged ? immolationOf(aShared) : null };
  const bImm = { gaze: immolationOf(bGaze), melee: immolationOf(bMelee) };
  return {
    aImm, bImm,
    bImmChain: immChain(...Object.values(aImm)),
    aImmChain: immChain(...Object.values(bImm)),
    // The published Wall of Fire query, or null (buildWallOfFirePhase).
    wallOfFire: a.dos.wallOfFire,
    a: unit(a, aMelee, aShared, aGaze),
    b: unit(b, bMelee, bShared, bGaze),
    aShared, aGaze, bGaze,
    hasFirstStrike: !isRanged && a.dos.firstStrike && !b.dos.negateFirstStrike,
    aHaste: a.dos.haste,
    bHaste: b.dos.haste,
    aHasteRangedRepeat: a.dos.hasteRangedRepeat,
    aBlackSleep: a.dos.blackSleep,
    bBlackSleep: b.dos.blackSleep,
    aMeleeDoomsB: dosCallAutomatic(aMelee),
    bMeleeDoomsA: dosCallAutomatic(bMelee),
    aSharedDoomsB: dosCallAutomatic(aShared),
    // MoM 1.31 BU_ProcessAttack subtracts 2 for the target's Invulnerability after
    // a defense roll (131:0x9A2C9; repeated at a figure boundary, 0x9A4BF).
    // PROVENANCE[phaseInvulnerability]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:10:3044c1148946b222eed83c0b | Reference docs/DOS reconstructed/combat.c@span:10:7a62d6a6df99730726b1d29b
    // ENGINE-CLAIM[phaseInvulnerability]
    aInvulnBonus: callsOnA && callsOnA.invulnerability ? 2 : 0,
    bInvulnBonus: callsOnB && callsOnB.invulnerability ? 2 : 0,
    // MoM 1.31's Blur loop decrements attack_damage when Random(10) == 10,
    // incrementing its index against that shrinking bound (131:0x9A28D..0x9A2A8).
    // PROVENANCE[phaseBlurRoll]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:12:094b897d2d91784cc0d1c49b
    // ENGINE-CLAIM[phaseBlurRoll]
    aBlurChance: callsOnA && callsOnA.blur ? mom131RandomFaceChance(10, 10) : 0,
    bBlurChance: callsOnB && callsOnB.blur ? mom131RandomFaceChance(10, 10) : 0,
    bToBlockVsAMelee: block(aMelee),
    bToBlockVsAShared: block(aShared),
    aToBlockVsBMelee: block(bMelee),
    aToBlockVsBShared: block(bShared),
    bDefVsA: defense(aMelee),
    bDefVsAShared: defense(aShared),
    aDefVsB: defense(bMelee),
    aDefVsBShared: defense(bShared),
    defChains,
    aTouchMelee: dosTouchParams(aMelee, wantChains),
    bTouchMelee: dosTouchParams(bMelee, wantChains),
    aTouchShared: dosTouchParams(aShared, wantChains),
    aGazeKill: dosGazeKillParams(aGaze, wantChains),
    bGazeKill: dosGazeKillParams(bGaze, wantChains),
    aFear: !isRanged && !!a.dos.fear && a.dos.fear.fears,
    bFear: !isRanged && !!b.dos.fear && b.dos.fear.fears,
    // Failure chance of each side's published fear roll; the phase supplies its figure count.
    bPFear: fearChance(a.dos.fear),
    aPFear: fearChance(b.dos.fear),
    // The attacker's refused click: the test that refused it, and no attack call made.
    refusal: a.dos.refusal,
  };
}
