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

// Each die is a d10 weighed as 1.31's `Random` weighs it (`mom131RandomFaceChance`, `engine.js`).
//
// `CMB_AttackRoll` counts a die of at least `8 - to_hit`, and a 10 always (`combat.c`
// 131:0x98F84, 0x98F8A). The chance one d10 hits.
function dosHitChance(to_hit) {
  return mom131RandomChance(10, die => die >= 8 - to_hit || die === 10);
}

// `CMB_DefenseRoll` counts a die of at least `8 - to_block` (`combat.c` 131:0x98FB5..0x98FBA).
function dosBlockChance(to_block) {
  return mom131RandomChance(10, die => die >= 8 - to_block);
}

// `Combat_Resistance_Check` fails a d10 above the effective resistance plus the modifier
// (`combat.c` 131:0x98FE8, 0x98FFB). The chance one roll fails.
function dosResistanceFailChance(roll) {
  const threshold = roll.resistance + roll.save_modifier;
  return mom131RandomChance(10, die => die > threshold);
}

// The damage one `Apply_Battle_Unit_Damage_From_Spell` call books (`dos_attack.js`), on the
// target record the joint cell carries when the call is made: `BU_AttackTarget` applies none of
// the click's damage before its calls end, so an Immolation reads the defender's figures as the
// record holds them, figures the click has already killed included. The Area arm, the only one
// the calls the port makes reach (Fireball's record, `spelldat.c`), runs once per `Cur_Figures`
// (131:0x871CB): a figure's damage is its attack roll (`CMB_AttackRoll(strength, 0)`, To Hit 0)
// less its defense roll and Invulnerability's 2, floored at 0 (131:0x87239..0x87264), or the
// strength when the attack is automatic (131:0x8722C); the first figure's also carries the front
// figure's damage (131:0x8726A..0x87274), and each is capped at `hits` (131:0x8729E..0x872BB).
// The front figure's damage comes off the total again (131:0x87356..0x8736D), so the first
// figure takes at most its remaining hit points.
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
  if (front < 0) {
    throw new Error(`dosSpellDamageDist: the record's front figure damage is ${front}; the `
      + 'negative arm (131:0x87282..0x87297) is not modelled.');
  }
  if (figures <= 0) return [1];
  const strength = spell.attack_strength;
  if (spell.automatic) {
    const total = Math.min(strength, hits - front) + (figures - 1) * Math.min(strength, hits);
    const dist = new Array(total + 1).fill(0);
    dist[total] = 1;
    return dist;
  }
  return calcAreaDamageDist(figures, strength, dosHitChance(0), Math.max(0, spell.defense),
    dosBlockChance(spell.to_block), hits, spell.invulnerability ? 2 : 0, hits - front);
}

// Whether a call reaches its per-figure loop, and the damage each figure's attack carries there:
// the automatic damage when the call's flags make it automatic, else the attack strength.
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

// The target a call reads: the unit with its cell's battle record's `hits`, which a Life Steal
// heal's rebuild raises with Extra_Hits (`mom131CellState`, `engine.js`). `BU_ProcessAttack`
// reads the defender's `hits` live: for each figure-kill rider's damage (131:0x99DEF, 0x99E8E,
// 0x9A091, 0x9A11A) and for each figure boundary its damage crosses (131:0x9A3B4, 0x9A4CE).
function cellTarget(unit, context) {
  const hits = context.targetState.record.hits;
  return hits === unit.hp ? unit : { ...unit, hp: hits };
}

// The rider group of one call. The call lists only the rider
// blocks its per-figure loop reaches — the defender's Magic Immunity gate and each block's own
// immunity test already applied — so a listed rider is placed, and one that cannot fail still
// draws at 0. Destruction's DOS damage is not modelled, and no 1.31 unit the translation admits
// carries its flag, so a call that lists it halts.
function dosTouchParams(call, wantChains) {
  const delivers = dosCallDelivers(call);
  const riders = delivers ? call.riders : [];
  const rider = key => riders.find(entry => entry.key === key) || null;
  const failOf = entry => (entry ? dosResistanceFailChance(entry) : 0);
  if (rider('destruction')) {
    throw new Error('dosTouchParams: the call lists the DOS Destruction rider, which combat '
      + 'resolution does not model (TASKS M3).');
  }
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
    hang('poison', poison);
  }
  const poisonStr = poison ? poison.rolls : 0;
  return {
    poisonStr,
    poisonFail: poison ? dosResistanceFailChance(poison) : 0,
    stoningFail: failOf(rider('stoningTouch')),
    deathTouchFail: failOf(rider('deathTouch')),
    dispelEvilFail: failOf(rider('dispelEvil')),
    // A Life Steal roll that cannot fail drains nothing; the machinery reads that as no rider
    // value while the placement below still draws it.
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
    },
  };
}

// The gaze kill loops of one call (`BU_ProcessAttack`, 131:0x99D73..0x99EAE): whether the call's
// type runs each, whether it reaches its rolls, and the chance a roll's kill is booked. The
// loops add their kills to `local_damage`, which the routine adds to the damage of the call only
// inside its per-figure loop (131:0x9A544..0x9A566): a call that returns at its strength abort
// (131:0x99ED4) makes the rolls and books none of them.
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
    // The stoning loop's `hits` go to their own bucket and draw their own row (F225.2), so its
    // chain heads that row; the death loop's stays on the base-roll slot.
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
    poisonStr: touch.poisonStr,
    poisonFail: touch.poisonFail,
    stoningFail: touch.stoningFail,
    deathTouchFail: touch.deathTouchFail,
    dispelEvilFail: touch.dispelEvilFail,
    lifeStealMod: touch.lifeStealMod,
    lifeStealRes: touch.lifeStealRes,
    placed: touch.placed,
  };
}

// One breakdown row's rider id -> chain records map, for one direction of the exchange. The
// touch queries' chains are already keyed by rider id; what this adds is the base-roll slot's
// own effective-defense chain, Immolation's, and — on a gaze row — the two kill rolls, which
// belong to the gaze call itself rather than to any rider of it (F223). `melee` is the
// base-roll slot in every phase, so the defense its attack was scored against is what that
// histogram explains. Every record here was built by the call that computed the figure; this
// only says which histogram each one belongs under.
function rowRiderChains(touchChains, baseDefenseChain, immolationChain, baseResistanceChains) {
  const chains = { ...(touchChains || {}) };
  const base = [];
  // A kill-roll record that names a rider id belongs to that histogram instead of to the
  // base-roll slot: the DOS stoning loop draws its own row because its `hits` go to a bucket of
  // their own (F225.2), so the roll it made must head that row rather than the slot that no
  // longer carries its damage. `dosGazeKillParams` is what marks a record.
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

// Touch-attack parameters for a gaze call, in the shape the gaze phases read: the call's rider
// group, and `*With` booleans gated on the gaze actually being dealt. A DOS gaze carries the touch
// group: `BU_ProcessAttack` merges its ranged flag record into every non-melee call, read off the
// gaze call (`dosTouchParams`).
function gazeTouchParams(dosCall, gazeActive, selfSleep, wantChains) {
  const active = !selfSleep && gazeActive;
  const touch = dosTouchParams(active ? dosCall : null, wantChains);
  return {
    ...touch,
    poisonWith:     active && touch.poisonFail > 0,
    stoningWith:    active && touch.stoningFail > 0,
    deathTouchWith: active && touch.deathTouchFail > 0,
    dispelEvilWith: active && touch.dispelEvilFail > 0,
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

// The Wall of Fire burn is `Check_Wall_Of_Fire_Attack`'s Fireball call, ported up to its rolls,
// on the attacker's record as the cell carries it, and its `BU_ApplyDamage` applies the damage to
// that record at once (131:0x9EE79; `mom131CellApplyDamage`, `engine.js`).
function buildWallOfFirePhase(wofSpell) {
  return {
    kind: 'damage',
    source: 'a',
    target: 'a',
    appliesToRecord: true,
    compute: (_sAlive, _tAlive, _cap, context) => ({
      dist: dosSpellDamageDist(wofSpell, context.targetState), lifeStealEV: 0 }),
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

  // Thrown / breath: A->B, fires before melee. Touch attacks fold in. Haste self-convolves.
  return {
    kind: 'damage',
    source: 'a',
    target: 'b',
    compute: (sAlive, tAlive, cap, context) => {
      const tgt = cellTarget(b, context);
      if (sAlive <= 0) return { dist: [1], lifeStealEV: 0 };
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
    if (sAlive <= 0) return { dist: [1], lifeStealEV: 0 };
    const tgt = cellTarget(b, context);
    const tFigs = callTargetFigures(context.targetState);
    const aImmMDist = !(aImmSpell && tFigs > 0) ? null
      : dosSpellDamageDist(aImmSpell, context.targetState);
    const o = calcMeleeTouchOutcome(fearFor(sAlive, tFigs), sAlive, aDoomsB, a.atk,
      a.toHitMelee, bDefVsA, bToBlockVsAMelee,
      { ...dosTouchSpec(aTouch), targetHP: tgt.hp, immDist: aImmMDist,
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
    compute: meleeStrikeCompute(params, params.aFearForCell, params.aHaste),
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
      if (sAlive <= 0) return { dist: [1], lifeStealEV: 0 };
      const tgt = cellTarget(a, context);
      const bImmMDist = !(bImmSpell && callTargetFigures(context.targetState) > 0)
        ? null
        : dosSpellDamageDist(bImmSpell, context.targetState);
      // A's fear on the counter rolls over B's record figures and comes off B's living ones:
      // `BU_CauseFear(attacker, defender)`, 131:0x997FB. B is the fear call's target.
      const bFear = bFearForCell(sAlive, callTargetFigures(context.sourceState));
      const o = calcMeleeTouchOutcome(bFear, sAlive, bDoomsA,
        bBlackSleep ? 0 : b.atk, b.toHitMelee, aDefVsB, aToBlockVsBMelee,
        { ...dosTouchSpec(bTouch), targetHP: tgt.hp, immDist: bImmMDist,
          sourceState: context.sourceState },
        aInvulnBonus, aBlurChance, bCounterHaste);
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
    // FS strike: the full A-side fear. MoM 1.31's First Strike block takes its feared count
    // from `BU_CauseFear(attacker, defender)` before the strike (131:0x996CA), so the self-fear
    // bug (aFearBug) reaches it as it reaches the ordinary melee.
    // Used for both no-Haste FS and FS+Haste FS strike.
    fsStrikeCompute: meleeStrikeCompute(params, aFearForCell, false),
    // Hasted 2nd strike: full A-side fear (aFearForCell, includes aFearBug).
    secondStrikeCompute: meleeStrikeCompute(params, aFearForCell, false),
    // No-fear strike: caller passes in k_a as sAlive (fear pre-sampled). Used when
    // FS+Haste shares one pre-sampled fear count across both strikes.
    aStrikeNoFear: meleeStrikeCompute(params, () => null, false),
  };
}

// A gaze call's phase. The doom assignment sits inside the per-figure loop, so doom damage scales
// with the gazer's figure count: `Reference docs/MoM binary analysis.md`, *Gaze attacks: one
// slot, two figure bounds, and a realm*.
// The stoning kill leaves the base distribution: it is the one part of a DOS gaze that writes
// `local_damage[2]` (`combat.c:4419`), so it rides the touch channel with its own bucket and its
// own histogram while the physical component, the doom damage and the death kill stay on the
// base as regular damage. The two loops are counted over the same unreduced `tAlive` — nothing
// between them reduces `Cur_Figures` (`combat.c`, `BU_ProcessAttack`).
// Placement, not landing: the stoning loop is skipped outright when the target carries Stoning
// Immunity (`0x99D8F`) or Magic Immunity, whose gate at `0x99D3F` jumps past both kill loops. The
// gaze call lists the loop only where it reaches its rolls (`dosGazeKillParams`). A skipped block
// emits no histogram; a roll that is made and cannot succeed still emits one, at 0.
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
    if (sAlive <= 0 || cap <= 0) return { dist: [1], lifeStealEV: 0 };
    const dist = buildGazeDist(gazer, tgt, sAlive, tAlive, cap, gazeKill.deathFail, doomStr,
      targetDefense, targetInvulnBonus, targetBlurChance, targetBlackSleep, targetToBlock,
      sAlive);
    const stoningReaches = !!gazeKill.stoningActive && gazeKill.stoningReaches;
    const stoningKillDist = stoningReaches
      ? buildGazeKillDist(tgt, tAlive, cap, gazeKill.stoningFail) : null;
    const immDist = !(immSpell && tAlive > 0) ? null
      : dosSpellDamageDist(immSpell, context.targetState);
    return convolveTouchAttacks(dist, sAlive, {
      poisonStr: touch.poisonWith ? touch.poisonStr : 0, poisonFail: touch.poisonFail,
      stoningFail: touch.stoningWith ? touch.stoningFail : 0,
      deathTouchFail: touch.deathTouchWith ? touch.deathTouchFail : 0,
      dispelEvilFail: touch.dispelEvilWith ? touch.dispelEvilFail : 0,
      targetHP: tgt.hp,
      lifeStealMod: touch.lifeStealWith ? touch.lifeStealMod : null,
      lifeStealRes: touch.lifeStealRes,
      stoningGazeDist: stoningKillDist,
      placed: { ...touch.placed, stoningGaze: stoningReaches },
      immDist,
      sourceState: context.sourceState,
    });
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

// Everything a DOS click's resolution reads of its two sides, from the attack calls each makes
// and the record tests `BU_AttackTarget` makes (`dosCombatUnitViews`, `Calculator/dos_run.js`).
// `a` and `b` come back with the fields the phase builders read set from those calls: the melee
// and shared-slot strengths and To Hit, and a gaze's conventional and Doom components. The rest
// are the per-call defenses, To Blocks, rider groups, gaze kill loops and fear checks, under the
// names `resolveCombat` gives them.
// The exchange a MoM 1.31 click makes: the engine's (`dosClickExchange`, `dos_run.js`), not the
// card's, since at distance 1 `Battle_Unit_Attack` chooses it. A refused click makes none.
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
  // `CMB_DefenseRoll` rolls `defense` dice, none for a defense below 1 (131:0x98FA6).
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
  // The Immolation spell call each attack call makes on its target (`BU_ProcessAttack`,
  // 131:0x99D5F), by the phase the call is dealt in. Its damage waits in `local_damage` with the
  // gaze kills', which the routine adds to the call's damage only inside its per-figure loop
  // (131:0x9A544..0x9A566): a call that returns at its strength abort (131:0x99ED4) books none of
  // it, so the spell call is made and lands nothing. Every call on one target reads that target's
  // records alike, so one call's defense chain serves them all.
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
    // An automatic call rolls no defense (131:0x8722C).
    return spell.automatic ? null : spell.defenseChain;
  };
  const aImm = { thrown: immolationOf(aThrown), gaze: immolationOf(aGaze),
    melee: immolationOf(aMelee), ranged: isRanged ? immolationOf(aShared) : null };
  const bImm = { gaze: immolationOf(bGaze), melee: immolationOf(bMelee) };
  return {
    aImm, bImm,
    bImmChain: immChain(...Object.values(aImm)),
    aImmChain: immChain(...Object.values(bImm)),
    // The Fireball call `Check_Wall_Of_Fire_Attack` makes on the attacker, or null.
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
    // The -2 after each defense roll, and the Blur test, are the target's: every call on one
    // target reads them alike.
    aInvulnBonus: callsOnA && callsOnA.invulnerability ? 2 : 0,
    bInvulnBonus: callsOnB && callsOnB.invulnerability ? 2 : 0,
    // 1.31's Blur loop removes a hit on `Random(10) == 10` (131:0x9A28D..0x9A29C).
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
    // A's fear on B's figures, and B's on A's: `BU_CauseFear(source, target)`'s per-figure roll.
    bPFear: fearChance(a.dos.fear),
    aPFear: fearChance(b.dos.fear),
    // The attacker's refused click: the test that refused it, and no attack call made.
    refusal: a.dos.refusal,
  };
}
