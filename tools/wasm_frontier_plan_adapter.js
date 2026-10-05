// INSTRUMENT: numeric plan adapter for isolated F629 WASM means-only browser comparisons.
'use strict';
globalThis.wasmFrontierMeans=function(plan,wasm,deadline=-1){
  if(plan.tag!=='frontier')throw Error('Expected an admitted compact frontier plan');
  const D=plan.D;
  if(D.aBlackSleep)return {means:[0,0],memoryBytes:wasm.memory.buffer.byteLength};
  const stateArray=state=>[...state.record.damage,
    state.record.front_figure_damage,state.record.Cur_Figures,
    state.record.Extra_Hits,state.record.hits,...state.pending];
  const setTouch=touch=>{
    wasm.frontier_touch_clear();
    [touch.poisonStr,touch.poisonFail,touch.poisonKind,touch.stoningFail,
      touch.deathTouchFail,touch.dispelEvilFail,touch.destructionFail]
      .forEach((value,index)=>wasm.frontier_touch_set(index,value));
  };
  const setArea=spell=>{
    wasm.frontier_immolation_enable(Number(!!spell));
    if(!spell)return;
    [spell.exit?0:spell.attack_strength,
      spell.exit?0:dosHitChance(0),
      spell.exit?0:Math.max(0,spell.defense),
      spell.exit?0:dosBlockChance(spell.to_block),
      Number(!!spell.invulnerability),Number(!!spell.automatic),
      Number(!!spell.exit)]
      .forEach((value,index)=>wasm.frontier_area_set(index,value));
  };
  const setAttack=(strength,hit,defense,block,target,inv,
    haste,kind,blur,automatic)=>{
    [strength,hit,defense,block,target.hp,inv,Number(haste),kind,blur,
      Number(automatic)]
      .forEach((value,index)=>wasm.frontier_attack_set(index,value));
  };
  const step=(phase,status)=>{
    if(status){
      const error=Error('WASM '+phase+' status '+status+
        ' resource='+wasm.frontier_capacity_error_get());
      error.wasmResourceFailure=status===1;
      error.wasmDeadline=status===5;
      throw error;
    }
  };
  for(const [side,unit] of [[0,D.a],[1,D.b]])
    stateArray(combatHealStateFromUnit(unit)).forEach((value,index)=>
      wasm.frontier_seed_set(side,index,BigInt(value)));
  wasm.frontier_reset();
  wasm.frontier_profile_reset();
  wasm.frontier_set_deadline(deadline);
  if(deadline>=0&&performance.now()>=deadline){
    const error=Error('WASM deadline before phase work');
    error.wasmDeadline=true;
    throw error;
  }
  const setHeal=(side,touch,unit)=>{
    const active=touch.lifeStealMod!=null,source=unit.dos.healingSource?.battle;
    [source?.Max_Figures||0,source?source.hits-source.Extra_Hits:0,
      active?touch.lifeStealRes+touch.lifeStealMod:0,Number(active)]
      .forEach((value,index)=>wasm.frontier_heal_set(side,index,value));
  };
  setHeal(0,D.aTouchMelee,D.a);
  setHeal(1,D.bTouchMelee,D.b);
  wasm.frontier_fear_set(Number(D.aFear&&D.bPFear>0),D.bPFear);
  if(plan.ranged){
    const touch=D.aTouchShared;
    setHeal(0,touch,D.a);
    setAttack(D.a.rtb,D.a.toHitRtb,D.bDefVsAShared,D.bToBlockVsAShared,
      D.b,D.bInvulnBonus,D.aHasteRangedRepeat,touch.conventionalKind,
      D.bBlurChance,D.aSharedDoomsB);
    setTouch(touch);setArea(D.aImm.ranged);
    step('ranged',touch.lifeStealMod!=null
      ?wasm.frontier_step_life(0,1):wasm.frontier_step_touch(0,1));
    step('direct',wasm.frontier_direct_means(...plan.caps));
  }else{
    if(D.a.thrownType!=='none'&&D.a.rtb>0){
      const touch=D.aTouchShared;
      setHeal(0,touch,D.a);
      setAttack(D.a.rtb,D.a.toHitRtb,D.bDefVsAShared,D.bToBlockVsAShared,
        D.b,D.bInvulnBonus,D.aHaste,touch.conventionalKind,
        D.bBlurChance,D.aSharedDoomsB);
      setTouch(touch);setArea(D.aImm.thrown);
      step('thrown',touch.lifeStealMod!=null
        ?wasm.frontier_step_life(0,1):wasm.frontier_step_touch(0,1));
    }
    for(const side of [0,1]){
      const unit=side?D.b:D.a,target=side?D.a:D.b;
      const kill=side?D.bGazeKill:D.aGazeKill;
      const active=!(side?D.bBlackSleep:D.aBlackSleep)&&
        (kill.stoningActive||kill.deathActive||
          unit.effectiveGazeRanged>0||unit.effectiveDoomGaze>0);
      if(!active)continue;
      const touch=gazeTouchParams(side?D.bGaze:D.aGaze,true,
        side?D.bBlackSleep:D.aBlackSleep,false);
      setAttack(unit.effectiveGazeRanged,unit.toHitRtb,
        side?D.aDefVsBShared:D.bDefVsAShared,
        side?D.aToBlockVsBShared:D.bToBlockVsAShared,target,
        side?D.aInvulnBonus:D.bInvulnBonus,0,touch.conventionalKind,
        side?D.aBlurChance:D.bBlurChance,
        side?D.aBlackSleep:D.bBlackSleep);
      setTouch(touch);setArea(side?D.bImm.gaze:D.aImm.gaze);
      const heal=unit.dos.healingSource?.battle,activeHeal=touch.lifeStealMod!=null;
      [heal?.Max_Figures||0,heal?heal.hits-heal.Extra_Hits:0,
        activeHeal?touch.lifeStealRes+touch.lifeStealMod:0,Number(activeHeal)]
        .forEach((value,index)=>wasm.frontier_heal_set(side,index,value));
      [kill.stoningFail,target.hp,2,kill.deathFail,unit.effectiveDoomGaze]
        .forEach((value,index)=>wasm.frontier_kill_set(index,value));
      step('gaze'+side,wasm.frontier_step_gaze(side,1-side));
    }
    if(D.wallOfFire){
      setArea(D.wallOfFire);
      step('wall',wasm.frontier_step_area());
    }
    if(D.hasFirstStrike){
      const touch=D.aTouchMelee;
      setHeal(0,touch,D.a);
      setAttack(D.a.atk,D.a.toHitMelee,D.bDefVsA,D.bToBlockVsAMelee,
        D.b,D.bInvulnBonus,0,touch.conventionalKind,
        D.bBlurChance,D.aMeleeDoomsB);
      setTouch(touch);setArea(D.aImm.melee);
      step('first',touch.lifeStealMod!=null
        ?wasm.frontier_step_first_life():wasm.frontier_step_first());
    }
    for(const side of [0,1]){
      const unit=side?D.b:D.a,target=side?D.a:D.b;
      const touch=side?D.bTouchMelee:D.aTouchMelee;
      [side?(D.bBlackSleep?0:D.b.atk):D.a.atk,unit.toHitMelee,
        side?D.aDefVsB:D.bDefVsA,
        side?D.aToBlockVsBMelee:D.bToBlockVsAMelee,target.hp,
        side?D.aInvulnBonus:D.bInvulnBonus,
        Number(side?D.bHaste:(!D.hasFirstStrike&&D.aHaste)),
        touch.conventionalKind,side?D.aBlurChance:D.bBlurChance,
        Number(side?D.bMeleeDoomsA:D.aMeleeDoomsB)]
        .forEach((value,index)=>wasm.frontier_terminal_attack_set(side,index,value));
      wasm.frontier_terminal_touch_clear(side);
      [touch.poisonStr,touch.poisonFail,touch.poisonKind,touch.stoningFail,
        touch.deathTouchFail,touch.dispelEvilFail,touch.destructionFail]
        .forEach((value,index)=>
          wasm.frontier_terminal_touch_set(side,index,value));
      const spell=side?D.bImm.melee:D.aImm.melee;
      wasm.frontier_terminal_area_enable(side,Number(!!spell));
      if(spell)[spell.exit?0:spell.attack_strength,
        spell.exit?0:dosHitChance(0),
        spell.exit?0:Math.max(0,spell.defense),
        spell.exit?0:dosBlockChance(spell.to_block),
        Number(!!spell.invulnerability),Number(!!spell.automatic),
        Number(!!spell.exit)]
        .forEach((value,index)=>wasm.frontier_terminal_area_set(side,index,value));
      const heal=unit.dos.healingSource?.battle,hasHeal=touch.lifeStealMod!=null;
      [heal?.Max_Figures||0,heal?heal.hits-heal.Extra_Hits:0,
        hasHeal?touch.lifeStealRes+touch.lifeStealMod:0,Number(hasHeal)]
        .forEach((value,index)=>wasm.frontier_heal_set(side,index,value));
    }
    const mode=D.hasFirstStrike?(D.aHaste?2:1):0;
    const heals=D.aTouchMelee.lifeStealMod!=null||
      D.bTouchMelee.lifeStealMod!=null;
    step('terminal',heals
      ?wasm.frontier_terminal_heal_means(...plan.caps,mode)
      :wasm.frontier_terminal_means(...plan.caps,mode));
  }
  return {means:[0,1].map(side=>wasm.frontier_terminal_mean_get(side)),
    memoryBytes:wasm.memory.buffer.byteLength,
    allocatedBytes:wasm.frontier_allocated_bytes_get(),
    allocations:wasm.frontier_allocation_count_get(),
    memoryGrows:wasm.frontier_memory_grow_count_get(),
    profile:[0,1,2].map(i=>Number(wasm.frontier_profile_get(i)))};
};
