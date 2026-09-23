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
