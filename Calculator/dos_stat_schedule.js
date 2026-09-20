// DOS invocation positions for the source steps already represented by the calculator.
// F277.1's complete 50/37-key census is a classification, not cast admission coverage.
// Future cast migrations supply source masks; this module never treats a request as a flag.
// A string names the carrier in UNIT_ENCHANTMENT_FIELDS, the one home for its DOS
// mask and version scope. Numeric entries are schedule-only sources not in that map yet.
const DOS_SPECIALS_FLAGS = Object.freeze({
  'guardianWind:enchantment': 'guardianWind', trueSight: 'trueSight', endurance: 'endurance',
  'invulnerability:weaponImmunity': 'invulnerability',
  bloodLust: 4, berserk: 4, animated: 'animated', blackChannels: 'blackChannels',
  'blackChannels:race': 'blackChannels', flameBlade: 'flameBlade', lionheart: 'lionheart',
  ironSkin: 'ironSkin', stoneSkin: 'stoneSkin', landLinking: 'landLinking',
  mysticSurge: 0x00200000, 'mysticSurge:race': 0x00200000,
  holyArmor: 'holyArmor', focusMagic: 'focusMagic', orihalcon: 0x08000000,
  giantStrength: 'giantStrength',
});
function dosSpecialsFlag(key, version) {
  const source = DOS_SPECIALS_FLAGS[key];
  if (source === undefined) return null;
  if (typeof source === 'number') return source;
  return unitEnchantmentFieldFor(source, version)?.dos ?? null;
}
const DOS_SPECIALS_MUTATIONS = Object.freeze({
  'chaosChannels:armor': 4, 'chaosChannels:armor:race': 4,
  'chaosChannels:flight': 8, 'chaosChannels:fireBreath': 16,
  'chaosChannels:fireBreath:race': 16,
});

// Each region is source order within its version, including calls which the old flat
// list could not express. HP portions of level/Black Channels/Lion Heart are split below.
const DOS_STAT_SCHEDULES = Object.freeze({
  'mom_1.31': Object.freeze({
    constructorMask: ['weapon', 'chaosSurge'],
    constructorAfter: [],
    battlefieldBeforeMutation: ['nodeAura'],
    battlefieldBeforeMask: ['highPrayer', 'prayer', 'trueLight', 'darkness', 'metalFires',
      'warpReality', 'blackPrayer', 'vertigo', 'weakness', 'mindStorm'],
    battlefieldAfter: ['warpAttack', 'warpDefense', 'warpResist', 'shatter'],
  }),
  'mom_cp_1.60.00': Object.freeze({
    constructorMask: ['weapon', 'chaosSurge'],
    constructorAfter: [],
    battlefieldBeforeMutation: ['nodeAura', 'highPrayer', 'prayer', 'trueLight', 'darkness', 'metalFires'],
    battlefieldBeforeMask: ['warpReality', 'blackPrayer', 'vertigo', 'weakness', 'mindStorm'],
    battlefieldAfter: ['warpAttack', 'warpDefense', 'warpResist', 'shatter'],
  }),
  'com_6.08': Object.freeze({
    constructorMask: ['weapon'],
    constructorAfter: ['chaosSurge', 'survivalInstinct', 'eternalNight:enemyResistance'],
    battlefieldBeforeMutation: ['nodeAura', 'highPrayer', 'prayer',
      'badMoon:coM1', 'natureConjunction:coM1', 'blazingMarch'],
    battlefieldBeforeMask: ['warpReality', 'blackPrayer', 'guardian', 'guidingBeaconAura',
      'divineBarrierAura', 'soulLinkerAura', 'heavenlyLight', 'vertigo', 'weakness', 'mindStorm'],
    battlefieldAfter: ['warpAttack', 'warpDefense', 'warpResist', 'shatter', 'darkness',
      'supremeLight', 'realmWard', 'tactician'],
  }),
});

// Build operation bodies from the explicit invocation argument. This calls the shared step
// factory, never runFlat/deriveUnitStats: no final result becomes starting state. Its cast
// steps are not executed. Qualification independently excludes unmigrated flag readers.
function dosSpecialsSourcePlan(input, enchantments, mutations) {
  const marked = { ...input.markedAbilities };
  const innate = { ...input.innateAbilities };
  const com = isCoM1Version(input.version);
  const inactiveStatBlocks = com ? new Set(['berserk'])
    : new Set(['bloodLust', 'endurance', 'mysticSurge', 'focusMagic']);
  for (const key of Object.keys(DOS_SPECIALS_FLAGS)) {
    if (key.includes(':') || inactiveStatBlocks.has(key) || key === 'orihalcon') continue;
    const bit = dosSpecialsFlag(key, input.version);
    if (bit === null) continue;
    marked[key] = !!(enchantments & bit);
    delete innate[key];
  }
  for (const [key, bit] of Object.entries({ ccDefense: 4, ccFlight: 8, ccFireBreath: 16, undead: 32 })) {
    marked[key] = !!(mutations & bit); delete innate[key];
  }
  // UM_UNDEAD is already the native source consumed by the DOS c:undead step. Do not
  // reintroduce it as a synthetic marked control when this helper rebuilds a Specials plan.
  marked.undead = false;
  marked.holyWeapon = false;
  return prepareUnitStatCalculation({ ...input,
    armor: com && (enchantments & 0x08000000) ? 'orihalcon' : 'normal',
    markedAbilities: marked, innateAbilities: innate }, true);
}

function dosWithoutHp(step) {
  if (!step.writes.includes('hp')) return step;
  return { ...step, writes: step.writes.filter(field => field !== 'hp'), apply: (u, ctx) => {
    const old = u.hp;
    step.apply(u, ctx);
    u.hp = old;
  } };
}

// Source bodies retain their provenance phase. The invocation is the execution position.
function installDosStatSchedule(program, getPlan, getInput) {
  const version = program.version;
  const schedule = DOS_STAT_SCHEDULES[version];
  if (!schedule) throw new Error(`No DOS stat schedule for ${version}`);
  const routines = program.routines;
  const getSteps = ids => {
    const byId = new Map(getPlan().steps.filter(step => step.phase === 'c').map(step => [step.id, step]));
    const abilities = { ...getInput().innateAbilities, ...getInput().markedAbilities };
    const elided = new Set(['highPrayer', 'prayer', 'blackPrayer', 'metalFires',
      'guardian', 'survivalInstinct', 'tactician', 'mindStorm']);
    return ids.flatMap(id => {
      // G05.D: the CoM 1 Survival Instinct override that stood here is gone. Its rule — the
      // race-byte compare rather than the modern Fantastic flag — is `survivalInstinctActiveForUnit`'s
      // (`combat_abilities.js`), so the schedule and the flat composer can no longer answer the
      // same block differently, and the step arrives with its gate already correct.
      if (byId.has(id)) return [dosWithoutHp(byId.get(id))];
      if (elided.has(id) && (!abilities[id] || (id === 'prayer' && abilities.highPrayer))) return [];
      throw new Error(`DOS ${version} schedule has no represented active source step c:${id}`);
    });
  };
  const append = (name, body) => {
    const original = routines[name].steps;
    routines[name].steps = (state, args, request) => [
      ...original(state, args, request), ...body(state, args, request),
    ].map((step, sourceOrder) => ({ ...step, sourceOrder }));
  };
  const replace = (name, body) => { routines[name].steps = (state, args) =>
    body(state, args).map((step, sourceOrder) => ({ ...step, sourceOrder })); };
  const before = routines['dos.constructor.toMask'].steps;
  replace('dos.constructor.toMask', (state, args) => {
    const original = before(state, args);
    const resetIndex = original.findIndex(step => step.id === 'constructorBase');
    const extra = [];
    if (isCoM1Version(version)) {
  // STAT-FORMULA[dos.constructor.catapultMutation]
  // PROVENANCE[dos.constructor.catapultMutation]: VERIFIED versions=com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:18:820a095257c6f0bd7fe932ce
      extra.push(statStep({ id: 'dos.constructor.catapultMutation', phase: 'a',
        sourceId: 'constructCatapult', sourceLabel: 'Construct Catapult', destination: 'persistent',
        writes: ['mutations', 'weaponMaterial'],
        when: () => state.persistent.type === 37 && !!(getInput().markedAbilities?.combatSummoned
          || getInput().innateAbilities?.combatSummoned),
        apply: u => { u.mutations = 1; u.weaponMaterial = 'magic'; } }));
    }
    if (!isMoM131Version(version)) {
  // STAT-FORMULA[dos.constructor.abilitiesCopy]
  // PROVENANCE[dos.constructor.abilitiesCopy]: VERIFIED versions=mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:30:61184f32a0633fde47140322
      extra.push(statStep({ id: 'dos.constructor.abilitiesCopy', phase: 'a',
        sourceId: 'constructorBase', sourceLabel: 'Constructor template abilities',
        writes: ['fantastic'], apply: u => { u.fantastic = state.template.battlePrefix.fantastic; } }));
    }
  // STAT-FORMULA[dos.constructor.materialRead]
  // PROVENANCE[dos.constructor.materialRead]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:18:88ed152a93b1893153b49f8b
    extra.push(statStep({ id: 'dos.constructor.materialRead', phase: 'a',
      sourceId: 'weapon', sourceLabel: 'Constructor weapon source', writes: ['weaponMaterial'],
      apply: u => { u.weaponMaterial = state.persistent.weaponMaterial; } }));
    return [...original.slice(0, resetIndex), ...extra, ...original.slice(resetIndex)];
  });
  const inline = routines['dos.constructor.maskToSpecials'].steps;
  replace('dos.constructor.maskToSpecials', (state, args) => [
    ...getSteps(schedule.constructorMask),
  // STAT-FORMULA[dos.constructor.weaponPresence]
  // PROVENANCE[dos.constructor.weaponPresence]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:10:2e2372ca256504a8cf4b612b | Reference docs/DOS reconstructed/unitcalc.c@span:19:a568df663750923647bd0d5e
    statStep({ id: 'dos.constructor.weaponPresence', phase: 'c', sourceId: 'weapon',
      sourceLabel: 'Weapon material', writes: ['Weapon_Plus1'], apply: u => {
        const quality = state.persistent.mutations & 3;
        if (quality) u.Weapon_Plus1 = quality + 1;
      } }), ...inline(state, args),
  ]);
  append('dos.constructor.afterSpecials', () => getSteps(schedule.constructorAfter));
  replace('dos.battlefield.toMutationRead', () => getSteps(schedule.battlefieldBeforeMutation));
  replace('dos.battlefield.toMask', () => getSteps(schedule.battlefieldBeforeMask));
  replace('dos.battlefield.afterSpecials', () => [
    ...getSteps(schedule.battlefieldAfter), ...getPlan().steps.filter(step => step.phase === 'e'),
  ]);
  replace('dos.initial.externalContext', () => getPlan().steps.filter(step =>
    isCoM1Version(version) && ['constructCatapult', 'summonBranch'].includes(step.id)));
  routines['dos.initial.externalContext'].recordReads = () => ({
    persistent: ['race', 'fantastic', 'type'], calculated: ['race', 'fantastic'],
  });
  routines['dos.constructor.toMask'].recordReads = () => ({
    persistent: ['type', 'mutations', 'weaponMaterial'], calculated: ['race', 'fantastic'],
  });

  const tail = routines['dos.specials'].steps;
  const plans = new Map();
  let unflaggedSourcePlan;
  let preparedPlan;
  routines['dos.specials'].steps = (state, args) => {
    if (preparedPlan !== getPlan()) {
      preparedPlan = getPlan(); plans.clear(); unflaggedSourcePlan = undefined;
    }
    let mut = args.mutations;
    const key = `${args.enchantments}:${mut}`;
    if (unflaggedSourcePlan === undefined) {
      const input = getInput();
      const keys = [...Object.keys(DOS_SPECIALS_FLAGS).filter(key=>!key.includes(':')),
        'ccDefense','ccFlight','ccFireBreath','undead'];
      unflaggedSourcePlan = !keys.some(key=>input.markedAbilities?.[key] || input.innateAbilities?.[key])
        && (!input.armor || input.armor === 'normal');
    }
    if (!plans.has(key)) {
      // The qualified pilot has no represented Specials flags besides Holy Weapon (whose
      // source body is supplied below). Reuse only immutable step definitions; invocation
      // locals and gates below are still fresh on every call, with current record bindings.
      const empty = !(args.enchantments & ~0x00800000) && !(mut & 0x3C);
      plans.set(key, empty && unflaggedSourcePlan ? getPlan()
        : dosSpecialsSourcePlan(getInput(), args.enchantments, mut));
    }
    const source = plans.get(key);
  // PROVENANCE[animated:race]: VERIFIED versions=com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:19:6f6aeaf7cbc23a280cd7996e
    const animatedIdentity = () => statStep({ id: 'animated:race', phase: 'c', sourceId: 'animated',
      sourceLabel: 'Animated', writes: ['race', 'fantastic'],
      when: () => !!(args.enchantments & 0x10),
      apply: u => { u.race = 'Death'; u.fantastic = true; } });
    const rows = source.steps.filter(step => step.phase === 'c'
      && (dosSpecialsFlag(step.id, version) || DOS_SPECIALS_MUTATIONS[step.id] || step.id === 'undead'))
      .flatMap(step => {
        let when = step.when;
        if (DOS_SPECIALS_MUTATIONS[step.id]) when = () => !!(mut & DOS_SPECIALS_MUTATIONS[step.id]);
        else if (step.id === 'undead') when = () => !!(mut & 32);
        else if (['trueSight', 'flameBlade', 'guardianWind:enchantment',
          'invulnerability:weaponImmunity'].includes(step.id))
          when = () => !!(args.enchantments & dosSpecialsFlag(step.id, version));
        else {
          const old = when;
          when = (u, ctx) => !!(args.enchantments & dosSpecialsFlag(step.id, version)) && (!old || old(u, ctx));
        }
        const stripped = dosWithoutHp(step);
        const row = { ...stripped, when, apply: (u, ctx) => {
          if (isCoM1Version(version) && step.id === 'bloodLust') u.race = 'Death';
          else stripped.apply(u, ctx);
        } };
        // C05.a.D: the mask term above and `c:animated`'s own carrier read are not redundant, and
        // they do come apart. Measured on a CoM 1 card with Animate Dead cast: the constructor
        // invocation is called with `persistent.enchantments | calculated.item_enchantments`, which
        // for that card is 512 with 0x10 clear, while the carrier read already answers true - so the
        // block is withheld there and runs in the battlefield invocation, whose argument
        // (`calculated.enchantments & ~persistent.enchantments`) is 16. The mask decides which
        // invocation runs the block; the carrier decides whether it runs at all.
        if (isCoM1Version(version) && step.id === 'animated') {
          return [row, animatedIdentity()];
        }
        if (!isCoM1Version(version) || step.id !== 'bloodLust') return [row];
  // STAT-FORMULA[bloodLust:persistentMutation]
  // PROVENANCE[bloodLust:persistentMutation]: VERIFIED versions=com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:10:9278344a655e079dc9efa683
        return [row, statStep({ id: 'bloodLust:persistentMutation', phase: 'c',
          sourceId: 'bloodLust', sourceLabel: 'Blood Lust', destination: 'persistent',
          writes: ['mutations'], when: () => !!(args.enchantments & 4),
          apply: u => { u.mutations |= 32; mut |= 32; } })];
      });
    return [...rows, ...tail(state, args)].map((step, sourceOrder) => ({ ...step, sourceOrder }));
  };
  for (const [name, kind] of [['dos.constructor.hp', 'constructor'], ['dos.battlefield.hp', 'battlefield']]) {
    routines[name] = { ...routines['dos.constructor.afterSpecials'],
      label: kind === 'constructor' ? 'BU_HitPoints' : 'BU_Recompute_Hit_Points',
      recordReads: () => ({ persistent: ['hp', 'level', 'enchantments'],
        calculated: ['Max_Figures', 'Extra_Hits'] }),
      steps: (state, args) => dosHitPointSteps(state, args, getInput(), kind) };
  }
}

// Nonhero HP projection of the two independently reconstructed helpers. Constructor reads
// the template figure count; field recomputation reads the battle Max_Figures byte.
function dosHitPointSteps(state, args, input, kind) {
  if (state.persistent.ishero) throw new Error('DOS HP schedule requires the unimplemented hero helper projection');
  const com = isCoM1Version(state.version);
  const level = levelRankOf(state.persistent.level);
  const ench = args.enchantments;
  const nativeStep = (id, sourceId, apply) => statStep({ id, phase: 'c', sourceId,
    sourceLabel: sourceId, writes: ['hp'], apply });
  return [
  // STAT-FORMULA[dos.hp.template]
  // PROVENANCE[dos.hp.template]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:17:542edf7a8ec1912f82f84fe9 | Reference docs/DOS reconstructed/unitcalc.c@span:12:a2a7c6f279995a2884fec492
    nativeStep('dos.hp.template', 'stat:base', u => { u.hp = state.persistent.hp; }),
  // STAT-FORMULA[dos.hp.blackChannels]
  // PROVENANCE[dos.hp.blackChannels]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:29:785d6b13bd0c0db2f50c8064 | Reference docs/DOS reconstructed/unitcalc.c@span:29:193168a084c64cd3610b7988
    nativeStep('dos.hp.blackChannels', 'blackChannels', u => { if (!com && (ench & 0x10)) u.hp++; }),
  // STAT-FORMULA[dos.hp.lionheart]
  // PROVENANCE[dos.hp.lionheart]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:29:785d6b13bd0c0db2f50c8064 | Reference docs/DOS reconstructed/unitcalc.c@span:29:dfad7ebb9703b42ee052030c
    nativeStep('dos.hp.lionheart', 'lionheart', u => {
      if (ench & 0x04000000) u.hp += com
        ? Math.trunc(8 / Number(kind === 'constructor'
          ? state.template.battlePrefix.Max_Figures : u.Max_Figures)) : 3;
    }),
  // STAT-FORMULA[dos.hp.level]
  // PROVENANCE[dos.hp.level]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:11:e1a73362d7f745ebc280da0a | Reference docs/DOS reconstructed/unitcalc.c@span:16:c404b1982eff0a47a1823276 | Reference docs/DOS reconstructed/unitcalc.c@span:25:9abdfe5cd541dcad881d3500
    nativeStep('dos.hp.level', 'level', u => {
      for (const threshold of com && kind === 'constructor' ? [2, 4] : [2, 4, 5, 6, 7]) {
        if (level > threshold) u.hp++;
      }
    }),
    // The three builds do not spell the floor alike: 1.31 assigns (`if (bonus < 1) bonus = 1;`,
    // 0x8E83E) where CP and CoM increment (`if (bonus < 1) bonus++;`, 0x8E83D / 0x8E797), and
    // U34 records that as a real build difference. The two forms agree for every non-negative
    // `bonus` and part only where the intermediate hit total is negative — which no card reaches:
    // the HP control's own range starts at 1 (`index.html`, `min="1"`), and the three writers
    // ranked ahead of this one (`dos.hp.template`, `blackChannels`, `lionheart`, `level`) only
    // add. So `Math.max(1, ...)` is the faithful form in all three builds rather than 1.31's
    // alone, and the difference is unreachable rather than unmodelled (G05.D).
  // STAT-FORMULA[dos.hp.charmOfLife]
  // PROVENANCE[dos.hp.charmOfLife]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:21:bfb01ed3e63bb4fcab362781 | Reference docs/DOS reconstructed/unitcalc.c@span:17:0f543336c8675d5ee0eb9718
    nativeStep('dos.hp.charmOfLife', 'charmOfLife', u => {
      if (input.markedAbilities?.charmOfLife || input.innateAbilities?.charmOfLife) {
        u.hp += Math.max(1, Math.trunc(u.hp / 4));
      }
    }),
  // STAT-FORMULA[dos.hp.extraHits]
  // PROVENANCE[dos.hp.extraHits]: VERIFIED versions=mom_1.31,mom_cp_1.60.00,com_6.08; sources=Reference docs/DOS reconstructed/unitcalc.c@span:14:a0438f6edcbee165e1799df6
    nativeStep('dos.hp.extraHits', 'Extra_Hits', u => {
      if (kind === 'battlefield') u.hp += requiredCastField(u, 'Extra_Hits', 'calculated');
    }),
  ];
}
