// --- The overland unit-enchantment cast: target screen, picker and writer (MoM 1.31) ---
//
// `Reference docs/DOS reconstructed/overland.c`: the F404 section (the class-1/15 case of the
// overland cast routine 0xB29D4, the helper 0x986BD and the Chaos Channels routine 0xA4EEE), the
// F404b section (the picker 0x50200) and the F250.3 writer splice (0xB36D9..0xB3766). The cast is
// a request made before the combat loads (CLAUDE.md, *Architecture*; *Rulings*: a spell that can
// also be cast overland is modelled as an overland cast), and it is admitted through the human
// player's screen with the caster's side as the screen's player (CLAUDE.md, *Rulings*: the target
// screen): the routine's tests of whether its player argument is the human (`[bp+6] == 0`,
// 131:0xB3041, 0xB367B; 0xA4EF9, 0xA4FC4) take the human branch, and the picker's `g_BD8C` is the
// caster's player. The later reads of the caster's player (the common exit's scan, 0xB4832) use
// the side the card states.
//
// Not ported, and why nothing modelled depends on it:
//   - the routine's prologue and three pre-screen loops ([0xB29D4,0xB2C82), F404, *Context*).
//     They cancel the cast when another wizard's roll against its Suppress Magic, Tranquility or
//     Life Force succeeds; the overland-cast Ruling states the cast as stored on the persistent
//     record, and no card control states another wizard's overland enchantment;
//   - the picker's input loop and its redraws (F404b): the square the player clicks holds the
//     request's target, as the combat screen's does (`Combat_Spell_Target_Screen`);
//   - the screen's message and redraw calls on a refusal and after a pick (0x4A5D0, 0xB16B3,
//     0xB1A03, 0xB1D29, 0xB1D9F, 0xCF636, 0x08C3F, 0x06637, 0x065FE, 0x07CC2, 0x07CF0), whose
//     behaviour F404 does not reconstruct and which no ported routine reads back;
//   - the common exit's three clears of the caster's wizard words `0x9F18`, `0x9F1A`, `0x9F1C`
//     (131:0xB4886..0xB48B0), which F398 does not collate and no ported routine reads.
// A refusal re-picks (F404, *The class-1/15 human loop*); the player picks the request's target
// again or cancels, so a refused request writes nothing, and its outcome names the refusing site.

// --- unit_not_fantastic_or_undead_986BD(unit_idx) -- overland.c, section F404 ---
const unit_not_fantastic_or_undead_986BD = portRoutine('unit_not_fantastic_or_undead_986BD',
  (g, unit_idx) => {
    let result = 1;                                              // 131:0x986C5
    if ((dosUnitType(g, g._UNITS[unit_idx].type).Abilities & UA_FANTASTIC) // 131:0x986E1
        || (g._UNITS[unit_idx].mutations & UM_UNDEAD)) {         // 131:0x986F5
      result = 0;                                                // 131:0x986FC
    }
    return result;                                               // 131:0x986FE
  });

// --- Overland_Target_Picker(mode, ...) -- overland.c, section F404b ---
// Mode 0, the one both screen callers pass (131:0xB3074, 0xA4F56). The picker returns 1 with the
// clicked unit only when its `owner_idx` equals `g_BD8C` (131:0x50404..0x50430); a click on any
// other unit admits nothing, and the player cancels (131:0x50314). `screen_player` is `g_BD8C`
// (the target-screen Ruling). Returns `{ status, unit }`, and `refused` on a cancel.
const DOS_PICK_OWN_UNIT_STACK = 0;
const DOS_PICK_RESULT_CANCEL = 0;
const F404_STATUS_CHOSEN = 1;
const Overland_Target_Picker = portRoutine('Overland_Target_Picker',
  (g, mode, selected, screen_player) => {
    if (mode !== DOS_PICK_OWN_UNIT_STACK) {
      portNotPorted(`the overland picker's mode ${mode} (131:0x5041B..0x50AA4)`);
    }
    if (g._UNITS[selected].owner_idx !== screen_player) {        // 131:0x50404, 0x50419
      return { status: DOS_PICK_RESULT_CANCEL, refused: '131:0x50419' };
    }
    return { status: F404_STATUS_CHOSEN, unit: selected };       // 131:0x50430
  });

// The class-1/15 screen's tests after the own-mask test, in the routine's order
// (`Reference docs/DOS reconstructed/F404.target-screen.evidence.md`, *Tests
// per record*): the record, what is read, and the refusing site.
const F404_SCREEN_TESTS = Object.freeze([
  [SPELL_STONE_SKIN, (g, u) => g._UNITS[u].enchantments & UE_IRON_SKIN, '131:0xB311D'],
  [SPELL_RESIST_ELEMENTS, (g, u) => g._UNITS[u].enchantments & UE_ELEMENTAL_ARMOR, '131:0xB317A'],
  // Enchantment bit 0x20 is Wraith Form; its message names Magic Immunity (a game bug, kept).
  [SPELL_RESIST_MAGIC, (g, u) => g._UNITS[u].enchantments & UE_WRAITH_FORM, '131:0xB31D7'],
]);
const F404_SCREEN_TYPE_TESTS = Object.freeze([
  [SPELL_IMMOLATION, 'Attribs_2', USA2_IMMOLATION, '131:0xB32A4'],
  [SPELL_CLOAK_OF_FEAR, 'Attribs_2', USA2_CAUSE_FEAR, '131:0xB3303'],
  [SPELL_TRUE_SIGHT, 'Attribs_1', USA_IMMUNITY_ILLUSION, '131:0xB3362'],
  [SPELL_MAGIC_IMMUNITY, 'Attribs_1', USA_IMMUNITY_MAGIC, '131:0xB33C1'],
  [SPELL_PLANAR_TRAVEL, 'Abilities', UA_PLANE_SHIFT, '131:0xB3421'],
  [SPELL_INVISIBILITY, 'Abilities', UA_INVISIBILITY, '131:0xB3480'],
  [SPELL_WRAITH_FORM, 'Abilities', UA_NONCORPOREAL, '131:0xB34E0'],
  [SPELL_WIND_WALKING, 'Abilities', UA_WIND_WALKING, '131:0xB353F'],
  [SPELL_REGENERATION, 'Abilities', UA_REGENERATION, '131:0xB359E'],
]);

// --- OverlandCast_B29D4(player_idx) -- overland.c, section F404, and its common exit ---
// The class-1/15 case and the class-5 case's Chaos Channels call, for a request: `spell_idx` is
// the player word the routine loads (131:0xB2A03), `selected` the unit the player clicks, and
// `draw` the Chaos Channels face (`Apply_Chaos_Channels`). Returns `{ stored }` or `{ refused }`.
const OverlandCast_B29D4 = portRoutine('OverlandCast_B29D4',
  (g, spell_idx, selected, player_idx, draw) => {
    dosAssertBuild(g, 'OverlandCast_B29D4');
    const type = dosSpellField(g, spell_idx, 'type');            // 131:0xB2C82..0xB2CA0
    let status;
    let refused = null;
    let stored = false;
    if (type === SPELL_CLASS_UNIT_ENCHANTMENT || type === SPELL_CLASS_UNKNOWN_0F) { // 0xB3041
      const pick = Overland_Target_Picker(g, DOS_PICK_OWN_UNIT_STACK, selected, player_idx); // 0xB3077
      status = pick.status;                                      // 131:0xB307F
      if (status !== F404_STATUS_CHOSEN) {
        refused = pick.refused;
      } else {                                                   // 131:0xB3082
        const u = pick.unit;
        const unit = g._UNITS[u];
        const failed = [];
        if ((unit.enchantments & dosSpellField(g, spell_idx, 'effect_lo'))
            | ((unit.enchantments >>> 16) & dosSpellField(g, spell_idx, 'effect_hi'))) {
          failed.push('131:0xB30B5');                            // 131:0xB30B0, 0xB30B5
        }
        for (const [spell, test, site] of F404_SCREEN_TESTS) {
          if (spell_idx === spell && test(g, u)) failed.push(site);
        }
        if ((type === SPELL_CLASS_UNKNOWN_0F                     // 131:0xB3226
            || spell_idx === SPELL_CHAOS_CHANNELS)               // 131:0xB322D
            && unit_not_fantastic_or_undead_986BD(g, u) === 0) { // 131:0xB3235
          failed.push('131:0xB323B');
        }
        for (const [spell, field, bit, site] of F404_SCREEN_TYPE_TESTS) {
          if (spell_idx === spell && (dosUnitType(g, unit.type)[field] & bit)) failed.push(site);
        }
        if (spell_idx === SPELL_BLACK_CHANNELS                   // 131:0xB35DE
            && unit_not_fantastic_or_undead_986BD(g, u) === 0    // 131:0xB35E7
            && !(unit.mutations & UM_UNDEAD)) {                  // 131:0xB35FE
          failed.push('131:0xB35FE');
        }
        if (failed.length) {
          // 131:0xB364B..0xB3651: every failing test re-picks.
          refused = failed[0];
          status = DOS_PICK_RESULT_CANCEL;
        } else {
          // 131:0xB3681..0xB36D4: the human post-pick calls, then the writer.
          overland_writer_splice(g, spell_idx, u);
          stored = true;
        }
      }
    } else if (type === SPELL_CLASS_UNKNOWN_05 && spell_idx === SPELL_CHAOS_CHANNELS) { // 0xB4057
      const cast = ChaosChannels_A4EEE(g, player_idx, selected, draw); // 131:0xB405F
      status = cast.status;                                      // 131:0xB4065
      refused = cast.refused || null;
      stored = !refused;
    } else {
      portNotPorted(`the overland cast routine's class ${type} case for record ${spell_idx} `
        + '(131:0xB2CA0)');
    }
    // The common exit (131:0xB480C..0xB4885): with the status 1, a player other than the caster
    // whose Nature's Wrath byte (`Globals[8]`, DS 0xA354) is positive, and a Chaos or Death spell
    // (+0x17 2 or 4), the exit calls 0xA6061, which is not reconstructed.
    if (status === F404_STATUS_CHOSEN) {                         // 131:0xB480C
      let candidate = -1;
      for (let p = 0; p < g.DGROUP.num_players; p++) {           // 131:0xB4840..0xB4847
        if (g.players[p].Globals[OE_NATURES_WRATH] > 0           // 131:0xB481E..0xB483A
            && p !== player_idx) {                               // 131:0xB4832
          candidate = p;
        }
      }
      if (candidate >= 0) {                                      // 131:0xB4849..0xB484D
        const realm = dosSpellField(g, spell_idx, 'magic_realm');
        if (realm === sbr_Chaos || realm === sbr_Death) {        // 131:0xB484F..0xB4875
          portNotPorted("the overland cast exit's Nature's Wrath call 0xA6061 (131:0xB4880)");
        }
      }
    }
    return refused ? { refused } : { stored };
  });

// --- ChaosChannels_A4EEE(player_idx) -- overland.c, section F404 ---
// The screen for record 93 (131:0xA4EEE): a pick is refused, and re-picked, when the unit's type
// is Fantastic or its `mutations` carry a Chaos Channels outcome or Undead (0x3C). Returns
// `{ status }`, and `refused` when the pick is refused or the stated draw cannot be stored.
const DOS_CHAOS_CHANNELS_REFUSED_MUTATIONS = UM_CHAOS_CHANNELS_ARMOR | UM_CHAOS_CHANNELS_WINGS
  | UM_CHAOS_CHANNELS_BREATH | UM_UNDEAD;
const ChaosChannels_A4EEE = portRoutine('ChaosChannels_A4EEE',
  (g, player_idx, selected, draw) => {
    const pick = Overland_Target_Picker(g, DOS_PICK_OWN_UNIT_STACK, selected, player_idx); // 0xA4F59
    if (pick.status !== F404_STATUS_CHOSEN) return { status: pick.status, refused: pick.refused };
    const unit = g._UNITS[pick.unit];
    if (dosUnitType(g, unit.type).Abilities & UA_FANTASTIC) {    // 131:0xA4F82
      return { status: DOS_PICK_RESULT_CANCEL, refused: '131:0xA4F82' };
    }
    if (unit.mutations & DOS_CHAOS_CHANNELS_REFUSED_MUTATIONS) {  // 131:0xA4F9A
      return { status: DOS_PICK_RESULT_CANCEL, refused: '131:0xA4F9A' };
    }
    // 131:0xA4FC8..0xA503A: the human post-pick calls.
    const refused = Apply_Chaos_Channels(g, pick.unit, draw);    // 131:0xA5040, 0xA5044
    return refused ? { status: F404_STATUS_CHOSEN, refused }     // 131:0xA5048
      : { status: F404_STATUS_CHOSEN };
  });

// --- overland_writer_splice -- overland.c, section F250.3 ---
// The permanent writer (131:0xB36D9..0xB3766): the record's mask words ORed into the unit's
// `enchantments`, Heroism's level call, and Black Channels' Undead mutation.
const overland_writer_splice = portRoutine('overland_writer_splice', (g, spell_idx, unit_idx) => {
  const S = 'overland_writer_splice@mom131:';
  const unit = g._UNITS[unit_idx];
  const mask = (dosSpellField(g, spell_idx, 'effect_lo')
    | (dosSpellField(g, spell_idx, 'effect_hi') << 16)) >>> 0;   // 131:0xB36FE..0xB3710
  put(unit, 'enchantments', (unit.enchantments | mask) >>> 0, S + '0xB3718');
  if (spell_idx === SPELL_HEROISM) {                             // 131:0xB371C
    // The call's AX, stored as its low byte (131:0xB3725, 0xB3738).
    put(unit, 'Level', Calc_Unit_Level(g, unit_idx), S + '0xB3738');
  }
  if (spell_idx === SPELL_BLACK_CHANNELS) {                      // 131:0xB373C
    put(unit, 'mutations', unit.mutations | UM_UNDEAD, S + '0xB3762');
  }
});
