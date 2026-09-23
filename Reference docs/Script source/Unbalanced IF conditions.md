# Unbalanced brackets in `.CAS` `IF` conditions

Every `IF … THEN` condition in the two modern builds' shipped scripts whose `(` and `)` counts differ. Scan: text between `IF` and the next `THEN`, with `: comment :` spans and string literals removed, brackets counted. A condition balanced overall but mis-nested is not caught. "Δ" is opens minus closes: positive means a `)` is missing, negative means one is extra. "Cited" means the calculator source cites that script file somewhere, not that it models this line. How the script interpreter (`Caster.exe` `@Scripts@Run`, `@Scripts@EvaluateExpression`) reads these lines is not reconstructed.


## CoM2 1.05.11 base (3)

| Script:line | Δ | Cited | Condition |
|---|---|---|---|
| `AIProd.CAS`:210 | -1 |  | `IF (CITYENCHANT(C,CEEvilPresence)=-1) %AND ISBUILT(C,BAlchemistGuild))` |
| `AIRes.CAS`:44 | +1 |  | `IF ((SPE=SLycanthropy) %OR (SPE=SGiantSpiders) %OR (SPE=SGargoyles)) %AND ((SPELLSTATE(W,SLycanthropy)=SSKnown) %OR (SPELLSTATE(W,SGiantSpiders)=SSKnown) %OR (SPELLSTATE(W,SGargoyles)=SSKnown) %OR (OVERLANDTURN()>=75)` |
| `EcoRes.CAS`:56 | +1 |  | `IF (I<>W) %AND (CONTACT(I,W)) %AND (%N(DEFEATED(I))` |

## Warlord 1.5.12.9 (39)

| Script:line | Δ | Cited | Condition |
|---|---|---|---|
| `AIBuilding.CAS`:120 | -1 |  | `IF CITYENCHANT(C,CEUranusBless)>-1)` |
| `AIBuilding.CAS`:133 | -1 |  | `IF CITYENCHANT(C,CEUranusBless)>-1)` |
| `AIBuilding.CAS`:167 | -1 |  | `IF CITYENCHANT(C,CEUranusBless)>-1)` |
| `AIBuilding.CAS`:177 | -1 |  | `IF CITYENCHANT(C,CEUranusBless)>-1)` |
| `AIBuilding.CAS`:189 | -1 |  | `IF CITYENCHANT(C,CEUranusBless)>-1)` |
| `AIBuilding.CAS`:198 | -1 |  | `IF CITYENCHANT(C,CEUranusBless)>-1)` |
| `AIProd.CAS`:622 | +1 |  | `IF (MIL>85) %AND (ISBUILT(C,BDock) %AND (ISBUILT(C,BShipYard)=0) %AND (RACE<>RCLizard) %AND (RACE<>RCHawkmen)` |
| `AIProd.CAS`:852 | -1 |  | `IF (ISBUILT(C,BShrine))=0)` |
| `AIProd.CAS`:896 | +1 |  | `IF ((ISBUILT(C,BShrine)=0)` |
| `AIProd.CAS`:1368 | -1 |  | `IF (CITYENCHANT(C,CEEvilPresence)=-1) %AND ISBUILT(C,BAlchemistGuild))` |
| `AIRes.CAS`:49 | +1 |  | `IF ((SPE=SLycanthropy) %OR (SPE=SGiantSpiders) %OR (SPE=SGargoyles)) %AND ((SPELLSTATE(W,SLycanthropy)=SSKnown) %OR (SPELLSTATE(W,SGiantSpiders)=SSKnown) %OR (SPELLSTATE(W,SGargoyles)=SSKnown) %OR (OVERLANDTURN()>=75)` |
| `AISSpell.CAS`:842 | +1 |  | `IF (PICKRDEATH>0) %AND ( (OBJECTIVE(W)=Militarist) %OR (OBJECTIVE(W)=Expansionist) %OR (PERSONALITY(W)=Chaotic) %OR (((BOOKS(W,Chaos)+BOOKS(W,Sorcery))>3) )` |
| `COSpell.CAS`:56 | -1 | yes | `IF GETSTAT(OU,SMultiLabel,1)=12)` |
| `COSpell.CAS`:669 | +1 | yes | `IF (CASTER=W) %AND (RETORT(W,Charismatic)) %OR ( (CASTER<0) %AND ( GETHEAB( CASTERU , HACharmed ) > 0 )` |
| `CombatEndTurn.CAS`:182 | -1 | yes | `IF HASCOMBATGLOBAL(W,CGNightOfDeath,2)>0)` |
| `CombatEndTurn.CAS`:212 | +1 | yes | `IF ((GETSTAT(U,SEnabler,1)<1)` |
| `DisAbil.CAS`:418 | -1 | yes | `IF GETENCHANTMENTFLAG(U,EncBerserk,0)>0)` |
| `DisAbil.CAS`:584 | -1 | yes | `IF (GETSTAT(U,STypeID,1)=350))` |
| `DisAbil.CAS`:862 | +1 | yes | `IF ( (OREINRANGE(CF,OreMithril)>0) %OR ( (LOGISTIC>0) %AND (OWNMITHRIL>0) )` |
| `DisAbil.CAS`:863 | +1 | yes | `IF ( (OREINRANGE(CF,OreAdamantium)>0) %OR ( (LOGISTIC>0) %AND (OWNADAMANTIUM>0) )` |
| `DisAbil.CAS`:1399 | -1 | yes | `IF ( (RETORT(W,Tactician)>0) %OR ( (SCORINGOPTION(SKhanTheConqueror)=1) %AND ( (W>(NOFWIZARDS()))=1) ) ) %AND ( ( (GETSTAT(U,AForester,0)>0) %AND ( (GETTERRAIN(CBX,CBY,0)=CTForest) %OR (GETTERRAIN(CBX,CBY,0)=CTPine) ) ) %OR ( (GETSTAT(U,AMountaineer,0)>0) %AND ( (GETTERRAIN(CBX,CBY,0)=CTRock2) %OR (GETTERRAIN(CBX,CBY,0)=CTMountain) ) ) %OR ( (GETSTAT(U,AWaterwalking,0)>0) %AND ( (GETTERRAIN(CBX,CBY,0)=CTIce) %OR (GETTERRAIN(CBX,CBY,0)=CTSwamp) ) ) ) )` |
| `DisAbil.CAS`:1406 | -1 | yes | `IF ( (RETORT(W,Tactician)=0) %OR ( (SCORINGOPTION(SKhanTheConqueror)=0) %AND ( (W>(NOFWIZARDS()))=1) ) ) %AND ( ( (GETSTAT(U,AForester,0)>0) %AND ( (GETTERRAIN(CBX,CBY,0)=CTForest) %OR (GETTERRAIN(CBX,CBY,0)=CTPine) ) ) %OR ( (GETSTAT(U,AMountaineer,0)>0) %AND ( (GETTERRAIN(CBX,CBY,0)=CTRock2) %OR (GETTERRAIN(CBX,CBY,0)=CTMountain) ) ) %OR ( (GETSTAT(U,AWaterwalking,0)>0) %AND ( (GETTERRAIN(CBX,CBY,0)=CTIce) %OR (GETTERRAIN(CBX,CBY,0)=CTSwamp) ) ) ) )` |
| `EcoFood.CAS`:89 | +1 |  | `IF (GETWIZARDDATA(W,WDFortressP)<>(GETCITYDATA(CITYID,CDCOLP))` |
| `EcoGold.CAS`:89 | +1 |  | `IF (GETWIZARDDATA(W,WDFortressP)<>(GETCITYDATA(CITYID,CDCOLP))` |
| `EcoPower.CAS`:104 | +1 | yes | `IF (GETWIZARDDATA(W,WDFortressP)<>(GETCITYDATA(CITYID,CDCOLP))` |
| `EcoProd.CAS`:43 | +1 |  | `IF (OREINRANGE(CITYID,OreCoal)>0) %OR ( (LOGISTIC>0) %AND (OWNCOAL>0)` |
| `EcoProd.CAS`:116 | +1 |  | `IF (GETWIZARDDATA(W,WDFortressP)<>(GETCITYDATA(CITYID,CDCOLP))` |
| `EcoRes.CAS`:89 | +1 |  | `IF (GETWIZARDDATA(W,WDFortressP)<>(GETCITYDATA(CITYID,CDCOLP))` |
| `EndofCombat.CAS`:829 | -1 |  | `IF (RETORT(Winner,Specialist)=0) %AND ((RETORT(Winner,1))+(RETORT(Winner,2))+(RETORT(Winner,3))+(RETORT(Winner,4))+(RETORT(Winner,5))+(RETORT(Winner,6))+(RETORT(Winner,7))+(RETORT(Winner,8))+(RETORT(Winner,9))+(RETORT(Winner,10))+(RETORT(Winner,11))+(RETORT(Winner,12))+(RETORT(Winner,13))+(RETORT(Winner,14))+(RETORT(Winner,15))+(RETORT(Winner,16))+(RETORT(Winner,17))+(RETORT(Winner,18)))<6)` |
| `OLSpell.CAS`:802 | +1 | yes | `IF (HASGLOBAL(W,GEDoomMastery)` |
| `ProdCost.CAS`:155 | -1 |  | `IF (RACE<>RCTroll) %AND (RACE<>RCRakhshasa) )` |
| `ProdCost.CAS`:198 | -1 |  | `IF (B<>1359) %AND (B<>1361) )` |
| `UnitCalc.CAS`:134 | +1 | yes | `IF (RETORT(W,Archmage) %AND (SPELLSTATE(W,SArchmagesMentorship)=2)` |
| `UnitCalc.CAS`:626 | +2 | yes | `IF ( (RETORT(W,Tactician)>0) %OR ( (SCORINGOPTION(SKhanTheConqueror)=1) %AND (W=NeutralPlayerID)` |
| `UnitCalcPre.CAS`:881 | -1 | yes | `IF GETSTAT(U,ALucky,0)=0)` |
| `UnitCalcPre.CAS`:1197 | +3 | yes | `IF ( (GetEnchantmentFlag(U,EncWarpAttack,0) %OR (GetEnchantmentFlag(U,EncWarpDefense,0) %OR (GetEnchantmentFlag(U,EncWarpResist,0) )` |
| `UnitCalcPre.CAS`:1567 | -1 | yes | `IF (GETSTAT(U,SRace,1)=RCGoblin) )` |
| `UnitCalcPre.CAS`:1611 | +1 | yes | `IF ( (C=0) %OR ( (C>0) %AND ( CITYRACE(C) <> HOMERACE(W) ) ) %AND ( GETSTAT(U,SRace,1) = HOMERACE(W) )` |
| `UnitCalcPre.CAS`:1821 | +1 | yes | `IF ( (RETORT(W,Tactician)>0) %OR ( (SCORINGOPTION(SKhanTheConqueror)=1) %AND (W=NeutralPlayerID) )` |

## Readings (F374)

Where the unmatched bracket falls, found by counting each condition above left to right: every surplus `)` (Δ < 0) is the last character before `THEN`; the balanced prefix is the whole condition bar that `)`. Every missing `)` (Δ > 0) is an open group still unclosed at `THEN`.

Candidate readings:

- **A** — a missing `)` is supplied at the end of the condition; a surplus final `)` is ignored.
- **F** — the condition evaluates false: `THEN` skipped, `ELSE` (if any) runs.
- **S** — the `IF` statement is abandoned, neither branch runs, execution continues after it.
- **H** — the script halts.
- **T** — the condition evaluates true (considered only where it changes a verdict).

For each Δ > 0 line, the author's evident closing point (inside an `%AND` chain, an `%OR` chain, or at the end) gives the same value as closing at `THEN`, under `Scripts.TXT`:57-58: "Operator priority doesn't exist. Processing is from the left to right but does use recursion." Lines marked † depend on that left-to-right reading.

H would stop the named script at every pass through the line, including `UnitCalcPre.CAS` for every Divine Protection unit and `AIBuilding.CAS` for every Library; it is not repeated per line. "Intent" is what the surrounding script evidently does with the branch.

| Script:line | Intent | A | F / S |
|---|---|---|---|
| CoM2 `AIProd.CAS`:210; Warlord `AIProd.CAS`:1368 | AI unit priority +3 (and ore multipliers) where the city has an Alchemists' Guild and no Evil Presence | intended | bonus never applies |
| CoM2 `AIRes.CAS`:44; Warlord `AIRes.CAS`:49 | +150 research priority when the spell is Lycanthropy/Giant Spiders/Gargoyles **and** (one of them known, or turn ≥ 75) | intended: the unclosed `%AND ((` group closes at the end | never |
| CoM2 `EcoRes.CAS`:56 | Altar of Peace counts contacted, undefeated other wizards and averages relations (:55-62) | intended | K = 0, so J = 12 flat |
| Warlord `AIBuilding.CAS`:120, :133, :167, :177, :189, :198 | Uranus' Blessing city: +3 priority (and `PowerPrio`) | intended | never |
| `AIProd.CAS`:622 | "need better ship": Sawmill/Ship Yard for MIL > 85, Dock, no Ship Yard, not Lizardman/Hawkman | intended (`%AND` chain) | never |
| `AIProd.CAS`:852, :896 | Dark Elf / Troll AI builds a Shrine when it has none | intended | never |
| `AISSpell.CAS`:842 | AI picks Fate Mastery when `PICKRDEATH > 0` **and** (Militarist, Expansionist, Chaotic, or Chaos+Sorcery books > 3) | intended | never |
| `COSpell.CAS`:56 | Budding clone copies the original's Children of the Mother bonus (`SMultiLabel` 12) | intended | never copied |
| `COSpell.CAS`:669 † | Persuasive Whisperer save penalty 2 when the caster is the wizard with Charismatic, or a unit with Charmed | intended: `(A %AND B) %OR (C %AND D)` | penalty never |
| `CombatEndTurn.CAS`:182 | Night of Death ends when any companion death global is gone (:183-190) | intended | never ends here |
| `CombatEndTurn.CAS`:212 | Trapped clears when `SEnabler` runs out | intended | never clears |
| `DisAbil.CAS`:418, :584 | Berserk ability line; type-350 goblin count | intended | line / count never |
| `DisAbil.CAS`:862, :863 | ore level for the Mithril/Adamantium upgrade lines | intended | ORELEVEL stays 0 |
| `DisAbil.CAS`:1399, :1406 | Tactical / Terrain Advantage line | intended | neither line |
| `EcoFood.CAS`:89, `EcoGold.CAS`:89, `EcoPower.CAS`:104, `EcoProd.CAS`:116, `EcoRes.CAS`:89 | `GOTO "DIFFERENTPLANE"` when fortress and city planes differ | intended | a city on the other plane takes the same-plane distance path |
| `EcoProd.CAS`:43 | Heat Power Engine +3 with coal access | intended | never |
| `EndofCombat.CAS`:829 † | `SR = 0` when the winner is not a Specialist **and** holds fewer than 6 retorts | **fits badly**: left to right, A reads `((Spec = 0) %AND sum) < 6`; the intent needs a missing `(` before `((RETORT`, not an ignored `)` | F: `SR = 1` always; S: `SR` unset |
| `OLSpell.CAS`:802 | Doom Mastery: all three Chaos Channels flags; otherwise copy the overland CC flags to the generic layer (:808-811) | condition is `HASGLOBAL(W,GEDoomMastery)`; with Doom Mastery absent, `ELSE` (:808-811) | F: `ELSE`; S: neither branch, then `GOTO "ENDOFOLSPELL"` (:813); T: `THEN` (:803-806) |
| `ProdCost.CAS`:155, :198 | skip the Troll/Rakshasa ship and Crysx-engine cost blocks for other races/units | intended | the `GOTO` is never taken, so every unit enters the block |
| `UnitCalc.CAS`:134 | hero +40 max MP for an Archmage with Archmage's Mentorship | intended | never |
| `UnitCalc.CAS`:626 | `GOTO "TACTICIANEFFECT"` for a Tactician or Khan-scoring neutral | intended | such units take the non-Tactician terrain branch |
| `UnitCalcPre.CAS`:881 | Divine Protection grants Lucky when absent | intended | no Lucky (Death Immunity at :880 still set) |
| `UnitCalcPre.CAS`:1197 | opponent Doom Mastery: a unit with any Warp Creature flag gets all three; unreachable with Doom Mastery absent (:1195) | intended | never |
| `UnitCalcPre.CAS`:1567 | Goblin Pox: goblins −1, others −3 (`ELSE`, :1574-) | intended | F: goblins take −3 (inverted); S: no penalty at all |
| `UnitCalcPre.CAS`:1611 † | Lord Protector: (no city, or a city of another race) **and** the unit is of the home race | intended: `((C=0) %OR X) %AND Y` | never |
| `UnitCalcPre.CAS`:1821 | Tactician / Khan-scoring neutral: First Strike, +1 attack, +1 defense | intended | never |

A gives the evident intent on every line except `EndofCombat.CAS`:829, whose misfit is the evaluation order rather than the bracket. F and S remove a named feature on most lines and invert Goblin Pox. Outside this list, other statements carry unbalanced brackets too (for example `COSpell.CAS`:58-59, which also lack `;`, and `DisAbil.CAS`:413); they are not scanned here.
