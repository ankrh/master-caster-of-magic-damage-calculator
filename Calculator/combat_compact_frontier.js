// Exact MoM 1.31 matrix means over correlated native combat states.
'use strict';

// Evaluated after the calculation scripts. The prepared native calls and their
// phase computes remain the source of roll and admission behavior.
const compactFrontierMapPool = [];
function compileCompactFrontierPlan(a, b, version) {
  if (version !== 'mom_1.31') return {tag:'notHandled'};
  const ranged=dosClickIsRanged(a);
  const kernels=createCombatKernels(true);
  const D=dosClickContext(normalizeCombatUnit(a,version,kernels),
    normalizeCombatUnit(b,version,kernels),ranged,false);
  const caps=[remainingUnitState(D.a).remHP,remainingUnitState(D.b).remHP];
  if (D.refusal) return {tag:'refused',reason:D.refusal,caps};
  if (!caps.every(value=>Number.isSafeInteger(value)&&value>=0))
    return {tag:'notHandled'};
  return {tag:'frontier',D,caps,ranged};
}

function solveCompactFrontier(plan,options={}) {
  if (plan.tag!=='frontier') return plan;
  const {D,caps,ranged}=plan;
  const maxBytes=options.maxArenaBytes??64*1024*1024;
  if(!Number.isSafeInteger(maxBytes)||maxBytes<0)
    throw new Error('Invalid compact arena budget');
  if(options.deadline!==undefined&&!Number.isFinite(options.deadline))
    throw new Error('Invalid compact deadline');
  if(options.shouldCancel?.()) return {tag:'aborted',reason:'cancelled'};
  if(options.deadline!==undefined&&performance.now()>=options.deadline)
    return {tag:'aborted',reason:'deadline'};
  const check=()=>{
    if (options.shouldCancel?.()) throw {compactAbort:'cancelled'};
    if (options.deadline!==undefined&&performance.now()>=options.deadline)
      throw {compactAbort:'deadline'};
  };
  if (D.aBlackSleep) return {tag:'exact',meanDmgToA:0,meanDmgToB:0,
    aRemHP:caps[0],bRemHP:caps[1],arenaBytes:0};
  const priorBudget=combatWorkBudget;
  combatWorkBudget={now:()=>{check();return performance.now();},
    deadline:options.deadline??Infinity,steps:0};
  let work=0,peakBytes=0;
  const frontierBytes=new WeakMap();
  const borrowedMaps=[];
  const frontierMap=()=>{
    const map=compactFrontierMapPool.pop()||new Map();
    borrowedMaps.push(map);
    return map;
  };
  const stages=options.traceStages?[]:null;
  const checkpoint=()=>{if ((++work&63)===0) check();};
  const key=state=>mom131CellStateKey(state);
  const rowKey=row=>key(row.a)+'/'+key(row.b)+(row.fearK===undefined?'':'/'+row.fearK
    +'/'+row.fsOriginFigs);
  const massOf=hist=>{let mass=0;for(const value of hist.values())mass+=value;return mass};
  const addHist=(dest,src,shift,scale)=>{
    for(const [value,mass] of src) {
      const next=value+shift;
      dest.set(next,(dest.get(next)||0)+mass*scale);
    }
  };
  const branch=(row,source,side,outcome,immediate=false)=>{
    const before=row[side];
    const after=(immediate?applyOutcomeDamageToRecord:applyOutcomeDamageToState)(before,outcome);
    mom131CellApplied(after);
    const sum=state=>state.pending[0]+state.pending[1]+state.pending[2];
    const shift=immediate?outcome.damage:sum(after)-sum(before);
    const p=outcome.probability;
    const next={...row,[source]:outcome.state||row[source],
      [side]:after,ha:new Map(),hb:new Map()};
    addHist(next.ha,row.ha,side==='a'?shift:0,p);
    addHist(next.hb,row.hb,side==='b'?shift:0,p);
    return next;
  };
  const merge=(frontier,row)=>{
    const identity=rowKey(row);
    const prior=frontier.get(identity);
    const oldSlots=prior?32+prior.ha.size*3+prior.hb.size*3:0;
    if (prior) {
      addHist(prior.ha,row.ha,0,1);
      addHist(prior.hb,row.hb,0,1);
    } else frontier.set(identity,row);
    const current=prior||row;
    const bytes=(frontierBytes.get(frontier)||0)
      +(32+current.ha.size*3+current.hb.size*3-oldSlots)*8;
    frontierBytes.set(frontier,bytes);
    peakBytes=Math.max(peakBytes,bytes);
    if(bytes>maxBytes) throw {compactAbort:'arenaLimit'};
  };
  const account=frontier=>{
    let slots=0;
    for(const row of frontier.values())slots+=32+row.ha.size*3+row.hb.size*3;
    const bytes=slots*8;
    peakBytes=Math.max(peakBytes,bytes);
    if(bytes>maxBytes) throw {compactAbort:'arenaLimit'};
  };
  const outcomes=(out,source)=>{
    const projected=projectPhaseOutcomes(outcomePaths(out,source),false);
    let mass=0;const list=[];
    for(const outcome of projected) {
      if(!Number.isFinite(outcome.probability)||outcome.probability<0)
        throw new Error('Invalid compact outcome probability');
      mass+=outcome.probability;
      if(outcome.probability>0) list.push(outcome);
    }
    if(Math.abs(mass-1)>1e-9) throw new Error('Compact outcome mass is not one');
    return list;
  };
  const capture=frontier=>{
    if(!stages) return;
    const states=new Map(),aHist=new Map(),bHist=new Map();
    for(const row of frontier.values()) {
      const identity=key(row.a)+'/'+key(row.b);
      for(const [value,weight] of row.ha) {
        const item=identity+'|'+value;
        aHist.set(item,(aHist.get(item)||0)+weight);
        states.set(identity,(states.get(identity)||0)+weight);
      }
      for(const [value,weight] of row.hb) {
        const item=identity+'|'+value;
        bHist.set(item,(bHist.get(item)||0)+weight);
      }
    }
    stages.push({states:[...states],aHist:[...aHist],bHist:[...bHist]});
  };
  const runPhase=(frontier,phase)=>{
    if(!phase) return frontier;
    const next=frontierMap();
    for(const row of frontier.values()) {
      checkpoint();
      const source=row[phase.source],target=row[phase.target];
      const sAlive=(phase.sourceFigures||healingStateAlive)(source);
      const out=phase.compute(sAlive,healingStateAlive(target),
        healingStateRemainingHp(target),{sourceState:source,targetState:target});
      for(const outcome of outcomes(out,source)) {
        checkpoint();
        merge(next,branch(row,phase.source,phase.target,outcome,!!phase.appliesToRecord));
      }
    }
    account(frontier);account(next);
    capture(next);
    return next;
  };
  const aTouchG=gazeTouchParams(D.aGaze,true,D.aBlackSleep,false);
  const bTouchG=gazeTouchParams(D.bGaze,true,D.bBlackSleep,false);
  const aGazeActive=!D.aBlackSleep&&(D.aGazeKill.stoningActive||D.aGazeKill.deathActive
    ||D.a.effectiveGazeRanged>0||D.a.effectiveDoomGaze>0);
  const bGazeActive=!D.bBlackSleep&&(D.bGazeKill.stoningActive||D.bGazeKill.deathActive
    ||D.b.effectiveGazeRanged>0||D.b.effectiveDoomGaze>0);
  const aFearFor=(alive,rolled)=>D.aFear&&D.bPFear>0
    ?calcUnfearedDist(alive,rolled,D.bPFear):null;
  const bFearFor=(alive,rolled)=>D.aFear
    ?calcUnfearedDist(alive,rolled,D.bPFear):null;
  const strike={a:D.a,b:D.b,aImmSpell:D.aImm.melee,
    bInvulnBonus:D.bInvulnBonus,aFearForCell:aFearFor,
    aDoomsB:D.aMeleeDoomsB,bDefVsA:D.bDefVsA,
    bToBlockVsAMelee:D.bToBlockVsAMelee,aTouch:D.aTouchMelee,
    bBlurChance:D.bBlurChance};
  const counter=buildCounterPhase({a:D.a,b:D.b,bImmSpell:D.bImm.melee,
    aInvulnBonus:D.aInvulnBonus,bFearForCell:bFearFor,
    bDoomsA:D.bMeleeDoomsA,bBlackSleep:D.bBlackSleep,
    aDefVsB:D.aDefVsB,aToBlockVsBMelee:D.aToBlockVsBMelee,
    bTouch:D.bTouchMelee,aBlurChance:D.aBlurChance,
    bCounterHaste:D.bHaste});
  const melee=buildMeleePhase({...strike,aHaste:D.aHaste});
  const noFearStrike=buildFirstStrikeComputes(strike).aStrikeNoFear;
  const pairMeans=(frontier,mode='ordinary')=>{
    const means=[0,0];
    let totalMass=0;
    const pendingSum=state=>state.pending[0]+state.pending[1]+state.pending[2];
    const contribution=(hist,shift,cap)=>{
      let value=0;
      for(const [damage,mass] of hist) value+=mass*shownDamage(damage+shift,cap);
      return value;
    };
    for(const row of frontier.values()) {
      checkpoint();
      const aBefore=row.a,bBefore=row.b;
      const rowMass=massOf(row.ha);
      if(Math.abs(rowMass-massOf(row.hb))>1e-9)
        throw new Error('Compact terminal history masses differ');
      totalMass+=rowMass;
      const counterOut=counter.compute(healingStateAlive(bBefore),
        healingStateAlive(aBefore),healingStateRemainingHp(aBefore),
        {sourceState:bBefore,targetState:aBefore});
      const counterOutcomes=outcomes(counterOut,bBefore);
      const groups=new Map();
      for(const incoming of counterOutcomes) {
        checkpoint();
        const healedB=incoming.state||bBefore;
        const identity=key(healedB);
        let group=groups.get(identity);
        if(!group) {
          group={state:healedB,probability:0,incoming:[]};
          groups.set(identity,group);
        }
        group.probability+=incoming.probability;
        group.incoming.push(incoming);
      }
      let conditionalMass=0;
      for(const group of groups.values()) {
        const healedB=group.state;
        const strikeOut=mode==='none'?{dist:[1]}:mode==='repeat'
          ?noFearStrike(Math.max(0,row.fearK+row.a.record.Cur_Figures-row.fsOriginFigs),
            healingStateAlive(healedB),healingStateRemainingHp(healedB),
            {sourceState:aBefore,targetState:healedB})
          :melee.compute(healingStateAlive(aBefore),healingStateAlive(healedB),
            healingStateRemainingHp(healedB),
            {sourceState:aBefore,targetState:healedB});
        const strikeOutcomes=outcomes(strikeOut,aBefore);
        let strikeMass=0;
        for(const outgoing of strikeOutcomes) {
          checkpoint();
          strikeMass+=outgoing.probability;
          if((outgoing.state||aBefore).record.hits===0)
            for(const incoming of group.incoming)
              mom131CellApplied(applyOutcomeDamageToState(outgoing.state||aBefore,incoming));
          const afterB=applyOutcomeDamageToState(healedB,outgoing);
          mom131CellApplied(afterB);
          means[1]+=group.probability*outgoing.probability*contribution(row.hb,
            pendingSum(afterB)-pendingSum(bBefore),caps[1]);
        }
        for(const incoming of group.incoming) {
          checkpoint();
          const after=applyOutcomeDamageToState(aBefore,incoming);
          mom131CellApplied(after);
          means[0]+=incoming.probability*strikeMass*contribution(row.ha,
            pendingSum(after)-pendingSum(aBefore),caps[0]);
        }
        conditionalMass+=group.probability*strikeMass;
      }
      if(Math.abs(conditionalMass-1)>1e-9)
        throw new Error('Compact terminal conditional mass is not one');
    }
    if(Math.abs(totalMass-1)>1e-9)
      throw new Error('Compact terminal frontier mass is not one');
    return means;
  };
  try {
    let frontier=frontierMap();
    const a=combatHealStateFromUnit(D.a),b=combatHealStateFromUnit(D.b);
    merge(frontier,{a,b,ha:new Map([[0,1]]),hb:new Map([[0,1]])});
    account(frontier);
    let terminalMeans=null;
    if(ranged) {
      // Ranged has no subsequent cross-side read; retain the native touch kernel.
      const aAlive=healingStateAlive(a),bAlive=healingStateAlive(b);
      const base=aAlive>0&&caps[1]>0&&D.a.rtb>0
        ?(D.aSharedDoomsB?calcDoomDist(aAlive,D.a.rtb)
          :calcTotalDamageDist(aAlive,D.a.rtb,D.a.toHitRtb,
            D.bDefVsAShared,D.bToBlockVsAShared,D.b.hp,
            D.bInvulnBonus,D.bBlurChance)):[1];
      const imm=!(D.aImm.ranged&&aAlive>0&&bAlive>0&&caps[1]>0)
        ?null:dosSpellDamageDist(D.aImm.ranged,b);
      const spec={...dosTouchSpec(D.aTouchShared),targetHP:D.b.hp,
        immDist:imm,sourceState:a,kernels:D.a.kernels};
      let volley=convolveTouchAttacks(base,aAlive,spec);
      if(D.aHasteRangedRepeat&&D.a.rtb>0&&aAlive>0&&caps[1]>0)
        volley=repeatTouchAttack(volley,base,aAlive,spec);
      const phase={source:'a',target:'b',compute:()=>volley};
      frontier=runPhase(frontier,phase);
    } else {
      const thrown=D.a.thrownType!=='none'&&D.a.rtb>0&&!D.aBlackSleep;
      frontier=runPhase(frontier,buildThrownPhase(thrown,{a:D.a,b:D.b,
        aDoomsB:D.aSharedDoomsB,bDefForThrown:D.bDefVsAShared,
        bToBlockVsAShared:D.bToBlockVsAShared,
        bInvulnBonus:D.bInvulnBonus,bBlurChance:D.bBlurChance,
        aImmSpell:D.aImm.thrown,aTouch:D.aTouchShared,aHaste:D.aHaste}));
      frontier=runPhase(frontier,buildAttackerGazePhase(aGazeActive,
        {a:D.a,b:D.b,aGazeKill:D.aGazeKill,
          aGazeDoomStrP:Math.max(0,D.a.effectiveDoomGaze||0),
          bDefForGaze:D.bDefVsAShared,bInvulnBonus:D.bInvulnBonus,
          bBlurChance:D.bBlurChance,bBlackSleep:D.bBlackSleep,
          bToBlockVsAAll:D.bToBlockVsAShared,aImmSpell:D.aImm.gaze,
          aTouch:aTouchG}));
      frontier=runPhase(frontier,buildDefenderGazePhase(bGazeActive,
        {a:D.a,b:D.b,bGazeKill:D.bGazeKill,
          bGazeDoomStrP:Math.max(0,D.b.effectiveDoomGaze||0),
          aDefForGaze:D.aDefVsBShared,aInvulnBonus:D.aInvulnBonus,
          aBlurChance:D.aBlurChance,aBlackSleep:D.aBlackSleep,
          aToBlockVsBAll:D.aToBlockVsBShared,bImmSpell:D.bImm.gaze,
          bTouch:bTouchG}));
      frontier=runPhase(frontier,D.wallOfFire?buildWallOfFirePhase(D.wallOfFire):null);
      if(D.hasFirstStrike) {
        const afterFs=frontierMap();
        for(const row of frontier.values()) {
          const figures=Math.max(0,mom131FirstStrikeFigures(row.a));
          const fear=aFearFor(figures,row.b.record.Cur_Figures);
          const draws=fear||Array.from({length:figures+1},(_,k)=>k===figures?1:0);
          for(let k=0;k<draws.length;k++) if(draws[k]>0) {
            const strikeOut=noFearStrike(k,healingStateAlive(row.b),
              healingStateRemainingHp(row.b),{sourceState:row.a,targetState:row.b});
            for(const outcome of outcomes(strikeOut,row.a)) {
              checkpoint();
              const next=branch(row,'a','b',{...outcome,
                probability:outcome.probability*draws[k]});
              next.fearK=k;
              next.fsOriginFigs=row.a.record.Cur_Figures;
              merge(afterFs,next);
            }
          }
        }
        account(frontier);account(afterFs);
        terminalMeans=pairMeans(afterFs,D.aHaste?'repeat':'none');
      } else terminalMeans=pairMeans(frontier);
    }
    let mass=0,meanA=0,meanB=0;
    if(terminalMeans) [meanA,meanB]=terminalMeans;
    else for(const row of frontier.values()) {
      const aMass=massOf(row.ha),bMass=massOf(row.hb);
      if(Math.abs(aMass-bMass)>1e-9) throw new Error('Compact side history masses differ');
      mass+=aMass;
      for(const [damage,p] of row.ha) meanA+=p*shownDamage(damage,caps[0]);
      for(const [damage,p] of row.hb) meanB+=p*shownDamage(damage,caps[1]);
    }
    if(!terminalMeans&&Math.abs(mass-1)>1e-9)
      throw new Error('Compact frontier mass is not one');
    check();
    return {tag:'exact',meanDmgToA:meanA,meanDmgToB:meanB,
      aRemHP:caps[0],bRemHP:caps[1],arenaBytes:peakBytes,transitions:work,
      ...(stages?{stages}:{} )};
  } catch(error) {
    if(error.compactAbort) return {tag:'aborted',reason:error.compactAbort};
    if(error instanceof CombatDeadlineExceeded) return {tag:'aborted',reason:'deadline'};
    if(error.combatSupportGap) return {tag:'unsupported',reason:error.message};
    throw error;
  } finally {
    for(const map of borrowedMaps) {
      map.clear();
      compactFrontierMapPool.push(map);
    }
    combatWorkBudget=priorBudget;
  }
}
