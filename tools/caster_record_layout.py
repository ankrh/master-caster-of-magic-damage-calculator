"""Delphi-aligned byte layouts for Caster.exe's records, from the CAS headers.

Lays out `unitT`, `WizardT`, `CityT`, `GameDataType`, `CombatdataT` and the records they contain
from the declarations in `Reference docs/Script source/CAS reference/Typedec.pas` under Delphi's
default alignment, giving offset -> field-name maps for `annotate_caster_disasm.py` and
`caster_oracle.py`.

Run with no arguments to self-test against the executable:

    caster_record_layout.py

`*_COMPILED` hold the member offsets, and `COMPILED_SIZES` the sizes, of the executable's own TD32
type records (`Caster binary/F827.evidence.md`, `Caster binary/F852.evidence.md`). Every record
laid out here computes to its compiled size, and every member offset listed is reproduced.
`unitT` is also checked against 39 offsets read from code.

`WizardT` is the declared record unchanged: `GameDataType` puts `Wizards: array[0..13] of WizardT`
at `GD + GD_WIZARDS` (+8, after seven byte fields), so wizard w is at
`GD + GD_WIZARDS + w * WIZARD_SIZE`.
"""

# (name, kind, count) -- kind drives size/alignment; R is Delphi's 8-byte `real`
B, W, D, R = 1, 2, 4, 8
WIZARD_SIZE = 0x32997 * 8

ITEMT = [
    ('name', 'str30', 1), ('spellcharge', D, 1), ('chargeamount', D, 1),
    ('it', D, 1), ('icon', D, 1), ('named', B, 1),
    ('powers', B, 150), ('PLACEHOLDER', B, 44),
]

ATTACKFLAGS = [
    ('doom', B, 1), ('illusion', B, 1), ('supernatural', B, 1),
    ('armorpiercing', B, 1), ('mysticsurge', B, 1),
    ('lifesteal', B, 1), ('poison', B, 1), ('destruction', B, 1),
    ('stoningtouch', B, 1), ('deathtouch', B, 1), ('exorcise', B, 1),
    ('lifestealvalue', D, 1), ('poisonvalue', D, 1), ('destructionvalue', D, 1),
    ('stoningtouchvalue', D, 1), ('deathtouchvalue', D, 1), ('exorcisevalue', D, 1),
    ('placeholder', D, 10),
]

UNITT = [
    ('name', 'str30', 1),
    ('attack', D, 1), ('ranged', D, 1), ('rangedtype', D, 1), ('thrown', D, 1),
    ('firebreath', D, 1), ('lightningbreath', D, 1),
    ('deathgaze', D, 1), ('stoninggaze', D, 1), ('doomgaze', D, 1),
    ('maxammo', D, 1), ('ammo', D, 1),
    ('hitchance', D, 1), ('defendchance', D, 1),
    ('hitchancethrown', D, 1), ('hitchancebreath', D, 1),
    ('hitchancemelee', D, 1), ('hitchanceranged', D, 1),
    ('defense', D, 1), ('resistance', D, 1),
    ('expvalue', D, 1), ('goldupkeep', D, 1), ('manaupkeep', D, 1),
    ('foodupkeep', D, 1), ('race', D, 1), ('hp', D, 1), ('scouting', D, 1),
    ('figures', D, 1), ('roadbuilding', D, 1), ('savemodifier', D, 1),
    ('rqbuilding', D, 3), ('famerequirement', D, 1), ('laircost', D, 1),
    ('productioncost', D, 1),
    ('aigroupingpriority', D, 1), ('aiproductionpriority', D, 1),
    ('aigarrisonpriority', D, 1), ('sound', W, 1),
    ('Sailing', B, 1), ('Waterwalking', B, 1), ('flying', B, 1),
    ('teleporting', B, 1), ('forester', B, 1), ('mountaineer', B, 1),
    ('merging', B, 1),
    ('Fireimmunity', B, 1), ('stoningimmunity', B, 1), ('missileImmunity', B, 1),
    ('illusionimmunity', B, 1), ('coldimmunity', B, 1), ('magicimmunity', B, 1),
    ('deathimmunity', B, 1), ('poisonimmunity', B, 1), ('weaponimmunity', B, 1),
    ('transport', B, 1), ('Lucky', B, 1),
    ('Displayrace', B, 1), ('immolation', B, 1), ('fear', B, 1),
    ('Fantastic', B, 1), ('LargeShield', B, 1), ('Planeshifting', B, 1),
    ('wallcrusher', B, 1), ('healer', B, 1), ('createoutpost', B, 1),
    ('invisible', B, 1), ('createundead', B, 1),
    ('longrange', B, 1), ('quickcasting', B, 1), ('meld', B, 1),
    ('noncorporeal', B, 1), ('windwalking', B, 1), ('purify', B, 1),
    ('negatefirststrike', B, 1),
    ('firststrike', B, 1), ('lightningresist', B, 1), ('healingaura', B, 1),
    ('bloodsucker', B, 1),
    ('ishero', B, 1),
    ('equip', 'ItemT', 3),
    ('Spellability', W, 1), ('maxcharges', B, 1), ('chargesleft', B, 1),
    ('ResistToAll', B, 1), ('HolyBonus', B, 1), ('regeneration', B, 1),
    ('attackflags', 'AttackFlagsT', 1), ('meleeflags', 'AttackFlagsT', 1),
    ('rangedflags', 'AttackFlagsT', 1),
    ('overlandx', D, 1), ('overlandy', D, 1),
    ('otherplanex', D, 1), ('otherplaney', D, 1),
    ('overlandtox', D, 1), ('overlandtoy', D, 1),
    ('combattox', D, 1), ('combattoy', D, 1),
    ('disembarktox', D, 1), ('disembarktoy', D, 1),
    ('settlertox', D, 1), ('settlertoy', D, 1),
    ('plane', D, 1),
    ('overlandmaxmoves', D, 1), ('overlandmovesleft', D, 1),
    ('cox', D, 1), ('coy', D, 1), ('unused1', D, 1),
    ('unused2', B, 1), ('unused3', B, 1), ('unused4', B, 1), ('unused5', B, 1),
    ('combatmaxmoves', W, 1), ('combatmovesleft', W, 1),
    ('overlandcommand', B, 1), ('level', B, 1), ('experience', W, 1),
    ('Totaldamage', W, 1), ('Irrecoverabledamage', W, 1),
    ('Undeaddamage', W, 1), ('Overdamage', W, 1),
    ('foughtalready', B, 1),
    ('EnchantmentFlags', B, 100), ('OverlandEnchantmentFlags', B, 100),
    ('CombatEnchantmentFlags', B, 100), ('ItemEnchantmentFlags', B, 100),
    ('owner', B, 1), ('combatattacksdone', B, 1), ('PandoraBoxBudget', W, 1),
    ('dead', B, 1), ('fleeing', B, 1), ('undeaded', B, 1),
    ('irrecoverable', B, 1), ('incombat', B, 1),
    ('bonushp', W, 1), ('goldhp', W, 1), ('maxmp', W, 1), ('mp', W, 1),
    ('suppression', W, 1), ('unittype', W, 1), ('herotype', W, 1),
    ('webleft', B, 1), ('confusioneffect', B, 1),
    ('combatsummoned', B, 1), ('laircontent', B, 1), ('stasisnextturn', B, 1),
    ('ainotdone', B, 1), ('AIstayBehindWalls', B, 1), ('Aicombatwaiting', B, 1),
    ('Neutrallock', B, 1),
    ('attackbonus', W, 1), ('defensebonus', W, 1), ('resistancebonus', W, 1),
    ('rangedbonus', W, 1),
    ('attackpenal', W, 1), ('defensepenal', W, 1), ('resistancepenal', W, 1),
    ('rangedpenal', W, 1),
    ('stopmove', B, 1),
    ('egoism', B, 1), ('darkforce', B, 1), ('amplifier', B, 1), ('stealth', B, 1),
    ('custom', D, 20),
    ('ignorepact', B, 1), ('multihead', B, 1), ('createpower', B, 1),
    ('lairinvalid', B, 1), ('rampageinvalid', B, 1),
    ('counterimmunity', B, 1), ('nohealing', B, 1),
    ('eotheal', B, 1), ('eothealperc', B, 1),
    ('PLACEHOLDER', B, 86),
]

SUB = {'ItemT': ITEMT, 'AttackFlagsT': ATTACKFLAGS, 'unitT': UNITT}

# `CityT`, as `Typedec.pas` declares it. `Scoutedby` is `array[0..MaxMaxwizards]`, so its element k
# is at offset + k; every other array is 1-based.
CITYT = [
    ('Name', 'str30', 1), ('Race', B, 1), ('plane', B, 1), ('Owner', B, 1),
    ('x', W, 1), ('y', W, 1), ('Population', W, 1), ('Farmers', B, 1),
    ('Soldbuilding', B, 1), ('Razing', B, 1), ('Scoutedby', B, 14),
    ('Queue', W, 100), ('Queuecount', B, 1), ('ProductionDone', D, 1),
    ('Buildings', B, 100), ('Enchantments', B, 100),
    ('Aidraftcounter', W, 1), ('AIneedtosummon', B, 1), ('RallyX', W, 1), ('RallyY', W, 1),
    ('new', B, 1), ('AutoBuy', B, 100), ('Housingtradeloop', B, 1),
    ('Custom', D, 100), ('PLACEHOLDER', B, 999),
]
SUB['CityT'] = CITYT
CITY_SIZE = 0xF7 * 8
# Signedness (Typedec.pas `CityT`): every D is `integer`, every W `smallint` except `Population :
# word`; a B is `boolean` or `byte` except these `shortint` fields.
CITYT_SHORTINT = {'Race', 'plane', 'Owner', 'Farmers', 'Queuecount', 'Buildings', 'Enchantments'}
CITYT_WORD = {'Population'}
# The compiled layout: member offsets of `CityT`'s TD32 field list (type 0x119A9, under structure
# 0x119A8 `@$xp$13Typedec@CityT`, size $7B8), `Caster binary/F827.evidence.md`.
CITYT_COMPILED = {
    'Name': 0x0, 'Race': 0x1F, 'plane': 0x20, 'Owner': 0x21, 'x': 0x22, 'y': 0x24,
    'Population': 0x26, 'Farmers': 0x28, 'Soldbuilding': 0x29, 'Razing': 0x2A,
    'Scoutedby': 0x2B, 'Queue': 0x3A, 'Queuecount': 0x102, 'ProductionDone': 0x104,
    'Buildings': 0x108, 'Enchantments': 0x16C, 'Aidraftcounter': 0x1D0,
    'AIneedtosummon': 0x1D2, 'RallyX': 0x1D4, 'RallyY': 0x1D6, 'new': 0x1D8,
    'AutoBuy': 0x1D9, 'Housingtradeloop': 0x23D, 'Custom': 0x240, 'PLACEHOLDER': 0x3D0,
}

# Signedness, which the B/W/D kinds above do not carry (Typedec.pas `unitT`): every D is
# `integer` and every W `smallint` except `sound : word`; a B is `boolean` or `byte` except these
# `shortint` fields.
UNITT_SHORTINT = {'maxcharges', 'chargesleft', 'ResistToAll', 'HolyBonus', 'regeneration',
                  'unused2', 'unused3', 'unused4', 'unused5',
                  'overlandcommand', 'level', 'owner', 'combatattacksdone', 'webleft',
                  'confusioneffect', 'Neutrallock', 'eotheal', 'eothealperc'}
UNITT_WORD = {'sound'}


def measure(fields):
    """-> (size, align, [(path, offset, elemsize, count)]) for one record."""
    off, maxalign, flat = 0, 1, []
    for name, kind, count in fields:
        if kind == 'str30':
            esize, ealign, inner = 31, 1, None
        elif kind in SUB:
            esize, ealign, inner = measure(SUB[kind])[:2] + (SUB[kind],)
        else:
            esize = ealign = kind
            inner = None
        maxalign = max(maxalign, ealign)
        off += (-off) % ealign
        flat.append((name, off, esize, count, inner))
        off += esize * count
    off += (-off) % maxalign
    return off, maxalign, flat


def offsets(fields):
    """Top-level member name -> offset, without expanding sub-records."""
    return {name: off for name, off, _es, _c, _in in measure(fields)[2]}


# The arrays of sub-records whose first index is 0 (the declarations below).
ZERO_BASED = {'Diplomacy'}


def flatten(fields, prefix='', base=0, out=None):
    out = [] if out is None else out
    _size, _al, flat = measure(fields)
    for name, off, esize, count, inner in flat:
        a = base + off
        if inner is not None:
            first = 0 if name in ZERO_BASED else 1
            for k in range(count):
                flatten(inner, f'{prefix}{name}[{k+first}].' if count > 1 else f'{prefix}{name}.',
                        a + k * esize, out)
        else:
            out.append((f'{prefix}{name}', a, esize, count))
    return out


# ---------------------------------------------------------------- WizardT ---
DIPLOMACY = [
    ('Hostility', D, 1), ('HostilityTimer', D, 1), ('StartingRelation', D, 1),
    ('Relation', D, 1), ('HiddenRelation', D, 1),
    ('HistiRelation', D, 10001),
    ('PeaceCounter', D, 1), ('TreatyCounter', D, 1), ('NoComplainCounter', D, 1),
    ('Treaty', D, 1), ('Contact', B, 1), ('Greeting', B, 1),
    ('TreatyInt', D, 1), ('PeaceInt', D, 1), ('TradeInt', D, 1),
    ('ReactionStrength', D, 1), ('ReactionType', D, 1),
    ('ReactionParam1', D, 1), ('ReactionParam2', D, 1),
    ('LastBrokenTreaty', D, 1), ('RejectOfferType', D, 1),
    ('RejectOfferParam1', D, 1), ('RejectOfferParam2', D, 1),
    ('LastSpellTributed', D, 1), ('WarningCounter', D, 1),
    ('Escalatedwarning', B, 1), ('SpellTradeList', D, 4), ('PactWarnings', D, 1),
    ('LootedSpell', B, 1), ('Extortedspell', B, 1), ('WarStarted', B, 1),
    ('EscalationBrokenTreaty', B, 1), ('PLACEHOLDER', B, 148),
]

# `Diplomacy` is `array[0..maxmaxwizards]`; every other array is 1-based except the
# `array[0..maxturns]` Historian* rows.
WIZARDT = [
    ('Books', D, 5), ('Retorts', B, 18), ('Name', 'str30', 1),
    ('Portrait', D, 1), ('Personality', D, 1), ('Objective', D, 1),
    ('PrimaryRealm', D, 1), ('FortressCity', D, 1), ('CircleCity', D, 1),
    ('banished', B, 1), ('defeated', B, 1), ('Treecast', B, 1),
    ('StartingRace', D, 1), ('Flagcolor', D, 1),
    ('SP', D, 1), ('Mana', D, 1), ('Gold', D, 1), ('Fame', D, 1),
    ('TaxRate', D, 1), ('PDMana', D, 1), ('PDRes', D, 1), ('PDSkill', D, 1),
    ('Diplomacy', 'DiplomacyT', 14),
    ('GlobalEnchantments', B, 100),
    ('SomCost', D, 1), ('Spells', D, 400), ('RPSpent', D, 400),
    ('PowerLinkGain', D, 1),
    ('MPtoget', D, 1), ('sptoget', D, 1), ('rptoget', D, 1), ('goldtoget', D, 1),
    ('Hero', D, 85 * 50), ('HeroState', D, 85), ('HeroName', 'str30', 85),
    ('Vault', 'ItemT', 8), ('CreatingItem', 'ItemT', 1),
    ('HistorianPop', D, 10001), ('HistorianMili', D, 10001),
    ('HistorianPower', D, 10001), ('HistorianSpell', D, 10001),
    ('HistorianTotal', D, 10001),
    ('HistorianPopRate', D, 10001), ('HistorianMiliRate', D, 10001),
    ('HistorianPowerRate', D, 10001), ('HistorianSpellRate', D, 10001),
    ('HistorianTotalRate', D, 10001),
    ('Combatskill', D, 1), ('Overlandskill', D, 1),
    ('CurrentResearch', D, 1), ('CurrentCasting', D, 1),
    ('OverlandSlider', D, 1), ('CombatSlider', D, 1),
    ('OverlandSpellEffectiveCost', D, 1),
    ('ResearchDone', D, 1), ('CastingDone', D, 1),
    ('SpellBindingCooldown', D, 1), ('SpellBindingUses', D, 1),
    ('PowerDistributionTimer', D, 1), ('PDStrategy', D, 1),
    ('MainActionContinent', D, 2),
    ('Notargetoncontinentreevaluatetimer', D, 2 * 10000),
    ('WantToLeave', D, 2 * 10000),
    ('AISoMCounter', D, 1), ('Frontiercity', D, 1),
    ('AISummoncycle', D, 1), ('AINofshippoints', D, 2),
    ('AIShippointX', D, 2 * 500), ('AIShippointY', D, 2 * 500),
    ('MonsterTimer', D, 1), ('EliminationTurns', D, 1),
    ('GRares', D, 20), ('Custom', D, 100),
    ('PLACEHOLDER', B, 499988),
]

SUB['DiplomacyT'] = DIPLOMACY
SUB['WizardT'] = WIZARDT

# TD32 structure 0x1192C `@$xp$15Typedec@WizardT`, field list 0x1192D, size $194CB8.
WIZARDT_COMPILED = {
    'Books': 0x0, 'Retorts': 0x14, 'Name': 0x26, 'Portrait': 0x48, 'Personality': 0x4C,
    'Objective': 0x50, 'PrimaryRealm': 0x54, 'FortressCity': 0x58, 'CircleCity': 0x5C,
    'banished': 0x60, 'defeated': 0x61, 'Treecast': 0x62, 'StartingRace': 0x64, 'Flagcolor': 0x68,
    'SP': 0x6C, 'Mana': 0x70, 'Gold': 0x74, 'Fame': 0x78, 'TaxRate': 0x7C, 'PDMana': 0x80,
    'PDRes': 0x84, 'PDSkill': 0x88, 'Diplomacy': 0x8C, 'GlobalEnchantments': 0x89AEC,
    'SomCost': 0x89B50, 'Spells': 0x89B54, 'RPSpent': 0x8A194, 'PowerLinkGain': 0x8A7D4,
    'MPtoget': 0x8A7D8, 'sptoget': 0x8A7DC, 'rptoget': 0x8A7E0, 'goldtoget': 0x8A7E4,
    'Hero': 0x8A7E8, 'HeroState': 0x8EA50, 'HeroName': 0x8EBA4, 'Vault': 0x8F5F0,
    'CreatingItem': 0x8FD90, 'HistorianPop': 0x8FE84, 'HistorianMili': 0x99AC8,
    'HistorianPower': 0xA370C, 'HistorianSpell': 0xAD350, 'HistorianTotal': 0xB6F94,
    'HistorianPopRate': 0xC0BD8, 'HistorianMiliRate': 0xCA81C, 'HistorianPowerRate': 0xD4460,
    'HistorianSpellRate': 0xDE0A4, 'HistorianTotalRate': 0xE7CE8, 'Combatskill': 0xF192C,
    'Overlandskill': 0xF1930, 'CurrentResearch': 0xF1934, 'CurrentCasting': 0xF1938,
    'OverlandSlider': 0xF193C, 'CombatSlider': 0xF1940, 'OverlandSpellEffectiveCost': 0xF1944,
    'ResearchDone': 0xF1948, 'CastingDone': 0xF194C, 'SpellBindingCooldown': 0xF1950,
    'SpellBindingUses': 0xF1954, 'PowerDistributionTimer': 0xF1958, 'PDStrategy': 0xF195C,
    'MainActionContinent': 0xF1960, 'Notargetoncontinentreevaluatetimer': 0xF1968,
    'WantToLeave': 0x1051E8, 'AISoMCounter': 0x118A68, 'Frontiercity': 0x118A6C,
    'AISummoncycle': 0x118A70, 'AINofshippoints': 0x118A74, 'AIShippointX': 0x118A7C,
    'AIShippointY': 0x119A1C, 'MonsterTimer': 0x11A9BC, 'EliminationTurns': 0x11A9C0,
    'GRares': 0x11A9C4, 'Custom': 0x11AA14, 'PLACEHOLDER': 0x11ABA4,
}


# ---------------------------------------------------------- GameDataType ---
MAPTILET = [
    ('Elevation', D, 1), ('LandType', D, 1), ('Corruption', B, 1), ('OreType', D, 1),
    ('ContinentID', D, 1), ('Riverdirection', B, 1), ('Volcanoowner', D, 1),
    ('Scouted', B, 1), ('Visible', B, 1), ('Road', D, 1), ('Purify', D, 1),
    ('opx', D, 1), ('opy', D, 1), ('Custom', B, 5), ('Placeholder', B, 5),
]
TOWERT = [('owner', D, 1), ('x', D, 2), ('y', D, 2)]
# `Scoutedby` is `array[0..MaxMaxwizards]`.
NODET = [
    ('plane', D, 1), ('x', D, 1), ('y', D, 1), ('owner', D, 1), ('guardian', B, 1),
    ('warpedby', B, 1), ('noftiles', B, 1), ('tilesx', W, 25), ('tilesy', W, 25),
    ('Influencer', D, 3), ('Nodetype', B, 1), ('Scoutedby', B, 14),
]
NODET_SHORTINT = {'warpedby', 'noftiles', 'Nodetype'}
# `EventT`'s element record (TD32 names it `Typedec__1`).
EVENT = [('startturn', D, 1), ('val1', D, 1), ('val2', D, 1), ('val3', D, 1)]
LAIRT = [
    ('plane', B, 1), ('x', W, 1), ('y', W, 1), ('lairtype', B, 1), ('gold', D, 1),
    ('mana', D, 1), ('spell', W, 1), ('picks', B, 1), ('prisoner', B, 1),
    ('defenders', W, 2), ('nofdefenders', B, 2), ('scouted', B, 2), ('nofitems', B, 1),
    ('items', W, 3), ('towerlink', W, 1), ('vial', B, 1), ('fullscouted', B, 1),
    ('PLACEHOLDER', B, 98),
]
LAIRT_SHORTINT = {'plane', 'lairtype', 'picks', 'nofdefenders', 'nofitems'}
SUB.update({'MapTileT': MAPTILET, 'TowerT': TOWERT, 'NodeT': NODET, 'Event': EVENT,
            'LairT': LAIRT})

# `Wizards` is `array[0..MaxMaxwizards]`; `Map` is `array[1..2, 1..200, 1..200]`, the last index
# fastest; `BaseUnits` and `Units` are `array[1..maxunitslots+1]`. Every W is `smallint` and every
# B `byte` or `boolean`.
GAMEDATA = [
    ('Difficulty', B, 1), ('Landsize', B, 1), ('Continentsize', B, 1), ('Maxwizards', B, 1),
    ('Climate', B, 1), ('Minerals', B, 1), ('MagicPower', B, 1),
    ('Wizards', 'WizardT', 14), ('Map', 'MapTileT', 2 * 200 * 200),
    ('PlaneSizeX', W, 2), ('PlaneSizeY', W, 2), ('PlaneRatio', R, 2), ('MaxContinent', W, 2),
    ('MainSeed', D, 1), ('MaxTowers', D, 1), ('Towers', 'TowerT', 18),
    ('MaxNodes', D, 1), ('Nodes', 'NodeT', 300),
    ('Maxunits', D, 1), ('BaseUnits', 'unitT', 40000), ('Units', 'unitT', 40000),
    ('Unittype', D, 1), ('Maxlairs', D, 1), ('Lairs', 'LairT', 1000),
    ('MaxCities', D, 1), ('Cities', 'CityT', 1000),
    ('TimeStopCounter', D, 1), ('CurrentTurn', D, 1), ('Events', 'Event', 100),
    ('LastEvent', D, 1), ('PredefinedUsed', B, 500), ('RaiderTimer', D, 1),
    ('GrandVizier', B, 1), ('VizierMilitary', B, 1), ('nofchain', D, 1),
    ('chainship', W, 39999), ('chaincargo', W, 39999), ('options', B, 100),
    ('LastOverlandPage', D, 1), ('FinalWar', B, 1), ('Version', B, 1),
    ('PLACEHOLDER', B, 499992),
]
GD_WIZARDS = offsets(GAMEDATA)['Wizards']

# TD32 structure 0x119BB `@$xp$20Typedec@GameDataType`, field list 0x119BC, size $B032598.
GAMEDATA_COMPILED = {
    'Difficulty': 0x0, 'Landsize': 0x1, 'Continentsize': 0x2, 'Maxwizards': 0x3, 'Climate': 0x4,
    'Minerals': 0x5, 'MagicPower': 0x6, 'Wizards': 0x8, 'Map': 0x1623218, 'PlaneSizeX': 0x1AB7018,
    'PlaneSizeY': 0x1AB701C, 'PlaneRatio': 0x1AB7020, 'MaxContinent': 0x1AB7030,
    'MainSeed': 0x1AB7034, 'MaxTowers': 0x1AB7038, 'Towers': 0x1AB703C, 'MaxNodes': 0x1AB71A4,
    'Nodes': 0x1AB71A8, 'Maxunits': 0x1AC1F18, 'BaseUnits': 0x1AC1F1C, 'Units': 0x642701C,
    'Unittype': 0xAD8C11C, 'Maxlairs': 0xAD8C120, 'Lairs': 0xAD8C124, 'MaxCities': 0xADAE404,
    'Cities': 0xADAE408, 'TimeStopCounter': 0xAF90AC8, 'CurrentTurn': 0xAF90ACC,
    'Events': 0xAF90AD0, 'LastEvent': 0xAF91110, 'PredefinedUsed': 0xAF91114,
    'RaiderTimer': 0xAF91308, 'GrandVizier': 0xAF9130C, 'VizierMilitary': 0xAF9130D,
    'nofchain': 0xAF91310, 'chainship': 0xAF91314, 'chaincargo': 0xAFA4B92, 'options': 0xAFB8410,
    'LastOverlandPage': 0xAFB8474, 'FinalWar': 0xAFB8478, 'Version': 0xAFB8479,
    'PLACEHOLDER': 0xAFB847A,
}


# ----------------------------------------------------------- CombatdataT ---
# `CombatEnchantments` is `array[1..2, 1..100]`; the combat-map arrays are `array[1..29, 1..29]`,
# the second index fastest; `VortexX`, `Vortexy`, `Vortexprevdir` and `Skyfire` are
# `array[1..2, 1..3]`.
COMBATDATA = [
    ('CombatEnchantments', D, 2 * 100),
    ('DefenderIsland', B, 1), ('Attackerisland', B, 1), ('DefenderSight', B, 1),
    ('AttackerSight', B, 1), ('CastingAvailable', B, 1),
    ('Terrain', D, 29 * 29), ('Road', B, 29 * 29), ('River', B, 29 * 29),
    ('Reverseflow', B, 29 * 29), ('Ismud', B, 29 * 29),
    ('RoadFlowX', D, 29 * 29), ('RoadFlowY', D, 29 * 29), ('Rivertiletype', D, 29 * 29),
    ('Turn', D, 1), ('LastAIAction', D, 1), ('attackerturn', B, 1), ('Selectedunit', D, 1),
    ('allimmobilized', B, 1), ('Wallstate', D, 12),
    ('CombatEndPhase', D, 1), ('HadesID', D, 1), ('HadesDamage', D, 1), ('Fortligstr', D, 1),
    ('Callligcounter', D, 1), ('VortexCounter', D, 1), ('VortexStepCounter', D, 1),
    ('NofVortex', D, 2), ('Aiturninit', B, 1),
    ('VortexX', D, 2 * 3), ('Vortexy', D, 2 * 3), ('Vortexprevdir', D, 2 * 3),
    ('AIUnitOrder', D, 1), ('Auto', D, 1), ('LastAISpellTurn', D, 1), ('Skyfire', D, 2 * 3),
]

# TD32 structure 0x119EF `@$xp$19Typedec@CombatdataT`, field list 0x119F0, size $45B4.
COMBATDATA_COMPILED = {
    'CombatEnchantments': 0x0, 'DefenderIsland': 0x320, 'Attackerisland': 0x321,
    'DefenderSight': 0x322, 'AttackerSight': 0x323, 'CastingAvailable': 0x324, 'Terrain': 0x328,
    'Road': 0x104C, 'River': 0x1395, 'Reverseflow': 0x16DE, 'Ismud': 0x1A27, 'RoadFlowX': 0x1D70,
    'RoadFlowY': 0x2A94, 'Rivertiletype': 0x37B8, 'Turn': 0x44DC, 'LastAIAction': 0x44E0,
    'attackerturn': 0x44E4, 'Selectedunit': 0x44E8, 'allimmobilized': 0x44EC, 'Wallstate': 0x44F0,
    'CombatEndPhase': 0x4520, 'HadesID': 0x4524, 'HadesDamage': 0x4528, 'Fortligstr': 0x452C,
    'Callligcounter': 0x4530, 'VortexCounter': 0x4534, 'VortexStepCounter': 0x4538,
    'NofVortex': 0x453C, 'Aiturninit': 0x4544, 'VortexX': 0x4548, 'Vortexy': 0x4560,
    'Vortexprevdir': 0x4578, 'AIUnitOrder': 0x4590, 'Auto': 0x4594, 'LastAISpellTurn': 0x4598,
    'Skyfire': 0x459C,
}

# Compiled sizes of every record laid out here (TD32 structure records, F852).
COMPILED_SIZES = {
    'ItemT': 0xF4, 'AttackFlagsT': 0x4C, 'unitT': 0x784, 'CityT': 0x7B8, 'DiplomacyT': 0x9D50,
    'WizardT': 0x194CB8, 'MapTileT': 0x3C, 'TowerT': 0x14, 'NodeT': 0x94, 'Event': 0x10,
    'LairT': 0x8C, 'GameDataType': 0xB032598, 'CombatdataT': 0x45B4,
}
RECORDS = dict(SUB, GameDataType=GAMEDATA, CombatdataT=COMBATDATA)


def wizard_flat():
    """`WizardT`'s members as offsets from `GD + w * WIZARD_SIZE`: the declared offsets plus
    `GD_WIZARDS`, which is how the code addresses wizard w (`lea eax,[edx+eax*8+8]`,
    `$00594C0B`, with eax = w * $32997)."""
    return [(n, o + GD_WIZARDS, s, c) for n, o, s, c in flatten(WIZARDT)]


def _selftest():
    bad = 0
    for name, fields in RECORDS.items():
        size, align, _ = measure(fields)
        ok = size == COMPILED_SIZES[name]
        bad += not ok
        print(f'{name:<13} size 0x{size:X}, align {align}; compiled 0x{COMPILED_SIZES[name]:X} '
              f'-> {"OK" if ok else "MISMATCH"}')
    for name, fields, compiled in (('CityT', CITYT, CITYT_COMPILED),
                                   ('WizardT', WIZARDT, WIZARDT_COMPILED),
                                   ('GameDataType', GAMEDATA, GAMEDATA_COMPILED),
                                   ('CombatdataT', COMBATDATA, COMBATDATA_COMPILED)):
        got = offsets(fields)
        miss = [n for n, want in compiled.items() if got.get(n) != want] + \
               [n for n in got if n not in compiled]
        bad += len(miss)
        for n in miss:
            print(f'  MISMATCH {name}.{n}: computed {got.get(n)}, compiled {compiled.get(n)}')
        print(f'{name}: {len(compiled) - len(miss)}/{len(compiled)} compiled member offsets '
              f'reproduced')

    by = {n: o for n, o, s, c in flatten(UNITT)}
    # Offsets already read out of the executable, from CoM2 binary analysis.md
    # and Units.RecalculateUnits.pas.
    expect = {
        'attack': 0x20, 'ranged': 0x24, 'rangedtype': 0x28, 'thrown': 0x2C,
        'firebreath': 0x30, 'lightningbreath': 0x34, 'deathgaze': 0x38,
        'stoninggaze': 0x3C, 'doomgaze': 0x40, 'maxammo': 0x44,
        'hitchance': 0x4C, 'defendchance': 0x50, 'hitchancethrown': 0x54,
        'hitchancebreath': 0x58, 'hitchancemelee': 0x5C, 'hitchanceranged': 0x60,
        'defense': 0x64, 'resistance': 0x68, 'race': 0x7C, 'Fantastic': 0xCF,
        'overlandx': 0x4AC, 'overlandy': 0x4B0, 'plane': 0x4DC,
        'combatmaxmoves': 0x4F8, 'EnchantmentFlags': 0x509,
        'OverlandEnchantmentFlags': 0x56D, 'CombatEnchantmentFlags': 0x5D1,
        'ItemEnchantmentFlags': 0x635, 'owner': 0x699, 'PandoraBoxBudget': 0x69C,
        'dead': 0x69E, 'incombat': 0x6A2, 'unittype': 0x6AE,
        'confusioneffect': 0x6B3, 'combatsummoned': 0x6B4,
        # The analysis doc calls these "the four penalty display words"; in
        # Typedec order that is the *penal* group, not the *bonus* group.
        'attackpenal': 0x6C4, 'defensepenal': 0x6C6, 'resistancepenal': 0x6C8,
        'rangedpenal': 0x6CA,
    }
    ubad = [n for n, want in expect.items() if by.get(n) != want]
    bad += len(ubad)
    for n in ubad:
        print(f'  MISMATCH unitT.{n}: computed {by.get(n)}, executable 0x{expect[n]:X}')
    print(f'unitT: {len(expect) - len(ubad)}/{len(expect)} executable-read offsets reproduced')

    wl = {n: o for n, o, s, c in wizard_flat()}
    for label, got, read in (('Retorts[6] Tactician', wl['Retorts'] + 5, 0x21),
                             ('Retorts[8] Guardian', wl['Retorts'] + 7, 0x23),
                             ('GlobalEnchantments[0]', wl['GlobalEnchantments'] - 1, 0x89AF3)):
        ok = got == read
        bad += not ok
        print(f'GD-relative wizard {label:<22} 0x{got:X}, executable 0x{read:X} '
              f'{"OK" if ok else "MISMATCH"}')
    print('all OK' if not bad else f'{bad} MISMATCH(ES)')


if __name__ == '__main__':
    _selftest()
