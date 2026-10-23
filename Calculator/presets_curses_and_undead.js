// Numeric presets. Righteousness and the Death curses (Black Sleep through Vertigo) with the
// melee-exchange admission fixtures beside them, Undead and Animate Dead, Lionheart and Dispel
// Evil, the Warlord Outlander abilities, and the derivation order.
definePresets({
  // --- Righteousness ---
  righteousnessMagicChaos: {
    version: 'mom_1.31',
    summary: 'Righteousness raises defense to 50 against Chaos magical ranged, blocking the shot completely.',
    desc: 'Righteousness vs magic_c ranged: def→50, 3 rtb @100% hit all blocked',
    a: { toHitMod: 70, rtbType:'magic_c', rtb:3, hp:10 },
    b: { def:2, hp:10, abilities: { righteousness: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.002 },
  },
  // The pair above states Righteousness's rule on a *card mark*; this one states it where
  // the run reaches `mode: 'cast'`, so the value arrives through the admitted handler's write of
  // `UE_RIGHTEOUSNESS` instead. The card is `elementalCastmom131Resist`'s - templateId 50, a
  // friendly Fantastic Nature target whose own defense is 0 dice, which is what lets that
  // fixture's 3 and its Armor sibling's 10 be read as the cast's own grant - with Resist Elements
  // replaced by Righteousness. Refusing the admission returns this row to 3.000/1.449, the value
  // the same card carries with no write at all.
  //
  // Clearing the card mark is required by the request-not-a-preloaded-flag contract, not by any
  // measurement: removing it alone moves nothing, because the record-to-ability projection
  // re-derives the flag from the carrier either way. No card distinguishes the two, so no fixture
  // claims to.
  righteousnessCastAdmittedMoM131: {
    summary: 'Righteousness cast in combat: 50 defense blocks Chaos magical ranged almost, but not quite, always.',
    desc: 'Righteousness through the admitted cast handler\'s write, not a preloaded flag: vs magic_c ranged the full defense special writes defense 50 (131:0x9A728). The card carries no to-block modifier, so those 50 dice roll at the ordinary 30% and the block is very nearly rather than exactly total. Independent arithmetic E[max(Binomial(10,0.3) - Binomial(50,0.3), 0)] = 0.000115, sd = 0.013572, P(dmg>0) = 0.000088. The sd is what makes the row bite: a total block would give sd 0.000, so the 0.014 pins a finite 50-dice block rather than an absolute one.',
    version: 'mom_1.31',
    a: { rtbType: 'magic_c', rtb: 10, hp: 30 },
    b: { hp: 30, identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true }, abilities: { righteousness: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.014 },
  },
  righteousnessMagicNatureNotBlocked: {
    version: 'mom_1.31',
    summary: 'Righteousness does not stop Nature magical ranged; ordinary defense applies.',
    desc: 'Righteousness does NOT block magic_n ranged: 3 rtb @100% hit vs def 2 @30% block → 2.4',
    a: { toHitMod: 70, rtbType:'magic_n', rtb:3, hp:10 },
    b: { def:2, hp:10, abilities: { righteousness: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.402, sdDmgToB: 0.647 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Righteousness does not reach this realm, so the only feature the fixture adds cannot move the number.',
      'b.ability.righteousness':
        'Keep, and the absence is the rule under test: the Defense-50 write is realm-gated and Nature is outside it. righteousnessMagicChaos differs only in a.rtbType magic_n -> magic_c and pins 0 against this 2.400.',
    },
  },
  righteousnessFireBreath: {
    version: 'mom_1.31',
    summary: 'Righteousness blocks Fire Breath completely; the melee that follows still lands normally.',
    desc: 'Righteousness vs Fire Breath: def→50 blocks breath; melee 5 @100% vs def 2 @30% block → 4.4',
    a: { atk:5, rtbType:'fire', rtb:5, toHitMod:70, hp:10 },
    b: { atk:0, def:2, hp:10, abilities: { righteousness: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.403, sdDmgToB: 0.648 },
  },
  righteousnessLightningBreath: {
    version: 'mom_1.31',
    summary: 'Righteousness blocks Lightning Breath despite its armor piercing; melee still lands normally.',
    desc: 'Righteousness vs Lightning Breath: AP halves def then →50; melee 5 @100% vs def 2 @30% block → 4.4',
    a: { atk:5, rtbType:'lightning', rtb:5, toHitMod:70, hp:10 },
    b: { atk:0, def:2, hp:10, abilities: { righteousness: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.403, sdDmgToB: 0.648 },
  },
  righteousnessPhysicalThrownNotBlocked: {
    version: 'mom_1.31',
    summary: 'Righteousness does not block a physical thrown attack; thrown and melee both land.',
    desc: 'Righteousness does NOT block physical Thrown: 5 thrown @100% vs def 2 @30% block → 4.4, + melee 4.4 = 8.8',
    a: { atk:5, rtbType:'thrown', rtb:5, toHitMod:70, hp:10 },
    b: { atk:0, def:2, hp:10, abilities: { righteousness: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.805, sdDmgToB: 0.915 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Righteousness does not reach a physical Thrown attack, so the only feature the fixture adds cannot move the number.',
      'b.ability.righteousness':
        'Keep, and the absence is the rule under test: the block is realm-gated and plain Thrown carries no realm. righteousnessFireBreath and righteousnessLightningBreath differ only in a.rtbType and pin 4.400 against this 8.800, the difference being the whole thrown 4.4 this fixture still delivers.',
    },
  },
  righteousnessMissileNotBlocked: {
    version: 'mom_1.31',
    summary: 'Righteousness does not block a missile ranged attack; ordinary defense applies.',
    desc: 'Righteousness does NOT block missile ranged: 3 rtb @100% hit vs def 2 @30% block → 2.4',
    a: { toHitMod: 70, rtbType:'missile', rtb:3, hp:10 },
    b: { def:2, hp:10, abilities: { righteousness: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.402, sdDmgToB: 0.647 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Righteousness does not reach a missile, so the only feature the fixture adds cannot move the number.',
      'b.ability.righteousness':
        'Keep, and the absence is the rule under test: the block is realm-gated and a missile carries no realm. righteousnessMagicChaos differs only in a.rtbType missile -> magic_c and pins 0 against this 2.400.',
    },
  },
  righteousnessCauseFear: {
    version: 'mom_1.31',
    summary: 'Righteousness protects the defender from Cause Fear; both sides strike normally.',
    desc: 'Righteousness vs Cause Fear: fear blocked, both do 5 dmg normally',
    a: { atk:5, toHitMod:70, hp:10, abilities: { fear: true, enchantment_fear: false } },
    b: { atk:5, toHitMod:70, hp:10, def:0, abilities: { righteousness: true } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.fear':
        'Keep. Inert as a consequence of the assertion: Righteousness blocks the fear roll, so with it on the attacker\'s Cause Fear has no effect left to remove and both sides trade their full 5. Righteousness is the live half at delta 5 - ablating it lets the fear land and both totals fall to 0.',
    },
  },
  righteousnessLifeSteal: {
    version: 'mom_1.31',
    summary: 'Righteousness\' +30 resistance stops a Life Steal -3 drain; only the melee hit lands.',
    desc: 'Righteousness vs Life Steal −3: blocked (+30 Res); melee 1 @100% vs def 0 → 1',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:0, def:0, res:5, hp:20, abilities: { righteousness: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.dosSpecial.lifeSteal':
        'Keep. Inert as a consequence of the assertion: the +30 Resistance puts the drain out of reach, so its modifier cannot move the melee-only result. Righteousness is the live half at delta 3.6: lifeStealBasic pins 4.6 against this 1.0.',
    },
  },
  righteousnessLifeStealDrain: {
    version: 'mom_1.31',
    summary: 'Against Life Steal -30, Righteousness\' +30 resistance shrinks the drain but does not stop it.',
    desc: 'Righteousness vs Life Steal −30: the +30 is inside the resistance the drain is a margin over, so Res 5 → 35 − 30 = 5 drains 1.500 beside the melee 1 (100% hit vs def 0), 2.500 in all; an unbonused −25 would drain 30.500',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 30, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:0, def:0, res:5, hp:60, abilities: { righteousness: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.494, sdDmgToB: 1.802, healToA: 1.494, sdHealToA: 1.802, regDmgToB: 1.000, sdRegDmgToB: 0.000, undDmgToB: 1.494, sdUndDmgToB: 1.802 },
  },
  righteousnessLifeStealDrain160: {
    desc: 'Righteousness vs Life Steal −30 (CP 1.60): as in 1.31, Combat_Effective_Resistance adds 30 against a Death attack (160:0x990D5), so resistance 35 − 30 leaves Life Steal a drain of 1.494 HP, healed to A and booked as undeath damage. The melee 1 at 100% meets the defender\'s one defense die at 30% (faces 8 to 10 of Random(10), 153/512): 0.701 regular, 2.195 in all. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 30, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:0, def:1, res:5, hp:60, abilities: { righteousness: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 2.195, sdDmgToB: 1.859, healToA: 1.494, sdHealToA: 1.802, regDmgToB: 0.701, sdRegDmgToB: 0.458, undDmgToB: 1.494, sdUndDmgToB: 1.802 },
  },
  righteousnessDeathGaze: {
    version: 'mom_1.31',
    summary: 'Righteousness stops both Death Gaze\'s kill roll and its physical gaze damage.',
    desc: 'Righteousness vs Death Gaze −3: kill roll blocked by +30 res, AND the hidden physical component blocked too — Righteousness sets defence 50 against a Chaos/Death-realm gaze in MoM. Total 0 (would be ~8 without it)',
    a: { rtbType:'gaze_death', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10, abilities: { righteousness: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.dosSpecial.magnitude':
        'Keep. Inert as a consequence of the assertion, and of both halves of it: the +30 Resistance closes the kill roll and the Defense-50 write against a Death-realm gaze takes the hidden physical component too, so nothing is left for the gaze modifier to size. Righteousness is live at delta 8.06.',
    },
  },
  righteousnessStoningGazeNotBlocked: {
    version: 'mom_1.31',
    summary: 'Righteousness does not protect against Stoning Gaze, a Nature attack.',
    desc: 'Righteousness does NOT block Stoning Gaze (Nature realm): same behavior as baseline',
    a: { rtbType:'gaze_stoning', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10, abilities: { righteousness: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.029, sdDmgToB: 3.908, regDmgToB: 0.299, sdRegDmgToB: 0.458, irrDmgToB: 7.969, sdIrrDmgToB: 4.023 },
    vacuity: {
      'b.ability.righteousness':
        'Keep, and the absence is the rule under test: a Stoning Gaze is Nature realm, outside the Chaos/Death gate that righteousnessDeathGaze measures. stoningGazeBasic differs only in this ability and pins the same 8.060, which is the control; the gaze half is live.',
    },
  },

  // --- Black Sleep ---
  blackSleepIncomingMelee: {
    version: 'mom_1.31',
    summary: 'A Black Sleep defender takes each figure\'s melee as exact damage with no to-hit or defense rolls.',
    desc: 'Black Sleep: 5 figs atk 2 vs sleeping 0 def — Doom: 5×2=10 exact dmg, no to-hit or def rolls',
    a: { figs:5, atk:2, hp:10 },
    b: { def:0, hp:10, abilities: { blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  blackSleepIgnoresDef: {
    version: 'mom_1.31',
    summary: 'Black Sleep: the sleeping defender\'s defense 5 is ignored and the melee lands in full.',
    desc: 'Black Sleep: 1 fig atk 5 vs sleeping def 5 — Doom ignores defense → exact 5 dmg',
    a: { atk:5, toHitMod:70, hp:10 },
    b: { def:5, hp:10, abilities: { blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  blackSleepIncomingRanged: {
    version: 'mom_1.31',
    summary: 'Black Sleep: a missile volley against the sleeper lands as exact damage with no to-hit roll.',
    desc: 'Black Sleep: 3 figs missile rtb 3 vs sleeping 0 def — Doom: 3×3=9 exact dmg, no to-hit roll',
    a: { toHitMod: 70, figs:3, rtbType:'missile', rtb:3, hp:10 },
    b: { def:0, hp:10, abilities: { blackSleep: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.000, sdDmgToB: 0.000 },
  },
  blackSleepIncomingGazeRanged: {
    version: 'mom_1.31',
    summary: 'Black Sleep: gaze damage against the sleeper is exact, so strength 1 always deals 1.',
    desc: 'Black Sleep: hidden gaze ranged uses doom-style exact damage against sleeping targets, so shared gaze strength 1 always deals 1',
    a: { rtbType:'gaze_stoning', rtb:1, hp:10, abilities: {  } },
    b: { def:9, hp:10, abilities: { stoningImmunity: true, blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  blackSleepCannotAttack: {
    version: 'mom_1.31',
    summary: 'A Black Sleep defender cannot counterattack; it takes the full melee and deals nothing.',
    desc: 'Black Sleep: sleeping unit cannot attack — A melee 5 hits B for 5 Doom, B counter 0 (sleeping)',
    a: { atk:5, toHitMod:70, hp:10 },
    b: { atk:5, def:0, hp:10, abilities: { blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  blackSleepAttackerCannotInitiateMelee: {
    version: 'mom_1.31',
    summary: 'An attacker under Black Sleep cannot start a melee attack; neither side takes damage.',
    desc: 'Black Sleep on attacker: melee combat never starts — both sides take 0 damage',
    a: { atk:5, toHitMod:70, hp:10, abilities: { blackSleep: true } },
    b: { atk:5, def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  blackSleepAttackerCannotInitiateRanged: {
    version: 'mom_1.31',
    summary: 'An attacker under Black Sleep cannot fire its ranged attack; neither side takes damage.',
    desc: 'Black Sleep on the ranged attacker (MoM 1.31): the click is refused and both sides take zero damage. Without Black Sleep, three figures\' 3-strength missiles at distance 2 and 100% To Hit deal 9 against Defense 0. Expectations enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    a: { figs:3, rtbType:'missile', rtb:3, toHitMod:70, hp:10, abilities: { blackSleep: true } },
    b: { def:0, hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
  },
  blackSleepIgnoresMissileImmunity: {
    version: 'mom_1.31',
    summary: 'Black Sleep\'s automatic damage ignores Missile Immunity on the sleeping defender.',
    desc: 'Black Sleep vs Missile Immunity (MoM 1.31): Black Sleep\'s automatic damage bypasses the sleeping target\'s Missile Immunity, so 4 figs missile rtb 2 deal 8 (WIZARDS.EXE, tools/attack_compare.js). At distance 1 the click handler turns a shot at a Missile Immune defender into melee (Battle_Unit_Attack, 131:0x9AE7C..0x9AEC8), so the fixture stands two squares away.',
    a: { toHitMod: 70, figs:4, rtbType:'missile', rtb:2, hp:10 },
    b: { def:0, hp:10, abilities: { blackSleep: true, missileImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  // BU_AttackTarget runs a Black-Sleeping defender's whole counterattack block not at all
  // (131:0x9975E): no counterattack call, so none of its riders or its Immolation call.
  blackSleepSkipsCounterPoisonMoM131: {
    summary: 'Barbarian Spearmen vs sleeping Giant Spiders: no counterattack, so their Poison never strikes back.',
    desc: 'MoM 1.31 Barbarian Spearmen attack Black-Sleeping Giant Spiders. BU_AttackTarget skips the sleeper\'s counterattack block (131:0x9975E), so the Spiders\' Poison is never rolled and the attacker takes nothing; the Spearmen\'s melee is automatic Doom damage. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    aUnitName: 'Barbarian Spearmen',
    bUnitName: 'Giant Spiders',
    b: { abilities: { blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 16.000, sdDmgToB: 0.000 },
  },
  blackSleepSkipsCounterStoningTouchMoM131: {
    summary: 'Barbarian Spearmen vs sleeping Cockatrices: no counterattack, so Stoning Touch never strikes back.',
    desc: 'MoM 1.31 Barbarian Spearmen attack Black-Sleeping Cockatrices. BU_AttackTarget skips the sleeper\'s counterattack block (131:0x9975E), so the Cockatrices\' Stoning Touch is never rolled and the attacker takes nothing. The published total is capped at the four figures\' 12 HP; the record books the uncapped 16 as regular damage. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    aUnitName: 'Barbarian Spearmen',
    bUnitName: 'Cockatrices',
    b: { abilities: { blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12.000, sdDmgToB: 0.000, regDmgToB: 16.000, sdRegDmgToB: 0.000 },
  },
  blackSleepSkipsCounterImmolationMoM131: {
    summary: 'Barbarian Spearmen vs a sleeping Doom Bat: no counterattack, so its Immolation never fires.',
    desc: 'MoM 1.31 Barbarian Spearmen attack a Black-Sleeping Doom Bat. BU_AttackTarget skips the sleeper\'s counterattack block (131:0x9975E), so the counterattack\'s Immolation call is never made and the attacker takes nothing. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    aUnitName: 'Barbarian Spearmen',
    bUnitName: 'Doom Bat',
    b: { abilities: { blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 16.000, sdDmgToB: 0.000 },
  },

  // --- Melee-exchange admission (the contrast to Black Sleep's refusal above) ---
  // Attack strength admits nothing: `BU_AttackTarget`'s melee entry has no strength gate in any
  // DOS build and `PerformMeleeAttack` calls both the melee attack and the counterattack
  // unconditionally, so a card with no melee, no shared secondary and no gaze still engages and
  // still takes the counterattack. Baseline scenarios: they configure no ability to ablate, and
  // the number under test is the counterattack that arrives at all.
  zeroMeleeAttackerStillCounteredMoM131: {
    summary: 'An attacker with 0 melee still gets counterattacked, taking damage while dealing none.',
    desc: 'Zero-strength melee attacker (MoM 1.31): the exchange is still admitted, so the defender counterattacks for 3 (1 fig, 100% hit) vs def 0 → dmgToA 3.0, while the attacker deals 0 (a whole-exchange strength guard would make both 0.0)',
    version: V_MOM_131,
    a: { atk:0, hp:20 },
    b: { atk:3, def:0, toHitMod:70, hp:20 },
    expected: { dmgToA: 3.000, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. A baseline scenario by design, as the block comment above it says: the discriminator is a.atk 0, which candidates() does not enumerate, and the number under test is that the counterattack arrives at all. A whole-exchange strength guard would make both sides 0.0.',
    },
  },
  zeroMeleeAttackerStillCounteredMoM160: {
    desc: 'The same in MoM CP 1.60, which patches BU_ProcessAttack’s own zero-strength abort out entirely (160:0x99ED2, 7F→EB): the zero-melee attacker deals nothing and B\'s counterattack deals its 3 at 100%. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:0, hp:20 },
    b: { atk:3, def:0, toHitMod:70, hp:20 },
    expected: { dmgToA: 3.000, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The same baseline scenario in CP 1.60, which patches BU_ProcessAttack\'s own zero-strength abort out entirely (0x99ED2, 7F->EB); the discriminator is a.atk 0 together with the version, neither of which candidates() enumerates.',
    },
  },
  zeroMeleeAttackerStillCounteredCoM: {
    desc: 'The same in CoM 1 6.08, which carries CP 1.60’s patched abort: dmgToA 3.0, dmgToB 0.0',
    version: V_COM,
    a: { atk:0, hp:20 },
    b: { atk:3, def:0, toHitMod:70, hp:20 },
    expected: { dmgToA: 3.000, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The same baseline scenario in CoM 1, which carries CP 1.60\'s patched abort; the discriminator is a.atk 0 together with the version, neither of which candidates() enumerates.',
    },
  },
  zeroMeleeAttackerStillCounteredCoM2: {
    desc: 'The same in CoM2 1.05.11, where ApplyAttack leaves early only on figs <= 0 and PerformMeleeAttack’s counterattack call is unconditional: dmgToA 3.0, dmgToB 0.0',
    version: V_COM2,
    a: { atk:0, hp:20 },
    b: { atk:3, def:0, hitChance:70, hp:20 },
    expected: { dmgToA: 3.000, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The same baseline scenario in CoM2, where ApplyAttack leaves early only on figs <= 0 and PerformMeleeAttack\'s counterattack call is unconditional; the discriminator is a.atk 0 together with the version, neither of which candidates() enumerates.',
    },
  },

  // --- CoM 1 side maxima and Spell Ward ---
  guidingBeaconAuraCoM: {
    desc: 'CoM 1 Guiding Beacon side maximum adds 5 to conventional Ranged: 3 becomes 8.',
    version: V_COM,
    a: { toHitMod: 70, atk:0, rtbType:'missile', rtb:3, hp:10, abilities: { guidingBeaconAura:5 } },
    b: { atk:0, hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8, sdDmgToB: 0.000 },
  },
  guidingBeaconExcludesThrownCoM: {
    desc: 'CoM 1 Guiding Beacon requires conventional ranged type; Thrown 3 stays 3.',
    version: V_COM,
    a: { toHitMod: 70, atk:0, rtbType:'thrown', rtb:3, hp:10, abilities: { guidingBeaconAura:5 } },
    b: { atk:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the aura does not reach a Thrown attack, so the only feature the fixture adds cannot move the number.',
      'name-binds-nothing':
        'Keep, and the absence is the rule under test. A tokenisation artefact as well - containsRun looks for \'guiding beacon aura\' and the key says \'guiding beacon excludes thrown\'. The discriminator is the attack type: guidingBeaconAuraCoM runs the same aura on a missile and pins 8 against this 3. It is not a one-value sibling - it also sets rangedCheck and rangedDist, which the thrown path does not use.',
    },
  },
  divineBarrierAuraCoM: {
    desc: "The Divine Barrier aura (CoM 1) received by B's side adds its side maximum, 5, to Defense (com1:0x90BB0..0x90BB4; Reference docs/DOS reconstructed/F449.5b.com1-battlefield.evidence.md, *Hero auras*). Defense 2 + 5 = 7 dice blocking about 30% each leave 8 melee hits at 100% to hit at 5.900. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the aura the 2 dice leave 7.400.",
    version: V_COM,
    a: { atk:8, toHitMod:70, hp:10 },
    b: { atk:0, def:2, hp:10, abilities: { divineBarrierAura:5 } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.900, sdDmgToB: 1.212 },
  },
  soulLinkerAuraToHitCoM: {
    desc: "The Soul Linker aura (CoM 1) of value 5 on a Fantastic unit adds `v/2 + v%2` = 3 To Hit, written as 2 then 1 (com1:0x90BC9, 0x90BD5), and `v/2` = 2 To Block (com1:0x90BD1; Reference docs/DOS reconstructed/F449.5b.com1-battlefield.evidence.md, *Hero auras*). A's 10 melee dice hit at 30% + 30% = 60% against Defense 0, for 5.999. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the aura they deal 3.000.",
    version: V_COM,
    a: { atk:10, hp:10, identity: { baseFantastic: true, baseRace: 'Life' }, abilities: { soulLinkerAura:5 } },
    b: { atk:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.999, sdDmgToB: 1.549 },
  },
  soulLinkerAuraToBlockCoM: {
    desc: "The Soul Linker aura (CoM 1) of value 5 on a Fantastic unit adds `v/2` = 2 To Block (com1:0x90BD1; Reference docs/DOS reconstructed/F449.5b.com1-battlefield.evidence.md, *Hero auras*), so B's one Defense die blocks at 30% + 20% = 50%. 10 melee hits at 100% to hit deal 9.500. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the aura the die blocks at 30%, for 9.700.",
    version: V_COM,
    a: { atk:10, toHitMod:70, hp:10 },
    b: { atk:0, def:1, hp:10, identity: { baseFantastic: true, baseRace: 'Life' }, abilities: { soulLinkerAura:5 } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.500, sdDmgToB: 0.500 },
  },
  spellWardChaosCoM1: {
    desc: "CoM 1's Spell Ward, stated by its Chaos checkbox (Reference docs/DOS reconstructed/F457.3.com1-combat-enchantments.evidence.md), takes 2 To Hit, 3 Defense and 3 Resistance from a unit of the warded realm (city enchantment 9 + race - Nature, com1:0x90A70..0x90A91). B's Chaos Defense 6 becomes 3: 8 melee hits at 100% to hit against 3 dice blocking about 30% each deal 7.100. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the ward the 6 dice leave 6.200.",
    spellWardChaos: true,
    version: V_COM,
    a: { atk:8, toHitMod:70, hp:10 },
    b: { atk:0, def:6, res:7, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.100, sdDmgToB: 0.794 },
  },
  spellWardNatureCoM1: {
    desc: "CoM 1's Spell Ward, its Nature checkbox: as spellWardChaosCoM1 for the Nature byte (city enchantment 9 + race - Nature, com1:0x90A70..0x90A91). B's Nature Defense 6 becomes 3, and 8 melee hits at 100% to hit deal 7.100. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the ward, 6.200.",
    spellWardNature: true,
    version: V_COM,
    a: { atk:8, toHitMod:70, hp:10 },
    b: { atk:0, def:6, res:7, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.100, sdDmgToB: 0.794 },
  },
  spellWardSorceryCoM1: {
    desc: "CoM 1's Spell Ward, its Sorcery checkbox: as spellWardChaosCoM1 for the Sorcery byte (com1:0x90A70..0x90A91). B's Sorcery Defense 6 becomes 3: 7.100. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the ward, 6.200.",
    spellWardSorcery: true,
    version: V_COM,
    a: { atk:8, toHitMod:70, hp:10 },
    b: { atk:0, def:6, res:7, hp:10, identity: { baseFantastic: true, baseRace: 'Sorcery' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.100, sdDmgToB: 0.794 },
  },
  spellWardLifeCoM1: {
    desc: "CoM 1's Spell Ward, its Life checkbox: as spellWardChaosCoM1 for the Life byte (com1:0x90A70..0x90A91). B's Life Defense 6 becomes 3: 7.100. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the ward, 6.200.",
    spellWardLife: true,
    version: V_COM,
    a: { atk:8, toHitMod:70, hp:10 },
    b: { atk:0, def:6, res:7, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.100, sdDmgToB: 0.794 },
  },
  spellWardDeathCoM1: {
    desc: "CoM 1's Spell Ward, its Death checkbox: as spellWardChaosCoM1 for the Death byte (com1:0x90A70..0x90A91). B's Death Defense 6 becomes 3: 7.100. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the ward, 6.200.",
    spellWardDeath: true,
    version: V_COM,
    a: { atk:8, toHitMod:70, hp:10 },
    b: { atk:0, def:6, res:7, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.100, sdDmgToB: 0.794 },
  },
  spellWardDeathWrongRealmCoM1: {
    desc: "CoM 1's Spell Ward takes nothing from a unit of another realm: the Death ward is city enchantment 9 + Death - Nature, and a Life unit reads the Life byte (com1:0x90A70..0x90A91), so B keeps Defense 6 and 8 melee hits at 100% to hit deal 6.200. The attack instrument (tools/attack_compare.js) agrees (enumerated). Reading any ward would give 7.100.",
    spellWardDeath: true,
    version: V_COM,
    a: { atk:8, toHitMod:70, hp:10 },
    b: { atk:0, def:6, res:7, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.200, sdDmgToB: 1.122 },
    vacuity: {
      'combat.spellWardDeath':
        'Keep, and the absence is the rule under test: the ward reads only the byte of the unit\'s own realm.',
    },
  },

  // --- CoM 2 Spell Ward ---
  spellWardFantasticCoM2: {
    desc: 'CoM2 matching Chaos Spell Ward removes 3 Defense through the IsChaosUnit arm of the block at Units.RecalculateUnits.pas $005A5D36: def 6 becomes 3, so 8 certain hits against 3 certain blocks deal 5.',
    spellWard: 'chaos',
    version: V_COM2,
    a: { atk:8, hitChance:70, hp:10 },
    b: { atk:0, def:6, res:7, toBlkMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5, sdDmgToB: 0.000 },
  },
  spellWardNonFantasticCoM2: {
    desc: 'Spell Ward reaches a non-Fantastic unit of the ward realm: the block at $005A5D36 is a settlement guard over five realm arms and nothing else, and Q31 shows IsChaosUnit is `(race = RCChaos) or (ChaosChannel and EncUndead)` with no Fantastic term. Chaos-race non-Fantastic def 6 becomes 3, so 8 certain hits against 3 certain blocks deal 5.',
    spellWard: 'chaos',
    version: V_COM2,
    a: { atk:8, hitChance:70, hp:10 },
    b: { atk:0, def:6, res:7, toBlkMod:70, hp:10, identity: { baseFantastic:false, baseRace:'Chaos' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5, sdDmgToB: 0.000 },
  },
  spellWardWrongRealmCoM2: {
    desc: 'Spell Ward is a realm test and nothing else: a Nature ward leaves the same Chaos Fantastic unit at Defense 6, so 8 certain hits against 6 certain blocks deal 2.',
    spellWard: 'nature',
    version: V_COM2,
    a: { atk:8, hitChance:70, hp:10 },
    b: { atk:0, def:6, res:7, toBlkMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the assertion is that a ward of the wrong realm charges nothing, and every ablation available also charges nothing - dropping the ward leaves no ward, and dropping the Chaos realm leaves a unit no ward arm names.',
      'combat.spellWard':
        'Keep, and the absence is the rule under test: the block at $005A5D36 pairs each realm arm with its own city byte, so a Nature ward never reaches a Chaos unit. spellWardFantasticCoM2 differs only in spellWard nature -> chaos and pins 5.000 against this 2.000.',
    },
  },
  // The ward block's five arms split per arm: Death ($005A5E0F) and Chaos ($005A5E51)
  // call the classifiers, whose second arm `ChaosChannel(u) and EncUndead` recovers a realm the
  // scalar `race` no longer states; Nature, Life and Sorcery compare `U.race` and recover nothing.
  spellWardChaosReachesChaosChannelsUndeadCoM2: {
    desc: 'The Chaos ward arm calls IsChaosUnit(i) at $005A5E51, and the helper is `(race = RCChaos) or (ChaosChannel(u) and EncUndead)` at $00594FE4, so a Chaos-Channelled unit that the Undead normalization ($0059FBD0) re-tagged Death is still Chaos to the ward. Defense 6 + 3 Chaos Channels armor = 9, ward -3 = 6, so 12 certain hits against 6 certain blocks deal 6.000. Reading the scalar realm alone sees Death, the ward stays shut at Defense 9, and the card deals 3.000.',
    spellWard: 'chaos',
    version: V_COM2,
    a: { atk:12, hitChance:70, hp:10 },
    b: { atk:0, def:6, res:9, toBlkMod:70, hp:10, abilities: { ccDefense: true, undead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.undead':
        'Keep, and the absence is the rule under test: the claim is that the Undead conversion does not hide this unit from the Chaos ward, so ablating Undead has to leave the same 6.000 - it removes the very overwrite the recovery arm exists to undo. b.ability.spellWard is the live feature at delta 3: without the ward Defense stays 9.',
      'b.ability.ccDefense':
        'Keep: Chaos Channels is the +3 armor and the Chaos realm at once, so ablating it takes away the +3 and the ward -3 it enables together and Defense lands on the same 6 by coincidence (undead alone is Death, and a Chaos ward names no Death unit). The feature is live in the predicate - spellWardChaosReachesChaosChannelsUndeadCoM2 under the old scalar reading pins 3.000 against this 6.000 - but not in the number.',
    },
  },
  spellWardDeathRecoversRaisedChaosChannelsUndeadCoM2: {
    desc: 'The Death ward arm calls IsDeathUnit(i) at $005A5E0F; the helper is at $0059504C and its second arm is the same `ChaosChannel(u) and EncUndead` as IsChaosUnit\'s, so it recovers Death after a later conversion overwrote it: Raise Dead writes race No Heal over the Death that the Undead normalization ($0059FBD0) wrote, the scalar realm names neither ward, and the helper still answers Death. Defense 6 + 3 Chaos Channels armor = 9, ward -3 = 6, so 12 certain hits against 6 certain blocks deal 6.000; on the scalar alone the ward stays shut at Defense 9 for 3.000.',
    spellWard: 'death',
    version: V_COM2,
    a: { atk:12, hitChance:70, hp:10 },
    b: { atk:0, def:6, res:9, toBlkMod:70, hp:10, abilities: { ccDefense: true, undead: true, raiseDead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.raiseDead':
        'Keep, and the absence is the rule under test: Raise Dead is the overwrite that takes the scalar Death away, and the claim is that the ward fires regardless, so ablating it has to leave the same 6.000 through the plain `race = RCDeath` arm. b.ability.undead and b.ability.spellWard are live at delta 3: without Undead the recovery arm has nothing to recover and Raise Dead leaves a No Heal unit no ward names, and without the ward Defense stays 9.',
      'b.ability.ccDefense':
        'Keep: Chaos Channels is the +3 armor and the ChaosChannel(u) term at once, so ablating it takes away the +3 and the ward -3 it enables together and Defense lands on the same 6 by coincidence (undead + Raise Dead alone is a No Heal unit the Death arm cannot recover). The feature is live in the predicate - the old scalar reading pins 3.000 against this 6.000 - but not in the number.',
    },
  },
  spellWardLifeStaysScalarUnderUndeadCoM2: {
    desc: 'The Life ward arm is a direct `cmp race,$13` at $005A5DCC, not a classifier call, so a Life unit that the Undead normalization ($0059FBD0) re-tagged Death is not Life to the ward even though the ladder overwrote Life exactly as it overwrites Chaos (Q31.evidence.md, the ward table\'s loose end). Defense 6 stays 6, so 8 certain hits against 6 certain blocks deal 2.000; a recovery clause on this arm would take Defense to 3 for 5.000.',
    spellWard: 'life',
    version: V_COM2,
    a: { atk:8, hitChance:70, hp:10 },
    b: { atk:0, def:6, res:7, toBlkMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Life' }, abilities: { undead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2, sdDmgToB: 0.000 },
    vacuity: {
      'combat.spellWard':
        'Keep, and the absence is the rule under test: the claim is that the Life arm does not recover a Life realm the Undead conversion overwrote, so removing the ward changes nothing. b.ability.undead is the live half at delta 3: without it the unit is Life again and the ward fires for 5.000.',
      'b.identity.baseRace=Life':
        'Keep, and the absence is the rule under test: the Life realm is what the Undead conversion overwrites, and a unit that never had it is no more Life to the scalar arm than one that lost it. Both read 2.000.',
    },
  },

  // --- CoM 2 Node Aura, the Chaos arm ---
  // Node Aura's fixtures normally live in presets_ranged_and_haste.js; these two sit here beside
  // Spell Ward because both blocks split the same way.
  nodeAuraChaosReachesChaosChannelsUndeadCoM2: {
    desc: 'The node block at $005A25F0 dispatches its Chaos arm through IsChaosUnit(i) at $005A272B, so a Chaos-Channelled unit that the Undead normalization ($0059FBD0) re-tagged Death still takes the Chaos aura through the helper\'s `ChaosChannel(u) and EncUndead` arm. The CoM2 aura adds +2 melee when the base record has an attack: atk 5 -> 7, 100% To Hit against Defense 0 -> 7.000. Reading the scalar realm alone sees Death, the aura passes the unit by, and the card deals 5.000.',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10, abilities: { ccDefense: true, undead: true } },
    b: { hp:10 },
    nodeAura: 'chaos',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.undead':
        'Keep, and the absence is the rule under test: the claim is that the Undead conversion does not cost this unit the Chaos aura, so ablating Undead has to leave the same 7.000 - it removes the very overwrite the recovery arm exists to undo. Both other features are live at delta 2: without a.ability.ccDefense there is no Chaos realm to recover, and without combat.nodeAura there is no aura.',
    },
  },
  nodeAuraNatureStaysScalarUnderUndeadCoM2: {
    desc: 'The node block\'s Nature arm is `case 1: U.race = 16` at $005A26E9, a scalar compare with no classifier, so a Nature unit that the Undead normalization ($0059FBD0) re-tagged Death takes no Nature aura: atk 5 stays 5, 100% To Hit against Defense 0 -> 5.000. A recovery clause on this arm would make it 7.000.',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { undead: true } },
    b: { hp:10 },
    nodeAura: 'nature',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5, sdDmgToB: 0.000 },
    vacuity: {
      'combat.nodeAura':
        'Keep, and the absence is the rule under test: the claim is that the Nature arm does not recover a Nature realm the Undead conversion overwrote, so removing the aura changes nothing. a.ability.undead is the live half at delta 2: without it the unit is Nature again and the aura pays 7.000.',
      'a.identity.baseRace=Nature':
        'Keep, and the absence is the rule under test: the Nature realm is what the Undead conversion overwrites, and a unit that never had it is no more Nature to the scalar arm than one that lost it. Both read 5.000.',
    },
  },

  // --- Warp Creature ---
  warpAttackMelee: {
    version: 'mom_1.31',
    summary: 'Warp Creature (Attack) halves the attacker\'s melee, rounding down.',
    desc: 'Warp Attack melee: atk 6 → floor(6/2)=3, 100% hit vs 0 def → 3 dmg',
    a: { atk:6, toHitMod:70, hp:10, abilities: { warpAttack: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  warpAttackNotRangedMoM: {
    version: 'mom_1.31',
    summary: 'Warp Creature (Attack) does not halve a missile ranged attack.',
    desc: 'Warp Attack: missile rtb NOT halved in MoM — rtb 5 unchanged, 100% hit → 5 dmg',
    a: { toHitMod: 70, rtbType:'missile', rtb:5, hp:10, abilities: { warpAttack: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Warp Attack does not reach the ranged slot in MoM, so the only feature the fixture adds cannot move the number.',
      'a.ability.warpAttack':
        'Keep, and the absence is the rule under test: MoM halves melee only. warpAttackHalvedCoM runs the same card in CoM 1, which halves the missile too, and pins 2.000 against this 5.000.',
    },
  },
  warpAttackHalvedCoM: {
    desc: 'Warp Attack CoM: missile rtb 5 → floor(5/2)=2, 100% hit → 2 dmg',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'missile', rtb:5, hp:10, abilities: { warpAttack: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  warpDefenseHalfMoM: {
    version: 'mom_1.31',
    summary: 'Warp Creature (Defense) halves the defender\'s defense, rounding down.',
    desc: 'Warp Defense MoM: def 9 → floor(9/2)=4, atk 5 100% hit vs 4 dice at 30% block → 5 − 1.2 = 3.8',
    a: { atk:5, toHitMod:70, hp:10 },
    b: { def:9, hp:10, abilities: { warpDefense: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.805, sdDmgToB: 0.915 },
  },
  warpDefenseThirdCoM: {
    desc: 'Warp Creature\'s Defense outcome (CoM 1) divides Defense by 3. The combat cast calls Warp_Creature_Writer (com1:0x82DA0; Reference docs/DOS reconstructed/F457.2.com1-combat-requests.evidence.md), the resolver\'s exit rebuilds every battle unit through Calc_Battlefield_Bonuses (F449.5e.com1-spell-resolution.evidence.md, *Exit*), and the recompute stores defense / 3 (com1:0x9077E..0x90791; F449.5b.com1-battlefield.evidence.md, *Port write sites*), so Defense 9 becomes 3. Five melee hits at 100% to hit meet 3 Defense dice blocking about 30% each: 4.100. The attack instrument (tools/attack_compare.js) agrees (enumerated). MoM 1.31\'s halving leaves 4 dice, for 3.805 (warpDefenseHalfMoM); without Warp Creature the 9 dice leave 2.331.',
    version: V_COM,
    a: { atk:5, toHitMod:70, hp:10 },
    b: { def:9, hp:10, abilities: { warpDefense: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.100, sdDmgToB: 0.794 },
  },
  warpResistSetsToZero: {
    version: 'mom_1.31',
    summary: 'Warp Creature (Resistance) zeroes resistance, so Stoning Touch always kills the figure.',
    desc: 'Warp Resist zeroes Resistance 5 (MoM 1.31): modifier-0 Stoning Touch then always kills the 10-HP figure. One certain melee hit is booked as regular damage beside 10 irreversible damage, with the published total capped at 10. Without Warp Resist the game-weighted total mean is 5.482. Expectations enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 0, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { warpResist: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 10.000, sdIrrDmgToB: 0.000 },
  },
  warpResistMagicSurvives: {
    version: 'mom_1.31',
    summary: 'Warp Creature (Resistance) zeroes base resistance, but Resist Magic\'s +5 still counts against Stoning.',
    desc: 'Warp Resist with Resist Magic (MoM 1.31): the base Resistance 5 is zeroed, but Resist Magic\'s +5 survives. Modifier-0 Stoning Touch kills on 255 of the die\'s 512 weighted outcomes; otherwise the one certain melee hit lands. Published total mean 5.482, irreversible mean 4.980 and regular damage 1.000. Without Warp Resist the total is 1.000; without Resist Magic it is 10.000. Expectations enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 0, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { warpResist: true, resistMagic: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 5.482, sdDmgToB: 4.500, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 4.980, sdIrrDmgToB: 5.000 },
  },
  warpAttackBeforeSupremeLightCoM: {
    desc: 'CoM 1 runs Warp Creature early in the recompute (0x9074C) and Supreme Light late (0x90992), so melee 5 halves to 2 and then gains +2 = 4. Adding first would give floor(7/2)=3.',
    version: V_COM,
    a: { atk:5, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Life' }, abilities: { supremeLight: true, warpAttack: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  warpAttackHalvesGazeCoM: {
    desc: 'CoM 1 Warp Attack halves the shared .ranged slot with no ranged_type test (0x90764), so a hidden gaze of 5 fires at floor(5/2)=2.',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'gaze_stoning', rtb:5, atk:0, hp:10, abilities: { warpAttack: true } },
    b: { atk:0, def:0, hp:20, abilities: { stoningImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2, sdDmgToB: 0.000 },
  },
  warpAttackBeforeTacticianCoM: {
    desc: 'CoM 1 writes the Tactician retort at 0x90AB4-0x90AF6, after the Warp Creature block: a hero\'s melee 5 halves to 2 and then gains Tactician\'s +2 = 4. Adding first would give floor(7/2)=3.',
    version: V_COM,
    a: { identity: { isHero: true }, atk:5, toHitMod:70, hp:10, abilities: { tactician: true, warpAttack: true } },
    b: { atk:0, def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  shatterBeforeSupremeLightCoM: {
    desc: 'CoM 1 caps a Shattered attack at 1 (0x907DC) and only then adds Supreme Light (0x90A2C), so melee 5 ends at 1+2=3, not 1. Nothing here involves Warp — it is the same post-Warp tail, applied in recompute order.',
    version: V_COM,
    a: { atk:5, toHitMod:70, hp:10, abilities: { caster: true, supremeLight: true, shatter: true } },
    b: { atk:0, def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  // CoM 1's Caster: BU_Construct stores mana_max 40 or 20 from the row's Caster bits
  // (com1:0x8EF45..0x8EF5B), and Supreme Light's gate admits a unit whose mana_max is not 0
  // (com1:0x909F2).
  casterSupremeLightCoM1: {
    desc: 'CoM 1 Supreme Light on a custom High Men unit with no ranged attack: the Caster control states USA_CASTER_20, so BU_Construct stores mana_max 20 (com1:0x8EF59..0x8EF5B) and the gate of Supreme Light admits the unit (com1:0x909F2), adding 2 melee (com1:0x90A2C). Three dice at 100% against Defense 0 deal 3.000; without Caster the gate refuses the unit and the one die deals 1.000. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, abilities: { caster: true, supremeLight: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  casterDemonSupremeLightCoM1: {
    desc: 'The roster Demon carries only USA_CASTER_40 (in the Attribs_1 of its row), which the Caster control states as marked; BU_Construct stores mana_max 40 (com1:0x8EF4F..0x8EF5B), and with no ranged attack and a Death race the Demon passes the gate of Supreme Light on its mana alone (com1:0x909F2): melee 14 becomes 16. Sixteen dice at 40% To hit against Defense 0 deal 6.398, against 5.599 for fourteen. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_COM,
    aUnitName: 'Demon',
    a: { abilities: { supremeLight: true } },
    b: { def:0, hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.398, sdDmgToB: 1.960 },
  },
  // The Combat Summoned Demon's two outcomes of the combat-summon loader's `Random(4)`
  // (com1:0x75D27; `Reference docs/DOS reconstructed/F837.com1-demon-draw.evidence.md`), each
  // stated by the Demon: no grant control, on the card above.
  demonSummonGrantCoM1: {
    desc: 'A Combat Summoned roster Demon whose summoning draw gave the grant (Demon: no grant unmarked): the loader stores save modifier -4, Attribs_1 high byte 0x83, which clears Caster 40, Life Steal and Death Touch, and mana 0 (com1:0x75D3D..0x75D4D). With no mana, no ranged attack and a Death race, the Demon fails the gate of Supreme Light (com1:0x909F2), so melee stays 14: fourteen dice at 40% against Defense 0, 5.6. Death Touch and Life Steal roll against resistance 13 - 4 = 9: a d10 of 10 fails, which the engine\'s d10 shows with probability 0.09998. Death Touch then destroys the 100-HP figure; otherwise melee and Life Steal\'s 1 point land: 0.1 * 100 + 0.9 * (5.6 + 0.1) = 15.13, 15.126 with the engine\'s die. Life Steal\'s 1 point is Undeath damage and heals the Demon by 1 extra hit. The kept draw is demonSummonNoGrantCoM1. The record instrument (tools/oracle_compare.js), which runs the game\'s own combat-summon load with the draw answered 1, and the attack instrument (tools/attack_compare.js) agree (enumerated).',
    version: V_COM,
    aUnitName: 'Demon',
    a: { abilities: { combatSummoned: true, supremeLight: true } },
    b: { def:0, hp:100, res:13 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 15.126, sdDmgToB: 28.342,
      healToA: 0.100, sdHealToA: 0.300, regDmgToB: 15.596, sdRegDmgToB: 30.053,
      undDmgToB: 0.100, sdUndDmgToB: 0.300 },
  },
  demonSummonNoGrantCoM1: {
    desc: 'The same card with Demon: no grant marked, the draw of 2 to 4: the loader returns -1 before the grant (com1:0x75D36..0x75D3B), so the Demon keeps its row\'s Attribs_1 0x434C, Caster 40, and mana 40 (BU_Construct, com1:0x8EF4F..0x8EF5B), save 0 and no Life Steal or Death Touch. Its mana admits it to Supreme Light (com1:0x909F2): melee 14 becomes 16, and sixteen dice at 40% against Defense 0 deal 6.398, as casterDemonSupremeLightCoM1. The grant would give 15.126 (demonSummonGrantCoM1). The record instrument (tools/oracle_compare.js), with the draw answered 2, and the attack instrument (tools/attack_compare.js) agree (enumerated).',
    version: V_COM,
    aUnitName: 'Demon',
    a: { abilities: { combatSummoned: true, demonNoGrant: true, supremeLight: true } },
    b: { def:0, hp:100, res:13 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.398, sdDmgToB: 1.960 },
  },
  // A Combat Summoned unit's slot is not rebuilt before the summon loads it
  // (`Reference docs/DOS reconstructed/F841.com1-summon-vacant-slot.evidence.md`).
  combatSummonedLionheartCoM1: {
    desc: 'A Combat Summoned CoM 1 unit with Lionheart, which on the summoned unit, having no overland existence, is a combat cast after the summon (the project CLAUDE.md, *Rulings*). In the game the summon appends the unit past every battle slot the combat start rebuilds (FUN_75BE4, com1:0x75BF3..0x75C09), so no rebuild reads the slot before Load_Battle_Unit has copied the unit; the port makes no combat-start rebuild with no unit loaded. With Lionheart the unit has 2 figures of 2 + 8 / 2 = 6 hit points (com1:0x8E943..0x8E94C) and melee 2 + 3 (com1:0x8F682). At 100% against Defense 0 it deals 10, and B\'s counterattack deals 20 regular damage, published capped at A\'s 12 hit points. The record and attack instruments (tools/oracle_compare.js, tools/attack_compare.js) agree, the attack enumerated. Without Lionheart both are 4.',
    version: V_COM,
    a: { figs:2, atk:2, toHitMod:70, def:0, hp:2, abilities: { combatSummoned: true, lionheart: true } },
    b: { atk:20, toHitMod:70, def:0, hp:20 },
    expected: { dmgToA: 12.000, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000,
      regDmgToA: 20.000, sdRegDmgToA: 0.000 },
    vacuity: {
      'a.ability.combatSummoned':
        'Keep, and the absence is the rule under test: an ordinary unit loads at the combat start and Lionheart reads its loaded figures, for the same 10 and 12. The fixture witnesses that Combat Summoned with Lionheart computes at all; a port that rebuilt the unloaded slot would halt on its 0 figures.',
    },
  },
  // A Combat Summoned roster Zombies card states the unit the summon's Create_Unit makes, with no
  // in-place conversion (Zombie Mastery) stated before it.
  zombiesCombatSummonedHolyWeaponRefusedCoM1: {
    desc: 'A Combat Summoned roster Zombies card is the unit the class-0 summon creates, `Create_Unit(type, owner, 0, 0, 9, 2000)` (com1:0x82F04..0x82F21; F455.3.com1-summon.evidence.md): a Zombies row from the start, with no High Men Spearmen for Zombie Mastery to convert. The summoned unit has no overland existence, so Holy Weapon, which can also be cast overland, is a combat cast after the summon (the project CLAUDE.md, *Rulings*), and the combat target screen refuses it: its target type is the normal units of the caster, and the Zombies type is at or above the normal/fantastic cut 0x97 (com1:0x8632D..0x8633B, refused at 0x8692E). The Zombies deal 6.652, as without it, all undeath damage from their Create Undead. Admitted on a Spearmen before an in-place conversion it would survive onto the Zombies and raise their To Hit, for 8.758. The record and attack instruments (tools/oracle_compare.js, tools/attack_compare.js) agree, the attack enumerated.',
    version: V_COM,
    aUnitName: 'Zombies',
    a: { abilities: { combatSummoned: true, holyWeapon: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 1.287, sdDmgToA: 1.112, dmgToB: 6.652, sdDmgToB: 2.472,
      regDmgToB: 0, sdRegDmgToB: 0, undDmgToB: 6.652, sdUndDmgToB: 2.472 },
  },
  zombiesCombatSummonedFlameBladeRefusedCoM1: {
    desc: 'As zombiesCombatSummonedHolyWeaponRefusedCoM1 for Flame Blade, whose combat cast the target screen likewise refuses on the summoned Zombies type (com1:0x8692E): the Zombies deal 6.652. Admitted on a Spearmen before an in-place conversion it would raise their melee to 7, for 13.368. The record and attack instruments agree, the attack enumerated.',
    version: V_COM,
    aUnitName: 'Zombies',
    a: { abilities: { combatSummoned: true, flameBlade: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 1.287, sdDmgToA: 1.112, dmgToB: 6.652, sdDmgToB: 2.472,
      regDmgToB: 0, sdRegDmgToB: 0, undDmgToB: 6.652, sdUndDmgToB: 2.472 },
  },
  // A Combat Summoned unit has no overland existence (the project CLAUDE.md, *Rulings*: a card
  // that states an already-converted unit): a spell that can be cast only overland is refused on
  // it, and one that can also be cast in combat is a combat cast after the summon.
  combatSummonedEnduranceRefusedCoM1: {
    desc: 'A Combat Summoned CoM 1 unit marked Endurance, a spell that can be cast only overland (SPELLDAT eligibility 1): the summoned unit has no overland existence, so the Ruling refuses it, and Defense stays 2. The counterattack of B, 6 at 100% To Hit against 2 Defense dice at 30%, deals 6 - 0.6 = 5.4; the 1 melee die of A at 30% deals 0.3. The +2 Defense of Endurance, as on the same card not summoned, would give 6 - 1.2 = 4.8. The record and attack instruments (tools/oracle_compare.js, tools/attack_compare.js) agree, the attack enumerated.',
    version: V_COM,
    a: { figs:1, atk:1, def:2, hp:20, abilities: { combatSummoned: true, endurance: true } },
    b: { atk:6, toHitMod:70, def:0, hp:50 },
    expected: { dmgToA: 5.400, sdDmgToA: 0.648, dmgToB: 0.300, sdDmgToB: 0.458 },
  },
  combatSummonedIronSkinCombatCastCoM1: {
    desc: 'The same card marked Iron Skin instead, a spell that can also be cast in combat (SPELLDAT eligibility 0): on the summoned unit it is a combat cast after the summon, through the combat target screen and resolver, and gives +5 Defense. The counterattack of B, 6 at 100% against 7 Defense dice at 30%, deals 6 - 2.1 = 3.9 (3.901 with the die of the engine); A deals 0.3. Refused, it would leave 5.4. The record and attack instruments (tools/oracle_compare.js, tools/attack_compare.js) agree, the attack enumerated.',
    version: V_COM,
    a: { figs:1, atk:1, def:2, hp:20, abilities: { combatSummoned: true, ironSkin: true } },
    b: { atk:6, toHitMod:70, def:0, hp:50 },
    expected: { dmgToA: 3.901, sdDmgToA: 1.212, dmgToB: 0.300, sdDmgToB: 0.458 },
  },
  // A Combat Summoned unit's stored level is Create_Unit's 0 (the project CLAUDE.md's Ruling on
  // the stored level): Crusade and the Warlord retort reach it only through Heroism's floor.
  combatSummonedCatapultCrusadeLevelZeroCoM1: {
    desc: "A Combat Summoned CoM 1 custom Catapult whose owning wizard has Crusade. The summon's Create_Unit stores Level 0 (com1:0x97CF5) and no Calc_Unit_Level store reaches the unit before the click (the project CLAUDE.md's Ruling on the stored level), so Crusade, which Calc_Unit_Level alone adds (com1:0x977DC), leaves it at level 0: melee 2, at 30% + 10% for the Catapult's magic weapons (com1:0x8EEA4..0x8EEAF), 0.800 against Defense 0. Stored at level 1 it would roll 3 dice for 1.200. The record and attack instruments (tools/oracle_compare.js, tools/attack_compare.js) agree, the attack enumerated.",
    version: V_COM,
    a: { figs:1, atk:2, toHitMod:0, hp:10, identity: { specialUnit:'catapult', baseRace:'Generic' },
      abilities: { combatSummoned: true, crusade: true } },
    b: { atk:0, def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.800, sdDmgToB: 0.693 },
  },
  combatSummonedCatapultWarlordCrusadeLevelZeroCoM1: {
    desc: "The same summoned Catapult with the Warlord retort as well as Crusade: neither reaches the stored level 0, so melee stays 2 for 0.800. Stored at level 2 it would roll 4 dice for 1.600. The record and attack instruments (tools/oracle_compare.js, tools/attack_compare.js) agree, the attack enumerated.",
    version: V_COM,
    a: { figs:1, atk:2, toHitMod:0, hp:10, identity: { specialUnit:'catapult', baseRace:'Generic' },
      abilities: { combatSummoned: true, warlordRetort: true, crusade: true } },
    b: { atk:0, def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.800, sdDmgToB: 0.693 },
  },
  combatSummonedCatapultHeroismCrusadeFloorCoM1: {
    desc: "The same summoned Catapult with Crusade and Heroism, which on the summoned unit is a combat cast after the summon (the project CLAUDE.md, *Rulings*). BU_Apply_Level_Bonus floors the stored level 0 at Heroism's 3 plus 1 for Crusade, below the type bound 0x97 (com1:0x8F8B3..0x8F8DF), and stores 4 (com1:0x8F8EE); the level table's four steps give melee +3, Defense +3 and Resistance +2 (com1:0x8FACA). Five melee dice at 40% deal 2.000 (1.9995 with the engine's die). Heroism alone would floor at 3 for 1.600. The record and attack instruments (tools/oracle_compare.js, tools/attack_compare.js) agree, the attack enumerated.",
    version: V_COM,
    a: { figs:1, atk:2, toHitMod:0, hp:10, identity: { specialUnit:'catapult', baseRace:'Generic' },
      abilities: { combatSummoned: true, heroism: true, crusade: true } },
    b: { atk:0, def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 1.095 },
  },
  // The pair below witnesses the DOS Shatter cast and its target class:
  // `shatterBeforeSupremeLightCoM` above is the only other DOS Shatter card, and it states a To
  // Hit override and carries no established race. Neither card here carries a To Hit or To Block
  // override.
  shatterCastAdmittedMoM131: {
    summary: 'Shatter cast on a High Men unit cuts its melee 5 down to 1.',
    desc: 'Shatter through the admitted cast handler\'s write, not a preloaded flag: the admitted handler ORs BUE_SHATTER 0x0010 into BATTLE_UNIT.Combat_Effects, the store the class-13/16 resolver writes at 131:0x822E5, and the recompute block at 131:0x90AD1 caps melee 5 at 1 off that bit alone. High Men is a mundane race, byte 8, which is what the class-16 human target type 11 admits (combat.c:1753-1764; the compare is signed). One attack die at the ordinary 30% To Hit against a defender with 0 defence dice: E = 0.300, sd = sqrt(0.3*0.7) = 0.458. Refusing the admission returns the row to the unshattered 5 dice, E = 1.500 at sd 1.025, which is the sibling row below.',
    version: V_MOM_131,
    a: { atk: 5, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { shatter: true } },
    b: { def: 0, hp: 10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  shatterCastRefusedRealmRaceMoM131: {
    summary: 'Shatter is refused on a Life-race unit, so its melee 5 stays unchanged.',
    desc: 'The same card with a realm race and the Fantastic flag still clear. The engine\'s class-16 target test is the race byte, not the Fantastic flag - `bu->race < RACE_FIRST_FANTASTIC` at 131:0x85F46..0x85F50 - and Life is byte 0x13, so the cast is refused and no BUE_SHATTER bit is written. Melee stays 5: five dice at the ordinary 30% To Hit against 0 defence dice, E = 1.500, sd = sqrt(5*0.3*0.7) = 1.025. A test of the Fantastic flag instead would admit this non-Fantastic realm race and cap the same card at 0.300.',
    version: V_MOM_131,
    a: { atk: 5, hp: 10, identity: { baseRace: 'Life', baseFantastic: false },
      abilities: { shatter: true } },
    b: { def: 0, hp: 10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.494, sdDmgToB: 1.024 },
  },
  // The three rows below witness the DOS Warp Creature cast and its three
  // `Combat_Effects` bits: every other DOS Warp card states a To Hit or To Block override and
  // carries no established race. None of these three states a threshold.
  warpAttackCastAdmittedMoM131: {
    summary: 'Warp Creature (Attack) cast in combat halves a High Men unit\'s melee 6 to 3.',
    desc: 'Warp Attack through the admitted cast handler\'s write, not a preloaded flag: the admitted handler ORs BUE_WARPED_ATTACK 0x0080 into BATTLE_UNIT.Combat_Effects, the word the writer at 0xAE020 ORs (F250.3.warp.evidence.md), and the recompute block at 131:0x90A26 halves melee off that bit alone - `bu->melee -= (bu->melee + 1) / 2`, so 6 becomes 3. Three attack dice at the ordinary 30% To Hit against a defender with 0 defence dice: E = 3*0.3 = 0.900, sd = sqrt(3*0.3*0.7) = 0.794. Losing the bit returns the row to the unwarped 6 dice, E = 1.800 at sd 1.122.',
    version: V_MOM_131,
    a: { atk: 6, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { warpAttack: true } },
    b: { def: 0, hp: 10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.896, sdDmgToB: 0.793 },
  },
  warpResistCastAdmittedMoM131: {
    summary: 'Warp Creature (Resistance) cast in combat zeroes resistance 6; Stoning Touch then always kills.',
    desc: 'The Resistance choice, on its own bit: the handler ORs BUE_WARPED_RESIST 0x0200 and the recompute block at 131:0x90AB0 zeroes `bu->resist` off it. The Resistance 6 becomes 0, so the attacking Stoning Touch at strength 0 faces a roll it cannot pass and the figure is stoned every time - 10 HP, irreversibly, E = 10.000 at sd 0. The melee die own 0.300 is inside that cap rather than added to it. A wrong or missing bit leaves Resistance at 6, and the same card falls to E = 4.180.',
    version: V_MOM_131,
    a: { atk: 1, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false },
      dosSpecial: { magnitude: 0, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def: 0, res: 6, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { warpResist: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000,
      regDmgToB: 0.299, sdRegDmgToB: 0.458, irrDmgToB: 10.000, sdIrrDmgToB: 0.000 },
  },
  warpAttackAndDefenseCastOneRecordMoM131: {
    summary: 'Two Warp Creature casts on one unit: halved melee and halved defense apply together.',
    desc: 'Two of the three choices on one record, which is what states that the stores are an OR of distinct bits rather than one carrier being assigned. The engine writer picks one mask per cast - 1.31 by a retrying 1/2/3 map - so two marks state two casts, and both bits must stand afterwards. B is warped in Attack and in Defense: BUE_WARPED_ATTACK takes its melee 6 to 3 (131:0x90A26) and BUE_WARPED_DEFENSE takes its defence 1 to 0 (131:0x90A69, `bu->defense -= (bu->defense + 1) / 2`). The attacker four dice then meet no defence die at all, E = 4*0.3 = 1.200 at sd = sqrt(4*0.3*0.7) = 0.917, and the counterattack is three dice against 0 defence, E = 0.900 at sd 0.794. The defender cannot die first, so the counterattack always happens. Keeping only the Attack bit gives 0.972 against 0.900; keeping only the Defense bit gives 1.200 against 1.800.',
    version: V_MOM_131,
    a: { atk: 4, def: 0, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false } },
    b: { atk: 6, def: 1, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { warpAttack: true, warpDefense: true } },
    expected: { dmgToA: 0.896, sdDmgToA: 0.793, dmgToB: 1.195, sdDmgToB: 0.915 },
  },
  warpCastRefusedMagicImmunityMoM131: {
    summary: 'Warp Creature is refused on a Magic Immune Sky Drake; its melee and breath stay full.',
    desc: 'The refusal arm, which no DOS card had. The witness is an innate Magic Immunity: the MoM 1.31 Sky Drake carries it on its roster template, and the request is refused. Melee 20 and the Lightning Breath rider 20 both survive unwarped, and both roll in the melee phase at 60% To Hit - the base 30% plus the template To Hit 30 - against 0 defence dice: 40 dice, E = 24.000, sd = sqrt(40*0.6*0.4) = 3.098. Admitting the request would halve the melee alone, MoM Warp Attack not reaching a ranged stat, leaving 10 + 20 = 30 dice and E = 18.000. **This number is not a single-mutation witness and is not claimed as one**, for the reason shatterCastRefusedMagicImmunityWarlord states.',
    version: V_MOM_131,
    aUnitName: 'Sky Drake',
    a: { abilities: { warpAttack: true } },
    b: { def: 0, hp: 50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 23.906, sdDmgToB: 3.101 },
  },
  warpDarknessOrderMoM: {
    summary: 'Darkness\' +1 melee on a Death creature is added before Warp Creature halves it.',
    desc: 'MoM runs Warp Creature last in the recompute (0x90A63), so Darkness\'s +1 on a Death creature is already in the melee it halves: floor((4+1)/2)=2.',
    version: V_MOM_131,
    darkness: true,
    a: { atk:4, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Death' }, abilities: { warpAttack: true } },
    b: { atk:0, def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'combat.darkness':
        'Keep. Inert through arithmetic parity, not through absence: floor((4+1)/2) and floor(4/2) are both 2, so at an even melee the +1 cannot show. Measured: the same card at atk 5 gives 3 with Darkness and 2 without, so Darkness does reach a MoM Death creature and Warp does halve it afterwards. The fixture\'s live claim is the version ordering - warpAttack is live at delta 3, and warpDarknessOrderCoM pins 3.000 against this 2.000. The two jobs cannot share one card: the version contrast needs an even melee and an observable +1 needs an odd one, and at atk 5 both versions measure 3.',
    },
  },
  warpDarknessOrderCoM: {
    desc: 'CoM 1 moved Warp Creature to 0x9074C, ahead of Darkness at 0x908ED: floor(4/2)+1=3.',
    version: V_COM,
    darkness: true,
    a: { atk:4, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Death' }, abilities: { warpAttack: true } },
    b: { atk:0, def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  gazeLevelLadderMoM: {
    summary: 'Champion level bonuses also raise a Stoning Gaze\'s strength.',
    desc: 'MoM\'s level routine has no ranged_type gate, so a Champion gaze takes the full ranged ladder: 5+3=8. On 1.31 Champion is Elite experience with the owner\'s Warlord retort and Crusade.',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'gaze_stoning', rtb:5, atk:0, hp:10, level:'elite', abilities: { warlordRetort: true, crusade: true } },
    b: { atk:0, def:0, hp:20, abilities: { stoningImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8, sdDmgToB: 0.000 },
  },
  gazeLevelLadderCoM: {
    desc: 'CoM 1 skips the .ranged level step for ranged_type >= 100 on every row but Veteran (0x8FA9A), so a Champion gaze (Elite experience with the owner\'s Warlord retort and Crusade) gains only +1: 5+1=6. The attack instrument agrees (enumerated).',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'gaze_stoning', rtb:5, atk:0, hp:10, level:'elite', abilities: { warlordRetort: true, crusade: true } },
    b: { atk:0, def:0, hp:20, abilities: { stoningImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6, sdDmgToB: 0.000 },
  },
  doomGazeLevelLadderMoM: {
    summary: 'Champion level bonuses also raise a Doom Gaze\'s strength.',
    desc: 'Doom Gaze strength is the same .ranged slot, so MoM\'s Champion ladder reaches it too: 4+3=7. On 1.31 Champion is Elite experience with the owner\'s Warlord retort and Crusade.',
    version: V_MOM_131,
    a: { rtbType:'gaze_multiple', rtb:4, hp:10, level:'elite', abilities: { warlordRetort: true, crusade: true } },
    b: { def:10, res:10, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7, sdDmgToB: 0.000 },
  },
  doomGazeLevelLadderCoM: {
    desc: 'CoM 1 gives the same Champion Doom Gaze only the Veteran step: 4+1=5. The attack instrument agrees (enumerated).',
    version: V_COM,
    a: { rtbType:'gaze_multiple', rtb:4, hp:10, level:'elite', abilities: { warlordRetort: true, crusade: true } },
    b: { def:10, res:10, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5, sdDmgToB: 0.000 },
  },
  warpDefenseBeforeSupremeLightCoM: {
    desc: "CoM 1's recompute runs Warp Creature's Defense outcome (com1:0x90776..0x90791) before Supreme Light (com1:0x90A4F; Reference docs/DOS reconstructed/F449.5b.com1-battlefield.evidence.md): Defense 9 / 3 = 3, then Supreme Light adds Resistance 9 / 3 = 3, for 6. 8 melee hits at 100% to hit against 6 dice blocking about 30% each deal 6.200. Supreme Light's +2 melee is ungated (com1:0x90A2C), so B counters with 2 dice at 30% against Defense 0, for 0.600. The attack instrument (tools/attack_compare.js) agrees (enumerated). Adding before dividing would give 12 / 3 = 4 Defense and 6.800.",
    version: V_COM,
    a: { atk:8, toHitMod:70, hp:10 },
    b: { def:9, res:9, hp:10, identity: { baseFantastic: true, baseRace: 'Life' }, abilities: { warpDefense: true, supremeLight: true } },
    expected: { dmgToA: 0.600, sdDmgToA: 0.648, dmgToB: 6.200, sdDmgToB: 1.122 },
  },

  // --- Weakness ---
  weaknessMeleePenalty: {
    version: 'mom_1.31',
    summary: 'Weakness lowers the attacker\'s melee by 2.',
    desc: 'Weakness melee: 5 atk − 2 = 3, 100% hit vs 0 def → 3 dmg',
    a: { atk:5, toHitMod:70, hp:10, abilities: { weakness: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  weaknessMissileRangedPenalty: {
    version: 'mom_1.31',
    summary: 'Weakness lowers a missile ranged attack by 2.',
    desc: 'Weakness missile ranged: 5 rtb − 2 = 3, 100% hit vs 0 def → 3 dmg',
    a: { toHitMod: 70, rtbType:'missile', rtb:5, hp:10, abilities: { weakness: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  weaknessThrownNotAffected131: {
    version: 'mom_1.31',
    summary: 'Game bug: Weakness lowers melee by 2 but leaves the thrown attack untouched.',
    desc: 'Weakness thrown (MoM 1.31 bug): thrown 5 NOT reduced, melee 5 − 2 = 3 → total 8 dmg',
    a: { atk:5, rtbType:'thrown', rtb:5, toHitMod:70, hp:10, abilities: { weakness: true } },
    b: { atk:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  weaknessThrownFixed160: {
    desc: 'Weakness thrown (MoM CP 1.60 fixed): the recompute lowers melee 5 to 3 (160:0x908EA) and the thrown 5 to 3 as well (160:0x90925), so thrown 3 + melee 3 at 100% against no defense = 6. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:5, rtbType:'thrown', rtb:5, toHitMod:70, hp:10, abilities: { weakness: true } },
    b: { atk:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  weaknessMeleePenaltyMoM: {
    summary: 'Weakness lowers melee by 2 (version comparison case).',
    desc: 'Weakness melee MoM: 5 atk − 2 = 3, 100% hit vs 0 def → 3 dmg',
    version: V_MOM_131,
    a: { atk:5, toHitMod:70, hp:10, abilities: { weakness: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  weaknessMeleePenaltyCoM2: {
    desc: 'Weakness melee CoM2: 5 atk − 3 = 2, 100% hit vs 0 def → 2 dmg',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10, abilities: { weakness: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  weaknessBoulderNotAffected: {
    version: 'mom_1.31',
    summary: 'Weakness does not reduce a boulder ranged attack; only missiles are affected.',
    desc: 'Weakness boulder: boulder rtb NOT reduced (only missile affected) — 5 rtb 100% vs 0 def → 5 dmg',
    a: { toHitMod: 70, rtbType:'boulder', rtb:5, hp:10, abilities: { weakness: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  weaknessBoulderNotAffectedMoM: {
    summary: 'Weakness leaves a boulder ranged attack unchanged (version comparison case).',
    desc: 'Weakness boulder MoM: only missile is affected — 5 rtb 100% vs 0 def → 5 dmg',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'boulder', rtb:5, hp:10, abilities: { weakness: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Weakness does not reach a boulder in MoM, so the only feature the fixture adds cannot move the number.',
      'a.ability.weakness':
        'Keep, and the absence is the rule under test: MoM\'s penalty reaches missile only. weaknessBoulderPenaltyCoM runs the same card in CoM 1, where every ranged type is affected, and pins 2.000 against this 5.000. Note weaknessBoulderNotAffected is a byte-identical fixture at the same resolved version, filed under the artificial MoM group; this is the copy with the version-contrast job.',
    },
  },
  weaknessBoulderPenaltyCoM: {
    desc: 'Weakness boulder CoM 1: every ranged type is affected — 5 rtb − 3 = 2, 100% vs 0 def → 2 dmg',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'boulder', rtb:5, hp:10, abilities: { weakness: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  weaknessMagicRangedNotAffectedMoM: {
    summary: 'Weakness does not reduce a Chaos magical ranged attack.',
    desc: 'Weakness magic ranged MoM: only missile is affected — 5 rtb 100% vs 0 def → 5 dmg',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'magic_c', rtb:5, hp:10, abilities: { weakness: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Weakness does not reach a magical ranged attack in MoM, so the only feature the fixture adds cannot move the number.',
      'a.ability.weakness':
        'Keep, and the absence is the rule under test: MoM\'s penalty reaches missile only. weaknessMagicRangedPenaltyCoM runs the same card in CoM 1 and pins 2.000 against this 5.000.',
    },
  },
  weaknessMagicRangedPenaltyCoM: {
    desc: 'Weakness magic ranged CoM 1: every ranged type is affected — 5 rtb − 3 = 2, 100% vs 0 def → 2 dmg',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'magic_c', rtb:5, hp:10, abilities: { weakness: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  weaknessBreathNotAffectedCoM2: {
    desc: 'Weakness breath (CoM2): base melee 1 reduced to 0 by Weakness (−3) still initiates the sequence; fire breath 5 NOT reduced — 5 rtb 100% vs 0 def → 5 dmg (breath would not fire if base melee were 0)',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { fireBreath: { strength:5, type:'fire' } }, hp:10, abilities: { weakness: true } },
    b: { def:0, toBlkMod:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  weaknessBreathPenaltyWarlord: {
    desc: 'Weakness breath (Warlord): base melee 1 reduced to 0 by Weakness (−3) still initiates the sequence; fire breath 5 − 3 = 2 — 2 rtb 100% vs 0 def → 2 dmg',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, modernAttacks: { fireBreath: { strength:5, type:'fire' } }, hp:10, abilities: { weakness: true } },
    b: { def:0, toBlkMod:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },

  // --- Mind Storm ---
  mindStormCastMeleeMoM131: {
    summary: 'Mind Storm cast in combat takes 5 from the attacker\'s melee 8.',
    desc: 'Class-14 Mind Storm ORs 0x0008 into DOS Combat_Effects; 8 melee dice lose 5 and hit at 100%, dealing 3 damage.',
    version: V_MOM_131,
    a: { atk: 8, toHitMod: 70, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { mindStorm: true } },
    b: { hp: 10, identity: { baseRace: 'High Men', baseFantastic: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  mindStormCastDefenseCP160: {
    desc: 'CP 1.60 Mind Storm stores its battle bit (160:0x82520) and the recompute takes the defender\'s defense 5 to 0 (160:0x9097E), so one attack die at 30% (faces 8 to 10 of Random(10), 153/512) faces no defense: 0.299. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk: 1, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false } },
    b: { def: 5, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { mindStorm: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  mindStormCastMeleeCoM1: {
    desc: 'CoM 1 reads the battle bit and takes 3 from melee; 8 guaranteed dice become 5.',
    version: V_COM,
    a: { atk: 8, toHitMod: 70, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { mindStorm: true } },
    b: { hp: 10, identity: { baseRace: 'High Men', baseFantastic: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  mindStormCastResolverRefusedMagicImmunityMoM131: {
    summary: 'Mind Storm passes targeting on a Magic Immune Sky Drake but then fails; its stats stay full.',
    desc: 'F331. The target screen admits Mind Storm against an innately Magic-Immune Sky Drake, then the resolver-local Magic Immunity guard refuses it before 0x0008 is written; melee and breath strengths remain unchanged.',
    version: V_MOM_131,
    aUnitName: 'Sky Drake',
    a: { abilities: { mindStorm: true } },
    b: { def: 0, hp: 50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 23.906, sdDmgToB: 3.101 },
  },
  mindStormTargetScreenRefusedIllusionImmunityMoM131: {
    summary: 'Mind Storm cannot target an Illusion Immune unit, so its full counterattack lands.',
    desc: 'The player target screen refuses Mind Storm (Sorcery) on an Illusion-Immune target before the resolver runs (combat.c 131:0x86295), so B keeps its melee 6 and its counter deals 6 at 100% against no defence; A deals 1. With the curse stored, B would strike for 1. The attack instrument (tools/attack_compare.js), which casts the curse through WIZARDS.EXE\'s own target screen and resolver, agrees.',
    version: V_MOM_131,
    a: { atk: 1, toHitMod: 70, def: 0, hp: 20 },
    b: { atk: 6, toHitMod: 70, def: 0, hp: 20,
      abilities: { illusionImmunity: true, mindStorm: true } },
    expected: { dmgToA: 6.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  mindStormMeleePenaltyMoM: {
    version: 'mom_1.31',
    summary: 'Mind Storm lowers the attacker\'s melee by 5.',
    desc: 'Mind Storm MoM: 8 atk − 5 = 3, 100% hit vs 0 def → 3 dmg',
    a: { atk:8, toHitMod:70, hp:10, abilities: { mindStorm: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  mindStormRangedPenaltyMoM: {
    version: 'mom_1.31',
    summary: 'Mind Storm lowers a missile ranged attack by 5.',
    desc: 'Mind Storm MoM ranged: 8 rtb − 5 = 3, 100% hit vs 0 def → 3 dmg',
    a: { toHitMod: 70, rtbType:'missile', rtb:8, hp:10, abilities: { mindStorm: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  mindStormDefPenaltyMoM: {
    version: 'mom_1.31',
    summary: 'Mind Storm lowers the defender\'s defense by 5, from 6 to 1.',
    desc: 'Mind Storm MoM: -5 def. Defender 6 def reduced to 1, so 1 guaranteed hit vs 1 die at 30% block → 0.7',
    a: { atk:1, toHitMod:70, hp:10 },
    b: { def:6, hp:10, abilities: { mindStorm: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.701, sdDmgToB: 0.458 },
  },
  mindStormMeleePenaltyCoM2: {
    desc: 'Mind Storm CoM2: 8 atk − 3 = 5, 100% hit vs 0 def → 5 dmg',
    version: V_COM2,
    a: { atk:8, hitChance:70, hp:10, abilities: { mindStorm: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },

  // --- Web (Webbed: the web destroyed, its remnants left) ---
  webbedFlyingDefenderMoM131: {
    summary: 'A web broken free still grounds a Chaos Channels flyer, so a ground unit can melee it.',
    desc: 'Webbed on a MoM 1.31 defender that flies by Chaos Channels\' Wings: card a\'s wizard casts Web through the target screen and the class-14 store (`Combat_Effects` |= BUE_WEB, 131:0x82520), and the destroyed web leaves `Web_HP` 0 with BUE_WEB still set. `Battle_Unit_Is_Flying` then answers false (131:0x76434), so the ground attacker\'s melee click is admitted and deals 3 at 100% against no defence (without Webbed: 0, `ccFlightCastMoM131`).',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { ccFlight: true, webbed: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  webbedFlyingAttackerMoM131: {
    summary: 'A web broken free grounds a Chaos Channels flying attacker, so it cannot reach a flyer.',
    desc: 'Webbed on a MoM 1.31 attacker that flies by Chaos Channels\' Wings, against a flying defender: card b\'s wizard casts Web on card a\'s unit, which the screen read with the caster\'s side as its player admits (CLAUDE.md, *Rulings*). The remnant leaves the attacker grounded (131:0x76434), so `BU_Can_Reach_Target` refuses a melee click on a flyer by a unit with no ranged attack (131:0x6D30F) and nothing is dealt (without Webbed: 3.0).',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, hp:10, abilities: { ccFlight: true, webbed: true } },
    b: { def:0, hp:10, abilities: { ccFlight: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
  },
  webbedAttackerHasMovementMoM131: {
    summary: 'An attacker that has broken free of Web can still move and melee a ground unit.',
    desc: 'Webbed on a MoM 1.31 attacker, against a ground defender. Web\'s store and its cast\'s `Battle_Unit_Moves2` leave no movement while `Web_HP` is positive (131:0x8255B, 0x9F145), which the click handler refuses (131:0x6D299); the destroyed web states what a later round\'s preparation pass leaves, `Web_HP` 0 and the ordinary movement store (131:0x6C6C7), so the click is made and deals 3 at 100% against no defence.',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, hp:10, abilities: { ccFlight: true, webbed: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  webbedFlightDefenderMoM131: {
    summary: 'A web broken free grounds a unit flying by the Flight spell, so a ground unit can melee it.',
    desc: 'Webbed on a MoM 1.31 defender that flies by the Flight spell, cast overland: the destroyed web leaves BUE_WEB set, so `Battle_Unit_Is_Flying` answers false although the enchantment stays (131:0x76434), and `BU_Apply_Battlefield_Effects` clears the battle record\'s flying flag `BU_Apply_Specials` set (131:0x90B53). The ground attacker\'s melee click is admitted and deals 3 at 100% against no defence (without Webbed: 0, flightCastDefenderMoM131).',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { enchantment_flying: true, webbed: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  webbedNonCorporealRefusedMoM131: {
    summary: 'Web cannot be cast on a Non-Corporeal flyer, so a ground unit still cannot melee it.',
    desc: 'Webbed on a Non-Corporeal MoM 1.31 defender that flies by Chaos Channels\' Wings: the target screen\'s Web body refuses a target with `Abilities` & 0x0800 (131:0x860AF), so no Web state is written, the defender still flies, and the ground attacker\'s melee click is refused: nothing is dealt (without Non-Corporeal: 3.0, `webbedFlyingDefenderMoM131`).',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { nonCorporeal: true, ccFlight: true, webbed: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
  },
  webbedFlightAttackerWaterCombatMoM131: {
    summary: 'A unit flying by the Flight spell still attacks a ship in a water battle after a web grounds it.',
    desc: 'A Trireme states water combat. The water participation test reads the MoM 1.31 attacker\'s battle record as the loader left it (`FUN_9E979`, 131:0x9EA99 is the exclusion it skips), with the flying flag the overland Flight cast set (131:0x8F391), before the combat\'s Web cast grounds the unit (131:0x76434). So Webbed does not exclude the attacker, and the click is made as without the web (flightCastWaterCombatMoM131): melee 2 at 100% against the Trireme\'s defense 4 deals 0.895, and the Trireme counterattacks for 1.793. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:2, toHitMod:70, def:0, hp:10, abilities: { enchantment_flying: true, webbed: true } },
    bUnitName: 'Trireme',
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 0.895, sdDmgToB: 0.760 },
  },
  webbedFlightDefenderWaterCombatMoM131: {
    summary: 'A unit flying by the Flight spell stays in a water battle after a web grounds it, so a ship can melee it.',
    desc: 'A Trireme states water combat. The water participation test reads the MoM 1.31 defender\'s battle record as the loader left it (`FUN_9E979`, 131:0x9EA99 is the exclusion it skips), with the flying flag the overland Flight cast set (131:0x8F391), before the combat\'s Web cast grounds the unit (131:0x76434). So Webbed does not exclude the defender, and the grounded defender is in the Trireme\'s reach: its click deals 1.793 and takes 1.904 from the defender\'s counterattack. Without the web the defender still flies and `BU_Can_Reach_Target` refuses the Trireme\'s melee click (131:0x6D30F): nothing is dealt. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    aUnitName: 'Trireme',
    b: { atk:10, def:0, hp:10, abilities: { enchantment_flying: true, webbed: true } },
    expected: { dmgToA: 1.904, sdDmgToA: 1.534, dmgToB: 1.793, sdDmgToB: 1.121 },
  },
  webbedCcFlightAttackerWaterCombatMoM131: {
    summary: 'A unit flying by Chaos Channels still attacks a ship in a water battle after a web grounds it.',
    desc: 'A Trireme states water combat. The water participation test reads the MoM 1.31 attacker\'s battle record as the loader left it (`FUN_9E979`, 131:0x9EA99 is the exclusion it skips), flying by Chaos Channels\' Wings, before the combat\'s Web cast grounds the unit (131:0x76434). So Webbed does not exclude the attacker, and the click is made as without the web, for the same numbers: melee 2 at 100% against the Trireme\'s defense 4 deals 0.895, and the Trireme counterattacks for 1.793. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:2, toHitMod:70, def:0, hp:10, abilities: { ccFlight: true, webbed: true } },
    bUnitName: 'Trireme',
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 0.895, sdDmgToB: 0.760 },
  },

  // --- Vertigo ---
  vertigoCastDefenseMoM131: {
    summary: 'Vertigo cast in combat removes the defender\'s only defense point.',
    desc: 'The admitted DOS cast writes BUE_VERTIGO 0x0001 into Combat_Effects. MoM recalculation removes the defender\'s sole defense die, leaving one attack die at 30% for 0.300 damage.',
    version: V_MOM_131,
    a: { atk: 1, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false } },
    b: { def: 1, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { vertigo: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  vertigoLandsAfterBlackPrayerMoM131: {
    summary: 'Black Prayer\'s -2 resistance lets Vertigo land on a resistance 10 unit, cutting its to-hit.',
    desc: 'The request order casts the resistance reducers before the curses that roll against resistance (user condition, 2026-09-29). B has Resistance 10, and Vertigo\'s modifier is 0 (Spell_Resistance_Modifier, 131:0x84E78), so alone no d10 face exceeds it and the curse is refused, as the no-roll-can-land Ruling says. Black Prayer is cast first: its all-unit rebuild takes 2 from B\'s resistance (131:0x90800), 8 leaves the top face landing, and Vertigo stores BUE_VERTIGO. B\'s melee 4 loses 1 to Black Prayer (131:0x907E2), and its To Hit +7 loses 2 to Vertigo (131:0x908A6): the counter is 3 dice at 80% against no defence, 2.400. A\'s one 100% die meets no defence either way. With Vertigo refused the counter would be 3.000. The attack instrument (tools/attack_compare.js) agrees.',
    version: V_MOM_131,
    a: { atk: 1, toHitMod: 70, def: 0, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false } },
    b: { atk: 4, toHitMod: 70, def: 0, res: 10, hp: 10,
      identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { blackPrayer: true, vertigo: true } },
    expected: { dmgToA: 2.391, sdDmgToA: 0.697, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  vertigoLandsAfterDarknessMoM131: {
    summary: 'Darkness\' -1 resistance on a Life creature lets Vertigo land, cutting its to-hit.',
    desc: 'The globals-frame Darkness is a combat enchantment player 0 casts, before every debuff in the request order. B is a Life creature with Resistance 10, so Vertigo alone (modifier 0, 131:0x84E78) has no d10 face that lands and is refused. The all-unit rebuild after the Darkness store takes 1 from a Life unit resistance (131:0x904AB), and 9 lets Vertigo store BUE_VERTIGO. Darkness also takes 1 from the melee 4 of B (131:0x9046D), and Vertigo 2 from its To Hit +7 (131:0x908A6): the counter is 3 dice at 80% against no defence, 2.400; with Vertigo refused it would be 3.000. The one 100% die of A meets no defence either way. The attack instrument (tools/attack_compare.js) agrees, with the cast made by either player.',
    version: V_MOM_131,
    darkness: true,
    a: { identity: { baseRace: 'High Men' }, atk: 1, toHitMod: 70, def: 0, hp: 10 },
    b: { figs: 1, atk: 4, toHitMod: 70, def: 0, res: 10, hp: 10, identity: { baseFantastic: true, baseRace: 'Life' },
      abilities: { vertigo: true } },
    expected: { dmgToA: 2.391, sdDmgToA: 0.697, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  vertigoCastDefenseCP160: {
    desc: 'CP 1.60 Vertigo stores BUE_VERTIGO (160:0x822E5) and the recompute takes the defender\'s sole defense die away (160:0x908CE), so one attack die at 30% (faces 8 to 10 of Random(10), 153/512): 0.299. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk: 1, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false } },
    b: { def: 1, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { vertigo: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  vertigoCastExitRebuildCoM1: {
    desc: 'Vertigo cast in combat (CoM 1) lowers To Block in the same click. The class-13 store ORs BUE_VERTIGO 0x0001 into Combat_Effects (F449.5e.com1-spell-resolution.evidence.md), and although the case itself rebuilds nothing, the resolver\'s exit rebuilds every battle unit through Calc_Battlefield_Bonuses (*Exit*, com1:0x82F61), whose recompute takes 3 from tohit and 1 from toblock (com1:0x90659, 0x9065E) and leaves Defense alone (Reference docs/DOS reconstructed/F449.5b.com1-battlefield.evidence.md, *Port write sites*). One attack die at 30% to hit meets the defender\'s one Defense die blocking about 20%: 0.240. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the rebuild, or without Vertigo, the die blocks at 30%, for 0.210; MoM 1.31\'s Defense loss gives 0.299 (vertigoCastDefenseMoM131).',
    version: V_COM,
    a: { atk: 1, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false } },
    b: { def: 1, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { vertigo: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.240, sdDmgToB: 0.427 },
  },
  vertigoCastResistedMagicImmunityMoM131: {
    summary: 'Vertigo fails on a Magic Immune Sky Drake; its melee and breath keep full to-hit.',
    desc: 'F330. The target screen admits Vertigo against an innately Magic-Immune Sky Drake, then Magic Immunity guarantees failure at the later resistance stage before Combat_Effects 0x0001 is written. Its 20 melee and 20 breath dice keep their roster 60% To Hit, dealing 24.000 damage on average; a successful Vertigo would lower them to 40% and 16.000.',
    version: V_MOM_131,
    aUnitName: 'Sky Drake',
    a: { abilities: { vertigo: true } },
    b: { def: 0, hp: 50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 23.906, sdDmgToB: 3.101 },
  },
  vertigoMeleeHitMoM: {
    summary: 'Vertigo lowers the attacker\'s melee to-hit by 20%.',
    desc: 'MoM Vertigo: -20% to hit on melee. Base 50% hit becomes 30%, so 1 atk vs 0 def → 0.3 dmg',
    version: V_MOM_131,
    a: { atk:1, toHitMod:20, hp:10, abilities: { vertigo: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  vertigoMeleeHitCoM2: {
    desc: 'CoM2 Vertigo: -25% to hit on melee. Base 50% hit becomes 25%, so 1 atk vs 0 def → 0.25 dmg',
    version: V_COM2,
    a: { atk:1, hitChance:20, hp:10, abilities: { vertigo: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.250, sdDmgToB: 0.433 },
  },
  vertigoMeleeHitCoM: {
    desc: 'CoM Vertigo: -30% to hit on melee. Base 50% hit becomes 20%, so 1 atk vs 0 def → 0.2 dmg',
    version: V_COM,
    a: { atk:1, toHitMod:20, hp:10, abilities: { vertigo: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.200, sdDmgToB: 0.400 },
  },
  vertigoRangedHitMoM: {
    summary: 'Vertigo lowers a missile ranged attack\'s to-hit by 20%.',
    desc: 'MoM 1.31 Vertigo: BUE_VERTIGO lowers tohit by 2 (131:0x908A6), which a ranged attack reads with ranged_tohit (combat.c:4705-4775). To_Hit 2 (50%) - 20 = 30%, so missile 1 vs 0 def → 0.3 dmg. The attack instrument (WIZARDS.EXE, Vertigo stated as a landed Combat_Effects bit) agrees. Probability is the subject here, so the +70% determinism convention deliberately does not apply.',
    version: V_MOM_131,
    a: { rtbType:'missile', rtb:1, toHitMod:20, hp:10, abilities: { vertigo: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  vertigoRangedHitCoM2: {
    desc: 'CoM2 Vertigo: -25% To Hit on ranged attacks. Both To Hit fields are lifted by 20, putting the common hitchance field at 50 so the penalty is subtracted above the 10% floor the modern clamp applies to that field before the per-channel sum (Units.RecalculateUnits.pas:2456-2480): 50 - 25 = 25, so missile 1 vs 0 def → 0.25 dmg; without Vertigo the same shot deals 0.5. Left at the default 30 the floor absorbs MoM\'s -20, CoM2\'s -25 and CoM 1\'s -30 alike and all three print 0.3. Probability is the subject here, so the +70% determinism convention deliberately does not apply.',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:20, hp:10, abilities: { vertigo: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.250, sdDmgToB: 0.433 },
  },
  vertigoRangedExitRebuildCoM1: {
    desc: 'Vertigo cast in combat (CoM 1) lowers a ranged attack\'s To Hit by 30 points in the same click: the resolver\'s exit rebuilds every battle unit through Calc_Battlefield_Bonuses (F449.5e.com1-spell-resolution.evidence.md, *Exit*), and the recompute takes 3 from tohit (com1:0x90659; Reference docs/DOS reconstructed/F449.5b.com1-battlefield.evidence.md, *Port write sites*). To Hit 50% (toHitMod 20) becomes 20%, so missile 1 against Defense 0 deals 0.200. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without Vertigo, or without the rebuild, the shot deals 0.500; MoM 1.31\'s -20 would leave 0.299 (vertigoRangedHitMoM).',
    version: V_COM,
    a: { rtbType:'missile', rtb:1, toHitMod:20, hp:10, abilities: { vertigo: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.200, sdDmgToB: 0.400 },
  },
  vertigoDefenseMoM: {
    summary: 'Vertigo lowers the defender\'s defense by 1, removing its only defense point.',
    desc: 'MoM Vertigo: -1 defense. Defender 1 def loses the die entirely, so 1 guaranteed hit deals 1 dmg',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, hp:10 },
    b: { def:1, hp:10, abilities: { vertigo: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  vertigoDefenseCoM2: {
    desc: 'CoM2 Vertigo: -7% to block, not defense. Defender keeps 1 die but blocks at 93%, so 1 guaranteed hit deals 0.07 dmg',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10 },
    b: { def:1, toBlkMod:70, hp:10, abilities: { vertigo: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.070, sdDmgToB: 0.255 },
  },
  vertigoDefenseCoM: {
    desc: 'CoM 1 Vertigo lowers To Block, not Defense: the recompute takes 1 from toblock (com1:0x9065E) and has no counterpart of MoM 1.31\'s Defense loss (Reference docs/DOS reconstructed/F449.5b.com1-battlefield.evidence.md, *Port write sites*). One melee hit at 100% to hit meets the one Defense die, now blocking about 20%: 0.800. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without Vertigo the die blocks about 30%, for 0.700; MoM 1.31\'s Defense loss gives 1.000 (vertigoDefenseMoM).',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10 },
    b: { def:1, hp:10, abilities: { vertigo: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.800, sdDmgToB: 0.400 },
  },
  vertigoImmolationDefenseMoM: {
    summary: 'Vertigo\'s lower defense also counts against Immolation damage.',
    desc: 'MoM Vertigo directly reduces defense against Immolation: melee 1 + Immolation 4 at 30% To Hit vs 0 defense = 2.2 dmg',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { def:1, hp:20, abilities: { vertigo: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.195, sdDmgToB: 0.915 },
  },
  vertigoWallOfFireDefenseMoM: {
    summary: 'Vertigo\'s lower defense makes Wall of Fire hurt the attacker more as it crosses the wall.',
    desc: 'Vertigo reduces defense against Wall of Fire (MoM 1.31): the outside attacker\'s Defense 1 becomes 0, so crossing onto the defender\'s wall square takes mean 1.494 from the five-strength fire attack. Both units have zero melee strength. Without Vertigo the remaining defense die reduces the fire mean to 1.246. Expectations enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:0, def:1, hp:20, abilities: { vertigo: true } },
    b: { cityPosition: 'wall', def:0, hp:20 },
    wallOfFire: true,
    expected: { dmgToA: 1.494, sdDmgToA: 1.024, dmgToB: 0.000, sdDmgToB: 0.000 },
  },
  vertigoWallOfFireDefenseCoM: {
    desc: 'CoM 1 Vertigo on an attacker crossing Wall of Fire: the recompute takes 1 from its toblock and 3 from its tohit (com1:0x9065E, 0x90659; Reference docs/DOS reconstructed/F449.5b.com1-battlefield.evidence.md, *Port write sites*). The wall\'s strength 10 (Reference docs/DOS reconstructed/F456.com1-click-port.evidence.md) at 30% to hit meets A\'s one Defense die, now blocking about 20%: 2.805 (2.708 without Vertigo). A\'s melee 1, at 70% to hit instead of 100%, meets the defender\'s Defense 1 blocking about 30%: 0.490 (0.700 without Vertigo). The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_COM,
    a: { atk:1, toHitMod:70, def:1, hp:20, abilities: { vertigo: true } },
    b: { cityPosition: 'wall', def:1, hp:20 },
    wallOfFire: true,
    expected: { dmgToA: 2.805, sdDmgToA: 1.491, dmgToB: 0.490, sdDmgToB: 0.500 },
  },

  // --- Undead ---
  chaosSurgeReachesChaosChannelsUndeadCoM2: {
    desc: 'Chaos Surge (CoM2) still pays a Chaos-Channelled unit that a later Undead conversion re-tagged Death. The block gates on `IsChaosUnit(i)` at $005A1274, and the helper is `(race = RCChaos) or (ChaosChannel(u) and EncUndead)` at $00594FE4, so the Chaos realm the Chaos Channels armor arm wrote and the Undead normalization ($0059FBD0) then overwrote is recovered by the second arm. One copy is +3 melee in CoM2: atk 5 -> 8, 100% To Hit against Defense 0 -> 8.000. Reading the scalar realm alone sees Death, the surge pays nothing, and the card deals 5.000.',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10, abilities: { ccDefense: true, undead: true } },
    b: { hp:10 },
    chaosSurge: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.undead':
        'Keep, and the absence is the rule under test: the claim is that the Undead conversion does not cost this unit the surge, so ablating Undead has to leave the same 8.000 - it removes the very overwrite the recovery arm exists to undo. Both other features are live at delta 3: without a.ability.ccDefense there is no Chaos realm to recover, and without combat.chaosSurge there is no bonus.',
    },
  },
  undeadBypassesWeaponImmunity: {
    desc: 'Undead (CP 1.60) bypasses the defender\'s Weapon Immunity: Undead makes the attacker Death-race (160:0x8F3E4), and a Fantastic race gets the magic-weapon upgrade (160:0x8F235), so Weapon Immunity does not trigger. 5 hits at 100% against two defense dice at 30% (153/512): 4.402. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:5, toHitMod:70, hp:10, abilities: { undead: true } },
    b: { def:2, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.402, sdDmgToB: 0.647 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: Undead makes the attacker Death-race, whose magic-weapon upgrade bypasses Weapon Immunity, so the immunity never triggers. Undead is the live half: ablating it restores the immunity.',
    },
  },
  undeadTriggersBless: {
    desc: 'Undead (CP 1.60) makes the attacker Death-race (160:0x8F3E4), so its melee is a Death attack and the defender\'s Bless adds 3 defense (160:0x9A6D3): 5 hits at 100% against five defense dice at 30% (153/512): 3.506. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:5, toHitMod:70, hp:10, abilities: { undead: true } },
    b: { def:2, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 3.506, sdDmgToB: 1.024 },
  },
  undeadDeathImmunity131: {
    summary: 'Undead grants Death Immunity: Death Gaze\'s kill roll fails and only the physical gaze lands.',
    desc: 'Undead grants Death Immunity (v1.31): Death Gaze blocked, only physical gaze hits (0.3)',
    version: V_MOM_131,
    a: { rtbType:'gaze_death', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10, abilities: { undead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  undeadPoisonImmunityPatched: {
    desc: 'Undead grants Poison Immunity (CP 1.60): a Death-race unit gets Death, Poison, Cold and Illusion Immunity (0x00D8, 160:0x8F828) where 1.31 grants Death alone, so the Poison 3 does nothing and only the melee 1 at 100% lands. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { undead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.dosSpecial.poison':
        'Keep. Inert as a consequence of the assertion: the patched Undead grants Poison Immunity, so the poison strength cannot move a result the immunity has already emptied. Undead is the live half at delta 1.5, and undeadPoisonNotImmune131 is the unpatched 1.31 arm at 2.500.',
    },
  },
  undeadIllusionImmunityPatched: {
    desc: 'Undead grants Illusion Immunity (CP 1.60): the Death-race grant includes Illusion Immunity (0x00D8, 160:0x8F828), so the attacker\'s Illusion does not bypass defense: 5 hits at 100% against six defense dice at 30% (153/512): 3.208. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:5, toHitMod:70, hp:10, abilities: { illusion: true } },
    b: { def:6, hp:10, abilities: { undead: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 3.208, sdDmgToB: 1.119 },
    vacuity: {
      'a.ability.illusion':
        'Keep. Inert as a consequence of the assertion: the patched Undead grants Illusion Immunity, so armor is not bypassed and the attacker\'s Illusion has nothing left to do. Undead is the live half at delta 1.799, and undeadIllusionNotImmune131 is the unpatched 1.31 arm at 5.000. version-dead is literally true and uninformative: this is the only mom_cp_1.60.00 preset that configures illusion at all, so CP\'s positive Illusion behaviour is unasserted.',
    },
  },
  undeadPoisonNotImmune131: {
    summary: 'Game bug: Undead does not grant Poison Immunity, so Poison still damages it.',
    desc: 'Undead v1.31 bug: no Poison Immunity — poison 3 vs res 5, 1 atk → 1+1.5=2.5 dmg',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { undead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.494, sdDmgToB: 0.866 },
    vacuity: {
      'b.ability.undead':
        'Keep, and the absence is the rule under test: 1.31 grants no Poison Immunity with Undead, so the status changes nothing here. The poison half is live at delta 1.5, and undeadPoisonImmunityPatched is the patched CP arm at 1.000.',
    },
  },
  undeadIllusionNotImmune131: {
    summary: 'Game bug: Undead does not grant Illusion Immunity, so Illusion ignores its defense.',
    desc: 'Undead v1.31 bug: no Illusion Immunity — illusion sets def to 0, 5 atk 100% → 5 dmg',
    version: V_MOM_131,
    a: { atk:5, toHitMod:70, hp:10, abilities: { illusion: true } },
    b: { def:6, hp:10, abilities: { undead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.undead':
        'Keep, and the absence is the rule under test: 1.31 grants no Illusion Immunity with Undead, so Illusion still sets Defense to 0 and the status changes nothing. The illusion half is live at delta 1.799, and undeadIllusionImmunityPatched is the patched CP arm at 3.201.',
    },
  },
  undeadNoPoisonImmunityCoM2: {
    desc: 'Undead status grants no Poison Immunity in CoM2 (CoM v5.45 removed it): poison 3 (−1 CoM save) vs res 5 → 3×0.6=1.8, + physical 1 atk 100% vs def 0 → 1.0, total 2.8. If undead still granted Poison Immunity this would be just 1.0.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { poison: 3 } },
    b: { def:0, res:5, hp:10, abilities: { undead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.800, sdDmgToB: 0.849 },
    vacuity: {
      'b.ability.undead':
        'Keep, and the absence is the rule under test: CoM v5.45 removed the grant, so Undead status confers no Poison Immunity in CoM2 and the poison lands in full. The poison half is live at delta 1.8. version-dead holds across the version: all three com2_1.05.11 presets that configure undead - this one, raiseDeadOverridesUndeadCoM2 and mysticSurgeOverridesUndeadCoM2 - are absence or override claims, so the key moves no number anywhere in CoM2.',
    },
  },

  // --- Animate Dead ---
  animatedBypassesWeaponImmunityCoM: {
    desc: "Animated normal unit in CoM becomes fantastic_death and gains +1 attack: 5 atk → 6 vs def 2 with defender Weapon Immunity bypassed → 5.4. The animated unit's record keeps the regular damage it died of, all 10 of its hit points: Animate Dead restores its figures and writes no damage kind (com1:0xAB474..0xAB782), and the category reads the record. The attack instrument (tools/attack_compare.js) agrees (enumerated), records included.",
    version: V_COM,
    a: { atk:5, toHitMod:70, hp:10, abilities: { animated: true } },
    b: { def:2, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.400, sdDmgToB: 0.648, regDmgToA: 10.000, sdRegDmgToA: 0.000 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: Animated makes the attacker fantastic_death, and a Fantastic attacker is outside Weapon Immunity. Animated is the live half at delta 3.34, carrying both the bypass and its +1 attack. version-dead is literally true and uninformative: the only other com_6.08 preset that configures weaponImmunity, heavenlyLightMagicWeaponCoM, is also an absence claim, so CoM 1\'s positive Weapon Immunity behaviour is unasserted.',
    },
  },
  animatedAttackAndToHitCoM: {
    desc: "Animated grants +1 attack and +10% To Hit in CoM: 1 atk at +20% base becomes 2 atk at 60% vs 0 def → 1.2. The animated unit's record keeps the regular damage it died of, all 10 of its hit points: Animate Dead restores its figures and writes no damage kind (com1:0xAB474..0xAB782), and the category reads the record. The attack instrument (tools/attack_compare.js) agrees (enumerated), records included.",
    version: V_COM,
    a: { atk:1, toHitMod:20, hp:10, abilities: { animated: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.200, sdDmgToB: 0.693, regDmgToA: 10.000, sdRegDmgToA: 0.000 },
  },
  animatedGrantsWeaponImmunityCoM: {
    desc: "Animated grants Weapon Immunity in CoM: normal 1-attack attacker only deals damage if all 9 defense dice fail → 0.040. The animated unit's record keeps the regular damage it died of, all 10 of its hit points: Animate Dead restores its figures and writes no damage kind (com1:0xAB474..0xAB782), and the category reads the record. The attack instrument (tools/attack_compare.js) agrees (enumerated), records included.",
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { animated: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.040, sdDmgToB: 0.197, regDmgToB: 10.040, sdRegDmgToB: 0.197 },
  },
  // CoM 1's Animated earlier (CLAUDE.md, *Rulings*): a conversion of the overland stages after the
  // Undead marker, whose stage makes Animate Dead's persistent stores (`animated_earlier`,
  // native/prepare.c).
  animatedEarlierCrusadeLevelDroppedCoM1: {
    desc: "CoM 1: a Regular unit animated in an earlier combat gets no level from its owner's Crusade. The stage makes it Undead, and Calc_Unit_Level gives an Undead unit no Crusade level (com1:0x97802), so the stored level is Regular's: melee 5 + 1 Regular + 1 Animated = 7 at 100% to hit against Defense 0, 7.000. The Animate Dead mark, a return in this combat, keeps the Crusade level it had while alive, for 8.000 (F842.com1-earlier-animated.evidence.md). The attack instrument (tools/attack_compare.js) agrees (enumerated).",
    version: V_COM,
    a: { figs:1, atk:5, toHitMod:70, hp:10, level:'regular', abilities: { animatedEarlier: true, crusade: true } },
    b: { atk:0, def:0, hp:50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  animatedEarlierKeepsEnduranceCoM1: {
    desc: "CoM 1: a unit animated in an earlier combat keeps Endurance, an overland-only enchantment cast on it after the animation, which the Animate Dead mark's return clears (com1:0xAB724). Defense 0 + 1 Animated + 2 Endurance = 3 dice against 3 melee at 30% to hit: 0.046 to the animated unit, against 0.081 with the mark (F842.com1-earlier-animated.evidence.md). Flame Blade's +3 melee: 3 + 3 + 1 = 7 at 100% to hit against Defense 2, 6.400. The attack instrument (tools/attack_compare.js) agrees (enumerated).",
    version: V_COM,
    a: { figs:1, atk:3, toHitMod:70, hp:10, abilities: { animatedEarlier: true, flameBlade: true, endurance: true } },
    b: { atk:3, def:2, hp:50 },
    expected: { dmgToA: 0.046, sdDmgToA: 0.244, dmgToB: 6.400, sdDmgToB: 0.648 },
  },
  animatedEarlierRefusedOnUndeadCoM1: {
    desc: "CoM 1: Animated earlier is refused on a unit the Undead marker, the conversion before it, has made Undead: Animate Dead's candidate loop skips an Undead unit (com1:0xAB52B). The unit is as Undead alone leaves it, with no Animated +1 melee, +1 defense or +10% To hit: melee 3 at 100% to hit against Defense 2, 2.400, and 3 melee at 30% against Defense 0, 0.900. The attack instrument (tools/attack_compare.js) agrees (enumerated).",
    version: V_COM,
    a: { figs:1, atk:3, toHitMod:70, hp:10, abilities: { undead: true, animatedEarlier: true } },
    b: { atk:3, def:2, hp:50 },
    expected: { dmgToA: 0.900, sdDmgToA: 0.794, dmgToB: 2.400, sdDmgToB: 0.648 },
  },
  animatedReturnAfterBloodLustStageCoM1: {
    desc: "CoM 1: the stages stay named by the conversions they followed when a later stage refuses one. Air Ship's Wind Walking is refused before and after each overland conversion, CC: +Defense and Blood Lust, and keeps its last refusal, after Blood Lust (com1:0xB353F). Animate Dead's return then clears Blood Lust, which cannot be cast in combat, so the Ruling refuses it (com1:0xAB32A). The returned Air Ship keeps the regular damage it died of, 20, and takes the missile volley on top: 12 hits at 100% to hit against Defense 9, 6.901. The record oracle (tools/oracle_compare.js) and the attack instrument (tools/attack_compare.js) agree (enumerated), records included.",
    version: V_COM, bUnitName: 'Air Ship',
    a: { figs:1, atk:0, toHitMod:70, hp:10, rtbType:'missile', rtb:12 },
    b: { abilities: { animated: true, ccDefense: true, windWalking: true, bloodLust: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.901, sdDmgToB: 1.889, regDmgToB: 26.901, sdRegDmgToB: 1.889 },
  },
  everyRequestMarkedDefenderCoM1: {
    desc: "CoM 1: a defender with every request the card offers marked, save Wind Walking, Flight and Chaos Channels' Flight (which leave the attacker no melee click) and the globals frame's Darkness and Warp Reality. Its traced preparation lists more entries than the trace's first block holds, so the trace grows (trace_next, native/recorder.c) and stays complete. Its 5-point melee does not get through, and its counterattack deals 3.499. The record oracle (tools/oracle_compare.js) and the attack instrument (tools/attack_compare.js) agree (enumerated), records included.",
    version: V_COM,
    a: { atk:5, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { enchantment_magicImmunity: true, guardianWind: true, flameBlade: true, enchantment_immolation: true, holyWeapon: true, trueSight: true, resistMagic: true, resistElements: true, elementalArmor: true, bless: true, holyArmor: true, invulnerability: true, ironSkin: true, lionheart: true, heroism: true, enchantment_invisibility: true, enchantment_waterWalking: true, wraithForm: true, enchantment_fear: true, endurance: true, bloodLust: true, landLinking: true, focusMagic: true, spellLock: true, undead: true, animatedEarlier: true, ccDefense: true, ccFireBreath: true, raiseDead: true, animated: true, haste: true, mysticSurge: true, exaltation: true, prayer: true, highPrayer: true, blur: true, blazingMarch: true, supremeLight: true, massInvisibility: true, webbed: true, blackPrayer: true, terror: true, mindStorm: true, warpResist: true, weakness: true, blackSleep: true, shatter: true, vertigo: true, warpAttack: true, warpDefense: true } },
    expected: { dmgToA: 3.499, sdDmgToA: 1.533, dmgToB: 0, sdDmgToB: 0.000, regDmgToB: 19.000, sdRegDmgToB: 0.000 },
  },
  animatedBreathBonusCoM2: {
    desc: 'Animated grants +1 thrown strength in CoM2: 1 thrown → 2, 100% hit vs 0 def → 2.0, against 1.0 without it. Base melee is 0 so the thrown channel is measured alone, and the defender holds 10 hit points: at the earlier 1 melee against a 2 HP defender the pool clipped 3 to 2 and printed the same 2.0 with the bonus removed.',
    version: V_COM2,
    a: { atk:0, modernAttacks: { thrown: { strength:1, type:'thrown' } }, hitChance:70, hp:10, abilities: { animated: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  warpDefenseSignedBeforeSupremeLightCoM: {
    desc: "CoM 1's Warp Defense divides a negative Defense with a signed `idiv` (com1:0x90785), truncating toward 0, before Supreme Light adds (com1:0x90A4F). Mind Storm takes B's Defense 1 to -4 and its Resistance 14 to 9; Warp Creature's cast lands, since Resistance 9 with its -5 modifier leaves faces of the die above it (com1:0x82D9C..0x82DA0; Reference docs/DOS reconstructed/F457.2.com1-combat-requests.evidence.md). -4 / 3 = -1, and Supreme Light's 9 / 3 = 3 ends at 2. 8 melee hits at 100% to hit against 2 dice blocking about 30% each deal 7.400. The attack instrument (tools/attack_compare.js) agrees (enumerated). A floored division would end at 1, for 7.700; adding first, (-4 + 3) / 3 = 0, for 8.000. Mind Storm's -3 melee leaves Supreme Light's +2 at -1, floored to 0, so B does not counter.",
    version: V_COM,
    a: { atk:8, toHitMod:70, hp:10 },
    b: { atk:0, def:1, res:14, hp:10, identity: { baseFantastic: true, baseRace: 'Life' }, abilities: { mindStorm:true, warpDefense:true, supremeLight:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.400, sdDmgToB: 0.648 },
  },
  warpDefenseSignedBeforeTacticianCoM: {
    desc: 'CoM 1 Mind Storm makes Defense -4; Warp Defense truncates -4/3 to -1 before hero Tactician adds 2, ending at 1. Three melee hits at 100% meet that one Defense die, which blocks on faces 8 to 10 of Random(10), 3 * 819/8192 under CoM 1\'s 13-bit draw (Reference docs/DOS reconstructed/F449.5d.com1-attack.evidence.md, *Random*): 3 - 2457/8192 = 2.700, spread 0.458. Pending until CoM 1 heroes are ported, so the numbers are authored from this arithmetic, not generated.',
    version: V_COM,
    a: { atk:3, toHitMod:70, hp:10 },
    b: { identity: { isHero: true }, atk:0, def:1, hp:10, abilities: { mindStorm:true, warpDefense:true, tactician:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.700, sdDmgToB: 0.458 },
  },
  animatedDoomGazeUnchangedCoM2: {
    desc: 'Animated (CoM2) boosts ordinary secondary attacks but not independent Gaze fields: Doom Gaze 5 stays 5.',
    version: V_COM2,
    a: { atk:0, hp:10, abilities: { animated: true, doomGaze: 5 } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.animated':
        'Keep, and the absence is the rule under test: CoM2\'s Animated boosts ordinary secondary attacks but not the independent Gaze fields, so Doom Gaze 5 stays 5. The gaze half is live at delta 5, and animatedAttackAndToHitCoM shows the boost is otherwise real.',
    },
  },
  exorciseAnimatedCoM2: {
    desc: 'Exorcise −4 vs Animated res:7 in CoM2: Animated makes the target a created-undead fantastic Death unit, so the extra −3 applies and effective Resistance 0 always fails, while Animated weapon immunity reduces the 1 physical chip to 0.04 → 10.04',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { exorcise: -4 } },
    b: { figs:2, def:0, res:7, hp:10, abilities: { animated: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.040, sdDmgToB: 0.197, regDmgToB: 0.040, sdRegDmgToB: 0.197, irrDmgToB: 10.000, sdIrrDmgToB: 0.000 },
  },
  // CoM 1's Exorcise, the attack attribute 1.31 names Dispel Evil (ATT_DISPEL_EVIL), in
  // BU_ProcessAttack: a defender whose race is Fantastic (race >= 15), save -3 and -3 more for an
  // Undead persistent record, and no roll where the persistent record has Spell Lock
  // (com1:0x99F96..0x99FC7; F449.5d.com1-attack.evidence.md).
  spellLockBlocksExorciseCoM1: {
    desc: 'CoM 1 casts Spell Lock overland, onto the persistent _UNITS[].enchantments bit (0x4000) that Exorcise tests (com1:0x99FC2..0x99FC7), so the Fantastic Nature defender at resistance 0 makes no resistance check and only the 1-point physical hit lands: 1.000. The attack instrument (tools/attack_compare.js) agrees (enumerated). exorciseFantasticCoM1 is the same attack without Spell Lock.',
    version: V_COM,
    a: { figs:1, atk:1, toHitMod:70, hp:10, abilities: { exorcise: true } },
    b: { identity: { baseFantastic: true, baseRace: 'Nature' }, figs:2, def:0, res:0, hp:10, abilities: { spellLock:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  exorciseFantasticCoM1: {
    desc: 'CoM 1 Exorcise against a Fantastic Nature defender at resistance 5: the save is -3 (com1:0x99FA4), so the check fails on 8 faces of 10 and one 10-HP figure is destroyed as irreversible damage, beside the 1-point physical hit. The -4 of 1.31 would fail on 9. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_COM,
    a: { figs:1, atk:1, toHitMod:70, hp:10, abilities: { exorcise: true } },
    b: { identity: { baseFantastic: true, baseRace: 'Nature' }, figs:2, def:0, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.998, sdDmgToB: 4.001, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 7.998, sdIrrDmgToB: 4.001 },
  },
  exorciseUndeadCoM1: {
    desc: 'CoM 1 Exorcise against an Undead defender (the Undead marker makes it a Fantastic Death unit with UM_UNDEAD on the persistent record) at resistance 8: the save is -3 and -3 more for Undead (com1:0x99FB7..0x99FBE), effective 2, so the check fails on 8 faces of 10, as exorciseFantasticCoM1 at resistance 5. Without the Undead term it would fail on 5. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_COM,
    a: { figs:1, atk:1, toHitMod:70, hp:10, abilities: { exorcise: true } },
    b: { figs:2, def:0, res:8, hp:10, abilities: { undead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.998, sdDmgToB: 4.001, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 7.998, sdIrrDmgToB: 4.001 },
  },
  exorciseNormalRaceCoM1: {
    desc: 'CoM 1 Exorcise tests the race of the defender, not its Fantastic flag (race >= 15, com1:0x99F96..0x99F9B): a Fantastic custom card of the High Men race makes no resistance check even at resistance 0, and only the 1-point physical hit lands: 1.000. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_COM,
    a: { figs:1, atk:1, toHitMod:70, hp:10, abilities: { exorcise: true } },
    b: { identity: { baseFantastic: true, baseRace: 'High Men' }, figs:2, def:0, res:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },

  // --- Blazing March ---
  // CoM 1's Blazing March: every other Blazing March card in the corpus is CoM2's or Warlord's, so
  // this row alone carries the com1:0x903C4..0x90490 block the DOS schedule positions in
  // `BU_Apply_Battlefield_Effects`. A custom card carries it: the roster's Galley sails, and with
  // no city its combat ends at entry.
  blazingMarchMeleeCoM1: {
    desc: "Blazing March (CoM 1), cast on A's side: the block tests the side's combat enchantment slot, never a unit record, and adds 3 to a positive melee (com1:0x903C4..0x90426; Reference docs/DOS reconstructed/F457.3.com1-combat-enchantments.evidence.md), so the custom unit's 14 becomes 17. Seventeen dice at 30% to hit against Defense 0 deal 5.099. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without Blazing March the 14 dice deal 4.199.",
    version: V_COM,
    a: { figs:1, atk:14, hp:10, abilities: { blazingMarch: true } },
    b: { def: 0, hp: 100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.099, sdDmgToB: 1.889 },
  },
  blazingMarchMeleeCoM2: {
    desc: 'Blazing March +3 melee in CoM2: base 2 atk → 5, 100% hit vs 0 def → 5.0',
    version: V_COM2,
    a: { atk:2, hitChance:70, hp:10, abilities: { blazingMarch: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  blazingMarchMissileIgnoresWICoM2: {
    desc: 'Blazing March +3 missile and magical weapons in CoM2: missile 2 → 5, Weapon Immunity does not apply, defender still blocks 2 → 3.0',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10, abilities: { blazingMarch: true } },
    b: { def:2, toBlkMod:70, hp:10, abilities: { weaponImmunity: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  blazingMarchFlameBladeStacksCoM2: {
    desc: 'Blazing March stacks with Flame Blade in CoM2: missile 1 +3 +2 = 6 → 6.0',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10, abilities: { blazingMarch: true, flameBlade: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  blazingMarchThrownWarlord: {
    desc: 'Blazing March +3 thrown in Warlord: thrown 2 → 5, 100% hit vs 0 def → 5.0 (defender dies on thrown, no melee)',
    version: V_WARLORD,
    a: { atk:1, modernAttacks: { thrown: { strength:2, type:'thrown' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10, abilities: { blazingMarch: true } },
    b: { hp:5 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  blazingMarchThrownIgnoresWIWarlord: {
    desc: 'Blazing March in Warlord upgrades thrown to magical: thrown 2 +3 = 5, Weapon Immunity does not apply, defender still blocks 2 → 3.0',
    version: V_WARLORD,
    a: { atk:1, modernAttacks: { thrown: { strength:2, type:'thrown' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10, abilities: { blazingMarch: true } },
    b: { def:2, toBlkMod:70, hp:3, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  blazingMarchThrownNotBoostedCoM2: {
    desc: 'Blazing March does not boost CoM2 Thrown strength, but its unit-wide EncMagic still bypasses Weapon Immunity: thrown 2 → 2 damage.',
    version: V_COM2,
    a: { atk:1, modernAttacks: { thrown: { strength:2, type:'thrown' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10, abilities: { blazingMarch: true } },
    b: { def:0, toBlkMod:70, hp:2, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },

  // --- Lionheart ---
  lionheartMeleeAtk: {
    version: 'mom_1.31',
    summary: 'Lionheart adds +3 to melee.',
    desc: 'Lionheart +3 melee: atk 5+3=8, 100% hit, def 0 → 8.0',
    a: { atk:5, toHitMod:70, hp:10, abilities: { lionheart: true } },
    b: { def:0, hp:99 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  lionheartRes: {
    version: 'mom_1.31',
    summary: 'Lionheart\'s +3 resistance makes the defender safe from a Stoning Touch.',
    desc: 'Lionheart +3 res: res 7+3=10 vs stoningTouch 0 → immune (pFail 0) → 1.0 (physical only)',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 0, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:2, def:0, res:7, hp:5, abilities: { lionheart: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  lionheartHpMoM: {
    summary: 'Lionheart\'s +3 hit points per figure raise how much a Stoning Touch kill removes.',
    desc: 'Lionheart +3 HP in MoM: stoningTouch -7 overcomes res, hp 2+3=5 → kill=5hp → 1+5=6.0',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 7, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:2, def:0, res:0, hp:2, abilities: { lionheart: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 5.000, sdIrrDmgToB: 0.000 },
  },
  lionheartHpCoM1: {
    desc: 'Lionheart floor(8/2)=4 HP in CoM 1: stoningTouch -7, hp 2+4=6 → kill=6hp → 1+6=7.0. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 7, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:2, def:0, res:0, hp:2, abilities: { lionheart: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 6.000, sdIrrDmgToB: 0.000 },
  },
  lionheartHpUnflooredCoM2: {
    desc: 'Lionheart (CoM2) has no minimum; Endurance floors at 1. 9 figures get floor(8/9)=0, so hp 1 stays 1 and one stoning kill deals 1 plus 1 physical → 2.0. enduranceHpMinimumCoM2 is this same card with Endurance instead, where max(1,floor(4/9)) forces +1 and the total is 3.0. The asymmetry is the binary\'s own: Endurance is `Inc(U.hp, Max(1, EnduranceHpBonus div U.figures))` ($0059EC03..$0059EE76) while Lionheart is `Inc(U.hp, LionheartHpBonus div U.figures)` with no @Game@Max call in the block at all ($005A04A9..$005A091D). Lionheart\'s +3 resistance moves the stoning roll from -7 to -4, which is certain death either way, so the spread stays 0.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { stoningTouch: -7 } },
    b: { figs:9, def:0, res:0, hp:1, abilities: { lionheart: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 1.000, sdIrrDmgToB: 0.000 },
  },
  charmOfLifeHpLow: {
    version: 'mom_1.31',
    summary: 'Charm of Life adds +1 hit point per figure to a unit with 7 or fewer hit points.',
    desc: 'Charm of Life +1 HP (base ≤ 7): hp 4→5 per figure; 6 hits (100%) vs def 1 at 30% block across the 2 figures → E[dmg] = 5.49 (WIZARDS.EXE, tools/attack_compare.js)',
    a: { atk:6, toHitMod:70, hp:10 },
    b: { figs:2, def:1, hp:4, abilities: { charmOfLife: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.492, sdDmgToB: 0.500 },
  },
  charmOfLifeHpHigh: {
    version: 'mom_1.31',
    summary: 'Charm of Life adds +25% hit points per figure to a unit with 8 or more hit points.',
    desc: 'Charm of Life +25% HP (base ≥ 8): hp 8+floor(8×0.25)=10 per figure; 12 hits (100%) vs def 2 at 30% block across the 2 figures → E[dmg] = 10.892 (WIZARDS.EXE, tools/attack_compare.js)',
    a: { atk:12, toHitMod:70, hp:10 },
    b: { figs:2, def:2, hp:8, abilities: { charmOfLife: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.895, sdDmgToB: 0.760 },
  },
  charmOfLifeReadsLiveHpCoM2: {
    desc: 'Charm of Life reads live HP after Endurance: hp 7+4=11, then +floor(11×0.25)=2 → 13 HP.',
    version: V_COM2,
    a: { atk:13, hitChance:70, hp:20 },
    b: { def:0, toBlkMod:70, hp:7, abilities: { endurance: true, charmOfLife: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 13.000, sdDmgToB: 0.000 },
  },
  lionheartMissileBonus: {
    version: 'mom_1.31',
    summary: 'Lionheart adds +3 to a missile ranged attack.',
    desc: 'Lionheart +3 missile rtb: rtb 3+3=6, 100% hit → 6.0',
    a: { toHitMod: 70, rtbType:'missile', rtb:3, hp:10, abilities: { lionheart: true } },
    b: { def:0, hp:99 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  lionheartBoulderBonus: {
    version: 'mom_1.31',
    summary: 'Lionheart adds +3 to a boulder ranged attack.',
    desc: 'Lionheart +3 boulder rtb: rtb 3+3=6, 100% hit → 6.0',
    a: { toHitMod: 70, rtbType:'boulder', rtb:3, hp:10, abilities: { lionheart: true } },
    b: { def:0, hp:99 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  lionheartNoMagicRangedBonus: {
    version: 'mom_1.31',
    summary: 'Lionheart does not raise a Chaos magical ranged attack.',
    desc: 'Lionheart does not boost magic ranged: magic_c rtb 3 stays 3 → 3.0',
    a: { toHitMod: 70, rtbType:'magic_c', rtb:3, hp:10, abilities: { lionheart: true } },
    b: { def:0, hp:99 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Lionheart does not reach a magical ranged attack, so the only feature the fixture adds cannot move the number.',
      'a.ability.lionheart':
        'Keep, and the absence is the rule under test: the +3 goes to the physical ranged types only. lionheartBoulderBonus and lionheartMissileBonus differ only in a.rtbType and pin 6.000 against this 3.000.',
    },
  },
  lionheartThrownBonus: {
    version: 'mom_1.31',
    summary: 'Lionheart adds +3 to both the thrown attack and melee.',
    desc: 'Lionheart +3 thrown and +3 melee: thrown 3+3=6 + melee 1+3=4 → 10.0',
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:3, hp:10, abilities: { lionheart: true } },
    b: { def:0, hp:99 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  lionheartThrownMoM: {
    summary: 'Lionheart adds +3 to both thrown and melee (version comparison case).',
    desc: 'Lionheart boosts thrown in MoM: thrown 3+3=6 + melee 1+3=4 → 10.0',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:3, hp:10, abilities: { lionheart: true } },
    b: { def:0, hp:99 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  lionheartThrownCoM2: {
    desc: 'Lionheart does not boost thrown in CoM2: thrown stays 3 + melee 1+3=4 → 7.0',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { thrown: { strength:3, type:'thrown' } }, hp:10, abilities: { lionheart: true } },
    b: { def:0, hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },

  // --- Dispel Evil ---
  dispelEvilBasicDC: {
    version: 'mom_1.31',
    summary: 'Dispel Evil against a Death creature: each failed resistance roll destroys a figure.',
    desc: 'Dispel Evil vs fantastic_death res:5 — pFail=0.9, 1 roll → E[dispel]=9, E[phys]=1 → 10.0',
    a: { atk:1, toHitMod:70, hp:10, abilities: { dispelEvil: true } },
    b: { figs:2, def:0, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.984, sdDmgToB: 3.021, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 8.984, sdIrrDmgToB: 3.021 },
  },
  dispelEvilUndead: {
    version: 'mom_1.31',
    summary: 'Dispel Evil against an Undead unit: the larger penalty makes the resistance roll always fail.',
    desc: 'Dispel Evil vs undead res:7 — -9 penalty, pFail=1.0 → E[dispel]=10, E[phys]=1 → 11.0',
    a: { atk:1, toHitMod:70, hp:10, abilities: { dispelEvil: true } },
    b: { figs:2, def:0, res:7, hp:10, abilities: { undead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 11.000, sdDmgToB: 0.000, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 10.000, sdIrrDmgToB: 0.000 },
  },
  dispelEvilUndeadRosterSwordsmen: {
    version: 'mom_1.31',
    summary: 'Dispel Evil against raised Dwarven Swordsmen: the Undead mutation on a roster card makes them a valid target at −9.',
    desc: 'Dispel Evil vs roster Dwarven Swordsmen (res 8) with the Undead mutation: a Death target, res 8 − 9 always fails, so one 3 HP figure is dispelled',
    a: { atk:1, toHitMod:70, hp:10, abilities: { dispelEvil: true } },
    bUnitName: 'Dwarven Swordsmen',
    b: { abilities: { undead: true } },
    expected: { dmgToA: 5.371, sdDmgToA: 1.921, dmgToB: 3.492, sdDmgToB: 0.500, regDmgToA: 5.379, sdRegDmgToA: 1.942, regDmgToB: 0.492, sdRegDmgToB: 0.500, irrDmgToB: 3.000, sdIrrDmgToB: 0.000 },
  },
  undeadFlameBladeNormalMoM131: {
    version: V_MOM_131,
    summary: 'A normal unit marked Undead keeps Flame Blade, which the first stage admits before the Undead marker.',
    desc: 'The Undead marker is a conversion after the first stage (CLAUDE.md, *Rulings*), so Flame Blade, which refuses an Undead unit (131:0xB323B), is admitted on the normal unit first; the retry\'s own-mask refusal (131:0xB30B5) does not count. Flame Blade gives +2 melee (131:0x8F58D). The unit deals 2.060, where without Flame Blade it deals 1.088.',
    a: { figs: 2, atk: 3, hp: 10, abilities: { undead: true, flameBlade: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 2.060, sdDmgToB: 1.446 },
  },
  undeadRefusedPhantomWarriorsMoM131: {
    version: V_MOM_131,
    summary: 'The Undead marker is refused on Phantom Warriors, a combat-summoned Fantastic type, so Dispel Evil does not reach them.',
    desc: 'The Undead marker admits a Fantastic unit only if it is no hero, not Death-race and none of the combat-summon types (CLAUDE.md, *Rulings*; Battle_Unit_Is_Summoned_Creature, 131:0x9F0B2). Phantom Warriors stay Sorcery, which Dispel Evil does not target; marked Undead and admitted, they would be Death and dispelled at -9. The Phantom Warriors take only the 1 physical damage.',
    a: { atk:1, toHitMod:70, hp:10, abilities: { dispelEvil: true } },
    bUnitName: 'Phantom Warriors',
    b: { abilities: { undead: true } },
    expected: { dmgToA: 5.371, sdDmgToA: 1.921, dmgToB: 1.000, sdDmgToB: 0.000, regDmgToA: 5.379, sdRegDmgToA: 1.942 },
  },
  undeadRefusedSkeletonsMoM131: {
    version: V_MOM_131,
    summary: 'The Undead marker is refused on Skeletons, a Fantastic Death unit, so Dispel Evil takes -4, not the undead -9.',
    desc: 'The Undead marker admits a Fantastic unit only if it is not Death-race (CLAUDE.md, *Rulings*). The Skeletons carry no Undead mutation, so Dispel Evil\'s check is at -4 (BU_ProcessAttack, 131:0x99FA4), not the -9 an Undead mutation makes it (0x99FCB). The Skeletons take 1.140.',
    a: { atk:1, toHitMod:70, hp:10, abilities: { dispelEvil: true } },
    bUnitName: 'Skeletons',
    b: { abilities: { undead: true } },
    expected: { dmgToA: 7.089, sdDmgToA: 1.920, dmgToB: 1.140, sdDmgToB: 0.524, regDmgToA: 7.172, sdRegDmgToA: 2.077, regDmgToB: 0.242, sdRegDmgToB: 0.428, irrDmgToB: 0.898, sdIrrDmgToB: 0.302 },
  },
  dispelEvilNormalImmune: {
    version: 'mom_1.31',
    summary: 'Dispel Evil has no effect on an ordinary unit that is neither Chaos nor Death.',
    desc: 'Dispel Evil vs normal unit — no valid target type, dispel has no effect → 1.0',
    a: { atk:1, toHitMod:70, hp:10, abilities: { dispelEvil: true } },
    b: { figs:2, def:0, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that a normal unit is not a valid target, so the only feature the fixture adds cannot move the physical 1.0.',
      'a.ability.dispelEvil':
        'Keep, and the absence is the rule under test: the dispel reaches Death and Chaos targets only. dispelEvilChaosChanneled runs the same normal unit with Chaos Channels and pins 10.000, which shows what a valid target costs.',
    },
  },
  dispelEvilMagicImmune: {
    version: 'mom_1.31',
    summary: 'Magic Immunity protects a Death creature from Dispel Evil.',
    desc: 'Dispel Evil vs magic immune fantastic_death — Magic Immunity blocks dispel → 1.0',
    a: { atk:1, toHitMod:70, hp:10, abilities: { dispelEvil: true } },
    b: { figs:2, def:0, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' }, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.dispelEvil':
        'Keep. Inert as a consequence of the assertion: Magic Immunity blocks the dispel, so its own presence cannot move a result the immunity has already emptied. Magic Immunity is the live half at delta 9 - ablating it lets the dispel land for 10.',
    },
  },
  dispelEvilHighRes: {
    version: 'mom_1.31',
    summary: 'A Death creature with resistance 14 always resists Dispel Evil.',
    desc: 'Dispel Evil vs fantastic_death res:14 — effectiveRes=10, immune → 1.0',
    a: { atk:1, toHitMod:70, hp:10, abilities: { dispelEvil: true } },
    b: { figs:2, def:0, res:14, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: Res 14 against the -4 penalty leaves effective Res 10, which no roll can beat, so only the physical 1.0 remains.',
      'a.ability.dispelEvil':
        'Keep. The discriminator is b.res, which candidates() does not enumerate: dispelEvilChaos runs the same fantastic target at res 5 and pins 10.000. The absence is the subject.',
    },
  },
  dispelEvilChaosChanneled: {
    version: 'mom_1.31',
    summary: 'Dispel Evil works on an ordinary unit that has Chaos Channels\' Fire Breath.',
    desc: 'Dispel Evil vs Chaos Channeled (fire breath) normal res:5 — pFail=0.9 → 10.0',
    a: { atk:1, toHitMod:70, hp:10, abilities: { dispelEvil: true } },
    b: { figs:2, def:0, res:5, hp:10, abilities: { ccFireBreath: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.984, sdDmgToB: 3.021, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 8.984, sdIrrDmgToB: 3.021 },
  },
  dispelEvilChaos: {
    version: 'mom_1.31',
    summary: 'Dispel Evil works on a Chaos creature as well as on Death creatures.',
    desc: 'Dispel Evil vs fantastic_chaos res:5 — pFail=0.9 → 10.0',
    a: { atk:1, toHitMod:70, hp:10, abilities: { dispelEvil: true } },
    b: { figs:2, def:0, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.984, sdDmgToB: 3.021, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 8.984, sdIrrDmgToB: 3.021 },
  },
  dispelEvilMultiFig: {
    version: 'mom_1.31',
    summary: 'Dispel Evil with two attacking figures against four Death figures: one roll per attacking figure.',
    desc: 'Dispel Evil 2-fig attacker vs 4-fig fantastic_death res:5 — 2 rolls pFail=0.9 → E[dispel]=18, E[phys]=2 → 20.0',
    a: { figs:2, atk:1, toHitMod:70, hp:10, abilities: { dispelEvil: true } },
    b: { figs:4, def:0, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 19.969, sdDmgToB: 4.272, regDmgToB: 2.000, sdRegDmgToB: 0.000, irrDmgToB: 17.969, sdIrrDmgToB: 4.272 },
  },
  dispelEvilThrown: {
    version: 'mom_1.31',
    summary: 'Dispel Evil also rides on a thrown attack, giving a second roll beside the melee.',
    desc: 'Dispel Evil on thrown vs 2-fig fantastic_death res:5: thrown 1 and melee 1 (100% hit vs def 0) and a dispel roll on each, pFail 0.9 → E[dmg] = 9.38',
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:1, hp:10, abilities: { dispelEvil: true } },
    b: { figs:2, def:0, res:5, hp:5, identity: { baseFantastic: true, baseRace: 'Death' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.370, sdDmgToB: 1.380, regDmgToB: 2.000, sdRegDmgToB: 0.000, irrDmgToB: 8.984, sdIrrDmgToB: 2.136 },
  },
  dispelEvilRanged: {
    version: 'mom_1.31',
    summary: 'Dispel Evil also rides on a missile ranged attack against a Death creature.',
    desc: 'Dispel Evil on ranged missile vs fantastic_death res:5 — missile 1 (100% hit vs def 0) plus the dispel roll, pFail 0.9 → 0.9 × 10 + 0.1 × 1 = 9.1',
    a: { toHitMod: 70, atk:0, rtbType:'missile', rtb:1, hp:10, abilities: { dispelEvil: true } },
    b: { def:0, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.086, sdDmgToB: 2.719, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 8.984, sdIrrDmgToB: 3.021 },
  },

  // --- Warlord v1.5.12.7 Outlander-derived unit abilities ---
  armorcladArmorWarlord: {
    desc: 'Armorclad reform on predefined mechanical Catapult: Armor 4+6=10; atk 10 at 100% hit vs the Catapult\'s 30% block deals 7.0.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    bUnitName: 'Catapult',
    b: { abilities: { outlanderWizard: true, armorcladReform: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 1.449 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact - containsRun looks for \'outlander wizard\' and \'armorclad reform\' and the key says \'armorclad armor warlord\'. Both features are live at delta 1.8, and the roster record the key relies on, the Catapult\'s mechanical Armor 4, is reached through bUnitName, which candidates() does not enumerate.',
    },
  },
  battleArmorWarlord: {
    desc: 'Armorclad reform derives Battle Armor for a non-mechanical regular unit: Armor 1+3=4; atk 10 deals 6.0.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:1, toBlkMod:70, hp:20, abilities: { outlanderWizard: true, armorcladReform: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact - containsRun looks for \'outlander wizard\' and \'armorclad reform\' and the key says \'battle armor warlord\'. Both features are live at delta 3, and battleArmorSkipsApotheosisPermanentFantasticWarlord is the paired exclusion that names this fixture as its control.',
    },
  },
  battleArmorSkipsApotheosisPermanentFantasticWarlord: {
    desc: 'The +3 branch is closed twice by `BASEFANTASTIC(U)`: once at UnitCalcPre.CAS!NOTSAPIENS!+2 "IF (BASEFANTASTIC(U)>0) THEN { GOTO", which skips the whole combat-Outlander tail, and again inside its own test at UnitCalcPre.CAS!NOTSAPIENS!+8 "%AND (BASEFANTASTIC(U)=0)". Both read the permanent record, and Apotheosis writes `B.Fantastic := True` at $0059A390, so a unit given Apotheosis takes no Battle Armor. Negative claim, and the absence is the rule under test: Armor 1 + Apotheosis 4 = 5, and atk 10 at 100% hit against a 100% block chance deals 10 - 5 = 5.0. Reading the training-time flag instead added the +3 for Armor 8 and 2.0; the sibling battleArmorWarlord without Apotheosis shows the +3 is otherwise live.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:1, toBlkMod:70, hp:60,
      abilities: { outlanderWizard: true, armorcladReform: true, apotheosis: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  blackpowderMissileWarlord: {
    desc: 'Rocketry derives Blackpowder: missile becomes heavy and gains AP; rtb 4 vs def 2 deals 3 physical, Poison 1 adds 1 → 4.0.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:4, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10, abilities: { outlanderWizard: true, rocketry: true } },
    b: { def:2, toBlkMod:70, hp:20, abilities: { missileImmunity: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A tokenisation artefact - containsRun looks for \'outlander wizard\' and \'rocketry\' and the key says \'blackpowder missile warlord\'. Both are live at delta 4. b.abilities.missileImmunity is inert on purpose and is the fixture\'s second claim: Blackpowder makes the missile heavy, and a heavy missile is outside Missile Immunity, so the defender\'s immunity never bites.',
    },
  },
  bombsGrenadesWarlord: {
    desc: 'Explosive derives Bombs&Grenades for a 4-figure melee unit: Thrown 6 plus melee 1 at 100% hit = 28.0.',
    version: V_WARLORD,
    a: { figs:4, atk:1, hitChance:70, hp:10, abilities: { outlanderWizard: true, explosive: true } },
    b: { def:0, toBlkMod:70, hp:50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 28.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact - containsRun looks for \'outlander wizard\' and \'explosive\' and the key says \'bombs grenades warlord\'. Both features are live at delta 24, and bombsGrenadesAfterCombatConversionWarlord names this fixture as its control.',
    },
  },
  bombsGrenadesAfterFieryFuryWarlord: {
    desc: 'Fiery Fury (UnitCalcPre.CAS!NOTHERO!+3..+17 "IF (GETENCHANTMENTFLAG(U,EncFieryFury,0)=0) THEN { GOTO") runs before the Bombs&Grenades block (UnitCalcPre.CAS!NOMAGITEKENGINE!+6..+20 "IF (SPELLSTATE(W,STExplosive)<>2) THEN { GOTO" "!NOEXPLOSIVE!") in the same file, so it cannot see the Thrown field that block creates. 4-figure melee 1 unit: Fiery Fury gives +3 melee only (atk 4), Bombs&Grenades then grants Thrown floor(8 - 4/2) = 6, and 4 figures at 100% hit against 0 Defense deal (4 + 6) x 4 = 40.0. Reading the pair after the grant instead gave Fiery Fury its +2 Thrown as well, for Thrown 8 and 48.0; dropping Fiery Fury leaves the sibling bombsGrenadesWarlord fixture at 28.0, so the melee half is still live.',
    version: V_WARLORD,
    a: { figs:4, atk:1, hitChance:70, hp:10, abilities: { outlanderWizard: true, explosive: true, fieryFury: true } },
    b: { def:0, toBlkMod:70, hp:50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 40.000, sdDmgToB: 0.000 },
  },
  bombsGrenadesAfterCombatConversionWarlord: {
    desc: 'The enclosing gate is `IF (BASEFANTASTIC(U)>0) %AND (GETSTAT(U,SMultiLabel,1)<>14) THEN { GOTO "NOTSAPIENS"; }` (UnitCalcPre.CAS!NOMAGITEKENGINE!+2..+4 "IF (BASEFANTASTIC(U)>0)" "THEN { GOTO") — both terms read the permanent record, as the sibling grants under the same label already do. Raise Dead makes the unit fantastic during combat and the grant still lands: Thrown 6 plus melee 1 over 4 figures at 100% hit = 28.0, the same as the sibling bombsGrenadesWarlord. Reading the combat-converted identity instead would withhold the whole Thrown channel and leave melee alone at 4.0.',
    version: V_WARLORD,
    a: { figs:4, atk:1, hitChance:70, hp:10,
      abilities: { outlanderWizard: true, explosive: true, raiseDead: true } },
    b: { def:0, toBlkMod:70, hp:50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 28.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A tokenisation artefact for the two live features, both at delta 24. a.abilities.raiseDead is inert on purpose and is the fixture\'s whole claim: the NOTSAPIENS gate reads the permanent record, so Raise Dead making the unit Fantastic during combat does not close it and the grant still lands at bombsGrenadesWarlord\'s 28.0. Reading the combat-converted identity instead withheld the Thrown channel for 4.0.',
    },
  },
  bombsGrenadesReadsPermanentMeleeAfterRebuildWarlord: {
    desc: 'The write gate is `IF (GETSTAT(U,SAttack,1)>0) %OR (GETSTAT(U,AFlying,1)>0)` (UnitCalcPre.CAS!NOMAGITEKENGINE!+8..+9 "IF (GETSTAT(U,SAttack,1)>0)" "%OR (GETSTAT(U,AFlying,1)>0)"). Record selector 1 is the base unit (CAS reference, Scripts.TXT:270), so the melee term is the permanent record the permanent-record phases leave, not the card\'s input: Rebuild writes `SETSTAT(TU,SAttack,1,…+2)` permanently at OLSpell.CAS!NOTMARKOFCONQUEROR!+9 "SETSTAT(TU,SAttack,1,GETSTAT(TU,SAttack,1)+2);", before region `b` runs. A 4-figure unit with roster melee 0 therefore reaches the grant — melee 2 and Thrown floor(8 - 4/2) = 6 over 4 figures at 100% hit against 0 Defense = (2 + 6) x 4 = 32.0. Reading the card\'s melee input instead withheld the whole Thrown channel and left Rebuild\'s melee alone at 8.0; dropping Rebuild leaves 0.0, since the unit then has neither melee nor the grant.',
    version: V_WARLORD,
    a: { figs:4, atk:0, hitChance:70, hp:10,
      abilities: { outlanderWizard: true, explosive: true, rebuild: true } },
    b: { def:0, toBlkMod:70, hp:50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 32.000, sdDmgToB: 0.000 },
  },
  bombsGrenadesSkipsApotheosisPermanentFantasticWarlord: {
    desc: 'The `NOTSAPIENS` gate reads `BASEFANTASTIC(U)`, which is the base unit data "before applying continuous effects such as buffs or curses" (CAS reference, Scripts.TXT:286) — the permanent record, and Apotheosis writes `B.Fantastic := True` at $0059A390, which persists into BaseUnits and every later recalculation. So a unit given Apotheosis is Fantastic to this gate and loses the whole grant. Negative claim, and the absence is the rule under test: melee 1 doubled by Apotheosis is 2 over 4 figures at 100% hit vs def 0 → 8.0. Reading the training-time flag instead granted Thrown 6, which Apotheosis then doubled to 12, for (2 + 12) x 4 = 56.0. The `SMultiLabel = 14` (Sapiens) arm is the exemption that keeps the grant open for a base-Fantastic unit and is unaffected.',
    version: V_WARLORD,
    a: { figs:4, atk:1, hitChance:70, hp:10,
      abilities: { outlanderWizard: true, explosive: true, apotheosis: true } },
    b: { def:0, toBlkMod:70, hp:60 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  bombsGrenadesSapiensLabelKeepsGrantThroughApotheosisWarlord: {
    desc: 'The `SMultiLabel = 14` arm of the same gate, which bombsGrenadesSkipsApotheosisPermanentFantasticWarlord names and does not measure. `IF (BASEFANTASTIC(U)>0) %AND (GETSTAT(U,SMultiLabel,1)<>14) THEN { GOTO "NOTSAPIENS"; }` (UnitCalcPre.CAS!NOMAGITEKENGINE!+2..+4 "IF (BASEFANTASTIC(U)>0)" "THEN { GOTO") is a conjunction, so a labelled unit keeps the grant however Fantastic the permanent record is. Selector 1 is the base unit (CAS reference, Scripts.TXT:270), so the label is a permanent-record field like the flag beside it. Apotheosis writes `B.Fantastic := True` at $0059A390 and the Sapiens ability supplies the label: melee 1 doubled by Apotheosis is 2, Thrown floor(8 - 4/2) = 6 doubled to 12, and 4 figures at 100% hit against 0 Defense deal (2 + 12) x 4 = 56.0. Dropping the Sapiens ability is exactly the sibling fixture and leaves 8.0; dropping Apotheosis leaves the undoubled 28.0.',
    version: V_WARLORD,
    a: { figs:4, atk:1, hitChance:70, hp:10,
      abilities: { outlanderWizard: true, explosive: true, apotheosis: true, sapiens: true } },
    b: { def:0, toBlkMod:70, hp:60 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 56.000, sdDmgToB: 0.000 },
  },
  bombsGrenadesSpiritLinkLabelSurvivesApotheosisWarlord: {
    desc: 'Spirit Link is the second writer of the label — `SETSTAT(TU,SMultiLabel,1,14)` (OLSpell.CAS!NOTAIRSUPPORT!+8 "SETSTAT(TU,SMultiLabel,1,14);"), the first of three writes under the `IF BASEFANTASTIC(TU)` the block carries (OLSpell.CAS!NOTAIRSUPPORT!+7 "IF BASEFANTASTIC(TU) THEN {") — and the label is not redundant with the Fantastic clear beside it, because the `B.Fantastic := True` Apotheosis makes ($0059A390) is re-made on every recalculation pass and does not touch `SMultiLabel`. So a base-Fantastic unit given both is Fantastic to the `NOTSAPIENS` gate and still labelled 14, and the conjunction admits it: melee 1 doubled is 2, Thrown floor(8 - 4/2) = 6 doubled to 12, (2 + 12) x 4 = 56.0. Dropping Spirit Link leaves the closed gate at 8.0; dropping Apotheosis leaves the undoubled 28.0, which the clear alone would also give.',
    version: V_WARLORD,
    a: { figs:4, atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' },
      abilities: { outlanderWizard: true, explosive: true, apotheosis: true, spiritLink: true } },
    b: { def:0, toBlkMod:70, hp:60 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 56.000, sdDmgToB: 0.000 },
  },
  bombsGrenadesSpiritLinkLabelNeedsBaseFantasticWarlord: {
    desc: 'The other side of the gate that write carries. `SETSTAT(TU,SMultiLabel,1,14)` stands inside `IF BASEFANTASTIC(TU)` (OLSpell.CAS!NOTAIRSUPPORT!+7 "IF BASEFANTASTIC(TU) THEN {"), so Spirit Link cast on a unit whose permanent record is not Fantastic at that rank writes no label at all. Negative claim, and the absence is the rule under test: this unit is base-normal, so the cast leaves the label unwritten, Apotheosis then makes the permanent record Fantastic, and the `NOTSAPIENS` gate closes on a unit that has no exemption — melee 1 doubled by Apotheosis is 2 over 4 figures at 100% hit vs 0 Defense = 8.0, the same as bombsGrenadesSkipsApotheosisPermanentFantasticWarlord. Writing the label without the gate would grant Thrown 6, doubled to 12, for 56.0; making the unit base-Fantastic instead is bombsGrenadesSpiritLinkLabelSurvivesApotheosisWarlord and reads exactly that.',
    version: V_WARLORD,
    a: { figs:4, atk:1, hitChance:70, hp:10,
      abilities: { outlanderWizard: true, explosive: true, apotheosis: true, spiritLink: true } },
    b: { def:0, toBlkMod:70, hp:60 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  upgradedExplosiveFireWarlord: {
    desc: 'Rocketry + Explosive derives Upgraded Explosive: the Blackpowder branch (UnitCalcPre.CAS!NOMAGITEKENGINE!+14..+17 "IF (GETSTAT(U,SBlackpowderUpgrade,1)>0) THEN {" "SETSTAT( U,SFireBreath,0,( 2*GETSTAT(U,SFireBreath,0) ) );") doubles Fire Breath 3+4 to 14, and Blackpowder Poison rides both that call and the unconditional melee call for 16.0. Base melee 0 keeps the separate Explosive Thrown grant at UnitCalcPre.CAS!NOMAGITEKENGINE!+6..+20 "IF (SPELLSTATE(W,STExplosive)<>2) THEN { GOTO" "!NOEXPLOSIVE!" shut — that one is gated on base melee > 0 or Flying — so the doubling is measured alone. Dropping Explosive leaves 9.0; dropping Rocketry leaves 3.0. The earlier 20.0 reading was the 20 HP defender capping a 25.0 total that included the Thrown channel, not a measurement of the doubling.',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { fireBreath: { strength:3, type:'fire' } }, hitChance:70, hp:10, abilities: { outlanderWizard: true, rocketry: true, explosive: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 16.000, sdDmgToB: 0.000 },
  },
  trueLightSkipsExplosiveChannelsWarlord: {
    desc: 'True Light\'s Life branch (UnitCalcPre.CAS!NOUPLIFTSPEECH!+3..+32 "IF ((HASCOMBATGLOBAL(W,CGTrueLight,1))=0)" "}") writes only SAttack, SRanged, SDefense and SResist (plus a To Hit penalty for illusion attacks), never breath or thrown, so neither channel Explosive produced can be touched by it and no ordering between the two can change a number. Sanctify makes this normal unit Life; Fire Breath 3+4 doubles to 14, Explosive adds Thrown %I(8 - figures/2) = 7, melee is 1 + True Light 1 = 2, and Blackpowder Poison rides all three attacks: 26.0. A True Light that also wrote breath and thrown would deal 28.0. Dropping Explosive leaves 11.0.',
    version: V_WARLORD,
    a: { atk:1, modernAttacks: { fireBreath: { strength:3, type:'fire' } }, hitChance:70, hp:10,
      abilities: { outlanderWizard: true, sanctify: true, rocketry: true, explosive: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    trueLight: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 26.000, sdDmgToB: 0.000 },
  },
  energyWeaponryMeleeWarlord: {
    desc: 'Energy Beam Weapons derives Energy Weaponry for a regular unit: melee 5 becomes exact Doom 2 through def 10.',
    version: V_WARLORD,
    a: { atk:5, hp:10, abilities: { outlanderWizard: true, energyBeamWeapons: true } },
    b: { def:10, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact - containsRun looks for \'outlander wizard\' and \'energy beam weapons\' and the key says \'energy weaponry melee warlord\'. Both features are live at delta 2.',
    },
  },
  energyWeaponrySkipsApotheosisPermanentFantasticWarlord: {
    desc: 'The Outlander-soldier gate is `IF (GETENCHANTMENTFLAG(U,EncArmorClad,0)=0) %AND (GetStat(U,SCustomAttribute,1)=1) %OR (BASEFANTASTIC(U)>0) THEN { GOTO "NOTOUTLANDERSOLDIER"; }` (UnitCalc.CAS!COMBATOVERRIDE!+5..+7 "IF (GETENCHANTMENTFLAG(U,EncArmorClad,0)=0)" "NOTOUTLANDERSOLDIER"), whose last term is the permanent record that Apotheosis writes. Negative claim, and the absence is the rule under test: melee 10 doubled by Apotheosis is 20, and at 100% hit against Armor 5 with a 100% block chance that is 15.0, above Supernatural\'s round(20 x 0.34) = 7 floor. Reading the training-time flag instead gave the unit Energy Weaponry, whose exact Doom ignores Armor entirely and caps the attack at floor(20/2) = 10.0; the sibling energyWeaponryMeleeWarlord without Apotheosis shows the Doom conversion is otherwise live.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10,
      abilities: { outlanderWizard: true, energyBeamWeapons: true, apotheosis: true } },
    b: { def:5, toBlkMod:70, hp:60 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 15.000, sdDmgToB: 0.000 },
  },
  energyWeaponryRangedUnaffectedWarlord: {
    desc: 'Energy Weaponry is melee-only: ranged 5 remains conventional and deals 5 at 100% hit vs def 0.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:5, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10, abilities: { outlanderWizard: true, energyBeamWeapons: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the derivation is melee-only, so neither the reform nor its source can reach this card\'s ranged attack.',
      'name-binds-nothing':
        'Keep, and the absence is the rule under test. A tokenisation artefact as well - containsRun looks for \'energy beam weapons\' and the key says \'energy weaponry ranged unaffected\'. energyWeaponryMeleeWarlord is the positive arm, where the same pair is live at delta 2.',
    },
  },
  energyCannonDoomWarlord: {
    desc: 'Energy Cannon: ranged 5 gains floor(50%)=2, then Beam Doom deals floor(7/2)=3; Magic Immunity blocks Destruction but not Beam Doom.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:5, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10, abilities: { outlanderWizard: true, mechanical: true, heatPowerEngine: true, energyBeamWeapons: true } },
    b: { def:20, toBlkMod:70, res:5, hp:20, abilities: { magicImmunity: true, enchantment_magicImmunity: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact - containsRun looks for each of the four attacker abilities and the key says \'energy cannon doom warlord\'. All five features are live: the four attacker abilities at delta 3, and b.abilities.magicImmunity at delta 17, which is the fixture\'s second claim - Magic Immunity blocks Destruction but not Beam Doom.',
    },
  },
  energyCannonDestructionWarlord: {
    desc: 'Energy Cannon at 30% Ranged To-Hit grants Destruction -2. Beam strength 1 halves to 0; Res 5→3 gives a 70% whole-unit kill, and the engine\'s flat 150 clips at the 10 HP pool for 7.0 EV.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hp:10, abilities: { outlanderWizard: true, mechanical: true, heatPowerEngine: true, energyBeamWeapons: true } },
    b: { def:20, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 4.583, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 105.000, sdIrrDmgToB: 68.739 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact - containsRun looks for each of the four abilities and the key says \'energy cannon destruction warlord\'. All four are live at delta 7.',
    },
  },
  psychoForceWarlord: {
    desc: 'Psycho Converter derives Psycho Force: Champion current Res 7 × engine Level 6 / 2 = 21% (`GETSTAT(U,ALevel,0)` counts Recruit as 1); atk 5 at 61% → 3.05.',
    version: V_WARLORD,
    a: { atk:1, level:'champion', res:4, hp:10, abilities: { outlanderWizard: true, psychoConverter: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.050, sdDmgToB: 1.091 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact - containsRun looks for \'outlander wizard\' and \'psycho converter\' and the key says \'psycho force warlord\'. All three features are live: the reform pair at delta 1.05 and a.level=champion at delta 2.73, the level being half the derived To Hit formula.',
    },
  },
  pneumaFieldWarlord: {
    desc: 'Pneuma Reactor derives Pneuma Field at current Res 5: blocked physical attack plus Life Steal -2 deals 2.8 EV.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, res:5, hp:10, abilities: { outlanderWizard: true, pneumaReactor: true } },
    b: { def:1, toBlkMod:70, res:5, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.800, sdDmgToB: 2.482, regDmgToB: 0.000, sdRegDmgToB: 0.000, undDmgToB: 2.800, sdUndDmgToB: 2.482 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact - containsRun looks for \'outlander wizard\' and \'pneuma reactor\' and the key says \'pneuma field warlord\'. Both features are live at delta 2.8.',
    },
  },
  pneumaFieldStacksLifeStealWarlord: {
    desc: 'Pneuma Reactor over an existing Life Steal -1: `UnitCalc.CAS!COMBATOVERRIDE!+19..+25 "IF (SPELLSTATE(W,STMagitekPneumaReactor)=2) THEN {" "SETSTAT(U,AFLifeSteal,0,PNEUMA,1);"` takes the value already on the global attack flag record when it is not above 0, so -1 - %I(5/2) = -3: resistance 5 - 3 = 2, d10 above it steals 1..8, mean 36/10 = 3.6 (pneumaFieldWarlord, without the -1, reads 2.8). That record is `attackflags`, which the rider is published from.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, res:5, hp:10, abilities: { lifeSteal: -1, outlanderWizard: true, pneumaReactor: true } },
    b: { def:1, toBlkMod:70, res:5, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.600, sdDmgToB: 2.728, regDmgToB: 0.000, sdRegDmgToB: 0.000, undDmgToB: 3.600, sdUndDmgToB: 2.728 },
  },
  magitekEngineeringWarlord: {
    desc: 'Heat Power Engine + Magitek Engineering gives a mechanical defender +20% To-Defend: atk 10 at 100% hit vs 50% block deals 5.0.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:10, hp:20, abilities: { outlanderWizard: true, mechanical: true, heatPowerEngine: true, magitekEngineering: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 1.581 },
  },
  radioSkipsApotheosisPermanentFantasticWarlord: {
    desc: 'Radio, Xenopsychology and Ballistics Training sit under the same `NOTSAPIENS` gate as Bombs&Grenades — `IF (BASEFANTASTIC(U)>0) %AND (GETSTAT(U,SMultiLabel,1)<>14) THEN { GOTO "NOTSAPIENS"; }` (UnitCalcPre.CAS!NOMAGITEKENGINE!+2..+4 "IF (BASEFANTASTIC(U)>0)" "THEN { GOTO") — and both terms read the permanent record, which Apotheosis writes at $0059A390. Negative claim, and the absence is the rule under test: melee 10 doubled by Apotheosis is 20 at the bare 30% To Hit, for 6.0. Reading the training-time flag instead granted Radio\'s +10% To Hit for 40% and 8.0; the sibling radioToHitWarlord without Apotheosis shows the +10% is otherwise live.',
    version: V_WARLORD,
    a: { atk:10, hp:10, abilities: { outlanderWizard: true, radio: true, apotheosis: true } },
    b: { def:0, toBlkMod:70, hp:60 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 2.049 },
    vacuity: {
      'a.ability.radio':
        'Keep, and the absence is the rule under test: the NOTSAPIENS gate reads the permanent record, which Apotheosis writes, so the unit is Fantastic to the gate and takes no Radio. a.abilities.outlanderWizard is inert for the same reason and by the same claim. Apotheosis is the live half at delta 2, and radioToHitWarlord shows the +10% To Hit is otherwise live.',
    },
  },
  radioToHitWarlord: {
    desc: 'Radio gives a regular unit +10% To Hit (UnitCalcPre.CAS!NOBALLISTICS!+8..+13 "SETSTAT( U,SToHit,0,(GetStat(U,SToHit,0)+10) );", which also writes +10% To Defend and +1 Resistance): melee 10 at the bare 30% plus 10% is 4.0 against 3.0 without the reform.',
    version: V_WARLORD,
    a: { atk:10, hp:10, abilities: { outlanderWizard: true, radio: true } },
    b: { def:0, toBlkMod:70, hp:60 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 1.549 },
  },
  ballisticsTrainingRangedWarlord: {
    desc: 'Ballistics Training gives Ranged +10% To Hit (UnitCalcPre.CAS!NOEXPLOSIVE!+2..+8 "IF (SPELLSTATE(W,STBallisticsTraining)<>2) THEN { GOTO" "!NOBALLISTICS!", where 1.5.12.8 cut `SToRanged` from +20 to +10): missile 1 at the bare 30% plus 10% is 0.4 against 0.3 without the reform.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hp:10,
      abilities: { outlanderWizard: true, ballisticsTraining: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490 },
  },
  ballisticsTrainingThrownWarlord: {
    desc: 'The same block leaves `SToThrown` at +20 (UnitCalcPre.CAS!NOEXPLOSIVE!+2..+8 "IF (SPELLSTATE(W,STBallisticsTraining)<>2) THEN { GOTO" "!NOBALLISTICS!"), so the three channels no longer share one amount: Thrown 1 at the bare 30% plus 20% is 0.5, against the 0.4 its sibling ballisticsTrainingRangedWarlord gets on Ranged.',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { thrown: { strength:1, type:'thrown' } }, hp:10,
      abilities: { outlanderWizard: true, ballisticsTraining: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.500, sdDmgToB: 0.500 },
  },
  militaryDrillingReadsFantasticAtItsOwnRankWarlord: {
    desc: 'Military Drilling’s permanent Discipline is written under a `BASEFANTASTIC(U)` test (OverlandEndTurn.CAS!NOMAGITEKSCI!+2 "IF (BASEFANTASTIC(U)>0) THEN { GOTO"), and the creation entrance reads the record the unit was created with, before Apotheosis has written it: the grant lands, Discipline adds +1 Armor, and Armor 1 + Discipline 1 + Apotheosis 4 = 6 against atk 10 at 100% hit and a 100% block chance for 10 - 6 = 4.0. Reading the finished permanent record instead would close the grant and give 5.0. The two entrances genuinely disagree for an Apotheosised unit — the creation one grants, the every-turn OverlandEndTurn upgrade pass refuses — and the calculator models the creation position (on the user’s ruling).',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:1, toBlkMod:70, hp:60,
      abilities: { outlanderWizard: true, militaryDrilling: true, apotheosis: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  militaryDrillingDefenseWarlord: {
    desc: 'Military Drilling grants a non-fantastic unit permanent Discipline, whose Normal-level armor bonus is +1: Armor 1+1 = 2, and atk 10 at 100% hit against a 100% block chance deals 8.0 against the 9.0 the same unit takes without the reform.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:1, toBlkMod:70, hp:60,
      abilities: { outlanderWizard: true, militaryDrilling: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  xenoveterinaryReadsFantasticAtItsOwnBlockWarlord: {
    desc: 'Xenoveterinary is the one live-Fantastic gate in the Outlander block: `IF FANTASTIC(U)` (UnitCalcPre.CAS!COMRADENOTSURVIVE!+16 "IF FANTASTIC(U) THEN {") reads the calculated record at its own position, where the four gates around it read `BASEFANTASTIC(U)`. Spirit Link asserts the calculated flag at the head of region b (`SETSTAT(U,AFantastic,0,1)`, UnitCalcPre.CAS!NOSPIRITLINK!-11 "SETSTAT(U,AFantastic,0,1);") and clears it only at the tail of UnitCalc.CAS, so a spirit-linked regular unit is Fantastic here and takes the +10% To Hit: melee 10 at 30% + 10% is 4.0. Reading the training-time flag instead withheld it for 3.0; dropping Spirit Link leaves 3.0 as well, so both named features are live.',
    version: V_WARLORD,
    a: { atk:10, hp:10,
      abilities: { outlanderWizard: true, xenoveterinary: true, spiritLink: true } },
    b: { def:0, toBlkMod:70, hp:60 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 1.549 },
  },
  temporalEngineeringHasteWarlord: {
    desc: 'Heat Power Engine + Temporal Engineering gives a mechanical unit Haste: melee 3 strikes twice for 6.0.',
    version: V_WARLORD,
    a: { atk:3, hitChance:70, hp:10, abilities: { outlanderWizard: true, mechanical: true, heatPowerEngine: true, temporalEngineering: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  temporalGravityDriveWarlord: {
    desc: 'A Sailing mechanical unit with Heat Power Engine + Temporal Engineering derives Temporal-Gravity Drive and Illusion Immunity.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { illusion: true } },
    b: { def:10, toBlkMod:70, hp:20, abilities: { outlanderWizard: true, mechanical: true, sailing: true, heatPowerEngine: true, temporalEngineering: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A tokenisation artefact for the five defender abilities, all live at delta 10. a.abilities.illusion is inert on purpose and is half the fixture\'s claim: the derived Temporal-Gravity Drive carries Illusion Immunity, so the attacker\'s Illusion does not bypass the 10 Defense and nothing gets through.',
    },
  },
  uphillBattleToHitWarlord: {
    desc: 'Uphill Battle on an AI attacker: 90% base To-Hit + 10% = 100%; melee 10 vs no armor deals 10.0 (without the option: 9.0).',
    version: V_WARLORD,
    a: { figs:1, atk:10, hitChance:60, def:1, toBlkMod:70, hp:20, abilities: { uphillBattle: true } },
    b: { figs:1, atk:0, def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  uphillBattleResistanceWarlord: {
    desc: 'Uphill Battle on an AI defender: Resistance 12 + 1 makes Death Touch −3 ineffective (without the option: 10% kill chance, 1.0 expected damage).',
    version: V_WARLORD,
    a: { figs:1, atk:1, hitChance:70, def:1, toBlkMod:70, hp:20, abilities: { deathTouch: -3 } },
    b: { figs:1, atk:0, def:1, toBlkMod:70, res:12, hp:10, abilities: { uphillBattle: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  godsPlayDicesResistanceWarlord: {
    desc: 'Gods Play Dices fixed −2 result: Resistance 13 becomes 11; Death Touch −3 then has a 20% kill chance against a 10 HP figure, for 2.0 expected damage.',
    version: V_WARLORD,
    a: { figs:1, atk:1, hitChance:70, def:1, toBlkMod:70, hp:20, abilities: { deathTouch: -3 } },
    b: { figs:1, atk:0, def:1, toBlkMod:70, res:13, hp:10, abilities: { godsPlayDices: -2 } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 4.000 },
  },

  // --- Stat derivation order (R1 stage 10) ---
  // Each of these pins a step's position rather than its magnitude, so each is written so that
  // the *previous* ordering gives a different number — the value in parentheses.
  warpBeforeColossalStrengthWarlord: {
    desc: 'Warp Attack runs mid-region c (+0x0BA3C) and Colossal Strength in UnitCalc.CAS, so the halving comes first and Colossal scales the halved value: 10 → 5 → 5+1+floor(0.4×5) = 8 → 8 − 2 def = 6 (scaling first and halving after gives 5).',
    version: V_WARLORD,
    a: { figs:1, atk:10, hitChance:70, hp:20, abilities: { warpAttack: true, colossalStrength: true } },
    b: { figs:1, atk:0, def:2, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  holyBonusAfterWarpCoM2: {
    desc: 'Holy Bonus is a region-e stack aura, so it lands after Warp Attack and is not halved: 10 → 5 → +4 = 9 → 9 − 2 def = 7 (applied before Warp it would give 5).',
    version: V_COM2,
    a: { figs:1, atk:10, hitChance:70, hp:20, abilities: { holyBonus: 4, enchantment_holyBonus: 4, warpAttack: true } },
    b: { figs:1, atk:0, def:2, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  holyBonusSkipsThrownCoM2: {
    desc: 'The Holy Bonus aura writes Caster.exe\'s narrow ranged field, so a Thrown attack takes none of it. Melee 1 + 4 = 5 is fully blocked by 5 defense; thrown stays 6 for 6 − 5 = 1 (writing the shared ranged slot would make it 10, for 5).',
    version: V_COM2,
    a: { figs:1, atk:1, modernAttacks: { thrown: { strength:6, type:'thrown' } }, hitChance:70, hp:20,
      abilities: { holyBonus: 4, enchantment_holyBonus: 4 } },
    b: { figs:1, atk:0, def:5, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction on both halves: the aura\'s melee +4 lands but is swallowed by the 5 Defense that already blocks the melee 1, and its thrown half does not exist, so the number cannot move.',
      'a.ability.holyBonus':
        'Keep, and the absence is the rule under test: the aura writes Caster.exe\'s narrow ranged field, which a Thrown attack is not. Writing the shared ranged slot instead would take the thrown to 10 and the total to 5.',
    },
  },
  holyBonusReachesThrownCoM1: {
    desc: 'CoM 1 adds Holy Bonus to the one shared `ranged` field of the DOS battle record (BU_Apply_Battlefield_Effects, com1:0x900EF), as well as to melee (0x900E1), so the same Thrown attack the CoM2 aura skips does take it. All at 100% to hit against 5 Defense dice at 30% each (1.5 blocked on average): melee 1 + 4 = 5 for 3.5, thrown 6 + 4 = 10 for 8.5, total 12.001. If the thrown kept its 6 it would deal 4.5, for 8.0 in all.',
    version: V_COM,
    a: { figs:1, atk:1, rtbType:'thrown', rtb:6, toHitMod:70, hp:20,
      abilities: { }, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: true, resistanceToAll: false } } },
    b: { figs:1, atk:0, def:5, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12.001, sdDmgToB: 1.449 },
  },
  holyBonusReachesMissileCoM2: {
    desc: 'Control for the Thrown case: a conventional ranged attack does take the Holy Bonus aura. Missile 6 + 4 = 10 − 2 def = 8.',
    version: V_COM2,
    a: { figs:1, atk:0, modernAttacks: { ranged: { strength:6, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:20, abilities: { holyBonus: 4, enchantment_holyBonus: 4 } },
    b: { figs:1, atk:0, def:2, toBlkMod:70, hp:20 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  supremeLightReadsWarpedResistanceCoM2: {
    desc: 'Supreme Light is the last write of region e and reads Resistance live, so Warp Resist having zeroed it leaves defense += floor(0/3) = 0: missile 8 − 3 def = 5 (reading the unwarped Resistance 12 would give 1).',
    version: V_COM2,
    a: { figs:1, atk:0, modernAttacks: { ranged: { strength:8, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:20 },
    b: { figs:1, atk:0, def:3, res:12, toBlkMod:70, hp:20, identity: { baseFantastic: true, baseRace: 'Life' },
      abilities: { supremeLight: true, warpResist: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.supremeLight':
        'Keep, and the absence is the rule under test: Supreme Light is the last write of region e and reads Resistance live, so with Warp Resist having zeroed it the bonus is defense += floor(0/3) = 0 and adds nothing. b.unitType=fantastic_life is inert for the same reason - it is the eligibility term for a bonus that computes to zero. Warp Resist is the live half at delta 4; reading the unwarped Resistance 12 instead would give 1.',
    },
  },
  supremeLightUnwarpedResistanceCoM2: {
    desc: 'Control for the Warp Resist case: with Resistance intact at 12, Supreme Light adds floor(12/3) = 4 defense. Missile 8 − 7 def = 1.',
    version: V_COM2,
    a: { figs:1, atk:0, modernAttacks: { ranged: { strength:8, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:20 },
    b: { figs:1, atk:0, def:3, res:12, toBlkMod:70, hp:20, identity: { baseFantastic: true, baseRace: 'Life' },
      abilities: { supremeLight: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  holyBonusSkipsFocusCreatedRangedCoM2: {
    desc: 'The Holy Bonus aura tests the permanent record, `if B.ranged > 0` (Units.RecalculateUnits.pas:2535), so the conventional Ranged attack Focus Magic creates during the recompute takes none of it: magic ranged 3 − 2 defense = 1 (gating on the calculated slot instead adds the aura\'s 4, for 5). Focus Magic is the live half — without it the unit has no ranged attack at all.',
    version: V_COM2,
    a: { figs:1, atk:0, hitRanged:70, hitThrown:70, hitBreath:70, hp:20,
      abilities: { focusMagic: true, holyBonus: 4, enchantment_holyBonus: 4 } },
    b: { figs:1, atk:0, def:2, toBlkMod:70, hp:20 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.holyBonus':
        'Keep, and the absence is the rule under test: the aura tests the permanent record, `if B.ranged > 0` (Units.RecalculateUnits.pas:2535), so the conventional Ranged attack Focus Magic creates during the recompute takes none of it. Gating on the calculated slot instead adds the aura\'s 4, for 5. Focus Magic is the live half at delta 1 - without it the unit has no ranged attack at all.',
    },
  },
  supremeLightSkipsZeroedRangedCoM2: {
    desc: 'Supreme Light\'s ranged half is a live strength test, `if U.ranged > 0` (:2632), not a type test, so a magic ranged 5 that Mind Storm\'s −5 and the region-e clamp have left at zero takes no +2 and the attack stays gone: 0 damage (the six-name type test it replaced added 2 to the emptied field, for 2). The absence is the rule under test. Mind Storm is the live half — without it the same unit deals 5 + 2 = 7, which is `supremeLightCasterRangedCoM2`\'s claim at another size.',
    version: V_COM2,
    a: { figs:1, atk:0, modernAttacks: { ranged: { strength:5, type:'magic' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:20,
      abilities: { supremeLight: true, mindStorm: true } },
    b: { figs:1, atk:0, def:0, toBlkMod:70, hp:20 },
    // The tick is the measuring instrument: the emptied Ranged field carries no conventional
    // ranged attack, and the expected 0 assumes the engine's click then makes the melee exchange.
    // Let the +2 land on the emptied field and the volley fires for 2, which is the regression
    // this fixture exists to catch. CoM2's click is not ported, so the fallback is unverified
    // until it is.
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.supremeLight':
        'Keep, and the absence is the rule under test: the ranged half is a live strength test, `if U.ranged > 0` (:2632), not a type test, so a magic ranged that Mind Storm and the region-e clamp have left at zero takes no +2 and the attack stays gone. The six-name type test it replaced added 2 to the emptied field, for 2. Mind Storm is the live half at delta 7.',
    },
  },
  guidingBeaconSkipsBlazedRangedWarlord: {
    desc: 'Guiding Beacon reads `U.ranged` where the aura runs (:2543), after region d, so Blaze of Glory having emptied the Ranged field leaves it nothing to add to: Focus Magic takes the Thrown 4 into conventional Ranged, Blaze of Glory moves it back onto the Thrown field, and the surviving Thrown 4 against the 2 defense its Armor Piercing halves to 1 gives 3 (reading the pre-sequence type instead applies the aura\'s +3, for 6).',
    version: V_WARLORD,
    a: { figs:1, atk:0, modernAttacks: { thrown: { strength:4, type:'thrown' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:20,
      abilities: { focusMagic: true, blazeOfGlory: true, guidingBeaconAura: 3 } },
    b: { figs:1, atk:0, def:2, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep, and the absence is the rule under test. A tokenisation artefact as well - containsRun looks for \'guiding beacon aura\' and the key says \'guiding beacon skips blazed ranged\'. The aura reads U.ranged where it runs (:2543), after region d, so Blaze of Glory having emptied the Ranged field leaves it nothing to add to. a.abilities.focusMagic is inert for the composed reason the desc gives: it moves the Thrown 4 into conventional Ranged and Blaze of Glory moves it back, so the pair is a round trip. Blaze of Glory is the live half at delta 3; reading the pre-sequence type applies the aura\'s +3, for 6.',
    },
  },
  supremeLightSkipsBlazedRangedWarlord: {
    desc: 'The same emptied Ranged field for Supreme Light: its +2 is gated on the live `U.ranged > 0` at the end of region e, so after Blaze of Glory has moved the Focus-converted attack onto the Thrown field the bonus is not made — Thrown 4 against the 2 defense Blaze of Glory\'s Armor Piercing halves to 1 gives 3 (a precomputed type test still sees the conventional Ranged identity and adds 2, for 5).',
    version: V_WARLORD,
    a: { figs:1, atk:0, modernAttacks: { thrown: { strength:4, type:'thrown' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:20,
      abilities: { focusMagic: true, blazeOfGlory: true, supremeLight: true } },
    b: { figs:1, atk:0, def:2, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.supremeLight':
        'Keep, and the absence is the rule under test: the +2 is gated on the live `U.ranged > 0` at the end of region e, and Blaze of Glory has moved the Focus-converted attack onto the Thrown field, so the bonus is not made. A precomputed type test still sees the conventional Ranged identity and adds 2, for 5. a.abilities.focusMagic is inert as the same round trip guidingBeaconSkipsBlazedRangedWarlord describes; Blaze of Glory is the live half at delta 3. version-dead is literally true and uninformative: this is the only Warlord preset that configures supremeLight at all, so Warlord\'s positive Supreme Light behaviour is unasserted.',
    },
  },
  levelBonusAfterUpgradedExplosiveWarlord: {
    desc: 'The level ladder is @Units@ApplyLevelBonus in region c, so Upgraded Explosive\'s end-of-region-b doubling cannot see it: fire breath 4 + 4 workshop = 8, doubled to 16, then +2 champion = 18. Base melee 0 keeps Explosive\'s independent Thrown grant (UnitCalcPre.CAS!NOMAGITEKENGINE!+6..+20 "IF (SPELLSTATE(W,STExplosive)<>2) THEN { GOTO" "!NOEXPLOSIVE!", gated on base melee > 0 or Flying) shut, so only the breath is in play; the 0 + 4 champion melee is fully blocked by 5 defense, leaving 18 − 5 = 13 (doubling the levelled value would make the breath 20, for 15). At level normal the same unit deals 11. The defender is Poison Immune so the Military Workshop poison rider does not add to the total.',
    version: V_WARLORD,
    a: { figs:1, atk:0, modernAttacks: { fireBreath: { strength:4, type:'fire' } }, level:'champion', hitChance:70, hp:20,
      abilities: { outlanderWizard: true, explosive: true, militaryWorkshop: true } },
    b: { figs:1, atk:0, def:5, toBlkMod:70, hp:30, abilities: { poisonImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 13.000, sdDmgToB: 0.000 },
  },
  holyArmorThresholdBeforeNodeAuraCoM2: {
    desc: 'Holy Armor is +0x07407, ahead of the node aura, so its "armor above 5" test sees 4 and takes the +2 defense branch: 4 + 2 + 2 node = 8 → 12 atk − 8 = 4 (testing after the node aura would take the To Block branch and leave defense at 6).',
    version: V_COM2,
    a: { figs:1, atk:12, hitChance:70, hp:20 },
    b: { figs:1, atk:0, def:4, toBlkMod:70, hp:20, identity: { baseFantastic: true, baseRace: 'Chaos' },
      abilities: { holyArmor: true } },
    nodeAura: 'chaos',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  eternalNightBeforeSupremeLightCoM1: {
    desc: "CoM 1 takes Eternal Night's Resistance penalty in BU_Construct (com1:0x8F2A3, 0x90B11..0x90B31), before BU_Apply_Battlefield_Effects, so Supreme Light reads it. A's wizard holds Eternal Night: B's Life Resistance 10 loses 1 to the penalty and 1 to its Darkness (com1:0x908B0), and Darkness takes 1 Defense (com1:0x908D0). Supreme Light then adds 8 / 3 = 2 (com1:0x90A4F; Reference docs/DOS reconstructed/F449.5b.com1-battlefield.evidence.md), so Defense 3 - 1 + 2 = 4. The missile 8 at 100% to hit against 4 dice blocking about 30% each deals 6.800. The attack instrument (tools/attack_compare.js) agrees (enumerated). If the penalty came after Supreme Light, it would read 9 and add 3, for 6.500.",
    version: V_COM,
    a: { toHitMod: 70, figs:1, atk:0, rtbType:'missile', rtb:8, hp:20,
      abilities: { eternalNight: true } },
    b: { figs:1, atk:0, def:3, res:10, hp:20, identity: { baseFantastic: true, baseRace: 'Life' },
      abilities: { supremeLight: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.800, sdDmgToB: 0.916 },
  },
  zombiesToBlockByUnitTypeCoM: {
    desc: 'CoM 1 Zombies (roster template 174, `COM1_UT_ZOMBIES` 0xAE): the constructor patch at com1:0x8EE28 starts To Block one D10 step low (-10 percentage points). The gate is the record’s own unit type compared against 174, so this is the corpus’s witness that 174 is what CoM 1 calls Zombies: a wrong id leaves the six figures blocking at the unpenalised rate and drops the melee mean to 4.282. The roster Zombies carry Create Undead, so their counterattack is undeath damage. The attack instrument (tools/attack_compare.js) agrees (enumerated), records included.',
    version: V_COM,
    a: { figs:1, atk:6, toHitMod:70, hp:20 },
    bUnitName: 'Zombies',
    expected: { dmgToA: 9.598, sdDmgToA: 2.400, dmgToB: 4.819, sdDmgToB: 0.933, regDmgToA: 0.000, sdRegDmgToA: 0.000, undDmgToA: 9.598, sdUndDmgToA: 2.400 },
  },
  // Both Catapult cards state a base race. The value is `Generic`, the race this build's
  // CoM 1 roster gives unit type 37 (`Unit rosters/CoM 6.08 unit data.txt`:39), so a custom card
  // imitating a Catapult states what selecting the roster Catapult would.
  //
  // It moves no number on either card, but not for the same reason on both. On the Shatter card
  // the Construct Catapult rewrite overwrites it with Nature at load (com1:0x75D65,
  // `Reference docs/DOS reconstructed/R9-G1a-R1.evidence.md` finding 1), ahead of every reader.
  // On the hero card no conversion writes the race at all - the rewrite is modelled as excluding
  // heroes, and the summon branch writes a race only at unit type 113 or 54 (finding 2) - so
  // `Generic` is what every reader sees for the whole run. It is inert there because every CoM 1
  // race gate is a `>= 15` threshold, which 14 is below, as are Barbarian's 0 and the absent
  // byte; a 1.31 compare at `>= 14` would see it, so re-pinning either card to 1.31 would have to
  // re-ask this. Both means below are identical at a Generic and a Barbarian seed.
  constructCatapultRefusedOnHeroCoM: {
    desc: 'CoM 1 Construct Catapult, refused on a hero. The Construct Catapult rewrite (com1:0x75D65, Reference docs/DOS reconstructed/R9-G1a-R1.evidence.md finding 1) is modelled as one predicate over the record: Combat Summoned, the Catapult unit type \u2014 and not a hero, the term this fixture is the only witness of. A combat-summoned CoM 1 hero stating the Catapult type therefore takes the ordinary summon branch instead and keeps a normal weapon, so its melee rolls at the base 30% for 1.800; admit the hero and it takes the Catapult rewrite with Magic Weapons\u2019 +10 percentage points and the mean rises to 2.400. Both arms leave the unit Fantastic, which is why the weapon and not the conversion is what the number reads.',
    version: V_COM,
    a: { figs:1, atk:6, toHitMod:0, hp:20, 
      identity: { specialUnit:'catapult', baseRace:'Generic', isHero:true },
      abilities: { combatSummoned: true } },
    b: { atk:0, def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.800, sdDmgToB: 1.122 },
  },
  // The record the DOS target class is read on, which no other card states.
  // The Construct Catapult rewrite writes race Nature (com1:0x75D65) and the Fantastic flag (0x75D6C) at load, and
  // the seed race is `Generic` = 14, below the threshold - so the two records answer differently
  // and this card is the one witness that says which the engine reads. The engine writes a
  // summoned unit's race at summon time and reads it once at cast time, and on the cast path that
  // read is of the record the initial load/constructor/battlefield pass left, which is already
  // Nature.
  shatterRefusedOnSummonedCatapultCoM1: {
    desc: 'CoM 1 Construct Catapult, marked Shatter, unaffected. The class-16 target test is `(int8_t)bu->race < RACE_FIRST_FANTASTIC` (combat.c:1753-1764) and the Construct Catapult rewrite (com1:0x75D65) has already written race Nature, byte 16, by the time the recompute block at com1:0x907DC would cap the attack - so melee stays 6 rather than dropping to 1. The sibling row constructCatapultRefusedOnHeroCoM is the same card as a hero, which takes the ordinary summon branch and keeps a normal weapon for 1.800; this one is not a hero, so it takes the Catapult rewrite with Magic Weapons and rolls 6 dice at 40%: E = 2.400, sd = sqrt(6*0.4*0.6) = 1.200. The test is made at the cast, not at the recompute block, which A32 finding 6 says carries no race test at all; on the cast path the request is attempted after the initial load/constructor/battlefield pass, so the race it reads is already Nature and the admission refuses. Reading the seed race `Generic` = 14 instead would admit the cast and leave 1 die at 40%, E = 0.400.',
    version: V_COM,
    a: { figs:1, atk:6, toHitMod:0, hp:20,
      identity: { specialUnit:'catapult', baseRace:'Generic' },
      abilities: { combatSummoned: true, shatter: true } },
    b: { atk:0, def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.400, sdDmgToB: 1.200 },
  },
  // The DOS Shatter cast's CoM 1 arm, in both directions, on a custom card naming no special
  // unit and so stating no permanent type byte.
  shatterCustomCastCoM1: {
    desc: 'On CoM 1, a marked Shatter on a custom card takes the cast path: the class-16 target test `(int8_t)bu->race < RACE_FIRST_FANTASTIC` (combat.c:1753-1764) reads Barbarian, byte 0, admits, and the Shatter recompute caps melee 6 at 1. One die at the ordinary 30% against a defender with no defence dice: E = 0.300, sd = sqrt(0.3*0.7) = 0.458. Refusing the admission returns the card to its 6 dice for 1.800, which is the sibling row below. `shatterRefusedOnSummonedCatapultCoM1` reaches the same handler through a stated `specialUnit` byte; this pair is the first to reach it with no byte at all.',
    version: V_COM,
    a: { atk:6, hp:20, abilities: { shatter: true } },
    b: { hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
  },
  shatterCustomUndeadRefusedCoM1: {
    desc: 'The same card with Undead marked. The Undead conversion writes race Death on the calculated record during the initial load/constructor/battlefield pass, so by the time the Shatter request is attempted the class-16 test reads byte 16 and refuses: melee stays 6 at 30%, E = 1.800, sd = 1.122. Beyond stating the CoM 1 refusal this row is what makes `holyWeaponCustomUndeadReadsPermanentCoM1` a measurement rather than an assertion - it is the witness that the calculated record really has turned Fantastic/Death on that identical card, which is why Holy Weapon still being admitted there shows its own gate reading the permanent record instead.',
    version: V_COM,
    a: { atk:6, hp:20, abilities: { undead: true, shatter: true } },
    b: { hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.800, sdDmgToB: 1.122 },
  },
  // The same arm of Warp Creature's CoM 1 handler, on a custom card.
  warpAttackCustomCastCoM1: {
    desc: 'On CoM 1, Warp Creature\'s attack request is admitted - the immunity refusal is its only term, class 5 having no reconstructed target-class predicate - and the Warp Attack recompute halves melee 6 to 3. Three dice at the ordinary 30%: E = 0.900, sd = sqrt(3*0.3*0.7) = 0.794. Losing the write leaves 6 dice for 1.800. `warpAttackCastAdmittedMoM131` states the same handler on 1.31; this row states it on the third build.',
    version: V_COM,
    a: { atk:6, hp:20, abilities: { warpAttack: true } },
    b: { hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.900, sdDmgToB: 0.794 },
  },
  // Weakness is a DOS cast on all three builds. The two MoM engines subtract
  // 2; CoM 1 subtracts 3. The immunity pair pins the source's deliberate version split: record
  // 162 takes the Death-Immunity refusal in 1.31/1.60 and bypasses it in CoM 1.
  weaknessCastAdmittedMoM131: {
    summary: 'Weakness cast in combat takes 2 from the attacker\'s melee 5.',
    desc: 'MoM 1.31 Weakness through cast execution: SPELLDAT record 162 writes BUE_WEAKNESS 0x0020 into BATTLE_UNIT.Combat_Effects, and unitcalc.c:3777-3806 subtracts 2 from melee 5. Three dice at 30% against no defence: mean 0.900, sd sqrt(3*0.3*0.7)=0.794.',
    version: V_MOM_131,
    a: { atk: 5, hp: 10, abilities: { weakness: true } },
    b: { def: 0, hp: 10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.896, sdDmgToB: 0.793 },
  },
  weaknessCastAdmittedMoM160: {
    desc: 'CP 1.60 Weakness stores Combat_Effects 0x0020 (160:0x822E5) and the recompute takes melee 5 to 3 (160:0x908EA): three dice at 30% (faces 8 to 10 of Random(10), 153/512) against no defense: 0.896. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk: 5, hp: 10, abilities: { weakness: true } },
    b: { def: 0, hp: 10 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 0.896, sdDmgToB: 0.793 },
  },
  weaknessCastAdmittedCoM1: {
    desc: 'CoM 1 record 162 writes the same BUE_WEAKNESS 0x0020 battle bit; its consumer subtracts 3 from melee 5. Two dice at 30%: mean 0.600, sd 0.648.',
    version: V_COM,
    a: { atk: 5, hp: 10, abilities: { weakness: true } },
    b: { def: 0, hp: 10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.600, sdDmgToB: 0.648 },
  },
  weaknessDeathImmunityRefusedMoM131: {
    summary: 'Weakness is refused on a Death Immune unit, so its melee 5 stays unchanged.',
    desc: 'MoM 1.31 record 162 takes its Death-realm immunity refusal before the Combat_Effects write. Innate Death Immunity leaves melee 5 untouched: five dice at 30%, mean 1.500, sd 1.025.',
    version: V_MOM_131,
    a: { atk: 5, hp: 10,
      abilities: { weakness: true, deathImmunity: true } },
    b: { def: 0, hp: 10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.494, sdDmgToB: 1.024 },
  },
  weaknessDeathImmunityBypassedCoM1: {
    desc: 'CoM 1 explicitly skips the realm-immunity blocks for spell 0xA2, so Death Immunity does not refuse Weakness. The admitted 0x0020 bit subtracts 3 from melee 5: mean 0.600, sd 0.648.',
    version: V_COM,
    a: { atk: 5, hp: 10,
      abilities: { weakness: true, deathImmunity: true } },
    b: { def: 0, hp: 10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.600, sdDmgToB: 0.648 },
  },
  // MoM 1.31's Black Sleep group above states the 1.31 cast. These two rows cover the other DOS builds, whose immediate continuations differ even though all three
  // publish the same battle bit directly to combat.
  blackSleepCastAdmittedMoM160: {
    desc: 'CP 1.60 Black Sleep stores BUE_BLACK_SLEEP 0x0040 (160:0x822E5) and its continuation (160:0x8236C, 0x8237F). The sleeper\'s strike is automatic damage, so strength 5 deals 5 through Defense 5, and the sleeper does not counterattack. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk: 5, hp: 10 },
    b: { atk: 5, def: 5, hp: 10, abilities: { blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  blackSleepCastAdmittedCoM1: {
    desc: 'CoM 1 record 165 writes BUE_BLACK_SLEEP 0x0040 and has no local constructor/battlefield rebuild after the common opaque calls. Combat reads the battle bit directly: strength 5 deals exact 5 through Defense 5 and the sleeper cannot counterattack.',
    version: V_COM,
    a: { atk: 5, hp: 10 },
    b: { atk: 5, def: 5, hp: 10, abilities: { blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  blackSleepDosSpellDamageDoomMoM131: {
    summary: 'Black Sleep turns both melee and Immolation into exact damage, ignoring defense 50.',
    desc: 'DOS spell damage reads BUE_BLACK_SLEEP directly: melee strength 1 and Immolation strength 4 both become exact Doom damage through Defense 50, for deterministic total 5.',
    version: V_MOM_131,
    a: { atk: 1, toHitMod: 70, hp: 10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { def: 50, hp: 10, abilities: { blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  // The four rows below witness CoM2's positive Shatter, Warlord's Shatter, the carrier the
  // cast writes and the per-build spell record. `magicImmunityGatesShatter`
  // (`presets_warlord_effects.js`) is the only other CoM2 Shatter card, and it states a To Hit
  // override and a *marked* Magic Immunity, and its Shatter is the refused half. None of these
  // four states a To Hit or To Block override.
  weaknessCastAdmittedCoM2: {
    desc: 'Base CoM2 Weakness [162], group 13, writes EncWeakness=13 to the combat layer. Recalculation merges it and subtracts 3 from melee 5, leaving 2 dice at 30% against 0 defence dice: mean 0.600, standard deviation 0.648. Without the cast, mean is 1.500.',
    version: V_COM2,
    a: { atk: 5, hp: 10, abilities: { weakness: true } },
    b: { def: 0, hp: 10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.600, sdDmgToB: 0.648 },
  },
  weaknessCastAdmittedWarlord: {
    desc: 'Warlord Weakness [162] is group 14 but keeps EncWeakness=13 and combat-only location. The native flag subtracts 3 from melee 5, leaving 2 dice at 30% against 0 defence dice: mean 0.600, standard deviation 0.648.',
    version: V_WARLORD,
    a: { atk: 5, hp: 10, abilities: { weakness: true } },
    b: { def: 0, hp: 10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.600, sdDmgToB: 0.648 },
  },
  blackSleepCastAdmittedCoM2: {
    desc: 'Combat cast [165] sets EncBlackSleep; the continuation recalculates its aggregate for ApplyAttack. One attacker figure at strength 5 deals 5 exact Doom damage through Defense 5, and the sleeping defender cannot counterattack.',
    version: V_COM2,
    a: { atk: 5, hp: 10 },
    b: { atk: 5, def: 5, hp: 10, abilities: { blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  blackSleepCastAdmittedWarlord: {
    desc: 'Warlord [165] also writes combat EncBlackSleep and its calculated aggregate; strength 5 gives exact 5 damage through Defense 5 and suppresses the sleeper counterattack.',
    version: V_WARLORD,
    a: { atk: 5, hp: 10 },
    b: { atk: 5, def: 5, hp: 10, abilities: { blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  blackSleepRefusedDeathImmuneCoM2: {
    desc: 'Base CoM2 Black Sleep [165] is group 13 with Death=True (spells.ini:2883), so the target tail\'s T6 ($0053E821..$0053E87C, F347) and `CombatSpellEffect`\'s Death guard ($5C9CA5, F250.2) both refuse it on the calculated Death Immunity byte this innate Death-Immune defender carries. No EncBlackSleep is written, so the defender blocks and counterattacks: five 30% swings against five 30% blocks give 0.558 (sd 0.860), and its counter gives 1.500 (sd 1.025). blackSleepCastAdmittedCoM2 is this card without Death Immunity, at 5.000 and 0.',
    version: V_COM2,
    a: { atk: 5, hp: 10 },
    b: { atk: 5, def: 5, hp: 10, abilities: { deathImmunity: true, blackSleep: true } },
    expected: { dmgToA: 1.500, sdDmgToA: 1.025, dmgToB: 0.558, sdDmgToB: 0.860 },
  },
  blackSleepRefusedByCalculatedUndeadWarlord: {
    desc: 'Warlord Black Sleep [165] is group 13 with Death=True (spells.ini:3216). This defender is innately Undead, and the Undead normalization ($0059FBD0) writes Death Immunity onto the calculated record, which the target tail\'s T6 and `CombatSpellEffect`\'s $5C9CA5 read, so the curse is refused and the defender blocks and counterattacks: 0.558 (sd 0.860) and 1.500 (sd 1.025). blackSleepCastAdmittedWarlord is this card without Undead, at 5.000 and 0.',
    version: V_WARLORD,
    a: { atk: 5, hp: 10 },
    b: { atk: 5, def: 5, hp: 10, abilities: { undead: true, blackSleep: true } },
    expected: { dmgToA: 1.500, sdDmgToA: 1.025, dmgToB: 0.558, sdDmgToB: 0.860 },
  },
  vertigoRefusedByCalculatedUndeadCoM2: {
    desc: 'Base CoM2 Vertigo [53] is group 13 with Illusion=True, and its native admission asks `CombatSpellEffect`\'s Illusion guard ($5C9C43) of the calculated record, where the Undead normalization ($0059FBD0) has set Illusion Immunity on this innately Undead attacker. The curse is refused and melee 10 keeps its 30% To Hit: 3.000. The tail\'s T8 refuses the same target first (the CLAUDE.md Immunitycheck ruling runs the tail), so the refusal would stand without it. Read the permanent record, which carries no Illusion Immunity, and Vertigo lands at 10%: 1.000.',
    version: V_COM2,
    a: { atk: 10, hp: 10, abilities: { undead: true, vertigo: true } },
    b: { def: 0, hp: 20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 1.449 },
  },
  warpDefenseCastAdmittedCoM2: {
    desc: 'A base CoM2 Warp Creature [89] cast whose `Random(3)` draw landed on index 7: `WarpCreatureEffect` sets `BaseUnits[].CombatEnchantmentFlags[EncWarpDefense]`, the merge folds it into the aggregate and the recalculation\'s Warp Defense arm reads that flag (Units.RecalculateUnits.pas), so Defense 6 becomes 2. Ten 70% swings against 2 defence dice at 30%: 9.400, sd 0.648. Without the flag read Defense 6 stands: 8.200.',
    version: V_COM2,
    a: { atk: 10, hitChance: 70, hp: 10 },
    b: { def: 6, hp: 20, abilities: { warpDefense: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.400, sdDmgToB: 0.648 },
  },
  shatterCastAdmittedCoM2: {
    desc: 'Shatter through the admitted cast handler\'s write, not a preloaded flag: the admitted handler writes EncShatter = 11 into BaseUnits[].CombatEnchantmentFlags, the layer the spells.ini of both builds forces with CastingLocation=255 (combat only), the recalculation\'s enchantment merge folds it into the calculated EnchantmentFlags, and `if U.EnchantmentFlags[EncShatter] then` (Units.RecalculateUnits.pas:2341) caps melee 5 at 1 off that flag alone. A normal unit is what the [88] SpellTypeGroup=16 record of base CoM2 admits. One attack die at the ordinary 30% To Hit against a defender with 0 defence dice: E = 0.300, sd = sqrt(0.3*0.7) = 0.458. Refusing the admission returns the row to the unshattered 5 dice, E = 1.500, which is the sibling row below.',
    version: V_COM2,
    a: { atk: 5, hp: 10, abilities: { shatter: true } },
    b: { def: 0, hp: 10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
  },
  shatterCastRefusedFantasticCoM2: {
    desc: 'The same card as a Fantastic unit. Base CoM2 ships Shatter as spells.ini [88] with SpellTypeGroup=16, SGUnitCurseNormalUnit, whose gate reads the calculated Units[u].Fantastic ($0053DD20, F264.1) and writes SPTMustBeNormal, so the curse never lands and melee stays 5: five dice at the ordinary 30% To Hit against 0 defence dice, E = 1.500, sd = sqrt(5*0.3*0.7) = 1.025. The Warlord row below is the same card on the build that regroups the spell, and it is capped.',
    version: V_COM2,
    a: { atk: 5, hp: 10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { shatter: true } },
    b: { def: 0, hp: 10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.500, sdDmgToB: 1.025 },
  },
  shatterCastAdmittedFantasticWarlord: {
    desc: 'The Fantastic card again, on Warlord, where it is capped rather than refused. Warlord moves Shatter to spells.ini [272] with SpellTypeGroup=13 and gives [88] to Rust, so the spell never reaches the group-16 normal-unit arm at all (F264.1, *The group-16 spell set*, which states this outright). Melee 5 caps to 1: one die at 30% against 0 defence dice, E = 0.300, sd = 0.458. Giving Warlord the [88] record of base CoM2 instead would restore the group-16 gate and return this row to the refused 1.500.',
    version: V_WARLORD,
    a: { atk: 5, hp: 10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { shatter: true } },
    b: { def: 0, hp: 10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
  },
  shatterCastRefusedMagicImmunityWarlord: {
    desc: 'The only modern Shatter card that reaches cast execution with an immunity standing on the target, and the only Warlord one of any kind. The witness is an innate Magic Immunity: the Warlord Sky Drake carries it on its roster template, and Warlord is the build where the target class does not refuse first, [272] being SpellTypeGroup=13. The admission is refused. Melee 28 and lightning breath 21 both survive unshattered: 49 dice at 60% To Hit - the base 30% plus the to_hit 30 the template states - against 0 defence dice, E = 29.400, sd = sqrt(49*0.6*0.4) = 3.429. **This number is not a single-mutation witness and is not claimed as one.** Admitting the request would shatter both, to 2 dice at 60% = 1.200. What distinguishes an admitted request that writes nothing from a refused one is structural rather than numeric.',
    version: V_WARLORD,
    aUnitName: 'Sky Drake',
    a: { abilities: { shatter: true } },
    b: { def: 0, hp: 100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 29.400, sdDmgToB: 3.429 },
  },
  golemResistElementsByUnitTypeCoM2: {
    desc: 'CoM2 Golem (roster template 81, `inferred_UnitGolem`): Resist Elements is a hard-coded unit-type rule, not a `UNITS.INI` ability — `if BaseUnits[i].unittype = inferred_UnitGolem` (`Units.RecalculateUnits.pas:768`, block $00599E31). Magic ranged strength 20 against the Golem’s defence 7 plus that grant gives 16.700; a wrong id in the version-scoped table loses the native item-source grant, and the mean rises to 17.900.',
    version: V_COM2,
    a: { figs:1, atk:0, hp:20, hitRanged:70,
      modernAttacks: { ranged: { strength:20, type:'magic' } } },
    bUnitName: 'Golem',
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 16.700, sdDmgToB: 1.520 },
  },
  golemElementalIntrinsicCoM1: {
    desc: 'CoM1 roster Golem, intrinsic protection. Twenty certain magic hits meet defense 7 plus intrinsic Resist Elements +4. Defense dice block at 30%.',
    version: V_COM, rangedCheck:true, rangedDist: 2,
    a: { figs:1, atk:0, hp:20, toHitMod:70, rtb:20, rtbType:'magic_n' },
    bUnitName:'Golem', b: { abilities: {} },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 16.700, sdDmgToB: 1.520 },
  },
  golemElementalArmorCoM1: {
    desc: 'CoM1 roster Golem, armor protection. Twenty certain magic hits meet Defense 7, plus Resist Elements\' 4 from the Golem\'s own grant (BU_Construct sets the bit in item_enchantments for the Golem type, com1:0x8EE37..0x8EE40) and the cast Elemental Armor\'s 12, which Battle_Unit_Defense_Special adds independently (com1:0x9A733..0x9A766; Reference docs/DOS reconstructed/F449.5d.com1-attack.evidence.md). The 23 Defense dice block at about 30% each: 13.102 (16.701 without Elemental Armor). The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_COM, rangedCheck:true, rangedDist: 2,
    a: { figs:1, atk:0, hp:20, toHitMod:70, rtb:20, rtbType:'magic_n' },
    bUnitName:'Golem', b: { abilities: { elementalArmor:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 13.102, sdDmgToB: 2.198 },
  },
  golemElementalBothCoM1: {
    desc: 'CoM1 roster Golem, both requested protections. The cast Resist Elements lands: the overland writer stores it on the persistent record (com1:0xB3718; Reference docs/DOS reconstructed/F457.1.com1-overland-requests.evidence.md). It is the same bit the Golem\'s own grant sets (com1:0x8EE40), and Battle_Unit_Defense_Special tests the bit once (com1:0x9A766), so twenty certain magic hits meet Defense 7 + 4 + 12 as with Elemental Armor alone, blocked about 30% a die: 13.102. The attack instrument (tools/attack_compare.js) agrees (enumerated). A second +4 would leave 27 dice, for about 11.9.',
    version: V_COM, rangedCheck:true, rangedDist: 2,
    a: { figs:1, atk:0, hp:20, toHitMod:70, rtb:20, rtbType:'magic_n' },
    bUnitName:'Golem', b: { abilities: { resistElements:true, elementalArmor:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 13.102, sdDmgToB: 2.198 },
  },
  golemElementalArmorCoM2: {
    desc: 'CoM2 roster Golem, armor protection. Twenty certain magic hits meet defense 7 plus intrinsic Resist Elements +4 and independently cast Elemental Armor +12. Defense dice block at 30%.',
    version: V_COM2, rangedCheck:true, rangedDist:1,
    a: { figs:1, atk:0, hp:20, hitRanged:70, modernAttacks: { ranged: { strength:20, type:'magic' } } },
    bUnitName:'Golem', b: { abilities: { elementalArmor:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 13.100, sdDmgToB: 2.198 },
  },
  golemElementalBothCoM2: {
    desc: 'CoM2 roster Golem, both requested protections. Twenty certain magic hits meet defense 7 plus intrinsic Resist Elements +4 and independently cast Elemental Armor +12. Defense dice block at 30%. The additional Resist Elements request is admitted into the combat carrier without another defense contribution.',
    version: V_COM2, rangedCheck:true, rangedDist:1,
    a: { figs:1, atk:0, hp:20, hitRanged:70, modernAttacks: { ranged: { strength:20, type:'magic' } } },
    bUnitName:'Golem', b: { abilities: { resistElements:true, elementalArmor:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 13.100, sdDmgToB: 2.198 },
  },
  golemElementalIntrinsicWarlord: {
    desc: 'Warlord roster Golem, intrinsic protection. Twenty certain magic hits meet defense 7 plus intrinsic Resist Elements +4. Its first 15 defense dice block at 40%; later dice use the source cap of 30%.',
    version: V_WARLORD, rangedCheck:true, rangedDist:1,
    a: { figs:1, atk:0, hp:20, hitRanged:70, modernAttacks: { ranged: { strength:20, type:'magic' } } },
    bUnitName:'Golem', b: { abilities: {} },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 15.600, sdDmgToB: 1.625 },
  },
  rustPreservesGolemItemProtectionWarlord: {
    desc: 'Rust after Spirit Link (Warlord): Spirit Link makes the Golem a calculated non-Fantastic target, so Rust is admitted and clears its permanent Resist Elements flag. Recalculation restores the Golem item-derived carrier from native type 81; magic ranged 20 still meets defense 7 + 4 and deals 15.6.',
    version: V_WARLORD, rangedCheck:true, rangedDist:1,
    a: { figs:1, atk:0, hp:20, hitRanged:70, modernAttacks: { ranged: { strength:20, type:'magic' } } },
    bUnitName:'Golem', b: { abilities: { spiritLink:true, rust:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 15.600, sdDmgToB: 1.625 },
  },
  golemElementalArmorWarlord: {
    desc: 'Warlord roster Golem, armor protection. Twenty certain magic hits meet defense 7 plus intrinsic Resist Elements +4 and independently cast Elemental Armor +12. Its first 15 defense dice block at 40%; later dice use the source cap of 30%.',
    version: V_WARLORD, rangedCheck:true, rangedDist:1,
    a: { figs:1, atk:0, hp:20, hitRanged:70, modernAttacks: { ranged: { strength:20, type:'magic' } } },
    bUnitName:'Golem', b: { abilities: { elementalArmor:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 11.600, sdDmgToB: 2.298 },
  },
  golemElementalBothWarlord: {
    desc: 'Warlord roster Golem, both requested protections. Twenty certain magic hits meet defense 7 plus intrinsic Resist Elements +4 and independently cast Elemental Armor +12. Its first 15 defense dice block at 40%; later dice use the source cap of 30%. The additional Resist Elements request is admitted into the combat carrier without another defense contribution.',
    version: V_WARLORD, rangedCheck:true, rangedDist:1,
    a: { figs:1, atk:0, hp:20, hitRanged:70, modernAttacks: { ranged: { strength:20, type:'magic' } } },
    bUnitName:'Golem', b: { abilities: { resistElements:true, elementalArmor:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 11.600, sdDmgToB: 2.298 },
  },
  totalCapAfterCounterHealMoM131: {
    summary: 'The defender\'s Life Steal heals it, but total damage shown stays capped at its starting 5 HP.',
    desc: 'The counter\'s Life Steal adds Extra Hits to B before A\'s melee. B starts the click with 5 HP; A\'s 20 certain hits are booked uncapped as regular damage, while the published cumulative total stays at 5 (CLAUDE.md, Architecture). Expectations enumerated against WIZARDS.EXE with tools/attack_compare.js.',
    version: V_MOM_131,
    a: { atk:20, toHitMod:70, hp:20, res:10 },
    b: { atk:1, toHitMod:70, hp:5,
      dosSpecial: { magnitude:10, flags: { stoningTouch:false, deathTouch:false, lifeSteal:true, poison:false, holyBonus:false, resistanceToAll:false } } },
    expected: { dmgToA: 6.484, sdDmgToA: 2.878, dmgToB: 5.000, sdDmgToB: 0.000, regDmgToA: 1.000, sdRegDmgToA: 0.000, undDmgToA: 5.484, sdUndDmgToA: 2.878, regDmgToB: 20.000, sdRegDmgToB: 0.000, healToB: 5.484, sdHealToB: 2.878 },
  },
  totalCapFirstStrikeHasteHealMoM131: {
    summary: 'With First Strike, Haste and Cause Fear, damage shown stays capped at the defender\'s 5 HP.',
    desc: 'When A\'s Cause Fear leaves its figure attacking, First Strike and Haste book 8 uncapped regular damage to B. B\'s counter heals itself before the repeat, but published cumulative damage is capped at its initial 5 HP (CLAUDE.md, Architecture). The feared count is reused across both strikes. Expectations enumerated against WIZARDS.EXE with tools/attack_compare.js.',
    version: V_MOM_131,
    a: { atk:4, toHitMod:70, hp:20, res:10,
      abilities: { firstStrike:true, haste:true, fear:true, enchantment_fear: false } },
    b: { atk:1, toHitMod:70, hp:5, res:9,
      dosSpecial: { magnitude:10, flags: { stoningTouch:false, deathTouch:false, lifeSteal:true, poison:false, holyBonus:false, resistanceToAll:false } } },
    expected: { dmgToA: 5.838, sdDmgToA: 3.351, dmgToB: 4.502, sdDmgToB: 1.497, regDmgToA: 0.900, sdRegDmgToA: 0.299, undDmgToA: 4.938, sdUndDmgToA: 3.187, regDmgToB: 7.203, sdRegDmgToB: 2.396, healToB: 4.938, sdHealToB: 3.187 },
  },
  lifeStealFirstStrikeHasteGazeFiguresMoM131: {
    summary: 'Haste\'s repeat strikes with the figures left after Doom Gaze, even though Life Steal healed.',
    desc: 'Doom Gaze leaves 4 damage pending on three 4-hit attacker figures. First Strike subtracts one figure from that damage before its melee (combat.c 131:0x996D2..0x9972A). Life Steal heals the record, but Haste reads Cur_Figures minus the same Feared_Figures local (131:0x99991..0x9999D), so two figures strike again. B receives 4 regular damage and 11.156 expected Undeath damage. Expectations enumerated against WIZARDS.EXE with tools/attack_compare.js.',
    version: V_MOM_131,
    a: { figs:3, atk:1, toHitMod:70, def:10, res:10, hp:4,
      abilities: { haste:true, firstStrike:true },
      dosSpecial: { magnitude:2, flags: { stoningTouch:false, deathTouch:false, lifeSteal:true, poison:false, holyBonus:false, resistanceToAll:false } } },
    b: { rtbType:'gaze_multiple', rtb:4, atk:0, def:0, res:5, hp:40 },
    expected: { dmgToA: 4.000, sdDmgToA: 0.000, dmgToB: 15.156, sdDmgToB: 4.966, healToA: 8.367, sdHealToA: 4.684, regDmgToB: 4.000, sdRegDmgToB: 0.000, undDmgToB: 11.156, sdUndDmgToB: 4.966 },
  },

  lifeStealIntegerHitsMoM131: {
    summary: 'Calculator choice: a large Life Steal heal is kept in full instead of overflowing as in the game.',
    desc: 'Integer HP deviation: a 99-hit figure retains each Life Steal drain of 51..60 as Extra Hits, gaining 55.484 HP on average instead of wrapping. The native d10 residue weights and attack damage remain unchanged.',
    version: V_MOM_131,
    a: { atk:3, hp:99,
      dosSpecial: { magnitude:50, flags: { stoningTouch:false, deathTouch:false, lifeSteal:true, poison:false, holyBonus:false, resistanceToAll:false } } },
    b: { figs:9, hp:99 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 56.381, sdDmgToB: 2.985,
      healToA: 55.484, sdHealToA: 2.878, regDmgToB: 0.896, sdRegDmgToB: 0.793,
      undDmgToB: 55.484, sdUndDmgToB: 2.878 },
  },
  lifeStealIntegerFrontDamageMoM131: {
    summary: 'Calculator choice: a very large Life Steal heal on the front figure does not overflow into damage.',
    desc: 'Integer HP deviation: front-figure healing subtraction retains drains of 128..137 instead of wrapping into damage. The first two d10 faces have weight 52/512 and the other eight 51/512, giving mean healing 132.484375.',
    version: V_MOM_131,
    a: { atk:3, hp:99,
      dosSpecial: { magnitude:127, flags: { stoningTouch:false, deathTouch:false, lifeSteal:true, poison:false, holyBonus:false, resistanceToAll:false } } },
    b: { figs:9, hp:99 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 133.381, sdDmgToB: 2.985,
      healToA: 132.484, sdHealToA: 2.878, regDmgToB: 0.896, sdRegDmgToB: 0.793,
      undDmgToB: 132.484, sdUndDmgToB: 2.878 },
  },
  lifeStealIntegerHitsHasteMoM131: {
    summary: 'Calculator choice: Haste gives two Life Steal heals, both kept in full without overflow.',
    desc: 'Integer HP deviation: Haste draws Life Steal twice, retaining both independent 51..60 drains through recalculation. Mean healing is 2 * 55.484375 = 110.96875.',
    version: V_MOM_131,
    a: { atk:3, hp:99, abilities:{ haste:true },
      dosSpecial: { magnitude:50, flags: { stoningTouch:false, deathTouch:false, lifeSteal:true, poison:false, holyBonus:false, resistanceToAll:false } } },
    b: { figs:9, hp:99 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 112.762, sdDmgToB: 4.221,
      healToA: 110.969, sdHealToA: 4.070, regDmgToB: 1.793, sdRegDmgToB: 1.121,
      undDmgToB: 110.969, sdUndDmgToB: 4.070 },
  },
  lifeStealIntegerHitsCounterMoM131: {
    summary: 'Calculator choice: First Strike Life Steal heals past the game\'s overflow, then the counter lands.',
    desc: 'Integer HP deviation: First Strike heals A above 127 HP, then all nine counterattacking figures deal their one certain regular hit. The later attack reads the retained integer HP.',
    version: V_MOM_131,
    a: { atk:3, hp:99, abilities:{ firstStrike:true },
      dosSpecial: { magnitude:50, flags: { stoningTouch:false, deathTouch:false, lifeSteal:true, poison:false, holyBonus:false, resistanceToAll:false } } },
    b: { figs:9, hp:99, atk:1, toHitMod:70 },
    expected: { dmgToA: 9.000, sdDmgToA: 0.000, dmgToB: 56.381, sdDmgToB: 2.985,
      healToA: 55.484, sdHealToA: 2.878,
      regDmgToB: 0.896, sdRegDmgToB: 0.793, undDmgToB: 55.484, sdUndDmgToB: 2.878 },
  },
  lifeStealIntegerHitsDeathTouchMoM131: {
    summary: 'Calculator choice: Life Steal heals past overflow, then nine Death Touch counter figures strike.',
    desc: 'Integer HP deviation: each counterattacking figure has a certain Death Touch save failure and charges the healed target HP. The published total caps at the initial 99 HP and the regular damage record saturates at its native 200 ceiling.',
    version: V_MOM_131,
    a: { atk:3, hp:99, abilities:{ firstStrike:true },
      dosSpecial: { magnitude:50, flags: { stoningTouch:false, deathTouch:false, lifeSteal:true, poison:false, holyBonus:false, resistanceToAll:false } } },
    b: { figs:9, hp:99, atk:1, toHitMod:70,
      dosSpecial: { magnitude:1, flags: { stoningTouch:false, deathTouch:true, lifeSteal:false, poison:false, holyBonus:false, resistanceToAll:false } } },
    expected: { dmgToA: 99.000, sdDmgToA: 0.000, dmgToB: 56.381, sdDmgToB: 2.985, regDmgToA: 200.000, sdRegDmgToA: 0.000,
      healToA: 55.484, sdHealToA: 2.878,
      regDmgToB: 0.896, sdRegDmgToB: 0.793, undDmgToB: 55.484, sdUndDmgToB: 2.878 },
  },
  lifeStealIntegerHitsFreshTouchMoM131: {
    summary: 'Calculator choice: Life Steal heals past overflow, then two Death Touch figures roll once each.',
    desc: 'Integer HP deviation: two counterattacking figures make independent Death Touch rolls. With p=51/512 per failure and q=461/512, total mean is 99*(1-q^2)+2*q^2. Regular damage mean is 2*q^2+2*p*q*156.484375+200*p^2, retaining the native damage ceiling.',
    version: V_MOM_131,
    a: { atk:3, hp:99, res:10, abilities:{ firstStrike:true },
      dosSpecial: { magnitude:50, flags: { stoningTouch:false, deathTouch:false, lifeSteal:true, poison:false, holyBonus:false, resistanceToAll:false } } },
    b: { figs:2, hp:99, atk:1, toHitMod:70,
      dosSpecial: { magnitude:1, flags: { stoningTouch:false, deathTouch:true, lifeSteal:false, poison:false, holyBonus:false, resistanceToAll:false } } },
    expected: { dmgToA: 20.362, sdDmgToA: 37.999, dmgToB: 56.381, sdDmgToB: 2.985, regDmgToA: 31.675, sdRegDmgToA: 61.569,
      healToA: 55.484, sdHealToA: 2.878,
      regDmgToB: 0.896, sdRegDmgToB: 0.793, undDmgToB: 55.484, sdUndDmgToB: 2.878 },
  },
  lifeStealIntegerHitsFreshTouchHasteMoM131: {
    summary: 'Calculator choice: Life Steal heals past overflow; a Hasted pair of Death Touch figures rolls twice.',
    desc: 'Integer HP deviation: Haste repeats the two-figure counter with fresh Death Touch rolls. With p=51/512 and q=461/512, total mean is 99*(1-q^4)+4*q^4; regular damage mean is 4*q^4+4*p*q^3*158.484375+200*(1-q^4-4*p*q^3).',
    version: V_MOM_131,
    a: { atk:3, hp:99, res:10, abilities:{ firstStrike:true },
      dosSpecial: { magnitude:50, flags: { stoningTouch:false, deathTouch:false, lifeSteal:true, poison:false, holyBonus:false, resistanceToAll:false } } },
    b: { figs:2, hp:99, atk:1, toHitMod:70, abilities:{ haste:true },
      dosSpecial: { magnitude:1, flags: { stoningTouch:false, deathTouch:true, lifeSteal:false, poison:false, holyBonus:false, resistanceToAll:false } } },
    expected: { dmgToA: 36.562, sdDmgToA: 45.090, dmgToB: 56.381, sdDmgToB: 2.985, regDmgToA: 59.107, sdRegDmgToA: 76.820,
      healToA: 55.484, sdHealToA: 2.878,
      regDmgToB: 0.896, sdRegDmgToB: 0.793, undDmgToB: 55.484, sdUndDmgToB: 2.878 },
  },
  lifeStealIntegerHitsGazeMoM131: {
    summary: 'Calculator choice: Life Steal on a Stoning Gaze heals past overflow before Death Gaze hits back.',
    desc: 'Integer HP deviation: Stoning Gaze carries Life Steal while Stoning Immunity prevents the kill loop. The healed source retains positive HP for the opposing Death Gaze, which deals one certain regular damage.',
    version: V_MOM_131,
    a: { atk:0, hp:99, res:10, toHitMod:70, rtb:1, rtbType:'gaze_stoning',
      dosSpecial: { magnitude:50, flags: { stoningTouch:false, deathTouch:false, lifeSteal:true, poison:false, holyBonus:false, resistanceToAll:false } } },
    b: { hp:99, atk:0, rtb:1, rtbType:'gaze_death', toHitMod:70,
      abilities:{ stoningImmunity:true } },
    expected: { dmgToA: 1.000, sdDmgToA: 0.000, dmgToB: 56.484, sdDmgToB: 2.878,
      healToA: 55.484, sdHealToA: 2.878, regDmgToB: 1.000, sdRegDmgToB: 0.000,
      undDmgToB: 55.484, sdUndDmgToB: 2.878 },
  },
  lifeStealIntegerHitsGazeImmolationMoM131: {
    summary: 'Calculator choice: Life Steal gaze heals past overflow, then Death Gaze plus Immolation hit back.',
    desc: 'Integer HP deviation: gaze-carried Immolation attacks the healed source with positive HP. Four Fireball dice with hit probability 153/512 add 1.1953125 damage beside the one certain conventional gaze hit.',
    version: V_MOM_131,
    a: { atk:0, hp:99, res:10, toHitMod:70, rtb:1, rtbType:'gaze_stoning',
      dosSpecial: { magnitude:50, flags: { stoningTouch:false, deathTouch:false, lifeSteal:true, poison:false, holyBonus:false, resistanceToAll:false } } },
    b: { hp:99, atk:0, rtb:1, rtbType:'gaze_death', toHitMod:70,
      abilities:{ stoningImmunity:true, immolation:true, enchantment_immolation: false } },
    expected: { dmgToA: 2.195, sdDmgToA: 0.915, dmgToB: 56.484, sdDmgToB: 2.878,
      healToA: 55.484, sdHealToA: 2.878, regDmgToB: 1.000, sdRegDmgToB: 0.000,
      undDmgToB: 55.484, sdUndDmgToB: 2.878 },
  },
  lifeStealIntegerExtraHitsHasteThrownMoM131: {
    summary: 'Calculator choice: Haste repeats thrown and melee; all four Life Steal heals are kept without overflow.',
    desc: 'Integer HP deviation: Haste repeats Thrown and melee, giving four independent drains of 100..109. All four heals survive recalculation: 4 * 104.484375 = 417.9375 HP gained, with four certain regular hits. The accumulated Undeath damage still saturates at the native 200 ceiling.',
    version: V_MOM_131,
    a: { atk:1, hp:99, toHitMod:70, rtb:1, rtbType:'thrown',
      abilities:{ haste:true },
      dosSpecial: { magnitude:99, flags: { stoningTouch:false, deathTouch:false, lifeSteal:true, poison:false, holyBonus:false, resistanceToAll:false } } },
    b: { figs:9, hp:99 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 421.938, sdDmgToB: 5.755,
      healToA: 417.938, sdHealToA: 5.755, regDmgToB: 4.000, sdRegDmgToB: 0.000,
      undDmgToB: 200.000, sdUndDmgToB: 0.000 },
  },
  // --- CP 1.60 requests ---
  warpCreatureOutcomesCastCP160: {
    desc: 'CP 1.60\'s Warp Creature writer never redraws (160:0xAE048..0xAE086); each outcome A\'s card states is assumed drawn and lands: Warped Attack halves melee 4 to 2 and Warped Defense halves defense 4 to 2 (Warped Resistance zeroes a resistance of 0). A deals 2 at 100% against no defense; B\'s 4 hits at 100% meet two defense dice at 30%. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:4, toHitMod:70, def:4, hp:10,
      abilities: { warpResist: true, warpAttack: true, warpDefense: true } },
    b: { atk:4, toHitMod:70, def:0, hp:10 },
    expected: { dmgToA: 3.402, sdDmgToA: 0.647, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  shatterCastAdmittedCP160: {
    desc: 'CP 1.60 Shatter through the target screen\'s CP 1.60 type tests (160:0x85F24..0x85F36) and the resolver\'s class-13/16 island: melee 5 becomes 1 (160:0x90AF6), dealt at 100% against no defense. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:5, toHitMod:70, hp:10, abilities: { shatter: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  webbedFlightDefenderCP160: {
    desc: 'Webbed on a CP 1.60 defender that flies by the Flight spell, cast overland: the destroyed web leaves BUE_WEB set, so BU_Apply_Battlefield_Effects clears the flying flag (0x90B53) and the ground attacker\'s melee click deals 3 at 100% against no defense, as in webbedFlightDefenderMoM131. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:3, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { enchantment_flying: true, webbed: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  blackPrayerCastCP160: {
    desc: 'Black Prayer cast on B\'s side through CP 1.60\'s combat-enchantment store (combat.c, section F402): B\'s defense 2 becomes 1, so A\'s 3 hits at 100% meet one 30% die. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:3, toHitMod:70, hp:10 },
    b: { def:2, hp:10, abilities: { blackPrayer: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 2.701, sdDmgToB: 0.458 },
  },
  berserkCastCP160: {
    desc: 'Berserk is a combat cast in CP 1.60 (SPELLDAT eligibility -2), stored on the battle record by the resolver\'s class-1 island (0x82673): melee 3 doubles to 6, dealt at 100% against no defense. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:3, toHitMod:70, hp:10, abilities: { berserk: true } },
    b: { hp:10 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  resistMagicBesideWraithFormCP160: {
    desc: 'CP 1.60\'s overland screen tests Resist Magic against Magic Immunity\'s bit (160:0xB31D7), not Wraith Form\'s as MoM 1.31 does, so Resist Magic lands beside Wraith Form: resistance 5 + 5 = 10 against Stoning Touch -3 fails 30% of the time, 3.008 (about 8 with Resist Magic refused, as in 1.31). The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { wraithForm: true, resistMagic: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 3.008, sdDmgToB: 4.566, regDmgToB: 0.029, sdRegDmgToB: 0.167, irrDmgToB: 2.988, sdIrrDmgToB: 4.577 },
  },
  blackChannelsRefusedChaosChannelsCP160: {
    desc: 'CP 1.60\'s helper 0x986BD refuses a unit carrying a Chaos Channels outcome (160:0x986D4), so Black Channels is refused on the Chaos-Channeled defender, which keeps Chaos Channels\' defense 3: 7 hits at 100% against three 30% dice, as ccDefenseFixed without Black Channels. The game\'s own screen cancels the pick, and the attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:7, toHitMod:70, hp:10 },
    b: { hp:10, abilities: { ccDefense: true, blackChannels: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 6.104, sdDmgToB: 0.793 },
  },
  heroismAttackerCP160: {
    desc: 'CP 1.60 Heroism on Normal Barbarian Spearmen: as in heroismAttackerMoM131, the overland writer stores Calc_Unit_Level\'s return, raised to Elite by the kept Heroism bit, so the unit fights with melee 3, thrown 3 and +1 To Hit. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    aUnitName: 'Barbarian Spearmen',
    a: { abilities: { heroism: true } },
    b: { def: 0, hp: 50 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 19.125, sdDmgToB: 3.392 },
  },
  heroismDefenderVeteranCP160: {
    desc: 'CP 1.60 Heroism on a Veteran (XP 60) High Men Spearmen defender: as in heroismDefenderVeteranMoM131, Calc_Unit_Level (identical in CP 1.60, F789) gives level 2 from the XP and raises it to 3 (131:0x9779D), so the Elite level bonuses and the +1 hit replace the Veteran ones. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { figs: 4, atk: 4, toHitMod: 20, hp: 10 },
    bUnitName: 'High Men Spearmen',
    b: { level: 'veteran', abilities: { heroism: true } },
    expected: { dmgToA: 9.563, sdDmgToA: 2.398, dmgToB: 4.525, sdDmgToB: 1.882 },
  },
  crusadeAddsLevelAttackerCP160: {
    desc: 'CP 1.60 Crusade: as in crusadeAddsLevelAttackerMoM131, Calc_Unit_Level adds 1 to the level of a unit below Magic Spirit\'s row that is not Undead (131:0x977DC..0x97809), so a Veteran (XP 60) custom attacker fights Elite: melee 1 + 2 at To_Hit 30% + 10%. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { figs: 1, atk: 1, hp: 10, level: 'veteran', abilities: { crusade: true } },
    b: { atk: 0, def: 0, hp: 50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.195, sdDmgToB: 0.848 },
  },
  crusadeHitPointsCountLevelOnceCP160: {
    desc: 'CP 1.60 fixes 1.31\'s double count (crusadeHitPointsCountLevelTwiceMoM131): a Regular (XP 20) custom defender whose owning wizard has Crusade is stored Veteran (Calc_Unit_Level, 131:0x97809), and CP 1.60\'s BU_Recompute_Hit_Points has 59 NOP bytes where 1.31 adds Crusade again (160:0x8E8C3..0x8E8FD), so its hit points count level 2, which gives no extra hit: it takes 1. The attacker\'s 20 melee at To_Hit 100% overwhelms the Veteran defense 1. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { figs: 1, atk: 20, toHitMod: 70, hp: 10 },
    b: { figs: 1, atk: 0, def: 0, hp: 1, level: 'regular', abilities: { crusade: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000, regDmgToB: 15.346, sdRegDmgToB: 1.410 },
  },
  crusadeUndeadNoHitPointsCP160: {
    desc: 'MoM CP 1.60: Calc_Unit_Level skips Crusade for an Undead unit as in 1.31 (131:0x97802), and CP 1.60\'s BU_Recompute_Hit_Points has 59 NOP bytes where 1.31 adds Crusade with no Undead test (160:0x8E8C3..0x8E8FD), so Crusade gives an Undead unit no hit point. An Elite (XP 120) Undead custom defender whose owning wizard has the Warlord retort and Crusade is stored Ultra Elite, 3 + 1, and its hit points count that level: 1 + 1 = 2, where 1.31 counts level 5 for 3 (crusadeUndeadHitPointsOnlyMoM131). The attacker\'s 20 melee at To_Hit 100% overwhelms any block. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { figs: 1, atk: 20, toHitMod: 70, hp: 10 },
    b: { figs: 1, atk: 0, def: 0, hp: 1, level: 'elite', abilities: { undead: true, warlordRetort: true, crusade: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000, regDmgToB: 15.231, sdRegDmgToB: 1.431 },
  },
  warlordRetortAddsLevelCP160: {
    desc: 'CP 1.60 Warlord retort: as in warlordRetortAddsLevelMoM131, Calc_Unit_Level adds 1 to the level when the owner\'s warlord byte is positive (131:0x977BA..0x977C1), so an Elite (XP 120) custom attacker fights Ultra Elite: melee 1 + 2 at To_Hit 30% + 20%. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { figs: 1, atk: 1, hp: 10, level: 'elite', abilities: { warlordRetort: true } },
    b: { atk: 0, def: 0, hp: 50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.494, sdDmgToB: 0.866 },
  },
  eldritchWeaponMeleeCP160: {
    desc: 'Eldritch Weapon, a class-15 overland cast that CP 1.60\'s screen admits through the helper 0x986BD, which in CP 1.60 also refuses a Chaos-Channeled unit (160:0x986D4), lowers the defender\'s To Block from 30% to 20% against melee: one hit at 100% against one 20% die. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:1, toHitMod:70, hp:10, abilities: { eldritchWeapon: true } },
    b: { def:1, hp:10 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 0.801, sdDmgToB: 0.399 },
  },
  weaponKeptWerewolvesCP160: {
    desc: 'CP 1.60\'s Lycanthropy keeps 1.31\'s tests and stores (F778.in-place-conversions.evidence.md, *CP 1.60*), so a roster Werewolves card is the High Men Spearmen unit Lycanthropy converted in place, keeping its weapon quality, as in weaponKeptWerewolvesMoM131: the Mithril Werewolves deal 14.452. The attack instrument agrees (sampled 1,000,000 times).',
    version: V_MOM_CP,
    aUnitName: 'Werewolves',
    a: { weapon: 'mithril' },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 0.266, sdDmgToA: 0.653, dmgToB: 14.452, sdDmgToB: 3.297 },
  },
  zombiesCP160: {
    desc: 'CP 1.60’s Zombie Mastery branch adds a test that the battle record carries neither Magic nor Death Immunity (160:0x9C3C9); the High Men Spearmen unit a roster Zombies card is converted from carries neither, so the branch admits it and stores the Zombies row (160:0x9C460), XP 0 and Level 0 (0x9C47B, 0x9C49C). The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    aUnitName: 'Zombies',
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 1.065, sdDmgToA: 1.069, dmgToB: 6.632, sdDmgToB: 2.469 },
  },
  weaponKeptZombiesCP160: {
    desc: 'CP 1.60’s Zombie Mastery branch stores the Zombies row at 160:0x9C460 and, as in 1.31, writes no `mutations`, so the Zombies keep the card’s weapon quality, as in weaponKeptZombiesMoM131: the Mithril Zombies take 0.886 and deal 11.554, where normal-weapon Zombies (zombiesCP160) take 1.065 and deal 6.632. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    aUnitName: 'Zombies',
    a: { weapon: 'mithril' },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 0.886, sdDmgToA: 1.022, dmgToB: 11.554, sdDmgToB: 3.004 },
  },
  zombiesEldritchWeaponCP160: {
    desc: 'Eldritch Weapon, cast in the first stage on the High Men Spearmen that Zombie Mastery then made Zombies, stays on the Zombies and takes effect: the branch writes no `enchantments` (160:0x9C460..0x9C49C), and the retry’s refusal after it does not count. Cast on the Zombies alone it would not land: CP 1.60’s helper 0x986BD refuses a Fantastic type (160:0x986E7..0x986FA). Effect: Eldritch Weapon (131:0x8F675). The Zombies deal 7.568, where without Eldritch Weapon they deal 6.632 (zombiesCP160). The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    aUnitName: 'Zombies',
    a: { abilities: { eldritchWeapon: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 1.065, sdDmgToA: 1.069, dmgToB: 7.568, sdDmgToB: 2.497 },
  },
  trueLightGlobalCP160: {
    desc: 'True Light from the globals frame, cast by player 0 through CP 1.60\'s combat-enchantment store: the Death unit\'s 4 melee and 3 defense become 3 and 2, the Life unit\'s 5 and 4, as in trueLightDeathVsLife. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    trueLight: true,
    expected: { dmgToA: 1.030, sdDmgToA: 1.023, dmgToB: 0.323, sdDmgToB: 0.608 },
  },
  eternalNightGlobalMoM131: {
    summary: 'Eternal Night gives the battlefield Darkness.',
    desc: 'Eternal Night, held by player 0: `Calc_Battlefield_Bonuses` stores the Darkness slot of the holder\'s combat side (131:0x9A8E1..0x9A936), so the Death unit\'s 4 melee and 3 defense become 5 and 4, the Life unit\'s 3 and 2, as the Darkness global gives the same cards in darknessDeathVsLife. The attack instrument agrees (enumerated).',
    version: V_MOM_131,
    a: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    eternalNightHeld: true,
    expected: { dmgToA: 0.323, sdDmgToA: 0.608, dmgToB: 1.030, sdDmgToB: 1.023 },
  },
  eternalNightBesideDarknessMoM131: {
    summary: 'Eternal Night and the Darkness spell do not stack.',
    desc: 'Eternal Night beside the Darkness global: both store Darkness slots, and `BU_Apply_Battlefield_Effects` tests only whether any Darkness slot is set (131:0x90457), so Darkness is paid once and the numbers are darknessDeathVsLife\'s. The attack instrument agrees (enumerated).',
    version: V_MOM_131,
    a: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    eternalNightHeld: true, darkness: true,
    expected: { dmgToA: 0.323, sdDmgToA: 0.608, dmgToB: 1.030, sdDmgToB: 1.023 },
  },
  eternalNightHeavenlyLightMoM131: {
    summary: 'Heavenly Light blocks Eternal Night; only True Light applies.',
    desc: 'Eternal Night beside Heavenly Light: the scan stores no Darkness slot while the defender\'s True Light slot holds the city\'s value (131:0x9A8F1), so only True Light applies: the Death unit\'s 4 melee and 3 defense become 3 and 2, the Life unit\'s 5 and 4. The attack instrument agrees (enumerated).',
    version: V_MOM_131,
    a: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    eternalNightHeld: true, heavenlyLight: true,
    expected: { dmgToA: 1.030, sdDmgToA: 1.023, dmgToB: 0.323, sdDmgToB: 0.608 },
  },
  darknessGlobalCP160: {
    desc: 'Darkness from the globals frame, cast by player 0 through CP 1.60\'s combat-enchantment store: the Death unit\'s 4 melee and 3 defense become 5 and 4, the Life unit\'s 3 and 2, as in darknessDeathVsLife; the reference for the CP 1.60 Eternal Night fixtures. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    darkness: true,
    expected: { dmgToA: 0.323, sdDmgToA: 0.608, dmgToB: 1.030, sdDmgToB: 1.023 },
  },
  eternalNightGlobalCP160: {
    desc: 'Eternal Night, held by player 0: CP 1.60\'s scan is 1.31\'s (160:0x9A8E1..0x9A936), so the numbers are darknessGlobalCP160\'s. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    eternalNightHeld: true,
    expected: { dmgToA: 0.323, sdDmgToA: 0.608, dmgToB: 1.030, sdDmgToB: 1.023 },
  },
  eternalNightBesideDarknessCP160: {
    desc: 'Eternal Night beside the Darkness global in CP 1.60: Darkness is paid once whichever slots hold it, so the numbers are darknessGlobalCP160\'s. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    eternalNightHeld: true, darkness: true,
    expected: { dmgToA: 0.323, sdDmgToA: 0.608, dmgToB: 1.030, sdDmgToB: 1.023 },
  },
  eternalNightHeavenlyLightCP160: {
    desc: 'Eternal Night beside Heavenly Light in CP 1.60: the scan stores no Darkness slot while the defender\'s True Light slot holds the city\'s value (160:0x9A8F1), so only True Light applies, as in trueLightGlobalCP160. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    eternalNightHeld: true, heavenlyLight: true,
    expected: { dmgToA: 1.030, sdDmgToA: 1.023, dmgToB: 0.323, sdDmgToB: 0.608 },
  },
});
