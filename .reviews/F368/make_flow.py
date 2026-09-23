"""Instrument: writes Reference docs/Caster binary/F368.flow.svg; the F368 coordinator reads it."""
from pathlib import Path
from html import escape
ROOT = Path(__file__).resolve().parents[2]
rows = [
 ("A1-A4","$0053DB8C","all spells","group/slot: own/enemy (U.owner), group 15 BU.Fantastic, group 16 U.Fantastic","-3/-14/-4","ctx"),
 ("C1","$0053DD31","93 Chaos Channels","BU.Fantastic","-4 MustBeNormal","bu"),
 ("C2","$0053DD6C","130 Heroism","BU.experience >= ExpToLevel[4] (180 under conditions)","-7 AlreadyHasAbility","bu"),
 ("C3","$0053DDB3","172 Possession","U.Fantastic (duplicates A4)","-4","u"),
 ("C4-C8","$0053DDF1","173 Lycanthropy x5","BU.Fantastic; U.Ench[5,35,33,34]","-4","mix"),
 ("A5","$0053DF27","NonHero spells","SpellTable.Nonhero and BU.ishero","-11 NoHeroes","ctx"),
 ("C9","$0053DF82","229 Destiny/Apotheosis","BU.createoutpost","-37 NoSettlers","key"),
 ("C10","$0053DFC0","73 Creature Binding","not U.Fantastic","-5 MustBeFantastic","u"),
 ("A6","$0053DFFB","ef > -1, sp <> 5","SpellIDToUnitEnchantment; BU.Overland/CombatEnch[ef]","-6 AlreadyHasBuff","ctx"),
 ("C11","$0053E0A1","2 Resist Elements","u = 81 (unit index, no field)","-7","odd"),
 ("A7","$0053E0B4","local i","i := 2; if w > 0 then i := 0","-","ctx"),
 ("C12","$0053E0C6","31 Regeneration","BU.regeneration >= i","-7","bu"),
 ("C13","$0053E104","41 Resist Magic","BU.magicimmunity","-9 AlreadyHasMaxResistance","bu"),
 ("C14","$0053E13F","44 Guardian Wind","BU.missileImmunity","-7","bu"),
 ("C15","$0053E17A","56 Flight","BU.flying and overlandmaxmoves>=6 and combatmaxmoves>=6","-7","bu"),
 ("C16/C17","$0053E216","68 Stasis x2","Iscombat ? BU.CombatEnch[9] : BU.OverlandEnch[10]","-6","bu"),
 ("C18","$0053E29E","69 Magic Immunity","BU.magicimmunity","-7 AlreadyHasAbility","key"),
 ("A8","$0053E2D9","89 Warp Creature","U.Ench[6] and [7] and [8] (F347)","-6","ctx"),
 ("C19","$0053E374","93 Chaos Channels","U.Ench[33] or [35] or [34] (as F346)","-6","u"),
 ("C20","$0053E40F","99 Immolation","BU.immolation","-7","bu"),
 ("C21","$0053E44A","131 True Sight","BU.illusionimmunity","-7","bu"),
 ("C22","$0053E488","164 Cloak of Fear","BU.fear","-7","bu"),
 ("C23","$0053E4C6","62 Invisibility","BU.invisible","-7 AlreadyHasAbility","key"),
 ("C24","$0053E501","173 Lycanthropy","BU.transport","-12 NoShips","bu"),
 ("C25","$0053E53F","168 Wraith Form","BU.weaponimmunity and BU.noncorporeal","-7","bu"),
 ("C26","$0053E5AB","125 Healing","not CanHealNaturally(u): U.nohealing or U.race = 21","-26 NoHealing","u"),
 ("C27","$0053E5C4","5 Web","BU.webleft > 0","-6","bu"),
 ("tail","$0053E5FF","5,68,89 slot; 73,172 group","Immunitycheck(w), then T1-T9 calculated immunities (F347)","-8/-10","ctx"),
]
style = {"bu":"base","u":"calc","mix":"calc","ctx":"ctx","key":"key","odd":"odd"}
W, top, rh = 1180, 118, 34
H = top + rh*len(rows) + 120
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="Segoe UI, Arial, sans-serif" font-size="13">',
 '<title>F368 - single-spell arms of ValidUnitSpellTarget (CoM2 1.05.11 Caster.exe, shared by Warlord 1.5.12.9)</title>',
 '<style>.base{fill:#eef4fb;stroke:#2b6cb0}.calc{fill:#fff8e6;stroke:#b7791f}.ctx{fill:#eeeeee;stroke:#777;stroke-dasharray:4 3}'
 '.key{fill:#fdecec;stroke:#c53030;stroke-width:2.4}.odd{fill:#f3e8fd;stroke:#6b46c1}.h{font-weight:600;font-size:14px}.s{font-size:11.5px;fill:#333}'
 '.a{stroke:#34495e;stroke-width:1.3;fill:none;marker-end:url(#ar)}</style>',
 '<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#34495e"/></marker></defs>',
 f'<rect width="{W}" height="{H}" fill="#ffffff"/>',
 '<text x="20" y="28" class="h" font-size="17">F368 - constant-sp arms of @Spelltargeting@ValidUnitSpellTarget, $0053DD31..$0053E5FF, in execution order</text>',
 '<text x="20" y="50" class="s">Evidence: F368.evidence.md. Every arm is "if (sp = n) and predicate then Result := code" and falls through; the last write that fires is returned (tail last).</text>',
 '<text x="20" y="68" class="s">Blue = reads BaseUnits; amber = reads calculated Units; grey dashed = reconstructed earlier (F347/F346) shown for order; red = rows F368 was filed for; purple = oddity.</text>',
 '<text x="20" y="86" class="s">Calls: C16/C17 -> @Combat@Iscombat (CombatPlane &lt;&gt; -1); C26 -> @Game@CanHealNaturally; A6 -> @Spells@SpellIDToUnitEnchantment; C2 reads @Vars@ExpToLevel[4] (loaded by @Init@GameInitialize).</text>',
 '<text x="20" y="104" class="s">No calculator code changed. Nothing here is scheduled for removal.</text>']
for k,(arm,addr,spell,pred,code,st) in enumerate(rows):
    y = top + k*rh
    o.append(f'<rect x="20" y="{y}" width="{W-40}" height="{rh-8}" rx="4" class="{style[st]}"/>')
    o.append(f'<text x="30" y="{y+17}" class="h" font-size="12.5">{escape(arm)}</text>')
    o.append(f'<text x="100" y="{y+17}" class="s">{escape(addr)}</text>')
    o.append(f'<text x="190" y="{y+17}" class="s" font-weight="600">{escape(spell)}</text>')
    o.append(f'<text x="400" y="{y+17}" class="s">{escape(pred)}</text>')
    o.append(f'<text x="{W-40}" y="{y+17}" class="s" text-anchor="end" font-weight="600">{escape(code)}</text>')
    if k:
        o.append(f'<line x1="14" y1="{y-8}" x2="14" y2="{y+4}" class="a"/>')
yb = top + rh*len(rows) + 16
o.append(f'<text x="20" y="{yb}" class="s">Precedence examples: 229 A1 -3, A3 -4, A5 -11, C9 -37, then A6 -6 overwrites; 73 C10 -5 overwritten by A6 -6, then tail T9 -10; 173 ends with C24 -12.</text>')
o.append(f'<text x="20" y="{yb+18}" class="s">Tail selected (under the loader condition) only for 5, 68, 89 (slot) and 73, 172 (group); for the other 16 ids the value at $0053E5FF is final.</text>')
o.append(f'<text x="20" y="{yb+36}" class="s">Counts: 28 arms, 21 ids; F347 elided 27 arms (20 ids, 402 body instructions); 173 has six arms, 93 and 68 two each.</text>')
o.append('</svg>')
(ROOT/"Reference docs"/"Caster binary"/"F368.flow.svg").write_text("\n".join(o)+"\n", encoding="utf-8", newline="\n")
print("ok")
