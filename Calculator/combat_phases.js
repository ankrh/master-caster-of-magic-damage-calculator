// --- Combat Resolution: phase builders and their contexts ---
// Touch parameters, combat-unit normalization, the paired To-Hit/resistance/defense/To-Block
// contexts, and the builders for each combat phase resolveCombat runs.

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
    dosBlockChance(spell.to_block), hits, spell.invulnerability ? 2 : 0, null, hits - front);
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

// The target a call reads. In a MoM 1.31 cell it is the unit with its battle record's `hits`,
// which a Life Steal heal's rebuild raises with Extra_Hits (`mom131CellState`, `engine.js`), and
// `BU_ProcessAttack` reads the defender's `hits` live: for each figure-kill rider's damage
// (131:0x99DEF, 0x99E8E, 0x9A091, 0x9A11A) and for each figure boundary its damage crosses
// (131:0x9A3B4, 0x9A4CE). Elsewhere it is the unit as the click published it.
function cellTarget(unit, context) {
  const state = context && context.targetState;
  if (!isMoM131CellState(state) || state.record.hits === unit.hp) return unit;
  return { ...unit, hp: state.record.hits };
}

// The rider group of one call, in the shape `touchParams` returns. The call lists only the rider
// blocks its per-figure loop reaches — the defender's Magic Immunity gate and each block's own
// immunity test already applied — so a listed rider is placed, and one that cannot fail still
// draws at 0. Destruction's DOS damage is not the modern rider's, and no 1.31 unit the
// translation admits carries its flag, so a call that lists it halts.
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
    exorciseFail: 0,
    destructionFail: 0,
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
      exorcise: false,
      destruction: false,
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

// Touch-attack parameters for `self` striking `other`; a MoM 1.31 click reads its calls instead
// (`dosTouchParams`). The caller supplies the phase-specific gates:
//   fires:             whether touch attacks deliver at all this phase
//                      (Black Sleep / the gaze-active rule)
//   record:            the flag record for this phase
//
// The key comes from the caller, so this one read stands for all seven riders and no per-site
// version test can express their differing scopes. `touchKeyInVersion` (`combat_effects.js`) is
// that scope, per key (F158).
const MODERN_NATIVE_RIDER_FIELDS = Object.freeze({
  lifeSteal: ['lifesteal', 'lifestealvalue'], poison: ['poison', 'poisonvalue'],
  destruction: ['destruction', 'destructionvalue'], stoningTouch: ['stoningtouch', 'stoningtouchvalue'],
  deathTouch: ['deathtouch', 'deathtouchvalue'], exorcise: ['exorcise', 'exorcisevalue'],
});
function modernNativeTouchValue(unit, key, record) {
  const native = unit && unit.modernRiderRecords;
  const fields = MODERN_NATIVE_RIDER_FIELDS[key];
  if (!native || !fields) return undefined;
  const records = record === 'global' ? [native.global] : [native.global, native[record]];
  const values = records.filter(Boolean).filter(item => item[fields[0]])
    .map(item => item[fields[1]]);
  if (!values.length) return null;
  if (key === 'poison') return values.reduce((sum, value) => sum + value, 0);
  if (key === 'exorcise') return Math.min(...values);
  return Math.min(...values);
}
function placedTouchValue(self, key, record, ver) {
  if (!touchKeyInVersion(key, ver)) return null;
  const modernNative = modernNativeTouchValue(self, key, record);
  if (modernNative !== undefined) return modernNative;
  return abilDefined(self.abilities, key) ? self.abilities[key] : null;
}

// DOS loads one channel record for every non-melee BU_ProcessAttack call and melee reads its own
// (`Reference docs/DOS reconstructed/R6.2c.evidence.md`, findings 5 and 7). Caster has distinct
// dispatch choices; Warlord Thrown deliberately shares its melee record, while Breath and Gaze
// use only general flags.
function touchRecordForPhase(ver, phase) {
  if (isDOSVersion(ver)) return phase === 'melee' ? 'melee' : 'ranged';
  if (phase === 'melee' || phase === 'ranged') return phase;
  if (phase === 'thrown' && isWarlordVersion(ver)) return 'melee';
  return 'global';
}

// The rider values `self` carries for this phase's record, in one read per key. The rider
// resistance steps gate on this map, so the presence test a step asks is the one the fail
// probability below asks (`resistanceQueries`, `combat_effects.js`). Modern engines only.
function placedTouchValues(self, record, ver) {
  const values = {};
  for (const key of PLACED_TOUCH_KEYS) values[key] = placedTouchValue(self, key, record, ver);
  return values;
}

// `fires` is the group gate: the per-phase touch-attack rule, and for a modern gaze the
// attack-type jump that sends types 6..8 past the whole rider block. No rider queries a
// resistance when the group does not run, which is why the gate is passed down rather than
// applied to the returned probabilities.
// Which rider histogram each touch query's chain belongs to. `lifeRider` is one rider slot
// under two build names and Life Steal's drain and healing are two views of one roll, so three
// display keys read a query the list makes once (`resistanceQueries`, `combat_effects.js`).
const TOUCH_RIDER_CHAIN_KEYS = Object.freeze({
  lifeRiderRes: ['dispelEvil', 'exorcise'],
  stoningTouchRes: ['stoningTouch'],
  deathTouchRes: ['deathTouch'],
  lifeStealRes: ['lifeSteal', 'lifeStealHeal'],
  destructionRes: ['destruction'],
  poisonRes: ['poison'],
});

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
  // longer carries its damage. `gazeKillProbs` is what marks a record, and it marks only the
  // one the DOS gaze splits out — a modern row's kill roll is its call's whole damage and stays
  // unmarked, on the base-roll slot.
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

// Re-key the chains a query group produced onto the rider ids the histograms carry. Nothing is
// computed here: each record is the one the query already built, and a rider whose query was
// not made has no entry, which is the same gate the histogram's own presence reads.
function riderChainsByKey(queryChains, keyMap) {
  const byKey = {};
  if (!queryChains) return byKey;
  for (const [field, keys] of Object.entries(keyMap)) {
    const record = queryChains[field];
    if (!record) continue;
    for (const key of keys) (byKey[key] = byKey[key] || []).push(record);
  }
  return byKey;
}

function touchParams(self, other, ver, fires, record = 'global', wantChains = false) {
  const values = placedTouchValues(self, record, ver);
  // The hover chains are collected by the queries themselves; asking for none is what keeps the
  // matrix, which renders no histogram, off the tracing path (`CLAUDE.md`, *Architecture*).
  const queryChains = wantChains ? {} : null;
  const res = resistanceQueries('touch', other, ver, values, fires, queryChains);
  const poisonStr = fires && values.poison != null ? values.poison : 0;
  const stoningTouch = values.stoningTouch;
  const deathTouch = values.deathTouch;
  return {
    poisonStr,
    poisonFail:     poisonStr > 0 ? poisonFailProb(res.poisonRes, other.abilities, ver) : 0,
    stoningFail:    (fires && stoningTouch != null)
                      ? stoningFailProb(res.stoningTouchRes, other.abilities, stoningTouch) : 0,
    deathTouchFail: (fires && deathTouch != null)
                      ? deathTouchFailProb(res.deathTouchRes, other.abilities, deathTouch) : 0,
    // Dispel Evil and Exorcise are one rider slot under two names, so they read the one
    // Life-realm query that slot makes (`touchRiderResistance:lifeRider`).
    dispelEvilFail: (fires && values.dispelEvil)
                      ? dispelEvilFailProb(res.lifeRiderRes, other.abilities, other.unitType) : 0,
    exorciseFail:   (fires && values.exorcise != null)
                      ? exorciseFailProb(res.lifeRiderRes, other.abilities, other.unitType,
                        values.exorcise, ver) : 0,
    // Destruction remains a general touch flag. Warlord's Energy Cannon triggers it
    // from a magical beam, and the roster Magician attacks only at range.
    destructionFail: (fires && values.destruction != null)
                      ? destructionFailProb(res.destructionRes, other.abilities,
                        values.destruction, ver) : 0,
    lifeStealMod:   (fires && values.lifeSteal != null)
                      ? lifeStealEffective(res.lifeStealRes, other.abilities, values.lifeSteal) : null,
    // The Life Steal drain is the roll margin, so the consumer needs the same figure the roll
    // used. It travels with the rider that asked for it rather than being threaded separately.
    lifeStealRes:   res.lifeStealRes ?? null,
    // The effective-resistance chain each reached rider's histogram hangs on, keyed by rider
    // id. Empty unless the caller asked for chains.
    chains: riderChainsByKey(queryChains, TOUCH_RIDER_CHAIN_KEYS),
    // Which riders this call actually reaches, separately from whether they can then land.
    // The resolver emits one histogram per reached rider and none for the others, so a rider a
    // version does not carry — `placedTouchValue` returns null for it — never reaches a panel
    // (INV-2), an immunity that skips the block draws nothing, and a rider whose roll is made
    // and cannot succeed still draws, at zero (`CLAUDE.md`, *Input/output contract*). Each
    // immunity test is the `*ReachesRoll` predicate its own fail probability reads
    // (`combat_special_attacks.js`), not a second copy of it.
    placed: {
      // `ApplyAttack`'s Poison block also tests `aflags.poisonvalue > 0`, and the DOS shared
      // byte marshals an unchecked Poison Touch as 0 rather than as absent, so strength is the
      // placement test here rather than presence of the key.
      poison: poisonStr > 0 && poisonReachesRoll(other.abilities),
      stoningTouch: !!(fires && stoningTouch != null)
        && stoningTouchReachesRoll(other.abilities),
      deathTouch: !!(fires && deathTouch != null) && deathTouchReachesRoll(other.abilities),
      dispelEvil: !!(fires && values.dispelEvil)
        && dispelEvilReachesRoll(other.abilities, other.unitType),
      exorcise: !!(fires && values.exorcise != null)
        && exorciseReachesRoll(other.abilities, other.unitType, ver),
      destruction: !!(fires && values.destruction != null)
        && destructionReachesRoll(other.abilities, ver),
      lifeSteal: !!(fires && values.lifeSteal != null)
        && lifeStealReachesRoll(other.abilities),
    },
  };
}

// Touch-attack parameters for a gaze call, in the shape the gaze phases read: the call's rider
// group, and `*With` booleans gated on the gaze actually being dealt. A DOS gaze carries the touch
// group: `BU_ProcessAttack` merges its ranged flag record into every non-melee call, and a MoM
// 1.31 click reads it off the gaze call (`dosTouchParams`, `dosCall`). A modern gaze places none,
// because `ApplyAttack` attack types 6..8 jump past all six rider blocks (`Reference docs/Caster
// binary/Combat.ApplyAttack.R5.2c.evidence.md`), so no modern gaze rider queries a resistance.
function gazeTouchParams(self, other, gazeActive, selfSleep, ver, wantChains = false,
  dosCall = undefined) {
  const active = !selfSleep && gazeActive;
  const touch = dosCall !== undefined ? dosTouchParams(active ? dosCall : null, wantChains)
    : touchParams(self, other, ver, !isModernVersion(ver) && active,
      touchRecordForPhase(ver, 'gaze'), wantChains);
  return {
    poisonStr: touch.poisonStr,
    poisonFail: touch.poisonFail,
    stoningFail: touch.stoningFail,
    deathTouchFail: touch.deathTouchFail,
    dispelEvilFail: touch.dispelEvilFail,
    exorciseFail: touch.exorciseFail,
    destructionFail: touch.destructionFail,
    lifeStealMod: touch.lifeStealMod,
    lifeStealRes: touch.lifeStealRes,
    chains: touch.chains,
    poisonWith:     active && touch.poisonFail > 0,
    stoningWith:    active && touch.stoningFail > 0,
    deathTouchWith: active && touch.deathTouchFail > 0,
    dispelEvilWith: active && touch.dispelEvilFail > 0,
    exorciseWith:   active && touch.exorciseFail > 0,
    destructionWith: active && touch.destructionFail > 0,
    lifeStealWith:  active && touch.lifeStealMod !== null,
    // The gaze call's placement map, narrowed by the same `active` gate the `*With` booleans
    // use. A modern gaze places nothing: `fires` was already false for it above.
    placed: Object.fromEntries(Object.entries(touch.placed)
      .map(([key, value]) => [key, active && value])),
  };
}

// Gaze kill-roll probabilities: stoning and death gaze fail chances for `self` vs `other`; a MoM
// 1.31 click reads its gaze call instead (`dosGazeKillParams`). Each roll asks its own realm
// query rather than reading a precomputed figure.
// Whether this build's gaze splits its stoning kill into a rider of its own. The DOS builds do:
// one `BU_ProcessAttack` produces one three-bucket record and the stoning loop is the only part
// of it that writes `local_damage[2]` (F225.2). A modern gaze is already one `ApplyAttack` call
// per gaze type, so there is nothing to split out.
function dosGazeSplitsStoningKill(ver) {
  return !isModernVersion(ver);
}

// Tag a chain record with the rider histogram it heads, without mutating the record the query
// built: `null` leaves it as it is, so an unmarked record still tests falsy on `riderKey`.
function markRiderChain(record, riderKey) {
  if (!record) return null;
  return riderKey ? { ...record, riderKey } : record;
}

function gazeKillProbs(self, selfStoningActive, selfDeathActive, other, ver, wantChains = false) {
  const queryChains = wantChains ? {} : null;
  const res = resistanceQueries('gazeKill', other, ver,
    { stoningGaze: selfStoningActive, deathGaze: selfDeathActive }, true, queryChains);
  return {
    stoningFail: selfStoningActive ? stoningFailProb(res.stoningGazeRes, other.abilities, self.abilities.stoningGaze) : 0,
    deathFail:   selfDeathActive   ? deathGazeFailProb(res.deathGazeRes, other.abilities, self.abilities.deathGaze)   : 0,
    // Both kill rolls are the gaze call's own rather than a rider on it, so their chains hang
    // on the row's base-roll slot. They stay keyed here because a modern row is one gaze, and a
    // row must not show the chain of the kill roll its own call never made; the caller picks by
    // the same activity flags its label is built from, in the order PerformAttacks deals them.
    //
    // A chain is also withheld where the engine skips the roll on an immunity: the query above
    // is still made — the resistance steps gate on the gaze being active, not on the roll being
    // reached — but nothing was rolled, so there is no figure to explain. The two predicates are
    // the ones the fail probabilities read (`combat_special_attacks.js`).
    //
    // A DOS row's stoning roll is additionally marked with the histogram it heads. There the
    // stoning loop's `hits` go to their own bucket and draw their own row (F225.2), so the roll
    // explains that row rather than the base-roll slot; `rowRiderChains` reads the mark. A
    // modern row is one `ApplyAttack` call whose kill *is* the row's damage, so it stays
    // unmarked and its chain remains where F223 put it.
    chains: queryChains
      ? {
        stoningGaze: selfStoningActive && stoningTouchReachesRoll(other.abilities)
          ? markRiderChain(queryChains.stoningGazeRes,
            dosGazeSplitsStoningKill(ver) ? 'stoningGaze' : null) : null,
        deathGaze: selfDeathActive && deathTouchReachesRoll(other.abilities)
          ? queryChains.deathGazeRes || null : null,
      }
      : {},
  };
}

// The combat-time fields `resolveCombat` adds to each unit before its phases run: the version it
// resolves under, the permanent Death Immunity flag, and the healing state's starting values.
// Calculator orchestration, not an engine routine.
function normalizeCombatUnit(unit, version) {
  const baseDeathImmunity = unit.baseDeathImmunity == null
    ? hasAbil(unit.abilities, 'deathImmunity')
    : !!unit.baseDeathImmunity;
  const extraHitsCap = isCoMPlusVersion(version) ? 90 : 255;
  const bonusHp = Math.min(extraHitsCap, Math.max(0, Math.trunc(Number(unit.baseBonusHp) || 0)));
  return Object.assign({}, unit, {
    combatVersion: version,
    baseDeathImmunity,
    combatBaseHp: unit.combatBaseHp || unit.hp,
    baseBonusHp: bonusHp,
    hp: unit.hp + bonusHp,
    noHealing: !!unit.noHealing
      || hasAbil(unit.abilities, 'undead')
      || hasAbil(unit.abilities, 'animated')
      || (combatEffectInVersion('resolution:mysticSurge', version)
        && hasAbil(unit.abilities, 'mysticSurge')),
  });
}

function combatHealStateFromUnit(unit, additionalDamage = 0) {
  const baseTotal = Math.max(0, Math.trunc(Number(unit.totalDamage ?? unit.dmg) || 0));
  const totalDamage = baseTotal + Math.max(0, Math.trunc(Number(additionalDamage) || 0));
  if (isMoM131Version(unit.combatVersion)) {
    // The battle record the port published for this side at the click (`dosCombatUnitViews`),
    // with the click's damage so far pending as regular damage.
    if (!unit.dos || !unit.dos.record) {
      throw new Error('combatHealStateFromUnit: a MoM 1.31 unit reaches combat resolution '
        + 'without the battle record the engine port publishes (`portResolveCards`).');
    }
    return mom131CellState(unit.dos.record,
      [Math.max(0, Math.trunc(Number(additionalDamage) || 0)), 0, 0], unit.dos.lifeStealHeal);
  }
  if (usesDosCombatHealing(unit.combatVersion)) {
    return normalizeDosCombatHealState({
      version: unit.combatVersion,
      figures: unit.figs,
      baseHp: unit.combatBaseHp || unit.hp,
      totalDamage,
      irreversibleDamage: Math.min(baseTotal,
        Math.max(0, Math.trunc(Number(unit.irrecoverableDamage) || 0))),
      undeadDamage: Math.min(baseTotal,
        Math.max(0, Math.trunc(Number(unit.undeadDamage) || 0))),
      extraHits: unit.baseBonusHp,
    });
  }
  return normalizeCombatHealState({
    figures: unit.figs,
    hp: unit.combatBaseHp || unit.hp,
    totalDamage,
    irrecoverableDamage: Math.min(baseTotal,
      Math.max(0, Math.trunc(Number(unit.irrecoverableDamage) || 0))),
    undeadDamage: Math.min(baseTotal,
      Math.max(0, Math.trunc(Number(unit.undeadDamage) || 0))),
    bonusHp: unit.baseBonusHp,
    noHealing: unit.noHealing,
    raceNoHeal: unit.raceNoHeal,
  });
}

// PROVENANCE[pairToHitModifiers]: VERIFIED versions=mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:10:1ff32cf14236f60c8659c472 | Reference docs/DOS reconstructed/unitcalc.c@span:40:7a990661f197312ddc553d16 | Reference docs/DOS reconstructed/combat.c@span:20:cb4fa9e7501e8b1aefe9a152 | Reference docs/DOS reconstructed/combat.c@span:28:50bbe6203a794ed0191be832 | Reference docs/DOS reconstructed/combat.c@span:12:0485456526aaa82ac1801b1c | Reference docs/DOS reconstructed/combat.c@span:17:c3f9b1d6c7b49267895ba012 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:11:b08aaa1432383a78ae466dd0
// STAT-FORMULA[pairToHitModifiers]
function applyPairToHitModifiers(a, b, version) {
  // Invisibility blocks ranged targeting in all versions — a separate, earlier eligibility
  // check. In MoM it additionally costs the attacker 10 percentage points of To Hit unless the
  // attacker has Illusions Immunity, a block CoM 1 replaces with 62 nops:
  // `Reference docs/MoM binary analysis.md`, *Invisibility's To-Hit penalty*.
  const invisIsCoM = isCoMPlusVersion(version);
  const aInvisible = hasAbil(a.abilities, 'invisibility');
  const bInvisible = hasAbil(b.abilities, 'invisibility');
  const aCanSeeB = !bInvisible || hasAbil(a.abilities, 'illusionImmunity');
  const bCanSeeA = !aInvisible || hasAbil(b.abilities, 'illusionImmunity');
  if (!aCanSeeB && !invisIsCoM) {
    a = Object.assign({}, a, {
      toHitMelee: Math.max(0.1, a.toHitMelee - 0.1),
      toHitRtb:   Math.max(0.1, a.toHitRtb - 0.1),
    });
  }
  if (!bCanSeeA && !invisIsCoM) {
    b = Object.assign({}, b, {
      toHitMelee: Math.max(0.1, b.toHitMelee - 0.1),
      toHitRtb:   Math.max(0.1, b.toHitRtb - 0.1),
    });
  }

  return { a, b, aCanSeeB, bCanSeeA };
}

function buildVertigoContext(a, b, version) {
  const isCoM = isCoMPlusVersion(version);
  const aVertigo = hasAbil(a.abilities, 'vertigo')
    && !hasAbil(a.abilities, 'illusionImmunity') && !hasAbil(a.abilities, 'magicImmunity');
  const bVertigo = hasAbil(b.abilities, 'vertigo')
    && !hasAbil(b.abilities, 'illusionImmunity') && !hasAbil(b.abilities, 'magicImmunity');

  return {
    isCoM,
    // F311: nothing of Vertigo is resolution-time state any more. All three of the engine's
    // writes - To Hit, To Block and, on the MoM line, Defense - are recalculation writes, so no
    // Defense projection belongs here: it would re-apply a decrement the record already
    // carries, on a gate of its own.
    aToHitMeleeVert: a.toHitMelee,
    bToHitMeleeVert: b.toHitMelee,
    aToHitRtbVert: a.toHitRtb,
    bToHitRtbVert: b.toHitRtb,
    aVertigoBlockPenalty: 0,
    bVertigoBlockPenalty: 0,
  };
}

function remainingUnitState(unit) {
  const totalHP = unit.figs * unit.hp;
  return {
    totalHP,
    alive: Math.max(0, unit.figs - Math.floor(unit.dmg / unit.hp)),
    remHP: Math.max(0, totalHP - unit.dmg),
  };
}

// Caster.exe keeps conventional ranged, Thrown, Fire Breath and Lightning Breath in
// independent fields. The card still carries the shared slot the modern engine does not have
// for display, but combat must never recover a modern channel from that lossy display value.
function modernAttackUnit(unit, channel) {
  if (!channel) return null;
  const ranged = channel.key === 'ranged';
  return Object.assign({}, unit, {
    rtb: channel.strength,
    baseRtb: channel.baseStrength,
    toHitRtb: channel.toHit,
    rangedType: ranged ? channel.type : 'none',
    thrownType: ranged ? 'none' : channel.type,
  });
}

// The secondary channels of a CoM2/Warlord record, in resolution order. Every modern unit has
// the record, so there is no absent-record arm here: a unit with no secondary attack answers with an empty list, not a missing one.
function modernAttackChannels(unit) {
  return ['lightningBreath', 'fireBreath', 'thrown'].map(key => {
    const attack = unit.modernAttacks[key];
    return attack && attack.strength > 0 ? { key, ...attack } : null;
  }).filter(Boolean);
}

// `defChains` mirrors the value fields: one hover chain per defense sequence this exchange
// actually ran, produced by that run. An attack type the exchange does not make has no value
// here and no chain either, so no histogram can show a step this version never executed.
function buildDefenseContext(a, b, version, needed = null,
  wantChains = false) {
  // Aggregates Vertigo def penalty, Large Shield, Bless (defense half), Elemental Armor,
  // Armor Piercing, Weapon/Missile/Magic/Fire Immunity, Righteousness, and Illusion.
  if (isModernVersion(version) && needed) {
    const defChains = {};
    const defense = (target, attacker, type, active, key) => {
      if (!active) return 0;
      const slot = wantChains ? {} : null;
      const value = computeCasterDefenseForAttack(target, attacker, version, type, slot);
      if (slot) defChains[key] = slot.chain;
      return value;
    };
    const bDefVsA = defense(b, a, 'melee', needed.melee, 'bDefVsA');
    const bDefVsARanged = defense(b, a, 'ranged', needed.ranged,
      'bDefVsARanged');
    const bDefForThrown = defense(b, a, 'thrown', needed.thrown,
      'bDefForThrown');
    const bDefForGaze = defense(b, a, 'gaze', needed.aGaze, 'bDefForGaze');
    const bDefForImm = defense(b, a, 'immolation', needed.aImmolation,
      'bDefForImm');
    const aDefVsB = defense(a, b, 'melee', needed.counter, 'aDefVsB');
    const aDefForGaze = defense(a, b, 'gaze', needed.bGaze, 'aDefForGaze');
    const aDefForImm = defense(a, b, 'immolation', needed.bImmolation,
      'aDefForImm');
    return {
      bDefVsA,
      bDefVsARanged,
      bDefForThrown,
      bDefForGaze,
      bDefForImm,
      aDefVsB,
      aDefForGaze,
      aDefForImm,
      defChains,
    };
  }

  const bProfileChains = wantChains ? {} : null;
  const aProfileChains = wantChains ? {} : null;
  const bDefProfile = computeDefenseProfile(b, a, version, bProfileChains);
  const aDefProfile = computeDefenseProfile(a, b, version, aProfileChains);
  return {
    bDefProfile,
    aDefProfile,
    bDefVsA: bDefProfile.vsMelee,
    bDefVsARanged: bDefProfile.vsRanged,
    bDefForThrown: bDefProfile.vsThrown,
    bDefForGaze: bDefProfile.vsGaze,
    bDefForImm: bDefProfile.vsImmolation,
    aDefVsB: aDefProfile.vsMelee,
    aDefForGaze: aDefProfile.vsGaze,
    aDefForImm: aDefProfile.vsImmolation,
    defChains: wantChains ? {
      bDefVsA: bProfileChains.vsMelee,
      bDefVsARanged: bProfileChains.vsRanged,
      bDefForThrown: bProfileChains.vsThrown,
      bDefForGaze: bProfileChains.vsGaze,
      bDefForImm: bProfileChains.vsImmolation,
      aDefVsB: aProfileChains.vsMelee,
      aDefForGaze: aProfileChains.vsGaze,
      aDefForImm: aProfileChains.vsImmolation,
    } : {},
  };
}

// STAT-FORMULA[resolutionToBlockContext]
// PROVENANCE[resolutionToBlockContext]: VERIFIED versions=mom_cp_1.60.00,com_6.08,com2_1.05.11,com2_warlord_1.5.12.9; sources=Reference docs/DOS reconstructed/unitcalc.c@span:13:988ef64cd77214c23cb77397 | Reference docs/DOS reconstructed/combat.c@span:22:f1bd863bb2e19d690ca89983 | Reference docs/DOS reconstructed/combat.c@span:17:168e451097f43626bf9c9d57 | Reference docs/DOS reconstructed/combat.c@span:13:ee0ffb0fdc5af4e30c63a285 | Reference docs/Caster binary/Combat.ResolutionHelpers.pas@span:12:08b392da258c1aa5831668e7 | Reference docs/Caster binary/Units.RecalculateUnits.pas@span:6:34f14a18e857be474ba8f10a | Reference docs/Caster binary/Combat.ApplyAttack.pas@span:8:ede4f7dc06908e75ecaa412b | Reference docs/Caster binary/Combat.ApplyAttack.pas@span:4:2cb725296f6895640edcf211 | TABLE=Reference docs/Script source/CoM2 1.05.11 base/MODDING.INI@span:1:ce6c3e49e9933d68f63f9666 | TABLE=Reference docs/Script source/Warlord 1.5.12.9/MODDING.INI@span:1:ce6c3e49e9933d68f63f9666
function buildToBlockContext(a, b, aVertigoBlockPenalty, bVertigoBlockPenalty, version) {
  // Both -10pp arms are version-scoped, so a missing version would silently disable both rather
  // than gate them — the invented default this gating exists to remove.
  if (!version) {
    throw new Error('buildToBlockContext: version is required to scope Eldritch Weapon and '
      + 'Mystic Surge.');
  }
  // Eldritch Weapon: -10pp to defender's toBlock on melee, thrown, and missile ranged attacks.
  // Mystic Surge: -10pp to opponent's To Block on all conventional attacks.
  // One engine write, two named effects: MoM's bit 0x00200000 is Eldritch Weapon and CoM 1's is
  // Mystic Surge, so exactly one of these pairs can be live in any version and CoM 1 reaches the
  // reduction through Mystic Surge (`COMBAT_VERSION_SCOPES`, `steps.js`).
  const aEW = eldritchWeaponActiveForUnit(a.abilities, version);
  const bEW = eldritchWeaponActiveForUnit(b.abilities, version);
  const mysticSurgeLive = combatEffectInVersion('resolution:mysticSurge', version);
  const aMysticSurge = mysticSurgeLive && hasAbil(a.abilities, 'mysticSurge');
  const bMysticSurge = mysticSurgeLive && hasAbil(b.abilities, 'mysticSurge');
  const bToBlockConventional = Math.max(0, b.toBlock - bVertigoBlockPenalty);
  const aToBlockConventional = Math.max(0, a.toBlock - aVertigoBlockPenalty);
  const bToBlockVsAAll = aMysticSurge ? Math.max(0, bToBlockConventional - 0.10) : bToBlockConventional;
  const aToBlockVsBAll = bMysticSurge ? Math.max(0, aToBlockConventional - 0.10) : aToBlockConventional;

  const modernProfile = chance => isModernVersion(version)
    ? { chance, capDice: 15, cappedChance: 0.30 }
    : chance;
  return {
    bToBlockConventional: modernProfile(bToBlockConventional),
    aToBlockConventional: modernProfile(aToBlockConventional),
    bToBlockVsAAll: modernProfile(bToBlockVsAAll),
    aToBlockVsBAll: modernProfile(aToBlockVsBAll),
    bToBlockVsAMelee: modernProfile(aEW ? Math.max(0, bToBlockVsAAll - 0.10) : bToBlockVsAAll),
    bToBlockVsAThrEW: modernProfile((aEW && a.thrownType === 'thrown') ? Math.max(0, bToBlockVsAAll - 0.10) : bToBlockVsAAll),
    bToBlockVsARangedEW: modernProfile((aEW && a.rangedType === 'missile') ? Math.max(0, bToBlockVsAAll - 0.10) : bToBlockVsAAll),
    aToBlockVsBMelee: modernProfile(bEW ? Math.max(0, aToBlockVsBAll - 0.10) : aToBlockVsBAll),
  };
}

function buildWallOfFirePhase(active, params) {
  if (!active) return null;
  const {
    wofSpell,
    wofStr,
    wofToHit,
    wofSingleFigure,
    aDefForImm,
    aToBlock,
    aHP,
    aInvulnBonus,
    aAbilities,
    amplifiedDamage,
    version,
  } = params;

  // A MoM 1.31 burn is `Check_Wall_Of_Fire_Attack`'s Fireball call, ported up to its rolls, on
  // the attacker's record as the cell carries it, and its `BU_ApplyDamage` applies the damage to
  // that record at once (131:0x9EE79; `mom131CellApplyDamage`, `engine.js`).
  if (wofSpell) {
    return {
      kind: 'damage',
      source: 'a',
      target: 'a',
      consumesFear: false,
      appliesToRecord: true,
      compute: (_sAlive, _tAlive, _cap, _fearDist, context = {}) => ({
        dist: dosSpellDamageDist(wofSpell, context.targetState), lifeStealEV: 0 }),
    };
  }
  // Wall of Fire damage to A using A's defense profile vs immolation. Touch-free.
  // Warlord makes one non-Area spill-capable attack; all other versions use Area iterations.
  return {
    kind: 'damage',
    source: 'a',
    target: 'a',
    consumesFear: false,
    compute: (_sAlive, tAlive, cap) => {
      if (tAlive <= 0 || cap <= 0) return { dist: [1], lifeStealEV: 0 };
      const targetFigs = wofSingleFigure ? 1 : tAlive;
      return {
        dist: calcDamageSpellDist(targetFigs, wofStr, wofToHit, aDefForImm, aToBlock,
          aHP, aInvulnBonus, null, woundedTopFigHP(cap, aHP), version, aAbilities,
          !wofSingleFigure, false, amplifiedDamage),
        lifeStealEV: 0,
      };
    },
  };
}

function buildThrownPhase(active, params) {
  if (!active) return null;
  const {
    a,
    b,
    aDoomsB,
    aBlackSleep,
    aToHitRtbVert,
    bDefForThrown,
    bToBlockVsAThrEW,
    bInvulnBonus,
    bBlurChance,
    blurBuggy,
    isCoM2,
    aMinDamageFromHits,
    aImmWithThrown,
    aImmSpell = null,
    immStr,
    bDefForImm,
    bToBlockVsAAll,
    aPoisonStrT,
    aPoisonFailT,
    aStoningFailT,
    aDeathTouchFailT,
    aDispelEvilFailT,
    aExorciseFailT,
    aDestructionFailT,
    aLifeStealModT,
    lifeStealRes,
    aTouchPlacedT,
    aHaste,
    version,
  } = params;

  // Thrown / breath: A->B, fires before melee. Touch attacks fold in. Haste self-convolves.
  return {
    kind: 'damage',
    source: 'a',
    target: 'b',
    consumesFear: false,
    compute: (sAlive, tAlive, cap, _fearDist, context = {}) => {
      const tgt = cellTarget(b, context);
      if (sAlive <= 0 || (cap <= 0 && callSkipsSpentTarget(context.targetState)) || aBlackSleep) {
        return { dist: [1], lifeStealEV: 0 };
      }
      const tFigs = callTargetFigures(tAlive, context.targetState);
      let dist = a.rtb > 0
        ? (aDoomsB ? calcDoomDist(sAlive, a.rtb)
          : calcTotalDamageDist(sAlive, a.rtb, aToHitRtbVert, bDefForThrown, bToBlockVsAThrEW, tgt.hp, bInvulnBonus, bBlurChance, blurBuggy,
              isCoM2 ? woundedTopFigHP(cap, tgt.hp) : undefined, aMinDamageFromHits))
        : [1];
      const aImmTDist = !(aImmWithThrown && tFigs > 0) ? null
        : aImmSpell ? dosSpellDamageDist(aImmSpell, context.targetState)
        : calcDamageSpellDist(tAlive, immStr, a.toHitImmolation, bDefForImm,
          bToBlockVsAAll, tgt.hp, bInvulnBonus, aMinDamageFromHits,
          woundedTopFigHP(cap, tgt.hp), version, b.abilities);
      const touchSpec = {
        poisonStr: aPoisonStrT, poisonFail: aPoisonFailT,
        stoningFail: aStoningFailT,
        deathTouchFail: aDeathTouchFailT,
        dispelEvilFail: aDispelEvilFailT,
        exorciseFail: aExorciseFailT,
        destructionFail: aDestructionFailT,
        targetHP: tgt.hp,
        lifeStealMod: aLifeStealModT, lifeStealRes,
        placed: aTouchPlacedT,
        immDist: aImmTDist,
        bloodsucker: hasAbil(a.abilities, 'bloodSucker'),
        sourceState: context.sourceState || combatHealStateFromUnit(a),
        version,
      };
      let t = convolveTouchAttacks(dist, sAlive, touchSpec);
      if (aHaste) t = repeatTouchAttack(t, dist, sAlive, touchSpec);
      return t;
    },
  };
}

function buildMeleePhase(params) {
  const {
    a,
    b,
    aImmWithMelee,
    aImmSpell = null,
    immStr,
    bDefForImm,
    bToBlockVsAAll,
    bInvulnBonus,
    aMinDamageFromHits,
    aFearForCell,
    aFearProbability,
    aDoomsB,
    aBlackSleep,
    aMeleeAtkVsB,
    aToHitMeleeVert,
    bDefVsA,
    bToBlockVsAMelee,
    aPoisonStrM,
    aPoisonFailM,
    aStoningFailM,
    aDeathTouchFailM,
    aDispelEvilFailM,
    aExorciseFailM,
    aDestructionFailM,
    aLifeStealModM,
    lifeStealRes,
    aTouchPlacedM,
    bBlurChance,
    blurBuggy,
    aHaste,
    isCoM2,
    version,
  } = params;

  return {
    kind: 'damage',
    source: 'a',
    target: 'b',
    consumesFear: false,
    compute: (sAlive, tAlive, cap, _fearDist, context = {}) => {
      const tgt = cellTarget(b, context);
      const tFigs = callTargetFigures(tAlive, context.targetState);
      const fearD = aFearForCell(sAlive, tFigs);
      // ApplyAttack sets a Black-Sleeping source's caller-supplied `figs := 0` before its Cause
      // Fear loop (`Reference docs/Caster binary/Combat.ApplyAttack.R5.2a-b.evidence.md`,
      // `$005B19D6`). A dead target does not suppress the call or that loop; only zero source
      // figures do, so cap=0 still carries a real feared-count sample.
      const firstFearedDist = aBlackSleep ? [1] : fearedCountDist(fearD, sAlive);
      if (sAlive <= 0 || (cap <= 0 && callSkipsSpentTarget(context.targetState))
          || (isCoM2 && aBlackSleep)) {
        return { dist: [1], lifeStealEV: 0,
        fearSamples: aHaste
          ? [firstFearedDist, firstFearedDist]
          : [firstFearedDist] };
      }
      const aImmMDist = !(aImmWithMelee && tFigs > 0) ? null
        : aImmSpell ? dosSpellDamageDist(aImmSpell, context.targetState)
        : calcDamageSpellDist(tAlive, immStr, a.toHitImmolation, bDefForImm,
          bToBlockVsAAll, tgt.hp, bInvulnBonus, aMinDamageFromHits,
          woundedTopFigHP(cap, tgt.hp), version, b.abilities);
      const o = calcMeleeTouchOutcome(fearD, sAlive, aDoomsB, aBlackSleep ? 0 : applyRage(aMeleeAtkVsB, a, sAlive), aToHitMeleeVert,
        bDefVsA, bToBlockVsAMelee, tgt.hp, cap,
        aPoisonStrM, aPoisonFailM, aStoningFailM, aDeathTouchFailM, aDispelEvilFailM, aExorciseFailM, aDestructionFailM, aLifeStealModM, lifeStealRes,
        aImmMDist, bInvulnBonus, bBlurChance, blurBuggy, aHaste,
        isCoM2 ? woundedTopFigHP(cap, tgt.hp) : undefined,
        aMinDamageFromHits, hasAbil(a.abilities, 'bloodSucker'), version,
        context.sourceState || combatHealStateFromUnit(a),
        isCoM2 ? aFearProbability : null, aTouchPlacedM);
      return { ...o, dist: o.damageDist,
        fearSamples: aHaste
          ? [firstFearedDist,
            aBlackSleep ? [1] : (o.repeatFearedDist || firstFearedDist)]
          : [firstFearedDist] };
    },
  };
}

function buildCounterPhase(params) {
  const {
    a,
    b,
    bImmWithMelee,
    bImmSpell = null,
    immStr,
    aDefForImm,
    aToBlockVsBAll,
    aInvulnBonus,
    bMinDamageFromHits,
    bFearForCell,
    bDoomsA,
    bBlackSleep,
    bMeleeAtkVsA,
    bToHitMeleeVert,
    aDefVsB,
    aToBlockVsBMelee,
    bPoisonStrM,
    bPoisonFailM,
    bStoningFailM,
    bDeathTouchFailM,
    bDispelEvilFailM,
    bExorciseFailM,
    bDestructionFailM,
    bLifeStealModM,
    lifeStealRes,
    bTouchPlacedM,
    aBlurChance,
    blurBuggy,
    bCounterHaste,
    isCoM2,
    version,
  } = params;

  return {
    kind: 'damage',
    source: 'b',
    target: 'a',
    consumesFear: false,
    compute: (sAlive, tAlive, cap, _fearDist, context = {}) => {
      const tgt = cellTarget(a, context);
      const fearD = bFearForCell(sAlive);
      const fearedDist = bBlackSleep ? [1] : fearedCountDist(fearD, sAlive);
      if (sAlive <= 0 || (cap <= 0 && callSkipsSpentTarget(context.targetState))
          || (isCoM2 && bBlackSleep)) {
        return { dist: [1], lifeStealEV: 0, fearSamples: [fearedDist] };
      }
      const bImmMDist = !(bImmWithMelee && callTargetFigures(tAlive, context.targetState) > 0)
        ? null
        : bImmSpell ? dosSpellDamageDist(bImmSpell, context.targetState)
        : calcDamageSpellDist(tAlive, immStr, b.toHitImmolation, aDefForImm,
          aToBlockVsBAll, tgt.hp, aInvulnBonus, bMinDamageFromHits,
          woundedTopFigHP(cap, tgt.hp), version, a.abilities);
      const o = calcMeleeTouchOutcome(fearD, sAlive, bDoomsA, bBlackSleep ? 0 : applyRage(bMeleeAtkVsA, b, sAlive), bToHitMeleeVert,
        aDefVsB, aToBlockVsBMelee, tgt.hp, cap,
        bPoisonStrM, bPoisonFailM, bStoningFailM, bDeathTouchFailM, bDispelEvilFailM, bExorciseFailM, bDestructionFailM, bLifeStealModM, lifeStealRes,
        bImmMDist, aInvulnBonus, aBlurChance, blurBuggy, bCounterHaste,
        isCoM2 ? woundedTopFigHP(cap, tgt.hp) : undefined,
        bMinDamageFromHits, hasAbil(b.abilities, 'bloodSucker'), version,
        context.sourceState || combatHealStateFromUnit(b), null, bTouchPlacedM);
      return { ...o, dist: o.damageDist, fearSamples: [fearedDist] };
    },
  };
}

function buildFirstStrikeComputes(params) {
  const {
    a,
    b,
    aImmWithMelee,
    aImmSpell = null,
    immStr,
    bDefForImm,
    bToBlockVsAAll,
    bInvulnBonus,
    aMinDamageFromHits,
    aFearForCell,
    aDoomsB,
    aBlackSleep,
    aMeleeAtkVsB,
    aToHitMeleeVert,
    bDefVsA,
    bToBlockVsAMelee,
    aPoisonStrM,
    aPoisonFailM,
    aStoningFailM,
    aDeathTouchFailM,
    aDispelEvilFailM,
    aExorciseFailM,
    aDestructionFailM,
    aLifeStealModM,
    lifeStealRes,
    aTouchPlacedM,
    bBlurChance,
    blurBuggy,
    isCoM2,
    version,
  } = params;

  // All three FS-block strike computes are the same single A→B melee strike
  // (no doubleStrike — the FS block sequences strikes itself); they differ only
  // in which fear distribution applies. `fearFor` maps (sAlive, tAlive) to the
  // fear PMF over A's unfeared count, or null for no fear.
  const makeAStrike = (fearFor) => (sAlive, tAlive, cap, _fearDist, context = {}) => {
    const tgt = cellTarget(b, context);
    const tFigs = callTargetFigures(tAlive, context.targetState);
    const fearDist = fearFor(sAlive, tFigs);
    const fearedDist = aBlackSleep ? [1] : fearedCountDist(fearDist, sAlive);
    if (sAlive <= 0 || (cap <= 0 && callSkipsSpentTarget(context.targetState))
        || (isCoM2 && aBlackSleep)) {
      return { dist: [1], lifeStealEV: 0, fearSamples: [fearedDist] };
    }
    const aImmMDist = !(aImmWithMelee && tFigs > 0) ? null
      : aImmSpell ? dosSpellDamageDist(aImmSpell, context.targetState)
      : calcDamageSpellDist(tAlive, immStr, a.toHitImmolation, bDefForImm,
        bToBlockVsAAll, tgt.hp, bInvulnBonus, aMinDamageFromHits,
        woundedTopFigHP(cap, tgt.hp), version, b.abilities);
    const o = calcMeleeTouchOutcome(fearDist, sAlive, aDoomsB, aBlackSleep ? 0 : applyRage(aMeleeAtkVsB, a, sAlive), aToHitMeleeVert,
      bDefVsA, bToBlockVsAMelee, tgt.hp, cap,
      aPoisonStrM, aPoisonFailM, aStoningFailM, aDeathTouchFailM, aDispelEvilFailM, aExorciseFailM, aDestructionFailM, aLifeStealModM, lifeStealRes,
      aImmMDist, bInvulnBonus, bBlurChance, blurBuggy, false /* doubleStrike */,
      isCoM2 ? woundedTopFigHP(cap, tgt.hp) : undefined,
      aMinDamageFromHits, hasAbil(a.abilities, 'bloodSucker'), version,
      context.sourceState || combatHealStateFromUnit(a), null, aTouchPlacedM);
    return { ...o, dist: o.damageDist, fearSamples: [fearedDist] };
  };

  return {
    // FS strike: the full A-side fear. MoM 1.31's First Strike block takes its feared count
    // from `BU_CauseFear(attacker, defender)` before the strike (131:0x996CA), so the self-fear
    // bug (aFearBug) reaches it as it reaches the ordinary melee.
    // Used for both no-Haste FS and FS+Haste FS strike.
    fsStrikeCompute: makeAStrike((sAlive, tAlive) => aFearForCell(sAlive, tAlive)),
    // Hasted 2nd strike: full A-side fear (aFearForCell, includes aFearBug).
    secondStrikeCompute: makeAStrike((sAlive, tAlive) => aFearForCell(sAlive, tAlive)),
    // No-fear strike: caller passes in k_a as sAlive (fear pre-sampled). Used when
    // DOS FS+Haste can share one pre-sampled fear count across both strikes.
    aStrikeNoFear: makeAStrike(() => null),
  };
}

function buildAttackerGazePhase(active, params) {
  if (!active) return null;
  const {
    a,
    b,
    aStoningGazeActiveP,
    aStoningGazeReaches: aStoningGazeCallReaches,
    aDeathGazeActiveP,
    aStoningGazeFailP,
    aDeathGazeFailP,
    aGazeDoomStrP,
    bDefForGaze,
    bInvulnBonus,
    bBlurChance,
    blurBuggy,
    isCoM2,
    bBlackSleep,
    bToBlockVsAAll,
    aMinDamageFromHits,
    aImmWithGaze,
    aImmSpell = null,
    immStr,
    bDefForImm,
    aPoisonWithGaze,
    aPoisonStrG_raw,
    aPoisonFailG,
    aStoningWithGaze,
    aStoningFailG,
    aDeathTouchWithGaze,
    aDeathTouchFailG,
    aDispelEvilWithGaze,
    aDispelEvilFailG,
    aExorciseWithGaze,
    aDestructionWithGaze,
    aTouchPlacedG,
    aExorciseFailG,
    aDestructionFailG,
    aLifeStealWithGaze,
    aLifeStealModG,
    lifeStealRes,
    version,
  } = params;

  // Attacker gaze A->B. Source = A's surviving figs; target = B.
  return {
    kind: 'damage',
    source: 'a',
    target: 'b',
    consumesFear: false,
    compute: (sAlive, tAlive, cap, _fearDist, context = {}) => {
      const tgt = cellTarget(b, context);
      if (sAlive <= 0 || cap <= 0) return { dist: [1], lifeStealEV: 0 };
      if (isCoM2) {
        const steps = [];
        let dispelEvilPending = aDispelEvilWithGaze ? aDispelEvilFailG : 0;
        const nextGazeSpec = (extra = {}) => {
          const spec = { ...commonSpec, dispelEvilFail: dispelEvilPending, ...extra };
          dispelEvilPending = 0;
          return spec;
        };
        const commonSpec = {
          poisonStr: 0, poisonFail: 0, stoningFail: 0, deathTouchFail: 0,
          dispelEvilFail: 0, exorciseFail: 0, destructionFail: 0,
          targetHP: tgt.hp, lifeStealMod: null, lifeStealRes,
          // A modern gaze is its own ApplyAttack call and types 6..8 jump past every rider
          // block, so it places none: only the gaze's own damage draws a histogram.
          placed: aTouchPlacedG,
          immDist: null, bloodsucker: hasAbil(a.abilities, 'bloodSucker'), version,
        };
        if (aStoningGazeActiveP) {
          steps.push((remaining, stepAlive) => ({
            dist: buildGazeDist(a, tgt, stepAlive, Math.max(0, Math.ceil(remaining / tgt.hp)),
              remaining, aStoningGazeFailP, 0, 0, bDefForGaze, bInvulnBonus,
              bBlurChance, blurBuggy, woundedTopFigHP(remaining, tgt.hp), false,
              bToBlockVsAAll, aMinDamageFromHits),
            atkFigs: stepAlive,
            spec: nextGazeSpec({ baseDamageCategory: 'irrecoverableDamage' }),
          }));
        }
        if (aDeathGazeActiveP) {
          steps.push((remaining, stepAlive) => ({
            dist: buildGazeDist(a, tgt, stepAlive, Math.max(0, Math.ceil(remaining / tgt.hp)),
              remaining, 0, aDeathGazeFailP, 0, bDefForGaze, bInvulnBonus,
              bBlurChance, blurBuggy, woundedTopFigHP(remaining, tgt.hp), false,
              bToBlockVsAAll, aMinDamageFromHits),
            atkFigs: stepAlive,
            spec: nextGazeSpec(),
          }));
        }
        if (aGazeDoomStrP > 0) {
          steps.push((remaining, stepAlive) => ({
            dist: buildGazeDist(a, tgt, stepAlive, Math.max(0, Math.ceil(remaining / tgt.hp)),
              remaining, 0, 0, aGazeDoomStrP, bDefForGaze, bInvulnBonus,
              bBlurChance, blurBuggy, woundedTopFigHP(remaining, tgt.hp), bBlackSleep,
              bToBlockVsAAll, aMinDamageFromHits),
            atkFigs: 1,
            spec: nextGazeSpec(),
          }));
        }
        return sequenceTouchApplyAttacks(steps, cap,
          context.sourceState || combatHealStateFromUnit(a));
      }
      // DOS only — the modern branch returned above. The DOS doom assignment sits inside the
      // per-figure loop, so MoM's doom damage scales with the attacker's figure count where
      // CoM2 and Warlord deliberately do not: `Reference docs/MoM binary analysis.md`,
      // *Gaze attacks: one slot, two figure bounds, and a realm*.
      // The stoning kill leaves the base distribution: it is the one part of a DOS gaze that
      // writes `local_damage[2]` (`combat.c:4419`), so it rides the touch channel with its own
      // bucket and its own histogram while the physical component, the doom damage and the
      // death kill stay on the base as regular damage. The two loops are still counted over
      // the same unreduced `tAlive` — nothing between them reduces `Cur_Figures`
      // (`combat.c`, `BU_ProcessAttack`) —
      // which is why this is not sequenced the way the modern arm above is.
      let dist = buildGazeDist(a, tgt, sAlive, tAlive, cap, 0, aDeathGazeFailP, aGazeDoomStrP, bDefForGaze, bInvulnBonus, bBlurChance, blurBuggy,
        isCoM2 ? woundedTopFigHP(cap, tgt.hp) : undefined, bBlackSleep, bToBlockVsAAll, aMinDamageFromHits, sAlive);
      // Placement, not landing: the stoning loop is skipped outright when the target carries
      // Stoning Immunity (`0x99D8F`) or Magic Immunity, whose gate at `0x99D3F` jumps past both
      // kill loops. A MoM 1.31 gaze call lists the loop only where it reaches its rolls
      // (`dosGazeKillParams`); the other DOS builds test the two immunities here. A skipped block
      // emits no histogram; a roll that is made and cannot succeed still emits one, at 0.
      const aStoningGazeReaches = !!aStoningGazeActiveP && (aStoningGazeCallReaches === null
        ? stoningTouchReachesRoll(b.abilities) : aStoningGazeCallReaches);
      const aStoningGazeKillDist = aStoningGazeReaches
        ? buildGazeKillDist(tgt, tAlive, cap, aStoningGazeFailP) : null;
      const aImmGDist = !(aImmWithGaze && tAlive > 0) ? null
        : aImmSpell ? dosSpellDamageDist(aImmSpell, context.targetState)
        : calcDamageSpellDist(tAlive, immStr, a.toHitImmolation, bDefForImm,
          bToBlockVsAAll, tgt.hp, bInvulnBonus, aMinDamageFromHits,
          woundedTopFigHP(cap, tgt.hp), version, b.abilities);
      const t = convolveTouchAttacks(dist, sAlive, {
        poisonStr: aPoisonWithGaze ? aPoisonStrG_raw : 0, poisonFail: aPoisonFailG,
        stoningFail: aStoningWithGaze ? aStoningFailG : 0,
        deathTouchFail: aDeathTouchWithGaze ? aDeathTouchFailG : 0,
        dispelEvilFail: aDispelEvilWithGaze ? aDispelEvilFailG : 0,
        exorciseFail: aExorciseWithGaze ? aExorciseFailG : 0,
        destructionFail: aDestructionWithGaze ? aDestructionFailG : 0,
        targetHP: tgt.hp,
        lifeStealMod: aLifeStealWithGaze ? aLifeStealModG : null, lifeStealRes,
        stoningGazeDist: aStoningGazeKillDist,
        placed: { ...aTouchPlacedG, stoningGaze: aStoningGazeReaches },
        immDist: aImmGDist,
        bloodsucker: hasAbil(a.abilities, 'bloodSucker'),
        sourceState: context.sourceState || combatHealStateFromUnit(a),
        version,
      });
      return t;
    },
  };
}

function buildDefenderGazePhase(active, params) {
  if (!active) return null;
  const {
    a,
    b,
    bStoningGazeActiveP,
    bStoningGazeReaches: bStoningGazeCallReaches,
    bDeathGazeActiveP,
    bStoningGazeFailP,
    bDeathGazeFailP,
    bGazeDoomStrP,
    aDefForGaze,
    aInvulnBonus,
    aBlurChance,
    blurBuggy,
    isCoM2,
    aBlackSleep,
    aToBlockVsBAll,
    bMinDamageFromHits,
    bImmWithGaze,
    bImmSpell = null,
    immStr,
    aDefForImm,
    bPoisonWithGaze,
    bPoisonStrG_raw,
    bPoisonFailG,
    bStoningWithGaze,
    bStoningFailG,
    bDeathTouchWithGaze,
    bDeathTouchFailG,
    bDispelEvilWithGaze,
    bDispelEvilFailG,
    bExorciseWithGaze,
    bDestructionWithGaze,
    bTouchPlacedG,
    bExorciseFailG,
    bDestructionFailG,
    bLifeStealWithGaze,
    bLifeStealModG,
    lifeStealRes,
    version,
  } = params;

  // Defender gaze B->A.
  return {
    kind: 'damage',
    source: 'b',
    target: 'a',
    consumesFear: false,
    compute: (sAlive, tAlive, cap, _fearDist, context = {}) => {
      const tgt = cellTarget(a, context);
      if (sAlive <= 0 || cap <= 0) return { dist: [1], lifeStealEV: 0 };
      if (isCoM2) {
        const steps = [];
        let dispelEvilPending = bDispelEvilWithGaze ? bDispelEvilFailG : 0;
        const nextGazeSpec = (extra = {}) => {
          const spec = { ...commonSpec, dispelEvilFail: dispelEvilPending, ...extra };
          dispelEvilPending = 0;
          return spec;
        };
        const commonSpec = {
          poisonStr: 0, poisonFail: 0, stoningFail: 0, deathTouchFail: 0,
          dispelEvilFail: 0, exorciseFail: 0, destructionFail: 0,
          targetHP: tgt.hp, lifeStealMod: null, lifeStealRes,
          // A modern gaze is its own ApplyAttack call and types 6..8 jump past every rider
          // block, so it places none: only the gaze's own damage draws a histogram.
          placed: bTouchPlacedG,
          immDist: null, bloodsucker: hasAbil(b.abilities, 'bloodSucker'), version,
        };
        if (bStoningGazeActiveP) {
          steps.push((remaining, stepAlive) => ({
            dist: buildGazeDist(b, tgt, stepAlive, Math.max(0, Math.ceil(remaining / tgt.hp)),
              remaining, bStoningGazeFailP, 0, 0, aDefForGaze, aInvulnBonus,
              aBlurChance, blurBuggy, woundedTopFigHP(remaining, tgt.hp), false,
              aToBlockVsBAll, bMinDamageFromHits),
            atkFigs: stepAlive,
            spec: nextGazeSpec({ baseDamageCategory: 'irrecoverableDamage' }),
          }));
        }
        if (bDeathGazeActiveP) {
          steps.push((remaining, stepAlive) => ({
            dist: buildGazeDist(b, tgt, stepAlive, Math.max(0, Math.ceil(remaining / tgt.hp)),
              remaining, 0, bDeathGazeFailP, 0, aDefForGaze, aInvulnBonus,
              aBlurChance, blurBuggy, woundedTopFigHP(remaining, tgt.hp), false,
              aToBlockVsBAll, bMinDamageFromHits),
            atkFigs: stepAlive,
            spec: nextGazeSpec(),
          }));
        }
        if (bGazeDoomStrP > 0) {
          steps.push((remaining, stepAlive) => ({
            dist: buildGazeDist(b, tgt, stepAlive, Math.max(0, Math.ceil(remaining / tgt.hp)),
              remaining, 0, 0, bGazeDoomStrP, aDefForGaze, aInvulnBonus,
              aBlurChance, blurBuggy, woundedTopFigHP(remaining, tgt.hp), aBlackSleep,
              aToBlockVsBAll, bMinDamageFromHits),
            atkFigs: 1,
            spec: nextGazeSpec(),
          }));
        }
        return sequenceTouchApplyAttacks(steps, cap,
          context.sourceState || combatHealStateFromUnit(b));
      }
      // DOS only — the modern branch returned above; `sAlive` is the gazing defender's figures.
      // Same split as the attacker arm: the stoning kill is the gaze's irreversible half and
      // rides the touch channel, over the same unreduced `tAlive` the death loop reads.
      let dist = buildGazeDist(b, tgt, sAlive, tAlive, cap, 0, bDeathGazeFailP, bGazeDoomStrP, aDefForGaze, aInvulnBonus, aBlurChance, blurBuggy,
        isCoM2 ? woundedTopFigHP(cap, tgt.hp) : undefined, aBlackSleep, aToBlockVsBAll, bMinDamageFromHits, sAlive);
      // Same placement gate as the attacker arm: an immunity that skips the loop emits no key.
      const bStoningGazeReaches = !!bStoningGazeActiveP && (bStoningGazeCallReaches === null
        ? stoningTouchReachesRoll(a.abilities) : bStoningGazeCallReaches);
      const bStoningGazeKillDist = bStoningGazeReaches
        ? buildGazeKillDist(tgt, tAlive, cap, bStoningGazeFailP) : null;
      const bImmGDist = !(bImmWithGaze && tAlive > 0) ? null
        : bImmSpell ? dosSpellDamageDist(bImmSpell, context.targetState)
        : calcDamageSpellDist(tAlive, immStr, b.toHitImmolation, aDefForImm,
          aToBlockVsBAll, tgt.hp, aInvulnBonus, bMinDamageFromHits,
          woundedTopFigHP(cap, tgt.hp), version, a.abilities);
      const t = convolveTouchAttacks(dist, sAlive, {
        poisonStr: bPoisonWithGaze ? bPoisonStrG_raw : 0, poisonFail: bPoisonFailG,
        stoningFail: bStoningWithGaze ? bStoningFailG : 0,
        deathTouchFail: bDeathTouchWithGaze ? bDeathTouchFailG : 0,
        dispelEvilFail: bDispelEvilWithGaze ? bDispelEvilFailG : 0,
        exorciseFail: bExorciseWithGaze ? bExorciseFailG : 0,
        destructionFail: bDestructionWithGaze ? bDestructionFailG : 0,
        targetHP: tgt.hp,
        lifeStealMod: bLifeStealWithGaze ? bLifeStealModG : null, lifeStealRes,
        stoningGazeDist: bStoningGazeKillDist,
        placed: { ...bTouchPlacedG, stoningGaze: bStoningGazeReaches },
        immDist: bImmGDist,
        bloodsucker: hasAbil(b.abilities, 'bloodSucker'),
        sourceState: context.sourceState || combatHealStateFromUnit(b),
        version,
      });
      return t;
    },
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
