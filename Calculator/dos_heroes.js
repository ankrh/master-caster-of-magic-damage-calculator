// MoM 1.31 hero starting state. The immutable MAGIC.EXE table and accepted draw transitions
// are reconstructed in Reference docs/DOS reconstructed/hero_init.c. A card states the final
// random outcome; no RNG seed, draw probability, equipment or unused retained byte is invented.

// The native base-XP bands are already consumed by Calc_Unit_Level (unitcalc.c, F486).
// ENGINE-CLAIM[heroRankStartingState]
// PROVENANCE[heroRankStartingState]: VERIFIED versions=mom_1.31; sources=TABLE=Reference docs/DOS reconstructed/hero_init.c@span:11:709ba270a0d13fa62315ed7f | Reference docs/DOS reconstructed/hero_init.c@span:11:cab12e87b47037824de49b65 | Reference docs/DOS reconstructed/unitcalc.c@span:8:afeef021b53bc6f3027dd609
const DOS_HERO_RANKS = Object.freeze([
  ['hero', 'Hero'], ['myrmidon', 'Myrmidon'], ['captain', 'Captain'],
  ['commander', 'Commander'], ['champion', 'Champion'], ['lord', 'Lord'],
  ['grand_lord', 'Grand Lord'], ['super_hero', 'Super Hero'], ['demigod', 'Demi-God'],
].map(([id, label], level) => Object.freeze({ id, label, level,
  xp: DOS_TBL_EXPERIENCE['mom_1.31'][level] })));

// ENGINE-CLAIM[heroTalentTooltips]
// PROVENANCE[heroTalentTooltips]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/unitcalc.c@span:19:a83a69595e12e8ead794af5f | Reference docs/DOS reconstructed/unitcalc.c@span:29:d668ec3b5679aa3975f5a496 | Reference docs/DOS reconstructed/unitcalc.c@span:16:051c05a8b71da49f707a6702 | Reference docs/DOS reconstructed/unitcalc.c@span:21:28e86a1fcb3997ce6456fea4 | Reference docs/DOS reconstructed/unitcalc.c@span:26:bdd5381b7eb0e71abd8e68ca | Reference docs/DOS reconstructed/unitcalc.c@span:36:97f80c7d68f359ed5a8d030d | Reference docs/DOS reconstructed/unitcalc.c@span:22:c19db6c807806a57198a556d | Reference docs/DOS reconstructed/unitcalc.c@span:27:bbf75e252540096b897ea713 | Reference docs/DOS reconstructed/unitcalc.c@span:32:9e155c400dbe87e32f750c81 | Reference docs/DOS reconstructed/combat.c@span:39:0441b7aa1c947fa8f579103f | Reference docs/DOS reconstructed/combat.c@span:10:02d283b80305b6ea93d014a3 | Reference docs/DOS reconstructed/combat.c@span:12:301fb2a357f43bdd14a845ea
// Native physical ability masks and labels: hero_init.c's hero_label_rows.
// ENGINE-CLAIM[heroTalentVocabulary]
// PROVENANCE[heroTalentVocabulary]: VERIFIED versions=mom_1.31; sources=TABLE=Reference docs/DOS reconstructed/hero_init.c@span:25:50eb7f07efd1e03424f42e77 | Reference docs/DOS reconstructed/hero_init.c@span:10:cfce49c2bb0c6eaa876fabbc
const DOS_HERO_TALENTS = Object.freeze([
  ['leadership', 'Leadership', HA_LEADERSHIP, HA_SUPER_LEADERSHIP,
    "Adds its side's Leadership bonus to eligible melee and nonmagic ranged attacks, including this hero's."],
  ['legendary', 'Legendary', 0x00000008, 0x00000010,
    'This talent does not change the modeled combat click.'],
  ['armsmaster', 'Armsmaster', 0x00000200, 0x00000400,
    'This talent does not change the modeled combat click.'],
  ['blademaster', 'Blademaster', HA_BLADEMASTER, HA_SUPER_BLADEMASTER,
    'Raises the hero\'s shared To Hit with rank, including ranged attacks.'],
  ['might', 'Might', HA_MIGHT, HA_SUPER_MIGHT, 'Raises melee attack with hero rank.'],
  ['constitution', 'Constitution', HA_CONSTITUTION, HA_SUPER_CONSTITUTION,
    'Raises hit points with hero rank. Super Constitution uses the larger bonus.'],
  ['arcanePower', 'Arcane Power', HA_ARCANE_POWER, HA_SUPER_ARCANE_POWER,
    'Raises magic ranged attack with hero rank. It changes no physical ranged attack.'],
  ['prayerMaster', 'Prayermaster', HA_PRAYERMASTER, HA_SUPER_PRAYERMASTER,
    "Supplies its side's resistance bonus, including to this hero."],
  ['noble', 'Noble', HA_NOBLE, 0,
    'This talent does not change the modeled combat click.'],
  ['charmed', 'Charmed', HA_CHARMED, 0,
    'Hero talent: adds +30 Resistance to every resistance roll.\nConditional realm bonuses are added afterward.\nDoes not change displayed Resistance.'],
  ['lucky', 'Lucky', HA_LUCKY, 0, null],
  ['agility', 'Agility', HA_AGILITY, HA_SUPER_AGILITY,
    'Raises defense with hero rank. Super Agility uses the larger bonus.'],
  ['sage', 'Sage', 0x00200000, 0x00400000,
    'This talent does not change the modeled combat click.'],
].map(([id, label, normal, superMask, tooltip]) => Object.freeze({
  id, label, superLabel: superMask ? `Super ${label}` : null, normal, super: superMask, tooltip,
})));

const DOS_HERO_CASTING_TOOLTIP = 'Determines the hero\'s starting mana for magical ranged attacks. Hero rank also affects that pool.';

// MAGIC.EXE file [0x27AE0,0x27D56), eighteen-byte native rows. Words after CastingSkill
// initialize bytes +7..+A, which the modeled combat path does not read.
// ENGINE-CLAIM[heroNativeTemplates]
// PROVENANCE[heroNativeTemplates]: VERIFIED versions=mom_1.31; sources=TABLE=Reference docs/DOS reconstructed/hero_init.c@span:37:db385faf590a8c9724dd11ff | Reference docs/DOS reconstructed/hero_init.c@span:40:f0957da00c011197b3f42b75 | Reference docs/DOS reconstructed/hero_init.c@span:21:9a5863f28579719269130aac
const DOS_HERO_TEMPLATES = Object.freeze([
  [0,0,0x1000,0x0000,0,0x00,0x00,0x00,0x00],
  [0,0,0x8000,0x0000,0,0x00,0x00,0x00,0x00],
  [0,1,0x0000,0x0020,2,0x2A,0x30,0x00,0x00],
  [0,0,0x0000,0x2000,0,0x00,0x00,0x00,0x00],
  [0,0,0x0000,0x0000,1,0x02,0x00,0x00,0x00],
  [0,0,0x0001,0x4000,1,0x2E,0x35,0x00,0x00],
  [1,0,0x0000,0x0000,0,0x00,0x00,0x00,0x00],
  [1,1,0x0000,0x4000,2,0x7D,0x00,0x00,0x00],
  [1,0,0x0040,0x4000,0,0x00,0x00,0x00,0x00],
  [0,0,0x0000,0xD000,0,0x00,0x00,0x00,0x00],
  [0,0,0x0000,0x0000,2,0x0D,0x16,0x05,0x00],
  [1,0,0x0000,0x0400,0,0x00,0x00,0x00,0x00],
  [1,2,0x0000,0x0000,1,0x56,0x58,0x5E,0x00],
  [1,1,0x0000,0x0004,3,0x53,0x60,0x5A,0x6D],
  [1,0,0x0040,0x0000,0,0x00,0x00,0x00,0x00],
  [1,1,0x0000,0x0000,2,0x2F,0x2C,0x00,0x00],
  [0,0,0x8000,0x0000,1,0x02,0x07,0x00,0x00],
  [2,0,0x8000,0x0000,0,0x00,0x00,0x00,0x00],
  [2,1,0x0000,0x5000,3,0xA9,0xAA,0xAE,0xAC],
  [2,2,0x0000,0x0000,1,0x00,0x00,0x00,0x00],
  [2,0,0x0040,0x0000,0,0x00,0x00,0x00,0x00],
  [1,0,0x0011,0x0000,0,0x00,0x00,0x00,0x00],
  [1,0,0x8040,0x5000,0,0x00,0x00,0x00,0x00],
  [1,1,0x0000,0x0000,5,0x5B,0x65,0x68,0x00],
  [5,2,0x0000,0x0000,1,0x00,0x00,0x00,0x00],
  [2,1,0x0000,0x4000,3,0x32,0x35,0x43,0x00],
  [1,0,0x9209,0x0000,0,0x00,0x00,0x00,0x00],
  [0,0,0x0000,0x7204,4,0x86,0x7D,0x8C,0x96],
  [1,0,0x0008,0x0101,0,0x00,0x00,0x00,0x00],
  [1,0,0x9048,0x0000,0,0x00,0x00,0x00,0x00],
  [3,2,0x0040,0x4000,1,0x29,0x38,0x00,0x00],
  [1,0,0x1012,0x2000,0,0x00,0x00,0x00,0x00],
  [2,1,0x0000,0x0004,4,0xA2,0xA5,0xC3,0xB6],
  [3,2,0x1000,0x0004,3,0x00,0x00,0x00,0x00],
  [2,2,0x1002,0x0101,5,0x80,0x7D,0x7E,0x8D],
].map(row => Object.freeze(row)));

function dosHeroTemplate(type) {
  if (!Number.isInteger(type) || !DOS_HERO_TEMPLATES[type]) {
    throw new Error(`dosHeroTemplate: ${JSON.stringify(type)} is not a native hero type 0..34.`);
  }
  return DOS_HERO_TEMPLATES[type];
}

function dosHeroTalentTier(abilities, talent) {
  return talent.super && (abilities & talent.super) ? 2 : abilities & talent.normal ? 1 : 0;
}

function dosHeroProfile(type) {
  const [count, selector, w2, w4, casting] = dosHeroTemplate(type);
  const abilities = (w2 | (w4 << 16)) >>> 0;
  const talents = Object.fromEntries(DOS_HERO_TALENTS.map(t => [t.id, dosHeroTalentTier(abilities, t)]));
  return { type, talents, casting, count, selector, abilities };
}

// One attempt in MAGIC's initializer. Rejected attempts are graph self-edges and need no
// enumeration. Both counters fall for every admitted operation; case 11 also reaches case 12.
// ENGINE-CLAIM[heroNativeDrawOutcome]
// PROVENANCE[heroNativeDrawOutcome]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/hero_init.c@span:11:8632a643f7ed8d65893af7c3 | Reference docs/DOS reconstructed/hero_init.c@span:40:f0957da00c011197b3f42b75 | Reference docs/DOS reconstructed/hero_init.c@span:37:00bad2b9473f0b0a3bf03961 | Reference docs/DOS reconstructed/hero_init.c@span:37:f2c7b0d691510b9205ed4f14 | Reference docs/DOS reconstructed/hero_init.c@span:34:abea9e387c5267c3aebdc950
function dosHeroDrawTransition(type, node, choice, row) {
  const n = { ...node };
  const spend = () => { n.a--; n.b--; };
  const promote = (normal, upper) => {
    n.bits = ((n.bits & normal) ? (n.bits ^ normal) | upper : n.bits | normal) >>> 0;
    spend();
  };
  const talent = DOS_HERO_TALENTS;
  if (choice >= 0 && choice <= 5) {
    const t = talent[choice];
    if (!(n.bits & t.super) && n.a > 0) promote(t.normal, t.super);
  } else if (choice === 6) {
    if (!(n.bits & HA_SUPER_ARCANE_POWER) && n.b > 0 && type !== 31) {
      const ranged = row.ranged_type;
      if ((n.bits & HA_ARCANE_POWER) && ranged >= 31 && ranged <= 38) {
        n.bits = ((n.bits ^ HA_ARCANE_POWER) | HA_SUPER_ARCANE_POWER) >>> 0;
      } else n.bits = (n.bits | HA_ARCANE_POWER) >>> 0;
      spend();
    }
  } else if (choice === 7) {
    if (!(n.bits & HA_SUPER_PRAYERMASTER) && n.b > 0) promote(HA_PRAYERMASTER, HA_SUPER_PRAYERMASTER);
  } else if (choice === 8) {
    if (n.b > 0) { n.skill++; spend(); }
  } else if (choice === 9) {
    if (!(n.bits & HA_NOBLE) && type !== 34) { n.bits = (n.bits | HA_NOBLE) >>> 0; spend(); }
  } else if (choice === 10) {
    if (!(n.bits & HA_CHARMED) && !(row.Attribs_1 & USA_IMMUNITY_MAGIC)) {
      n.bits = (n.bits | HA_CHARMED) >>> 0; spend();
    }
  } else if (choice === 11 || choice === 12) {
    if (choice === 11 && !(n.bits & HA_LUCKY)) { n.bits = (n.bits | HA_LUCKY) >>> 0; spend(); }
    if (!(n.bits & HA_SUPER_AGILITY) && n.a > 0) promote(HA_AGILITY, HA_SUPER_AGILITY);
  } else if (choice === 13) {
    const t = talent[12];
    if (!(n.bits & t.super) && n.b > 0) promote(t.normal, t.super);
  } else throw new Error(`dosHeroDrawTransition: draw ${choice} is outside 0..13.`);
  return n;
}

const DOS_HERO_OUTCOMES = new Map();
function dosHeroOutcomes(type) {
  if (DOS_HERO_OUTCOMES.has(type)) return DOS_HERO_OUTCOMES.get(type);
  const p = dosHeroProfile(type);
  const row = dosUnitTypeTable('mom_1.31').rows[type];
  const start = { a: p.selector === 1 ? 0 : p.count, b: p.selector === 0 ? 0 : p.count,
    bits: p.abilities, skill: p.casting };
  const key = n => `${n.a}/${n.b}/${n.bits}/${n.skill}`;
  const queue = [start], visited = new Set([key(start)]), terminal = new Map();
  for (let i = 0; i < queue.length; i++) {
    const n = queue[i];
    if (n.a <= 0 && n.b <= 0) { terminal.set(`${n.bits}/${n.skill}`, n); continue; }
    for (let choice = 0; choice < 14; choice++) {
      const next = dosHeroDrawTransition(type, n, choice, row);
      const k = key(next);
      if (!visited.has(k)) { visited.add(k); queue.push(next); }
    }
  }
  const outcomes = Array.from(terminal.values());
  DOS_HERO_OUTCOMES.set(type, outcomes);
  return outcomes;
}

// Options project complete native outcomes one control at a time. Their combination is still
// checked below: separate options do not grant additional native random selections.
function dosHeroTalentOptions(type) {
  const p = dosHeroProfile(type), outcomes = dosHeroOutcomes(type);
  const options = DOS_HERO_TALENTS.map(t => {
    const fixed = p.talents[t.id];
    const tiers = new Set([0, ...outcomes.map(n => dosHeroTalentTier(n.bits, t) - fixed)]);
    return { id: t.id, label: t.label, tooltip: t.tooltip, options: Array.from(tiers).sort((a, b) => a - b)
      .map(extra => [extra, extra === 0 ? 'None' : fixed + extra === 2 ? t.superLabel : t.label]) };
  }).filter(t => t.options.length > 1);
  const casting = new Set([0, ...outcomes.map(n => n.skill - p.casting)]);
  if (casting.size > 1) options.push({ id: 'casting', label: 'Caster',
    tooltip: DOS_HERO_CASTING_TOOLTIP,
    options: Array.from(casting).sort((a, b) => a - b).map(n => [n, n === 0 ? 'None' : `+${n}`]) });
  return options;
}

function dosHeroResolve(type, state) {
  const p = dosHeroProfile(type);
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    throw new Error('dosHeroResolve: a hero card must state its rank and extra talents.');
  }
  const rank = DOS_HERO_RANKS.find(r => r.id === state.rank);
  if (!rank) throw new Error(`dosHeroResolve: unknown hero rank ${JSON.stringify(state.rank)}.`);
  const extras = state.extraTalents;
  if (!extras || typeof extras !== 'object' || Array.isArray(extras)) {
    throw new Error('dosHeroResolve: extraTalents must be a talent-to-increment map.');
  }
  for (const [id, value] of Object.entries(extras)) {
    if (id !== 'casting' && !DOS_HERO_TALENTS.some(t => t.id === id)) {
      throw new Error(`dosHeroResolve: unknown extra talent ${JSON.stringify(id)}.`);
    }
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`dosHeroResolve: ${id} extra ${JSON.stringify(value)} is not a nonnegative integer.`);
    }
  }
  let abilities = p.abilities;
  for (const t of DOS_HERO_TALENTS) {
    const tier = p.talents[t.id] + (extras[t.id] || 0);
    if (tier > (t.super ? 2 : 1)) {
      return { supported: false, reason: `Extra ${t.label} goes past the talent's highest tier` };
    }
    abilities = ((abilities & ~(t.normal | t.super)) | (tier === 2 ? t.super : tier === 1 ? t.normal : 0)) >>> 0;
  }
  const CastingSkill = p.casting + (extras.casting || 0);
  const legal = dosHeroOutcomes(type).some(n => n.bits === abilities && n.skill === CastingSkill);
  // Without the extra talent controls (`heroTalentControlsOffered`, `ability_gating.js`) no pick
  // is stated, so the reason names the hero's random picks rather than a combination.
  if (!legal) return { supported: false,
    reason: heroTalentControlsOffered('mom_1.31')
      ? `Hero talents: the game's ${p.count === 1 ? 'random talent pick' : `${p.count} random talent picks`} for this hero cannot produce this combination`
      : "Hero talents: this hero's random talent picks are not supported yet" };
  return { supported: true, rank, abilities, CastingSkill };
}
