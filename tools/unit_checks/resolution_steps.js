// The MoM 1.31 attack calls the engine port publishes (`BU_ProcessAttack`,
// `Calculator/dos_attack.js`), and the refusal combat resolution reads off them.

'use strict';

const { assert, assertEqual, portClick131 } = require('./assertions');

// MoM 1.31's attack calls, as the engine port publishes them (`dosCombatUnitViews`,
// `Calculator/dos_run.js`): the figures `BU_ProcessAttack` rolls with, from the ported routine.
function runResolutionStepChecks(ctx) {
  const ranged = (aFields, bFields) => portClick131(ctx,
    { atk: 1, hp: 4, rtbType: 'missile', rtb: 4, ...aFields }, { hp: 4, ...bFields },
    { rangedCheck: true, rangedDist: '2' }).a.dos.calls.ranged;
  // 1.31 writes the blanket marker first (131:0x9A66E) and the Weapon Immunity one after it
  // (0x9A68C), so Weapon Immunity overwrites Missile Immunity and its floor of 10 stands.
  assertEqual(ranged({}, { def: 4, abilities: { missileImmunity: true, weaponImmunity: true } })
    .defense_special, 10, 'MoM 1.31: Weapon Immunity overwrites Missile Immunity');
  assertEqual(ranged({}, { def: 4, abilities: { missileImmunity: true } }).defense_special, 50,
    'MoM 1.31: Missile Immunity alone reaches the defense-special value');
  // Large Shield adds 2 before Armor Piercing halves, truncating (131:0x9A64F, 0x9A770).
  assertEqual(ranged({ abilities: { armorPiercing: true } },
    { def: 4, abilities: { largeShield: true } }).defense_special, 3,
  'MoM 1.31: Armor Piercing halves the Large Shield bonus with the base: trunc((4 + 2) / 2)');
  // The mask's second `/ 10` comparison is unsatisfiable, so Thrown never sets the Weapon bit
  // (131:0x99235).
  const thrown = portClick131(ctx, { atk: 1, hp: 4, rtbType: 'thrown', rtb: 4 },
    { hp: 4, def: 4, abilities: { weaponImmunity: true } }).a.dos.calls.shared;
  assertEqual(thrown.defense_special, 4, 'MoM 1.31: Thrown does not reach Weapon Immunity');
  // The melee To Hit takes the defender's To Block (131:0x99C21..0x99C41) and Invisibility's
  // -1 (131:0x99CC4); the counterattack is the defender's own call.
  const melee = portClick131(ctx, { atk: 1, hp: 4 },
    { hp: 4, abilities: { lucky: true, invisibility: true } });
  assertEqual(melee.a.dos.calls.melee.to_hit, -2,
    'MoM 1.31: the defender\'s Lucky To Block and Invisibility each cost the melee To Hit 1');
  assertEqual(melee.b.dos.calls.melee.counterattack_flag, 1,
    'MoM 1.31: the defender\'s melee call is its counterattack');

  // `Battle_Unit_Attack` refuses a shot `Check_Attack_Ranged` does not report visible
  // (131:0x9ADD0) before any attack call, and the refusal names the test: here Wall of Darkness
  // hides a defender inside the city from an attacker outside it (131:0x877EA..0x87809).
  const unseen = portClick131(ctx, { atk: 1, hp: 4, rtbType: 'missile', rtb: 4 },
    { hp: 4, cityPosition: 'wall' },
    { rangedCheck: true, rangedDist: '3', wallOfDarkness: true });
  assert(!unseen.a.dos.calls.ranged && unseen.a.dos.refusal
    && unseen.a.dos.refusal.test === 'Battle_Unit_Attack'
    && /Check_Attack_Ranged/.test(unseen.a.dos.refusal.message),
  'MoM 1.31: a shot Wall of Darkness hides is refused on Check_Attack_Ranged, with no call');
  const refused = ctx.resolveCombat(unseen.a, unseen.b,
    { version: 'mom_1.31', isRanged: true, wallOfFire: false });
  assert(refused.refusal === unseen.a.dos.refusal
    && refused.totalDmgToA.length === 1 && refused.totalDmgToB.length === 1,
  'MoM 1.31: the refused click publishes its refusal and no damage to either side');
  // An invisible defender two squares off, with no Illusion Immunity on the other side, is
  // hidden from the click's grid by the redraw (131:0x7BF54, 0x6D61B): its square keeps the
  // fill's 0xFE (131:0x6D56C), and the click handler stops before `Battle_Unit_Attack`.
  const hidden = portClick131(ctx, { atk: 1, hp: 4, rtbType: 'missile', rtb: 4 },
    { hp: 4, abilities: { invisibility: true } }, { rangedCheck: true, rangedDist: '2' });
  assert(!hidden.a.dos.calls.ranged && hidden.a.dos.refusal
    && hidden.a.dos.refusal.site === 'Combat_Click_Grid_Square@mom131:0x6D3C1'
    && /Image_Effect 5/.test(hidden.a.dos.refusal.message),
  'MoM 1.31: a click on a defender the redraw hides is refused at the grid, with no call');
  // The attacker's Illusion Immunity reveals the defender to the grid (131:0x7BEF2, 0x7BF1A)
  // and lets the shot through `Check_Attack_Ranged` (131:0x877AC).
  const seeing = portClick131(ctx,
    { atk: 1, hp: 4, rtbType: 'missile', rtb: 4, abilities: { illusionImmunity: true } },
    { hp: 4, abilities: { invisibility: true } }, { rangedCheck: true, rangedDist: '2' });
  assert(seeing.a.dos.calls.ranged && !seeing.a.dos.refusal,
    'MoM 1.31: Illusion Immunity lets the attacker shoot an invisible defender');
  // At adjacency the engine chooses the exchange, and the view names the statement that did.
  const adjacent = portClick131(ctx, { atk: 6, hp: 4, rtbType: 'missile', rtb: 2 }, { hp: 4 },
    { rangedCheck: true, rangedDist: '1' });
  assert(!adjacent.a.dos.exchange.ranged && adjacent.a.dos.calls.melee
    && adjacent.a.dos.exchange.site === 'Battle_Unit_Attack@mom131:0x9AE55',
  'MoM 1.31: a ranged click at adjacency is the melee exchange Battle_Unit_Attack chooses');
}

module.exports = { runResolutionStepChecks };
