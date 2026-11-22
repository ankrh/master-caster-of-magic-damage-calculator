# Warlord 1.5.12.9: notes for the mod author

Script behaviour found while porting Warlord that may be unintended, collected to send to the mod's
author (user, 2026-11-21). Each entry states what the script does as shipped; none is a claim about
intent.

## 1. A ship lifted into combat loses Flying on the combat's first turn

A sailing unit with no flight of its own that shares a stack with a Wind Walking unit gets the base
Lifted Ship flag on its owner's overland turn (`UnitCalc.CAS~": This effect add to drop ship that lifted by windwalking into combat :"`
onward), and the flag gives it Flying (`UnitCalc.CAS~": Lifting Ship from Windwalking :"`). On the
combat's first turn (`COMBATTURN` 0) the flag is cleared and Flying removed
(`UnitCalc.CAS~": Drop lifting ship :"`). So the ship flies only until the first recalculation of the
combat: from the first turn on it fights as a non-flying ship. Is the drop meant to happen at the
start of the combat?

## 2. The lair Great Unbinding block jumps to the wrong label and ends the game

In `EnterCombat.CAS`'s neutral-lair re-buff loop, one `GOTO` names `NOGREATUNBINDING` where its
neighbours name `NOGREATUNBINDINGLAIR`: `EnterCombat.CAS!NOGREATUNBINDINGLAIR!-11 "IF (FANTASTIC(U)=0) THEN { GOTO"`.
`NOGREATUNBINDING` is inside an earlier `FOR N` loop that has already ended, so the script reaches
`NEXT N` with no `N` loop open and stops with "Next Without For". The interpreter's error handler
ends the program (`Reference docs/Caster binary/F924.evidence.md`, `F459.7.evidence.md` G12). It is
reached when the defender is the neutral player, the attacker holds Great Unbinding and the lair
has a non-Fantastic unit. Probably a typo for `NOGREATUNBINDINGLAIR`.

## 3. `GETSTAT`'s ability-strength form always reads the calculated record

The four-argument `GETSTAT(u, sel, layer, which)` for selectors 58–66 ignores `layer` and reads
`Units` (the calculated record) even when `layer` is 1 (`Reference docs/Caster binary/F925.4.evidence.md`).
This is the engine's behaviour, but these scripts pass layer 1 and then write the base record:
`CreateUnit.CAS!NOTGENERIC!+47 "IF (GetStat(U,AFPoison,1,1)<>100) THEN"`,
`CreateUnit.CAS!NOBASILICA!+14 "IF (GetStat(U,AFPoison,1,1)<>100) THEN"`,
`OverlandEndTurn.CAS!NOLOGISTIC!+29 "IF (GetStat(U,AFPoison,1,1)<>100) THEN"` and
`OverlandEndTurn.CAS!NOMAGITEKSCI!+21 "IF (GetStat(U,AFPoison,1,1)<>100) THEN"`. If the calculated record differs from the
base one at that point, the test reads the wrong value.

## 4. Aether Surge gives every unit mana, which makes Supreme Light apply to all of them

Aether Surge adds 10 to the maximum MP of every friendly unit in combat, not only casters
(`UnitCalc.CAS~"all friendly units gain +10 Max MP :"`).
The engine's Supreme Light then runs, later in the same recalculation, and its test for "has mana"
is maximum MP above 0 (`Reference docs/Caster binary/Units.RecalculateUnits.pas`, Supreme Light at
`$005A714B`). So with both on one side, every unit of that side, casters or not, gets Supreme
Light's bonuses. Is Aether Surge meant to give mana to units that have none?

## 5. Unbalanced brackets

Some conditions and statements miss a `)`. The interpreter reads an unclosed `(` as closed at the
end of the statement (`Reference docs/Caster binary/F932.evidence.md`, 48 sites on the combat path), so
most read as evidently intended. Examples: the Khan the Conqueror level bonus
(`UnitCalcPre.CAS~"SETSTAT(U,ALevel,0,(GETSTAT(U,ALevel,0)+1);"`) and the Tactician gate
(`UnitCalc.CAS~"(SCORINGOPTION(SKhanTheConqueror)=1) %AND (W=NeutralPlayerID) THEN"`).

## 6. The overland Lifted Ship count reads the combat tile

In the owner's overland turn, a sailing unit with no flight of its own counts the Wind Walking units
of its stack (`UnitCalc.CAS!THEIRTURN!` onward). The loop's bound is the number of units on the
unit's own overland tile (`UnitCalc.CAS~"NMAX=NOFUNITSONTILE(P,OX,OY);"`), but each visit reads the
combat tile (`UnitCalc.CAS!THEIRTURN!+12 "UOT=UNITONTILE(combatP(),combatX(),combatY(),N);"`, the form the combat
loops above it use). Outside combat those coordinates are 0, so the loop reads plane 0's tile
(0, 0), not the stack. Probably meant `UNITONTILE(P,OX,OY,N)`.
