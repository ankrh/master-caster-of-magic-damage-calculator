// --- Unit Stat Derivation: the per-version execution chain ---
// No DOM dependencies. Read by deriveUnitStats (stats.js) and by the targeting projection in
// stats_identity.js through statChain().
//
// Every bare address in this file is a position, and its home is one of three documents, named
// once here rather than beside each chain: `Reference docs/DOS reconstructed/unitcalc.c` and the
// evidence files its README routes to for the `0x8F…`/`0x90…` offsets, `Reference docs/Caster
// binary/CoM2 binary - unit recalculation.md` for the modern region maps, and the Warlord script
// source for the two CAS files' top-level order. What positions those sources fix, and what is
// inherited from authoring order instead, is `TRANSCRIBED_PHASES` and `DEDUCED_POSITIONS` below.

// One ordered chain per engine version, `template` through `e`, is the single mechanism that orders
// a derivation. There is no second one: array order no longer decides anything, and a step whose
// key is absent from its version's chain fails composition rather than landing wherever it was
// authored. The `attackSpecific` lists stay outside the chain — they are a separate compiled
// routine pair run on a scratch copy, not writes RecalculateUnits makes (see M10).
//
// Every chain opens region `a` with `a:baseCopy`, the recalculation's copy of the permanent
// record into the calculated one ($00599A8D in the modern engines, the constructor pair in the
// DOS ones; `precalcBinaryStatSteps`, stats_sequence.js). It writes nothing and publishes
// `ctx.base`, so it is where each chain stops being the permanent record and starts being the
// recalculation: every entry ahead of it is a permanent-record write, every entry behind it a
// write of one of the five regions.
//
// Each version's chain is one full list, written out even where two versions currently agree.
// The duplication is deliberate: a chain is what one engine does, and reading it should not mean
// assembling it from shared fragments. CoM2 and Warlord share their whole region-c order today,
// and the two MoM builds differ only in where Holy Weapon sits — spelling both out keeps the
// question "what does this engine do, in order" answerable in one place.
//
// An entry key is `phase:id`, the same key STEP_VERSION_SCOPES uses, so position and scope are
// keyed alike and two engines writing one effect from different regions (`b:trueLight`,
// `c:trueLight`) stay distinct. The phase in it is a provenance label: it records which region or
// script file the write was found in and orders nothing, but a chain is authored in
// non-decreasing phase order, so an entry filed under the wrong region shows up as a chain that
// is out of order.
//
// One sequence walks the chain, and an identity conversion is one of its steps, so an identity
// write is accounted for exactly once and its rank is comparable with every other write's.
// Every conversion sits at its own block's address: `unitcalc.c` addresses every DOS realm write
// inside `BU_Apply_Specials`; `Units.RecalculateUnits.pas` addresses the modern ones; and the CAS
// hooks give `b:spiritLink` at UnitCalcPre.CAS!NOSPIRITLINK!-11 "SETSTAT(U,AFantastic,0,1);", the first represented write of that file,
// `marionetteChanneler` at UnitCalcPre.CAS!NOVAMPIRISM!+16 "SETSTAT(U,AFantastic,0,1);", one line ahead of the `marionette:stats` attack
// writes, `fieryFury:race` at UnitCalcPre.CAS!NOTHERO!+6 "IF (BASEFANTASTIC(U)) THEN {", the THEN arm of the same `IF` whose ELSE arm is
// `b:fieryFury`, `sanctify` at UnitCalcPre.CAS!NODOMAINOFENCHANTER!+6 "SETSTAT(U,SRace,0,RCLife);", and `d:spiritLink` at UnitCalc.CAS!NOTICEAGE!+3 "IF GETENCHANTMENTFLAG(U,EncSpiritLink,1) THEN { SETSTAT(U,AFantastic,0,0); }",
// between Shadow Strike and Psycho Force. Spirit Link writes Fantastic twice, asserting it in b
// and clearing it in d, so the two entries bracket every conversion between them and every gate
// that reads the running record there takes a Fantastic unit.
//
// Five identity conversions carry a `:race` qualifier. Three are separately gated writes of one
// effect and would need the qualifier under any shape; two — `c:chaosChannels:armor:race` and
// `c:blackChannels:race` — sit chain-adjacent to the stat step of the same block and are split for
// a reason of the calculator's, recorded in `SPEC.md`, *Deliberate deviations*.

// Which positions the evidence fixes, stated once rather than per chain. Regions `b`, `c` and `d`
// are transcribed — the compiled region-`c` address map in `Reference docs/Caster binary/CoM2
// binary - unit recalculation.md`, and the top-level order of `UnitCalcPre.CAS` and
// `UnitCalc.CAS` under `Reference docs/Script source/Warlord 1.5.12.9/`. `training` joined them
// in F204: its only entries are Warlord's 22 `CreateUnit.CAS` writes, and that list is now the
// script's own line order rather than the order the steps were authored in. `template`,
// `immunities`, `buffs`, `debuffs`, `a` and `e` are still inherited from authoring order and stay
// provisional until sourced.
const TRANSCRIBED_PHASES = new Set(['b', 'c', 'd', 'training']);

// Individual positions inside a transcribed region that the map does not actually give.
// Only CoM 1's `training:raiseDead` is left. It is a creation-time write — `bu->race =
// rt_Fantastic_No_Realm` at the resurrection site, com1:0xAB2B8 — not a block of this routine, so
// nothing orders it against the blocks around it. The modern builds no longer have one: their
// Raise Dead race change is the No Heal conversion at `$005A0420`, a transcribed block of this
// routine that the cast reaches through a flag, and it is `c:noHealConversion`.
//
// Every other identity conversion sits at its own block's offset. The DOS builds always did:
// `BU_Apply_Specials` (`Reference docs/DOS reconstructed/unitcalc.c`) addresses each of their
// realm writes. The modern conversions used to head region `c` by convention, because the
// calculator ran them in a pre-pass whose only meaningful order was the conversions' order among
// themselves; with the pre-pass gone (F163) they are ordinary steps and take the addresses
// `Units.RecalculateUnits.pas` gives them — Chaos Channels flight $0059F330, its armor block
// $0059F4A3, Blood Lust $0059F5DC, Animated $0059F7D8, the aggregate Undead normalization
// $0059FBD0, and the No Heal conversion $005A0420 immediately after the Mystic Surge block whose
// flag reaches it. Destiny's identity write is not in region `c` at all: it writes the
// *permanent* record (`B.race`, `B.Fantastic` at $0059A390) and is `buffs:destiny`.
// No build but Warlord has reconstructed training-site code, so their `training` positions for the
// persistent loadout and veterancy fields are deduced even though the phase as a whole is
// transcribed. Warlord's two single-block writes — the ore block's `EncOrihalcon` and the
// veterancy block — do have a line, but `training:weaponQuality` merges five separate
// `CreateUnit.CAS` material writes into one step, four of them behind `training:artificer`, so its
// Warlord rank is the first entrance rather than the one a given unit took and it is deduced there
// as well (F244.2).
const DEDUCED_TRAINING_LOADOUT = ['training:weaponQuality', 'training:veterancy'];
const DEDUCED_POSITIONS = Object.freeze({
  'mom_1.31': DEDUCED_TRAINING_LOADOUT,
  'mom_cp_1.60.00': DEDUCED_TRAINING_LOADOUT,
  // CoM 1's Focus Magic position is inferred from the exhaustive list of what its recompute
  // writes after Warp, which does not contain it. Both halves share that one deduced position.
  'com_6.08': [...DEDUCED_TRAINING_LOADOUT, 'training:armorQuality', 'training:raiseDead',
    'c:focusMagic'],
  // The modern builds have no deduced identity position because their `$005A0420` No Heal
  // conversion is a transcribed block of this routine, where the spell write it stood for was not.
  'com2_1.05.11': [...DEDUCED_TRAINING_LOADOUT, 'training:armorQuality'],
  'com2_warlord_1.5.12.9': ['training:weaponQuality'],
});

function versionChain(version, entries) {
  // Every version names its own deduced-position list. A version with no entry would silently get
  // an empty set and mark its whole chain transcribed (`SPEC.md`, *Out-of-range values stop the
  // run*).
  if (!Object.prototype.hasOwnProperty.call(DEDUCED_POSITIONS, version)) {
    throw new Error(
      `versionChain: '${version}' has no DEDUCED_POSITIONS entry `
      + `(expected one of ${Object.keys(DEDUCED_POSITIONS).join(', ')}).`);
  }
  const deduced = new Set(DEDUCED_POSITIONS[version]);
  return Object.freeze(entries.map(key => {
    const cut = key.indexOf(':');
    const phase = key.slice(0, cut);
    return Object.freeze({
      key,
      phase,
      id: key.slice(cut + 1),
      provisional: !TRANSCRIBED_PHASES.has(phase) || deduced.has(key),
    });
  }));
}

// The identity conversions of the two MoM builds sit at the offsets `BU_Apply_Specials` gives
// them: Undead 0x8F3DC, Black Channels' realm write 0x8F4A1 at the end of its own block,
// demon-skin armor 0x8F6FE, demon wings 0x8F71B and fire breath 0x8F738. A unit holding both
// Black Channels and a Chaos Channels mutation therefore finishes Chaos, not Death.
const CHAIN_MOM_1_31 = versionChain('mom_1.31', [
  // Template initialization, then the permanent-record cast writes. F203: the retired curse
  // strip used to stand ahead of `template:stat:base`, i.e. before the record it read was seeded.
  'template:stat:base', 'template:baseThresholds',
  'training:weaponQuality', 'training:veterancy',
  // The immunities the card marks, ahead of every phase that tests them. Order within the
  // phase is this list's own ruling: the two writes touch disjoint fields.
  'immunities:magicImmunity:marked', 'immunities:guardianWind:cast',
  // The four beneficial cast flags with no roster row, then the nine curse writes: a curse an
  // immunity refuses is never made, rather than made and stripped (F244.3b). Order within a phase
  // is this list's own ruling — the writes touch disjoint fields, and no source ranks them.
  // Bless joined them in F244.3g, when the owned Marionette's Life-ascension `EncBless` write made
  // `bless` a record field; its control is offered in every engine, so the step is too.
  'buffs:flameBlade:cast', 'buffs:trueSight:cast', 'buffs:resistMagic:cast', 'buffs:resistElements:cast', 'buffs:elementalArmor:cast', 'buffs:haste:cast', 'buffs:bless:cast', 'buffs:holyArmor:cast', 'buffs:invulnerability:cast',
  // C09.a.D. Order within the phase is this list's own ruling, as it is for its neighbours: the
  // three writes touch disjoint carriers and no source ranks them against the casts above.
  'buffs:ironSkin:cast',
  // C09.b.D. MoM carries the Endurance bit but compiles no Endurance stat block — only the
  // out-of-scope movement consumer — so only Lionheart is here.
  'buffs:lionheart:cast',
  // Invisibility is the odd one among the cast writes: it is a dual-source calc key with a
  // `template` row, and this is where the *marked* control's write lands now that the seed
  // reads the innate half alone (F252.3).
  'buffs:invisibility:cast',
  // C09.a.D. Stone Skin and Giant Strength are the two MoM builds' alone — CoM 1 reused both
  // slots and the modern engine compiles neither block.
  'buffs:stoneSkin:cast', 'buffs:giantStrength:cast',
  // C01.D. Righteousness is the two MoM builds' alone for the same kind of reason Stone Skin and
  // Giant Strength are: CoM 1 reused the 0x40000000 slot for Shadow Attack. Order within the
  // phase is this list's own ruling, as it is for its neighbours - the write touches a carrier no
  // other cast here writes, and no source ranks it against them.
  'buffs:righteousness:cast',
  // C04.D. Black Channels is the same two builds' alone, holding the 0x10 slot CoM 1 gave to
  // Animated. The cast makes two stores and each is its own step: the overland enchantment word
  // and the `UM_UNDEAD` mutation byte, in that executable order (`overland.c`). Order against the
  // neighbouring casts is this list's own ruling, as theirs is - no source ranks them.
  'buffs:blackChannels:cast', 'buffs:blackChannels:cast:undead',
  'debuffs:weakness:cast', 'debuffs:blackSleep:cast', 'debuffs:shatter:cast',
  'debuffs:vertigo:cast', 'debuffs:warpAttack:cast', 'debuffs:warpDefense:cast',
  'debuffs:warpResist:cast', 'debuffs:mindStorm:cast', 'a:dos.constructor.mutationRead',
  'a:baseCopy',
  'a:holyBonus', 'a:resistanceToAll',
  'c:level', 'c:lucky', 'c:weapon', 'c:chaosSurge',
  // `BU_Apply_Specials` opens with Water Walking 0x8F31D and True Sight 0x8F338; Chaos Surge
  // (0x8F113) and 1.31's inline Holy Weapon (0x8F1A8) are both ahead of the 0x8F2A2 call.
  'c:holyWeapon', 'c:trueSight',
  'c:undead', 'c:blackChannels', 'c:blackChannels:race', 'c:ironSkin',
  'c:stoneSkin', 'c:guardianWind:enchantment', 'c:flameBlade', 'c:giantStrength',
  'c:chaosChannels:armor', 'c:chaosChannels:armor:race', 'c:chaosChannels:flight',
  'c:chaosChannels:fireBreath', 'c:chaosChannels:fireBreath:race',
  'c:lionheart', 'c:holyArmor', 'c:invulnerability:weaponImmunity', 'c:berserk', 'c:nodeAura',
  'c:highPrayer', 'c:prayer', 'c:trueLight', 'c:darkness', 'c:metalFires', 'c:warpReality',
  'c:blackPrayer', 'c:vertigo', 'c:weakness', 'c:mindStorm',
  // The recompute's second `BU_Apply_Specials` call, 131:0x90A1D, immediately before Warp
  // Creature at 0x90A2E. 1.31 alone passes the mutations byte there, so its fire-breath block
  // assigns the shared slot a second time, after the node aura, Black Prayer and Mind Storm.
  'c:chaosChannels:fireBreath:recompute',
  'c:warpAttack', 'c:warpDefense',
  'c:warpResist', 'c:shatter', 'c:charmOfLife', 'e:dosClamp', 'e:clamp',
]);

const CHAIN_MOM_CP_1_60 = versionChain('mom_cp_1.60.00', [
  'template:stat:base', 'template:baseThresholds',
  'training:weaponQuality', 'training:veterancy',
  // The immunities the card marks, ahead of every phase that tests them. Order within the
  // phase is this list's own ruling: the two writes touch disjoint fields.
  'immunities:magicImmunity:marked', 'immunities:guardianWind:cast',
  // The four beneficial cast flags with no roster row, then the nine curse writes: a curse an
  // immunity refuses is never made, rather than made and stripped (F244.3b). Order within a phase
  // is this list's own ruling — the writes touch disjoint fields, and no source ranks them.
  // Bless joined them in F244.3g, when the owned Marionette's Life-ascension `EncBless` write made
  // `bless` a record field; its control is offered in every engine, so the step is too.
  'buffs:flameBlade:cast', 'buffs:trueSight:cast', 'buffs:resistMagic:cast', 'buffs:resistElements:cast', 'buffs:elementalArmor:cast', 'buffs:haste:cast', 'buffs:bless:cast', 'buffs:holyArmor:cast', 'buffs:invulnerability:cast',
  // C09.a.D. Order within the phase is this list's own ruling, as it is for its neighbours: the
  // three writes touch disjoint carriers and no source ranks them against the casts above.
  'buffs:ironSkin:cast',
  // C09.b.D. MoM carries the Endurance bit but compiles no Endurance stat block — only the
  // out-of-scope movement consumer — so only Lionheart is here.
  'buffs:lionheart:cast',
  // Invisibility is the odd one among the cast writes: it is a dual-source calc key with a
  // `template` row, and this is where the *marked* control's write lands now that the seed
  // reads the innate half alone (F252.3).
  'buffs:invisibility:cast',
  // C09.a.D. Stone Skin and Giant Strength are the two MoM builds' alone — CoM 1 reused both
  // slots and the modern engine compiles neither block.
  'buffs:stoneSkin:cast', 'buffs:giantStrength:cast',
  // C01.D. Righteousness is the two MoM builds' alone for the same kind of reason Stone Skin and
  // Giant Strength are: CoM 1 reused the 0x40000000 slot for Shadow Attack. Order within the
  // phase is this list's own ruling, as it is for its neighbours - the write touches a carrier no
  // other cast here writes, and no source ranks it against them.
  'buffs:righteousness:cast',
  // C04.D. Black Channels is the same two builds' alone, holding the 0x10 slot CoM 1 gave to
  // Animated. The cast makes two stores and each is its own step: the overland enchantment word
  // and the `UM_UNDEAD` mutation byte, in that executable order (`overland.c`). Order against the
  // neighbouring casts is this list's own ruling, as theirs is - no source ranks them.
  'buffs:blackChannels:cast', 'buffs:blackChannels:cast:undead',
  'debuffs:weakness:cast', 'debuffs:blackSleep:cast', 'debuffs:shatter:cast',
  'debuffs:vertigo:cast', 'debuffs:warpAttack:cast', 'debuffs:warpDefense:cast',
  'debuffs:warpResist:cast', 'debuffs:mindStorm:cast', 'a:dos.constructor.mutationRead',
  'a:baseCopy',
  'a:holyBonus', 'a:resistanceToAll',
  'c:level', 'c:lucky', 'c:weapon', 'c:chaosSurge',
  // CP moved Holy Weapon into `BU_Apply_Specials`' relocated tail, so it lands late; True Sight
  // stays at the routine's head, 0x8F338.
  'c:trueSight',
  'c:undead', 'c:blackChannels', 'c:blackChannels:race',
  'c:ironSkin', 'c:stoneSkin', 'c:guardianWind:enchantment', 'c:flameBlade', 'c:giantStrength',
  'c:chaosChannels:armor', 'c:chaosChannels:armor:race', 'c:chaosChannels:flight',
  'c:chaosChannels:fireBreath', 'c:chaosChannels:fireBreath:race',
  'c:lionheart', 'c:holyArmor', 'c:invulnerability:weaponImmunity', 'c:berserk',
  'c:holyWeapon', 'c:nodeAura', 'c:highPrayer',
  'c:prayer', 'c:trueLight', 'c:darkness', 'c:metalFires', 'c:warpReality', 'c:blackPrayer',
  'c:vertigo', 'c:weakness', 'c:mindStorm', 'c:warpAttack', 'c:warpDefense', 'c:warpResist',
  'c:shatter', 'c:charmOfLife', 'e:dosClamp', 'e:clamp',
]);

const CHAIN_COM_6_08 = versionChain('com_6.08', [
  // Template initialization and the construction patches that ride with it, then the
  // permanent-record cast writes (F203). `template:zombies` is gone: the Fantastic bit is the unit-type table's own
  // `UA_FANTASTIC` at file com1:0x2AED2, which the roster already states. Two construction patches
  // are left here, and they are not the same kind of write: the Catapult's
  // `_UNITS[si].mutations = UM_MAGIC_WEAPONS` (com1:0x8EEAF) really is persistent, while the
  // Zombies patch writes `bu->toblock` (com1:0x8EE31) on the battle unit and keeps this rank on
  // its own R6.1b evidence rather than because the destination is the permanent record. What did
  // move out of the phase in F267.1 is the pair of *identity* conversions: the Construct Catapult
  // one and the combat-summon branch write the battle unit after `Load_Battle_Unit` returns, and
  // are ranked in region `a` below.
  'template:stat:base', 'template:baseThresholds', 'template:zombies:toBlock',
  'template:constructCatapult:weapon',
  'training:weaponQuality', 'training:armorQuality', 'training:veterancy', 'training:raiseDead',
  // The immunities the card marks, ahead of every phase that tests them. Order within the
  // phase is this list's own ruling: the two writes touch disjoint fields.
  'immunities:magicImmunity:marked', 'immunities:guardianWind:cast',
  // The beneficial cast flags with no roster row, then the nine curse writes: a curse an
  // immunity refuses is never made, rather than made and stripped (F244.3b). Order within a phase
  // is this list's own ruling — the writes touch disjoint fields, and no source ranks them.
  'buffs:flameBlade:cast', 'buffs:trueSight:cast', 'buffs:resistMagic:cast', 'buffs:resistElements:cast', 'buffs:elementalArmor:cast', 'buffs:haste:cast', 'buffs:focusMagic:cast', 'buffs:bless:cast', 'buffs:holyArmor:cast', 'buffs:invulnerability:cast',
  // C09.a.D. Order within the phase is this list's own ruling, as it is for its neighbours: the
  // three writes touch disjoint carriers and no source ranks them against the casts above.
  'buffs:ironSkin:cast',
  // C09.b.D. CoM 1 is the one DOS build with an Endurance block; Lionheart is in all three.
  'buffs:lionheart:cast', 'buffs:endurance:cast',
  // C09.c.D. CoM 1 is also the one DOS build that holds the Land Link carrier: MoM keeps Path
  // Finding in 0x80. Order within the phase is this list's own ruling, as for its neighbours.
  'buffs:landLinking:cast',
  // C05.a.D. CoM 1 is likewise the one DOS build that holds the Animate Dead carrier: MoM keeps
  // Black Channels in 0x10. Order within the phase is this list's own ruling.
  'buffs:animated:cast',
  // Invisibility is the odd one among the cast writes: it is a dual-source calc key with a
  // `template` row, and this is where the *marked* control's write lands now that the seed
  // reads the innate half alone (F252.3).
  'buffs:invisibility:cast',
  // Spell Lock is the three CoM-era engines'; `spellLock` became a record field in F244.3f.
  // C10.d.D puts CoM 1 Mystic Surge's fixed carrier beside it. The opaque helper grants are not
  // source steps because the calculator does not sample or infer their outcomes.
  'buffs:spellLock:cast', 'buffs:mysticSurge:cast',
  'debuffs:weakness:cast', 'debuffs:blackSleep:cast', 'debuffs:shatter:cast',
  'debuffs:vertigo:cast', 'debuffs:warpAttack:cast', 'debuffs:warpDefense:cast',
  'debuffs:warpResist:cast', 'debuffs:mindStorm:cast', 'a:dos.constructor.mutationRead',
  'a:baseCopy', 'a:golem:resistElements',
  // F279.5's temporary whole-run flat fallback only. The authoritative DOS schedule
  // is dos_stat_schedule.js: these calculated writes run once after Load_Battle_Unit
  // and before battlefield effects, not at this legacy head-of-a rank. The flat
  // composer cannot represent repeated calls and remains for unqualified combinations.
  'a:constructCatapult', 'a:summonBranch',
  'a:holyBonus', 'a:resistanceToAll',
  'c:level', 'c:lucky', 'c:weapon',
  // CoM 1 calls `BU_Apply_Specials` at 0x8F0E8, before Chaos Surge, and True Sight is its third
  // block (com1:0x8F335) — ahead of everything below.
  'c:trueSight',
  // CoM 1 reorders `BU_Apply_Specials` around its own repurposed enchantment slots: Endurance
  // 0x8F439, demon wings 0x8F46F, fire breath 0x8F48C, Blood Lust 0x8F49A, Undead 0x8F4BC and
  // the Animated block 0x8F4D0, whose own realm write at 0x8F50B is the second half of
  // `c:undead`. Demon-skin armor lands far later, at 0x8F757 — after Undead, not before it.
  'c:endurance', 'c:chaosChannels:flight', 'c:chaosChannels:fireBreath',
  'c:chaosChannels:fireBreath:race', 'c:bloodLust', 'c:undead',
  'c:animated', 'c:guardianWind:enchantment', 'c:flameBlade', 'c:lionheart',
  'c:ironSkin', 'c:chaosChannels:armor', 'c:chaosChannels:armor:race', 'c:landLinking',
  'c:mysticSurge', 'c:mysticSurge:race', 'c:holyArmor', 'c:invulnerability:weaponImmunity',
  'c:focusMagic', 'c:orihalcon', 'c:holyWeapon',
  'c:chaosSurge', 'c:survivalInstinct', 'c:nodeAura', 'c:highPrayer', 'c:prayer',
  // Bad Moon's block is at 0x90374, entered where the Prayer arm at 0x90361..0x90374 falls
  // through, and the Nature Conjunction gate at 0x9038C jumps to its body at 0x90306 and returns
  // to 0x9039A — so both stand between Prayer and the merged-enchantment read at 0x9039A that
  // Blazing March (0x903C4) consumes. CoM 1 ranks them *after* the prayers; CoM2 ranks its own
  // three astronomical events before them. R6.1c evidence rows 26-29 are this stretch — the Prayer
  // gate, Prayer's `+1`s, Bad Moon and the Nature Conjunction *gate*. The Nature Conjunction body
  // is row 24 (`0x90306`), which sits earlier in the address order and is entered from `0x90397`.
  'c:badMoon:coM1', 'c:natureConjunction:coM1',
  'c:blazingMarch', 'c:warpReality', 'c:blackPrayer', 'c:guardian', 'c:guidingBeaconAura',
  // The relocated tail returns to 0x905BB, so Heavenly Light lands after the three aura writes
  // and before R6.1d resumes at 0x9064B.
  'c:divineBarrierAura', 'c:soulLinkerAura', 'c:heavenlyLight',
  'c:vertigo', 'c:weakness', 'c:mindStorm',
  'c:warpAttack', 'c:warpDefense', 'c:warpResist', 'c:shatter', 'c:darkness', 'c:supremeLight',
  'c:realmWard', 'c:tactician', 'c:eternalNight:enemyResistance', 'c:charmOfLife',
  'e:dosClamp', 'e:clamp',
]);

const CHAIN_COM2_1_05_11 = versionChain('com2_1.05.11', [
  // F203 ordering: template initialization, then the permanent-record writes.
  // `buffs:destiny` is a permanent write the recalculation re-makes on every pass — idempotent,
  // which is what lets it hold this head position as well as `c:destiny`.
  // `buffs:destiny:supernatural` is the same block's third permanent write, chain-adjacent because
  // the conversion keeps writing `race`/`fantastic` alone.
  'template:stat:base', 'template:baseHitChance', 'template:baseThresholds',
  'training:weaponQuality', 'training:armorQuality', 'training:veterancy',
  // The immunities the card marks, ahead of every phase that tests them. Order within the
  // phase is this list's own ruling: the two writes touch disjoint fields.
  'immunities:magicImmunity:marked', 'immunities:guardianWind:cast',
  // The beneficial cast writes with no roster row — six here, since base CoM2 offers the
  // Discipline and Spell Lock controls and Rebuild is Warlord's (F244.3b–F244.3g) — then Destiny's three
  // per-pass permanent writes, then the nine curse writes. Order within a phase is this list's own
  // ruling: the writes touch disjoint fields and no source ranks them (F244.3b).
  // C04.M: the three Chaos Channels carriers lead the cast writes, as their requests lead
  // `CAST_REQUEST_CHAINS`. Each sets its own overland flag and reads nothing, so the position is
  // inert; the consumers read the aggregate `a:modernEnchantmentMerge` folds it into.
  'buffs:ccDefense:cast', 'buffs:ccFireBreath:cast', 'buffs:ccFlight:cast',
  'buffs:flameBlade:cast', 'buffs:trueSight:cast', 'buffs:resistMagic:cast', 'buffs:resistElements:cast', 'buffs:elementalArmor:cast', 'buffs:discipline:cast',
  'buffs:haste:cast', 'buffs:focusMagic:cast', 'buffs:spellLock:cast',
  // C10.d.M. Mystic Surge's compiled store, then its script's unconditional No Heal tail, in the
  // order the cast runs them; the draw loop between them writes nothing (CLAUDE.md, Deliberate
  // deviations). Beside Spell Lock, as on the CoM 1 chain.
  'buffs:mysticSurge:cast', 'buffs:mysticSurge:script:noHeal',
  'buffs:bless:cast', 'buffs:holyArmor:cast', 'buffs:invulnerability:cast',
  // C09.a.M. Iron Skin is the one of the physical three the modern engine compiles.
  'buffs:ironSkin:cast',
  // C09.b.M. Lionheart is every build's; Endurance is CoM 1's and the two modern builds'.
  'buffs:lionheart:cast', 'buffs:endurance:cast',
  // C09.c.M. Land Linking, whose store here is the overland layer: base CoM2's [16] is
  // `CastingLocation=1`.
  'buffs:landLinking:cast',
  // C05.a.M. Animate Dead, whose store is the combat layer in both modern builds: [195] is
  // `CastingLocation=254`, the legend's combat-only.
  'buffs:animated:cast',
  // C05.b.M. Raise Dead's `EncNoHeal`, the combat layer too: [137] is `CastingLocation=254`. It
  // follows Animate Dead on this list's own ruling, the two being the same group-5 shape.
  'buffs:raiseDead:cast',
  // Invisibility is the odd one among the cast writes: it is a dual-source calc key with a
  // `template` row, and this is where the *marked* control's write lands now that the seed
  // reads the innate half alone (F252.3).
  'buffs:invisibility:cast', 'buffs:fear:combatSource', 'buffs:immolation:combatSource',
  'buffs:destiny', 'buffs:destiny:supernatural', 'buffs:destiny:level',
  'debuffs:weakness:cast', 'debuffs:blackSleep:cast', 'debuffs:shatter:cast',
  'debuffs:vertigo:cast', 'debuffs:warpAttack:cast', 'debuffs:warpDefense:cast',
  'debuffs:warpResist:cast', 'debuffs:mindStorm:cast',
  'a:baseCopy', 'a:modernEnchantmentMerge', 'a:golem:resistElements',
  'a:combatSummoned', 'a:combatSummoned:realm', 'a:chosen',
  'a:chaosChannels:fireBreath:race', 'a:chaosChannels:fireBreath',
  'c:level:fantastic', 'c:destiny', 'c:level', 'c:focusMagic',
  'c:modernEquipmentEnchantmentMerge', 'c:lucky', 'c:darkForce', 'c:heavenlyLight', 'c:weapon',
  // C01.M.b. $0059E7B6, Invisibility's flag onto `U.invisible`, the block before True Sight's.
  'c:invisibility:enchantment',
  // $0059E810, between `ApplyMagicWeapons` ($0059E4AD) and Endurance ($0059EC03).
  'c:trueSight',
  'c:fear:enchantment', 'c:endurance', 'c:discipline',
  // F350. $0059F2A8, the combat-layer Discipline block right after the one above.
  'c:discipline:negateFirstStrike', 'c:chaosChannels:flight',
  'c:chaosChannels:armor', 'c:chaosChannels:armor:race',
  'c:bloodLust', 'c:animated', 'c:undead',
  // C01.M.c. The same $0059FBD0 block's Illusion, Death and Cold Immunity writes.
  'c:undead:immunities',
  'c:guardianWind:enchantment',
  // C01.M.c. $0059FDED, Magic Immunity's flag onto `U.magicimmunity`, after Guardian Wind's block.
  'c:magicImmunity:enchantment', 'c:flameBlade', 'c:immolation:enchantment', 'c:immolation:coldImmunity', 'c:mysticSurge', 'c:noHealConversion', 'c:lionheart',
  'c:ironSkin',
  'c:landLinking', 'c:holyArmor', 'c:orihalcon', 'c:holyWeapon', 'c:chaosSurge',
  'c:survivalInstinct', 'c:innerPower', 'c:blazingEyes', 'c:reinforceMagic',
  'c:eternalNight:enemyResistance', 'c:charmOfLife', 'c:nodeAura',
  'c:badMoon', 'c:goodMoon', 'c:natureConjunction', 'c:highPrayer', 'c:prayer', 'c:blazingMarch',
  'c:breakthrough:normal', 'c:breakthrough:noncorporeal', 'c:breakthrough:combatSummoned',
  'c:warpReality', 'c:blackPrayer', 'c:darkness', 'c:guardian', 'c:vertigo', 'c:weakness',
  'c:mindStorm', 'c:warpAttack', 'c:warpDefense', 'c:warpResist', 'c:shatter', 'c:spellWard',
  'c:tactician', 'e:modernClampCommon', 'e:clamp', 'e:holyBonus', 'e:guidingBeaconAura',
  'e:resistanceToAll', 'e:divineBarrierAura', 'e:soulLinkerAura', 'e:leadershipAura',
  'e:mislead', 'e:supremeLight', 'e:modern:nativeRecordProjection',
]);

const CHAIN_COM2_WARLORD_1_5_12_9 = versionChain('com2_warlord_1.5.12.9', [
  // F203 ordering. The phase ranks enforce `template` before `training` before `immunities`
  // before `buffs` before `debuffs`; the order *within* `buffs` — the two one-shot spell writes
  // ahead of Destiny's three per-pass ones — is this list's alone, since F210 folded the former
  // `perPass` write kind into the cast-time one and nothing distinguishes them any more.
  'template:stat:base', 'template:baseHitChance', 'template:baseThresholds',
  // Training-time writes, in `CreateUnit.CAS` line order (F204) — every one cites that script and
  // fires once, when the city built the unit. Every `GOTO` across the represented blocks jumps
  // forward, so their line order is the order one unit's creation runs. (The file's one back edge
  // is the `FOR` loop at its head, which ends before the first represented block.)
  //
  // `armorclad` and `alumniOfAcademy:figures` are each one modelled step with two entrances: the
  // creation write here, and a later `OverlandEndTurn.CAS` upgrade pass for a unit that predates
  // the reform. The guard is one-way — the creation site tests only its own building or spell,
  // while the upgrade site tests the marker creation left (`EncArmorClad` at
  // `OverlandEndTurn.CAS!NOTENGINEADDED!+3 "IF (GETENCHANTMENTFLAG(U,EncArmorClad,1)>0) THEN { GOTO"`, `SMultiLabel` at `OverlandEndTurn.CAS!NOOUTLANDERBARAY!+2 "IF (GETSTAT(U,SMultiLabel,1)>0) THEN { GOTO"`) — which is enough for the write to land
  // once however the unit got there. Hence one position, and it is the creation one: this list is
  // `CreateUnit.CAS`'s order, and the upgrade pass reaches an already-created unit outside it.
  // Armorclad has a third, unmodelled script route as well; `combat_abilities.js` records it.
  //
  // Two groups share a block and take the order of their own writes inside it rather than the
  // block's span. The five `naturalSelection:*` run from
  // `CreateUnit.CAS!NOTSURVIVALTHEFITTEST!-23 "SETSTAT U,SResist,ABase,RESIST+OREPOWER;"` to
  // `CreateUnit.CAS!NOTSURVIVALTHEFITTEST!-4 "SETSTAT(U,SDefense,ABase,DEF+1);"`, and the two
  // `altarOfTheSun:*` are the exclusive arms of one `IF`, the Holy Mother strength write at
  // `CreateUnit.CAS!NOALTAROFTHESUN!-10 "SETSTAT(U,SAttack,1,(GetStat(U,SAttack,1)+1));"` ahead of
  // the figure write at `CreateUnit.CAS!NOALTAROFTHESUN!-6 "SETSTAT(U,SFigures,1,(GetStat(U,SFigures,1)+1));"`.
  'training:weaponQuality',
  'training:artificer',
  'training:armorQuality', 'training:transmuteEquipment:materialGrant', 'training:glider:guardianWind',
  'training:militaryWorkshop', 'training:lightningBlade:breath',
  'training:poolOfRepentance', 'training:dragonMound', 'training:ludusAgoge',
  'training:altarOfTheSun:holyMother', 'training:altarOfTheSun:figures',
  'training:altarOfTheMoon', 'training:sanctaBasilica',
  'training:sanctaBasilica:monksSanctify', 'training:sanctaBasilica:monksExorcise',
  'training:sanctaBasilica:inquisitorsSanctify', 'training:sanctaBasilica:inquisitorsExorcise',
  'training:sanctaBasilica:crusadersLucky', 'training:sanctaBasilica:paladinsMagicImmunity',
  'training:motherFungus',
  'training:alumniOfAcademy:figures',
  // The Lava Smelter block, `CreateUnit.CAS!NOACADEMY!+21..+25 "IF (ACCESSMITHRIL>0) %AND (ACCESSADAMANTIUM>0) THEN { SETSTAT(U,AWeaponImmunity,ABase,1); }" "IF (ACCESSADAMANTIUM>0) %AND (ACCESSCRYSX>0) THEN { SETENCHANTMENTFLAG(U,EncFlameBlade,ABase,1); }"` — five writes in one `ISBUILT(C,BLavaSmelter)`
  // block between `!NOACADEMY!` (473) and `!NOLAVASMELTER!` (502), in the file's own order. Like
  // `armorclad` these have a second entrance, `OverlandEndTurn.CAS!NOOUTLANDERWEAPON!+6..+30 "IF (OWNMITHRIL>0) %AND (OWNADAMANTIUM>0) THEN { SETSTAT(U,AWeaponImmunity,1,1); }" "IF (OWNADAMANTIUM>0) %AND (OWNCRYSX>0) THEN { SETENCHANTMENTFLAG(U,EncFlameBlade,1,1); }"`'s Upgrade & Retrain
  // pass, and take the creation position for the same reason (F244.3c).
  'training:lavaSmelter:weaponImmunity', 'training:lavaSmelter:missileImmunity',
  'training:lavaSmelter:resistElementsAlias', 'training:lavaSmelter:elementalProtection',
  'training:lavaSmelter:flameBlade',
  'training:survivalInstinctToBlock',
  'training:naturalSelection:powerMinerals', 'training:naturalSelection:nightshade',
  'training:naturalSelection:wildGame', 'training:naturalSelection:wildGame:forester',
  'training:naturalSelection:coal',
  'training:naturalSelection:iron', 'training:pillarOfFaith', 'training:pillarOfFaith:lucky',
  'training:malnourished',
  // The Outlander reform's five permanent writes, in `CreateUnit.CAS` line order inside the
  // `!HASEVILPRESENCE!` enchant block: Military Drilling's Discipline flag (659-664), the Heat
  // Power Engine flag (677-681), the Anti-Gravity Drive block nested inside it (686-692), the
  // Beam Weapon conversion after it in the same nest (693-699), and the Armorclad block (702-709)
  // whose Magitek Material Science tail sets Resist Magic. The order is load-bearing three times
  // over: `training:temporalDrive` and `training:energyCannon` both read the Power Engine flag
  // off the record and `training:magitekScience` reads the Armorclad one, each the way this
  // block's `OverlandEndTurn.CAS` entrance spells the same term (F244.3d, F244.3e).
  'training:militaryDrilling', 'training:powerEngine', 'training:temporalDrive',
  'training:energyCannon', 'training:armorclad', 'training:magitekScience',
  'training:veterancy',
  // Beneficial cast-time permanent writes. Rebuild and Spirit Link are one-shot, applied when the
  // spell landed; Spirit Link's +2 Resistance has two entrances too — `OLSpell.CAS!NOTAIRSUPPORT!+6 "SETSTAT(TU,SResist,1,(GetStat(TU,SResist,1)+2));"` and the
  // Mystic Surge random grant at `SpellMysticSurge.CAS~"SETSTAT(TU,SResist,1,(GetStat(TU,SResist,1)+2));"` — and one position for the same
  // reason. Destiny's three are the permanent writes the recalculation re-makes on every pass.
  // The immunities the card marks, ahead of every phase that tests them. Order within the
  // phase is this list's own ruling: the two writes touch disjoint fields.
  'immunities:magicImmunity:marked', 'immunities:guardianWind:cast',
  // The five cast writes the roster template cannot state come first, each ahead of the stat
  // package it admits: `buffs:rebuild` gates on the flag `buffs:rebuild:cast` writes, and
  // `buffs:discipline:cast` overwrites the `overland` `training:militaryDrilling` left (F244.3d).
  // `buffs:haste:cast` is the card's Haste mark, which no roster row can carry now that
  // `training:temporalDrive` has made `haste` a record field (F244.3e).
  'buffs:vampirism:undeadCast', 'buffs:revenant:undeadCast',
  // C04.M: the three Chaos Channels carriers, for base CoM2's reason. Each sets its own overland
  // flag and reads nothing, so the position among these is inert.
  'buffs:ccDefense:cast', 'buffs:ccFireBreath:cast', 'buffs:ccFlight:cast',
  // C08.M positions Fiery Fury's own carrier write beside the blade it grants: the script's
  // non-Fantastic arm writes `EncFlameBlade` from `EncFieryFury`, so the fury flag has to stand
  // on the record before region `b` reads it. Order within the phase is this list's ruling.
  'buffs:rebuild:cast', 'buffs:fieryFury:cast', 'buffs:flameBlade:cast', 'buffs:trueSight:cast', 'buffs:teleporting:cast', 'buffs:resistMagic:cast', 'buffs:resistElements:cast', 'buffs:elementalArmor:cast',
  'buffs:discipline:cast', 'buffs:haste:cast', 'buffs:focusMagic:cast', 'buffs:spellLock:cast', 'buffs:bless:cast', 'buffs:holyArmor:cast', 'buffs:invulnerability:cast',
  // C09.a.M. Iron Skin is the one of the physical three the modern engine compiles.
  'buffs:ironSkin:cast',
  // C09.b.M. Lionheart is every build's; Endurance is CoM 1's and the two modern builds'.
  'buffs:lionheart:cast', 'buffs:endurance:cast',
  // C09.c.M. Nature Link, whose store here is the combat layer instead: Warlord's [16] is
  // `CastingLocation=2`, the legend's "same as 0", so the combat arm is admitted.
  'buffs:landLinking:cast',
  // C05.a.M. Animate Dead, combat layer here too: Warlord ships the same [195] with
  // `CastingLocation=254`.
  'buffs:animated:cast',
  // C05.b.M. Raise Dead, Warlord shipping the same [137] with `CastingLocation=254`.
  'buffs:raiseDead:cast',
  // Transmute Equipment's two writes are one block of `OLSpell.CAS`, in its own line order:
  // the permanent flag first, then the non-hero arm's material re-equip (F256.2). The flag is
  // what `b:transmuteEquipment:heroAugment` reads 298 lines into `UnitCalcPre.CAS`, and the
  // materials are what `a:baseCopy` hands the compiled quality ladder.
  'buffs:transmuteEquipment:cast', 'buffs:transmuteEquipment:materials',
  // C10.d.M. Mystic Surge's compiled store, then its script's Transmute Equipment tail, which
  // reads the flag and materials the two writes above leave; Transmute Equipment's request is an
  // overland one and precedes it (`CAST_REQUEST_CHAINS`).
  'buffs:mysticSurge:cast', 'buffs:mysticSurge:script:transmute',
  // C11.M positions Insulation's own carrier write among the cast writes. Its three immunity
  // grants are made 800 lines into `UnitCalcPre.CAS` by `b:insulation`, which reads the flag off
  // the calculated aggregate, so the flag has to stand on the record before region `b` runs.
  // Order within the phase is this list's ruling: the write touches no field its neighbours do.
  'buffs:insulation:cast',
  // C14.a: the three offensive carriers, for Insulation's reason. Each consumer reads its flag
  // off the calculated aggregate — Berserk in region `b`, Shadow Strike and Blaze of Glory in
  // region `d` — so the flag stands on the record before region `a` merges it. Each write sets a
  // different `EncXxx` flag of the one layer and reads nothing, so their order is inert.
  'buffs:shadowStrike:cast', 'buffs:blazeOfGlory:cast', 'buffs:berserkWarlord:cast',
  // C14.b: Zeal's, Venom's and Colossal Strength's carriers, for the same reason; all three
  // consumers are region-`d` blocks. Each sets its own flag and reads nothing.
  'buffs:zeal:cast', 'buffs:venom:cast', 'buffs:colossalStrength:cast',
  // Invisibility is the odd one among the cast writes: it is a dual-source calc key with a
  // `template` row, and this is where the *marked* control's write lands now that the seed
  // reads the innate half alone (F252.3).
  'buffs:invisibility:cast', 'buffs:fear:combatSource', 'buffs:immolation:combatSource',
  // Spirit Link's four permanent writes, in the `SSpiritLink` block's own order: the +2
  // Resistance, then the `IF BASEFANTASTIC(TU)` trio — the Sapiens label, the Fantastic clear,
  // the level reset. The engine evaluates that gate once. The label stands ahead of the clear and
  // so re-reads the record itself (F263); the level reset stands behind it and takes the gate
  // latched rather than re-reading the record the clear just falsified; `stats_sequence.js` says
  // so at `buffs:spiritLink:level` (F245).
  'buffs:sanctify:overlandSource', 'buffs:rebuild', 'buffs:spiritLink',
  'buffs:spiritLink:sapiens', 'buffs:spiritLink:fantastic', 'buffs:spiritLink:level',
  'buffs:destiny', 'buffs:destiny:supernatural', 'buffs:destiny:level',
  // C15: Divine Protection's carrier, for Insulation's reason: its consumer `b:divineProtection`
  // reads the flag off the calculated aggregate. Unlike the carriers above it reads a field, the
  // flat path's stand-in for group 15's permanent-Fantastic refusal, so it follows the two
  // permanent Fantastic writers, Spirit Link's clear and Destiny's set, as the combat request
  // follows their overland ones in `CAST_REQUEST_CHAINS`.
  'buffs:divineProtection:cast',
  // Then the detrimental ones. Rust's material clear, the nine curse writes and Destiny's writes
  // touch disjoint fields, so the phase ranks decide this order rather than any source. A curse
  // an immunity refuses is never made, rather than made and stripped (F244.3b).
  'debuffs:rust:material',
  'debuffs:weakness:cast', 'debuffs:blackSleep:cast', 'debuffs:shatter:cast',
  'debuffs:vertigo:cast', 'debuffs:warpAttack:cast', 'debuffs:warpDefense:cast',
  'debuffs:warpResist:cast', 'debuffs:nausea:cast', 'debuffs:mindStorm:cast',
  'a:baseCopy', 'a:modernEnchantmentMerge', 'a:golem:resistElements',
  'a:combatSummoned', 'a:combatSummoned:realm', 'a:chosen',
  'a:chaosChannels:fireBreath:race',
  'a:chaosChannels:fireBreath', 'b:spiritLink', 'b:marionetteChanneler', 'b:marionette:stats',
  // The owned branch in `UnitCalcPre.CAS` line order, one entry per engine write (F244.3g):
  // the realm retype, the fifteen book blocks, then the ascension block — its five
  // primary-realm arms, with the Chaos arm's projectile retype on that arm's third line
  // between Armor Piercing and the Life arm, and last its own five book tests.
  // `b:marionette:ascensionRangedType` sat beside `b:marionette:rangedType` until then, on
  // the argument that nothing modelled wrote a projectile type between the two; twenty-two
  // steps do now.
  'b:marionette:rangedType',
  'b:marionette:books:forester', 'b:marionette:books:mountaineer', 'b:marionette:books:poisonImmunity',
  'b:marionette:books:stoningImmunity', 'b:marionette:books:largeShield', 'b:marionette:books:missileImmunity',
  'b:marionette:books:resistMagic', 'b:marionette:books:firstStrike', 'b:marionette:books:fireImmunity',
  'b:marionette:books:lightningResist', 'b:marionette:books:healer', 'b:marionette:books:illusionImmunity',
  'b:marionette:books:lucky', 'b:marionette:books:coldImmunity', 'b:marionette:books:deathImmunity',
  'b:marionette:books:weaponImmunity', 'b:marionette:ascension:poison', 'b:marionette:ascension:stoningTouch',
  'b:marionette:ascension:counterImmunity', 'b:marionette:ascension:illusion', 'b:marionette:ascension:wallCrusher',
  'b:marionette:ascension:armorPiercing', 'b:marionette:ascensionRangedType', 'b:marionette:ascension:exorcise',
  'b:marionette:ascension:bless', 'b:marionette:ascension:bloodSucker', 'b:marionette:ascension:createUndead',
  'b:marionette:ascension:regeneration', 'b:marionette:ascension:invisibility', 'b:marionette:ascension:destruction',
  'b:marionette:ascension:healingAura', 'b:marionette:ascension:lifeSteal',
  // The strayed branch's own block follows the owned branch's in the file: the package's seven
  // writes, then the Spell Lock write outside their skip, and only 298 lines later Transmute
  // Equipment's hero augmentation and Rebuild's, each reading the permanent flag the package set.
  'b:marionette:transmuteEquipment', 'b:marionette:strayedPackage', 'b:marionette:spellLock',
  'b:transmuteEquipment:heroAugment', 'b:rebuild', 'b:tactician', 'b:fieryFury:firstStrike', 'b:fieryFury:race',
  'b:fieryFury', 'b:insulation', 'b:divineProtection', 'b:natureLink',
  'b:outlanderXenoveterinary', 'b:magitekEngine', 'b:bombsGrenades',
  'b:upgradedExplosive:ranged', 'b:upgradedExplosive:fireBreath',
  'b:outlanderBallisticsTraining', 'b:outlanderXenopsychology', 'b:outlanderRadio',
  'b:battleArmor', 'b:berserkWarlord', 'b:nausea', 'b:uphillBattle', 'b:soulFlay', 'b:sanctify', 'b:sanctify:fantastic',
  'b:eternalNight:poorVision',
  'b:greatUnbinding', 'b:prayer', 'b:rally', 'b:trueLight', 'b:plague', 'b:goblinPox',
  'b:luckyStar', 'b:disheartenProphecy', 'b:wallOfFire:garrison', 'b:godsPlayDices',
  // G08. `UnitCalcPre.CAS`'s Inner Power arm, after Gods Play Dices and before Revenant.
  'b:innerPower:mountaineer',
  // C06.M.c. `UnitCalcPre.CAS`'s Revenant block, later in the same tactical-combat section.
  'b:revenant:deathTouch',
  // `UnitCalcPre.CAS!ENDOFCOMBAT!+2..+5 ", all friendly units gain True Sight while enemy lose all gaze ability :" "}"`, the last block of region `b`, immediately before the combat
  // `HALT` — the grant the CoM2 region map records as crossing the hook boundary deliberately.
  'b:eyeOfHeaven',
  'c:level:fantastic', 'c:destiny',
  'c:level', 'c:focusMagic', 'c:modernEquipmentEnchantmentMerge', 'c:lucky', 'c:darkForce', 'c:heavenlyLight',
  'c:weapon',
  // C01.M.b. $0059E7B6, Invisibility's flag onto `U.invisible`, the block before True Sight's.
  'c:invisibility:enchantment',
  // $0059E810, between `ApplyMagicWeapons` ($0059E4AD) and Endurance ($0059EC03).
  'c:trueSight',
  'c:fear:enchantment', 'c:endurance', 'c:discipline',
  // F350. $0059F2A8, the combat-layer Discipline block right after the one above.
  'c:discipline:negateFirstStrike', 'c:chaosChannels:flight',
  'c:chaosChannels:armor', 'c:chaosChannels:armor:race', 'c:animated', 'c:undead',
  // C01.M.c. The same $0059FBD0 block's Illusion, Death and Cold Immunity writes.
  'c:undead:immunities',
  'c:guardianWind:enchantment',
  // C01.M.c. $0059FDED, Magic Immunity's flag onto `U.magicimmunity`, after Guardian Wind's block.
  'c:magicImmunity:enchantment', 'c:flameBlade', 'c:immolation:enchantment', 'c:immolation:coldImmunity', 'c:mysticSurge', 'c:noHealConversion',
  // F343. The Land Link block writes Forester and Mountaineer before its Fantastic test ($005A09FB).
  'c:lionheart', 'c:ironSkin', 'c:landLinking:terrainAbilities', 'c:landLinking', 'c:holyArmor',
  'c:orihalcon',
  'c:holyWeapon', 'c:chaosSurge', 'c:survivalInstinct',
  'c:innerPower', 'c:blazingEyes', 'c:reinforceMagic',
  'c:eternalNight:enemyResistance', 'c:charmOfLife',
  'c:nodeAura', 'c:badMoon', 'c:goodMoon', 'c:natureConjunction', 'c:highPrayer', 'c:prayer',
  'c:blazingMarch', 'c:breakthrough:normal', 'c:breakthrough:noncorporeal',
  'c:breakthrough:combatSummoned', 'c:warpReality', 'c:blackPrayer', 'c:darkness', 'c:guardian',
  'c:vertigo', 'c:weakness', 'c:mindStorm', 'c:warpAttack', 'c:warpDefense', 'c:warpResist',
  'c:shatter', 'c:spellWard', 'c:tactician',
  // `UnitCalc.CAS!NOTPLANEWALK!+2..+12 ", +1 poison and gain poison immunity :" "!NOVENOM!"`, ahead of every other represented write of that file.
  'd:guardianWind:permanent', 'd:venom', 'd:sanctify:lateRace',
  'd:mechanicalExpert', 'd:weakness',
  // `UnitCalc.CAS!NOTWEAKNESS!+3 "IF (GETENCHANTMENTFLAG(U,EncZeal,0)=0) %OR (GETITEMPOWER(U,78)>0) THEN { GOTO"`, the block after Weakness's and before True Sight's.
  'd:zeal',
  // `UnitCalc.CAS!NOANGELICGUARDIAN!+2..+12 ": on the opposite, Night Goblin gain bonus from Darkness or Eternal Night :"`, between combat Flame Blade (`UnitCalc.CAS!NOTZEAL!+8 "IF (GETCOMBATENCHANTMENTFLAG(U,EncFlameBlade,0)>0) THEN {"`) and Rust (`UnitCalc.CAS!NOTCITY!+11 "IF (GETENCHANTMENTFLAG(U,EncRust,0)=0) THEN { GOTO"`).
  'd:trueSight', 'd:flameBlade', 'd:angelicGuardians', 'd:nightGoblinsNightVision', 'd:rust', 'd:hurricane',
  // F350. `UnitCalc.CAS!NOHURRICANE!+3 "IF ((HASCOMBATGLOBAL(W,CGTemporalTwist,2))=0) THEN { GOTO"`, the block after
  // Hurricane's; then the terrain module, whose `!TACTICIANEFFECT!` branch ends in the strike-flag
  // writes at `UnitCalc.CAS!TACTICIANEFFECT!+13 "IF (GETSTAT(U,ATeleporting,0)>0)"`.
  'd:temporalTwist', 'd:favoredTerrain', 'd:tactician:strikeFlags', 'd:hillfort', 'd:fortification', 'd:colossalStrength',
  // C06.M.d. `UnitCalc.CAS`'s Vampirism block in its own line order: attack, repeated permanent
  // EncUndead (native only), Create Undead, Blood Sucker, then the source reset.
  'd:vampirism:transfer', 'd:vampirism:undead', 'd:vampirism:createUndead',
  'd:vampirism:bloodSucker', 'd:vampirism:sourceReset',
  'd:shadowStrike:thrown',
  'd:spiritLink', 'd:energyWeaponry', 'd:psychoForce', 'd:pneumaField',
  'd:energyCannonThreshold',
  // `UnitCalc.CAS!IMMUNETOROT!+8..+11 "IF (HASCOMBATGLOBAL(W,CGEyeOfHeaven,2)>0) THEN {" "SETSTAT(U,SDoomGaze,0,0);"`, the first block past the file's
  // tactical-combat guard and immediately ahead of Blaze of Glory.
  'd:eyeOfHeaven:enemyGaze',
  'd:blazeOfGlory', 'd:beatOfSwiftness', 'd:hierophany',
  // C01.M.c. The Hierophany block's Illusion and Magic Immunity clears, the same block's later lines.
  'd:hierophany:immunities',
  // F350. The same block's remaining clears, through `UnitCalc.CAS!NOEPIPHANY!-2 "SETSTAT(U,ATeleporting,0,0)"`.
  'd:hierophany:abilityStrip', 'e:modernClampCommon', 'e:clamp',
  'e:holyBonus', 'e:guidingBeaconAura', 'e:resistanceToAll', 'e:divineBarrierAura',
  'e:soulLinkerAura', 'e:leadershipAura', 'e:mislead', 'e:supremeLight',
  'e:modern:nativeRecordProjection',
]);

const STAT_CHAINS = Object.freeze({
  'mom_1.31': CHAIN_MOM_1_31,
  'mom_cp_1.60.00': CHAIN_MOM_CP_1_60,
  'com_6.08': CHAIN_COM_6_08,
  'com2_1.05.11': CHAIN_COM2_1_05_11,
  'com2_warlord_1.5.12.9': CHAIN_COM2_WARLORD_1_5_12_9,
});

// The chain of one version, in execution order. Built once at load, so a derivation looks its
// chain up rather than reassembling it. An unknown version is a caller bug, not a version with an
// empty engine, so it throws instead of falling back to some other build's order.
function statChain(version) {
  const chain = STAT_CHAINS[version];
  if (!chain) throw new Error(`no execution chain for version ${version}`);
  return chain;
}

// Assumed order of the currently migrated cast requests. The overland source must be
// applied before the fresh-combat transition and combat-only requests. Other requests
// remain uncovered until their source schedules join this versioned manifest.
const CAST_REQUEST_CHAINS = Object.freeze({
  // C08.D adds the two DOS blade/wind casts. Guardian Wind leads: its origin row is
  // `immunities`, which the phase table ranks ahead of every `buffs` cast, and Flame Blade
  // joins the beneficial casts. Metal Fires is not here — SPELLDAT gives it class 10, a
  // battlefield global with no unit target, so it is no unit cast request at all.
  // C09.a.D adds the physical armor/strength casts among the `buffs`. Iron Skin is every DOS
  // build's; Stone Skin and Giant Strength are the two MoM builds' alone, CoM 1 having reused
  // both enchantment slots.
  // C04.D adds Black Channels to the two MoM chains and to those alone, the exact complement of
  // C05.a.D's Animate Dead: the 0x10 enchantment slot is Black Channels on MoM and Animated on
  // CoM 1. It is placed last among the MoM `buffs` casts, which is this manifest's own ruling as
  // its neighbours' order is - the cast's two stores touch a carrier and a mutation byte no other
  // request here writes, and no source ranks it against them.
  // C02.D adds Shatter to all three DOS chains - every DOS build allocates the same
  // `Combat_Effects` bit for it. It is the first **curse** request on the DOS side, and it is
  // placed after the beneficial casts for the reason the phase table gives: its origin row is
  // `debuffs`, which ranks after every `buffs` cast, so a marked immunity or an identity-changing
  // buff is already in place when the curse's own admission runs. Within the `debuffs` rank
  // nothing ranks it against the unmigrated curses, which still take their flat placement.
  // C02.D.b places Weakness directly after Shatter. No source ranks the two within `debuffs`;
  // this manifest follows their source-step order, and their disjoint OR bits commute.
  // C03.D adds Warp Creature's three to all three DOS chains - every DOS build allocates the same
  // three `Combat_Effects` bits for the same spell. They sit after Shatter, and the order within
  // `debuffs` is this manifest's own ruling as its neighbours' is: no source ranks one curse's
  // cast against another's. The ruling is inert here because these requests commute: Shatter and
  // Weakness write the same `Combat_Effects` word, but each request ORs a **different bit** into it,
  // and an OR of disjoint bits is order-free. Why one spell takes three of those bits is
  // `dosWarpCastBody`'s (`stats_identity.js`) to say, and is not restated here. C03.D.b places
  // Vertigo between Shatter and Warp; its class-13 store ORs a fifth distinct bit into the word.
  // C01.D adds Righteousness to the two MoM chains and to those alone: CoM 1 renamed the
  // 0x40000000 slot to Shadow Attack, so that build has no such cast to request. It joins the
  // beneficial casts; its origin row is `buffs`, not the `immunities` rank Guardian Wind leads on.
  // C10.a.D adds Haste to all three DOS chains - every DOS build allocates the same
  // `Combat_Effects` bit for it, and it is the first **beneficial** request to take that word. It
  // is placed between True Sight and Bless, which is where `buffs:haste:cast` already sits
  // relative to them in the chain manifests above, so the request order and the step order agree.
  // That agreement is this manifest's own ruling as its neighbours' is: no source ranks one DOS
  // cast against another. The ruling is inert against the `Combat_Effects` requests beside
  // it, which commute - each ORs a different bit into the same word.
  'mom_1.31': Object.freeze(['guardianWind', 'holyWeapon', 'resistElements', 'elementalArmor', 'trueSight', 'haste', 'bless', 'holyArmor', 'invulnerability', 'ironSkin', 'stoneSkin', 'giantStrength', 'lionheart', 'flameBlade', 'righteousness', 'blackChannels', 'shatter', 'weakness', 'blackSleep', 'vertigo', 'mindStorm', 'warpAttack', 'warpDefense', 'warpResist']),
  'mom_cp_1.60.00': Object.freeze(['guardianWind', 'holyWeapon', 'resistElements', 'elementalArmor', 'trueSight', 'haste', 'bless', 'holyArmor', 'invulnerability', 'ironSkin', 'stoneSkin', 'giantStrength', 'lionheart', 'flameBlade', 'righteousness', 'blackChannels', 'shatter', 'weakness', 'blackSleep', 'vertigo', 'mindStorm', 'warpAttack', 'warpDefense', 'warpResist']),
  // C09.c.D adds Land Linking, CoM 1's alone among the DOS builds: MoM keeps Path Finding in the
  // 0x80 slot and compiles no Land Link block.
  // C05.a.D adds Animate Dead, CoM 1's alone among the DOS builds for the same kind of reason
  // Land Linking is: MoM holds Black Channels in the 0x10 slot and compiles no Animated block.
  // There is deliberately no modern entry - the modern admission is unlocated and C05.c.M is
  // blocked on it, so a modern card marking the key keeps selecting flat execution.
  // C10.b/c/d.D place Focus Magic, Spell Lock and Mystic Surge after Haste in the beneficial
  // source-step chain. C06.D places literal Blood Lust beside them. F326-F329 prove each
  // spell-local write and continuation but do not rank sibling casts; these relative positions
  // are the manifest's ruling. Mystic Surge's opaque helper is not sampled, so no invented random
  // grant participates in this order.
  'com_6.08': Object.freeze(['guardianWind', 'holyWeapon', 'resistElements', 'elementalArmor', 'trueSight', 'haste', 'focusMagic', 'spellLock', 'mysticSurge', 'bloodLust', 'bless', 'holyArmor', 'invulnerability', 'ironSkin', 'endurance', 'lionheart', 'landLinking', 'animated', 'flameBlade', 'shatter', 'weakness', 'blackSleep', 'vertigo', 'mindStorm', 'warpAttack', 'warpDefense', 'warpResist']),
  // C08.M adds the modern blade/wind pair, and Warlord's Fiery Fury beside them. Guardian Wind
  // leads for the same reason it does on the DOS chains — its origin row is `immunities`. Flame
  // Blade and Fiery Fury are `buffs`, and the fury precedes the blade because the script's
  // non-Fantastic arm derives `EncFlameBlade` from `EncFieryFury`.
  // C09.a.M adds Iron Skin, the one of the physical three the modern engine compiles.
  'com2_1.05.11': Object.freeze([
    // C09.b.M. Endurance is `spells.ini` [123] `CastingLocation=1`, overland only, in both
    // modern builds, so it leads the chain: every overland request must precede the combat
    // transition. Lionheart is `CastingLocation=0` and takes an ordinary combat position.
    // C09.c.M. Base CoM2's Land Linking is `spells.ini` [16] `CastingLocation=1`, overland only,
    // so it joins the leading overland group. Warlord's [16] is `2` and takes a combat position
    // below — the same calc key, placed per build off its own record.
    // C12.M. Destiny [229] is `CastingLocation=1`, overland only, so it joins the group too. It
    // leads it, as Apotheosis precedes Endurance on the Warlord chain below; none of the other
    // three writes a flag the slot-229 clear resets or makes the unit permanently Fantastic, so
    // the position is this manifest's ruling and inert against its neighbours.
    // C04.M. Chaos Channels [93] is `CastingLocation=1`, and its three outcome keys lead the
    // group, ahead of Destiny. E02.a (D39) chose this position so that it would also serve base
    // CoM2's Doom Mastery creation, which writes the same helper byte before any cast is possible;
    // CLAUDE.md now rules Doom Mastery absent, so the cast is the only origin. It is inert here: no neighbour writes permanent Fantastic,
    // base flying/firebreath/ranged or a CC flag before a Chaos Channels request would read it,
    // except Destiny, and against Destiny the position is inert too: after it, spell 93 refuses
    // Destiny's permanent Fantastic; before it, Destiny's `RemoveNormalUniteffects` clears the
    // outcome's overland flag.
    // Among the three the order is this manifest's ruling: the first admitted outcome's flag
    // refuses the others through spell 93's calculated `SPTAlreadyHasBuff`.
    'ccDefense', 'ccFireBreath', 'ccFlight',
    'destiny', 'endurance', 'landLinking', 'bloodLust', 'spellLock',
    // C10.a.M. Haste takes an ordinary combat position: [77] is `CastingLocation=255` in base
    // CoM2 and 6 in Warlord, and both admit the combat arm, so neither build puts it in the
    // leading overland group. It is placed between True Sight and Bless, which is where
    // C10.a.D put it on the three DOS chains and where `buffs:haste:cast` sits relative to those
    // two in the chain manifests above. The placement is this manifest's own ruling, as its
    // neighbours' are - no source ranks one modern combat cast against another - and it is inert
    // against every request beside it, each writing a different `EncXxx` flag of the same layer.
    // C01.M.c. Magic Immunity [69] is `CastingLocation=2`, an ordinary combat request, and it
    // leads the combat group because its origin row is `immunities`, the rank the phase table
    // puts ahead of every `buffs` cast. Nothing beside it reads or writes `EncMagicImmunity`.
    'magicImmunity',
    'guardianWind', 'holyWeapon', 'resistElements', 'elementalArmor', 'trueSight', 'haste', 'focusMagic',
    // C10.d.M. Mystic Surge [94] is `CastingLocation=255`, an ordinary combat request, placed
    // after Focus Magic as on the CoM 1 chain. The position is this manifest's ruling. It is not
    // inert against the curses: its recalculation makes the unit Fantastic, which base CoM2
    // Shatter's group-16 term reads on the calculated record - the phase table's reason for
    // attempting every buff before any debuff.
    'mysticSurge',
    'bless', 'holyArmor', 'invulnerability', 'ironSkin', 'lionheart',
    // C01.M. Resist Magic joins the beneficial casts in both modern chains, and at the same
    // position in each: `spells.ini` [41] is `CastingLocation=2`, the legend's "same as 0", so it
    // is an ordinary combat request and not one of the leading overland group. Its origin row is
    // `buffs`, not the `immunities` rank Guardian Wind leads on. There are no DOS entries beside
    // these two - the key is offered on all five builds, but C01.D owns the DOS cell.
    'resistMagic',
    // C01.M.b. Invisibility, beside Resist Magic and for its reason: `spells.ini` [62] is
    // `CastingLocation=0` in both builds, an ordinary combat request rather than an overland one.
    'invisibility',
    'flameBlade', 'mislead', 'fear', 'immolation',
    // C02.M. Shatter is placed last, which is where C02.D put it on the three DOS chains and for
    // the same reason: its origin row is `debuffs`, the last rank the phase table offers a cast,
    // so a marked immunity or an identity-changing buff is already in place when the curse's own
    // admission runs. `[88]` is `CastingLocation=255`, combat only, so it is certainly no part of
    // the leading overland group. Nothing ranks it against `mislead`, the one other migrated
    // modern curse, or against the unmigrated ones that keep their flat placement.
    'shatter', 'weakness', 'blackSleep',
    // C03.M. Vertigo, Mind Storm and Warp Creature's three outcomes follow, all `CastingLocation=255`.
    // Their admissions read calculated Illusion and Magic Immunity, which every earlier request
    // that writes them (Undead, and Warlord's Hierophany) has already settled; none of the five
    // writes either field or another's flag, so their order among themselves is this manifest's
    // ruling and inert.
    'vertigo', 'mindStorm', 'warpAttack', 'warpDefense', 'warpResist']),
  // C11.M adds Warlord's Insulation and Transmute Equipment. Transmute Equipment joins the
  // leading overland group — `spells.ini` [264] is `CastingLocation=1`, overland only, like
  // Sanctify, Spirit Link and Apotheosis — and every overland request has to precede the combat
  // transition (`program.beforeRequest`). Insulation's `CastingLocation=0` admits either arm and
  // the combat one is modelled, so it takes the ordinary combat position among the `buffs`.
  // C12.M adds Rebuild [338], `CastingLocation=1`, to the leading overland group after
  // Transmute Equipment - the order `UnitCalcPre.CAS` visits the two permanent flags in. It is
  // inert against the others: its OLSpell arm writes EncRebuild, the Custom19 scalar, melee,
  // Defense, Armor Piercing and two immunities, none of which another overland request writes or
  // admits on (group 15's refusal reads permanent Fantastic, which Rebuild leaves alone).
  // C04.M. Chaos Channels' three outcome keys join the leading overland group after Spirit Link
  // and ahead of Apotheosis. Spirit Link is the one overland request here whose write changes
  // [93]'s admission: its OLSpell arm clears the permanent Fantastic that spell 93's
  // `SPTMustBeNormal` reads, so this order is the one in which a Fantastic card marking both
  // receives both. Warlord has no Doom Mastery creation argument for a leading position (its
  // creation hook writes a different record, D39, and Doom Mastery is ruled absent). Against Sanctify, Transmute Equipment, Rebuild,
  // Endurance, Spell Lock and Vampirism the position is inert, and a card marking Apotheosis
  // beside it is refused (`modernC04Refusals`). The order among the three is as on base CoM2.
  'com2_warlord_1.5.12.9': Object.freeze(['sanctify', 'spiritLink',
    'ccDefense', 'ccFireBreath', 'ccFlight',
    'destiny', 'transmuteEquipment', 'rebuild',
    // C09.b.M. Endurance joins the leading overland group for the same reason Transmute
    // Equipment is in it: `spells.ini` [123] is `CastingLocation=1`, overland only.
    'endurance', 'spellLock',
    // C06.M.d. Vampirism [257] is `CastingLocation=1`, overland only, so it joins the leading
    // overland group. Its position inside the group is this manifest's ruling: none of the other
    // overland requests reads or writes EncVampirism or EncUndead. It precedes the combat Undead
    // request, whose occupied-carrier refusal then reads the EncUndead OLSpell stored.
    'vampirism',
    // C01.M.c. Magic Immunity [69] is `CastingLocation=6` here, overland and combat, and takes the
    // combat arm; it leads the combat group for the reason given on the base CoM2 chain.
    'magicImmunity',
    'guardianWind', 'holyWeapon',
    // C10.a.M. Haste takes an ordinary combat position: [77] is `CastingLocation=255` in base
    // CoM2 and 6 in Warlord, and both admit the combat arm, so neither build puts it in the
    // leading overland group. It is placed between True Sight and Bless, which is where
    // C10.a.D put it on the three DOS chains and where `buffs:haste:cast` sits relative to those
    // two in the chain manifests above. The placement is this manifest's own ruling, as its
    // neighbours' are - no source ranks one modern combat cast against another - and it is inert
    // against every request beside it, each writing a different `EncXxx` flag of the same layer.
    'resistElements', 'elementalArmor', 'trueSight', 'haste', 'focusMagic',
    // C10.d.M. Mystic Surge, at the position and for the reason given on the base CoM2 chain.
    'mysticSurge',
    'bless', 'holyArmor', 'invulnerability',
    // C09.a.M. Iron Skin is the one of the physical three the modern engine compiles.
    'ironSkin',
    // C09.b.M. Lionheart is `CastingLocation=0`, so it takes the ordinary combat position.
    'lionheart',
    // C09.c.M. Nature Link is `spells.ini` [16] `CastingLocation=2` — the legend's "same as 0" —
    // so unlike base CoM2's overland-only Land Linking it is an ordinary combat request here.
    'landLinking',
    // C01.M. Resist Magic, at the ordinary combat position for the reason given on the base
    // CoM2 chain above: both builds ship the same `CastingLocation=2` row.
    'resistMagic',
    // C01.M.b. Invisibility, at the same position for the reason given on the base CoM2 chain.
    'invisibility',
    // C06.M.b. The UI key requests Warlord [237] Frenzy, not disabled [179]. It is a combat
    // group-1 source; UnitCalc.CAS derives literal EncBloodLust and combat-only No Heal later.
    'bloodLust', 'fieryFury', 'flameBlade', 'insulation',
    // C14.a. Shadow Strike [255] is `CastingLocation=0` and its combat arm is modelled, as
    // Insulation's is; Blaze of Glory [253] and Berserk [280] are 255, combat only. None is in
    // the leading overland group. Their order is this manifest's ruling and inert: each group-1
    // admission reads only its own flag's two layers, and each store writes a different flag.
    'shadowStrike', 'blazeOfGlory', 'berserkWarlord',
    // C14.b. Zeal [240] is 255, combat only; Venom [244] and Colossal Strength [246] are 0 with
    // their combat arm modelled. The order is this manifest's ruling and inert for C14.a's reason.
    'zeal', 'venom', 'colossalStrength',
    // C15. Divine Protection [278] is group 15, `CastingLocation=0`, combat arm modelled. The
    // position is this manifest's ruling: its admission reads its own flag's two layers and the
    // permanent Fantastic, which the overland Spirit Link (clear) and Destiny (set) requests of the
    // leading group write before it, and no combat request writes.
    'divineProtection',
    // C06.M.c. Revenant [256] (`CastingLocation=255`); its COSpell arm stores the permanent
    // EncUndead. Group 1 has no Undead refusal, so an innate Undead card still admits it.
    'revenant', 'teleporting', 'hierophany', 'soulFlay', 'mislead', 'fear', 'immolation', 'rust',
    // C02.M. Shatter last, for the reason given on the base CoM2 chain above. Warlord's record is
    // `[272]`, not `[88]`, but its `CastingLocation` is the same 255.
    'shatter', 'weakness', 'blackSleep',
    // C03.M, for the reason given on the base CoM2 chain above.
    'vertigo', 'mindStorm', 'warpAttack', 'warpDefense', 'warpResist']),
});
