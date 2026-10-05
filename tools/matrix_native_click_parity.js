// INSTRUMENT: F634 developers compare candidate WASM click, attack calls and phase fields with the JS oracle.
'use strict';
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((request,response)=>{
  const url=request.url.split('?')[0];
  const filename=path.resolve(root,'.'+decodeURIComponent(url==='/'?'/index.html':url));
  if(!filename.startsWith(root+path.sep)){response.writeHead(403).end();return;}
  fs.readFile(filename,(error,data)=>{
    if(error){response.writeHead(404).end();return;}
    response.setHeader('Content-Type',filename.endsWith('.js')?'application/javascript':
      filename.endsWith('.wasm')?'application/wasm':'text/html');response.end(data);
  });
});
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    const result=await page.evaluate(async ({mode,setting})=>{
      document.getElementById('gameVersion').value='mom_1.31';
      document.getElementById('gameVersion').dispatchEvent(new Event('change'));
      ensureMatrixPropertyStateLoaded();
      if(mode==='ranged'){
        matrixPropertyState.global=matrixPropertyState.global.filter(row=>row.key!=='rangedDist');
        matrixPropertyState.global.push({key:'rangedDist',enabled:true,value:2});
      }
      const effects=setting==='mixed'
        ?{a:['haste','flameBlade'],b:['bless','stoneSkin']}
        :{a:setting==='default'?[]:[setting],b:setting==='default'?[]:[setting]};
      for(const side of ['a','b'])for(const key of effects[side]){
        const def=abilityUiDefs().find(d=>d.source==='enchantment'&&d.key===key);
        if(!def)throw Error('Unknown mark '+key);
        matrixPropertyState[side].push({key:def.uiKey,enabled:true,value:true});
      }
      const selectedA=selectedMatrixUnitRow('a'),selectedB=selectedMatrixUnitRow('b');
      const aCandidates=[...predefinedMatrixUnitRows('a',matrixEnchantmentRows('a')),selectedA];
      const bCandidates=[...predefinedMatrixUnitRows('b',matrixEnchantmentRows('b')),selectedB];
      const globals=matrixGlobalsForSide('a',mode,'mom_1.31');
      const context=dosCreatePreparationContext(selectedA.state,selectedB.state,globals);
      const aRows=aCandidates.map(row=>dosPrepareUnit(row.state,'a',context));
      const bRows=bCandidates.map(row=>dosPrepareUnit(row.state,'b',context));
      const wasm=(await WebAssembly.instantiate(await (await fetch('Calculator/combat_wasm_frontier.wasm')).arrayBuffer(),
        {env:{frontier_clock_now:()=>performance.now()}})).instance.exports;
      const packStart=performance.now();
      const transport=dosNativeAbiTransport(aRows,bRows,context,wasm);
      const indices=dosNativeClickIndexTable(transport,wasm);
      const seedIndices=dosNativePlanIndexTable(transport,wasm);
      const baseIndices=dosNativeBaseCallIndexTable(transport,wasm);
      const specialIndices=dosNativeSpecialCallIndexTable(transport,wasm);
      const packMs=performance.now()-packStart;
      const sites=DOS_NATIVE_CLICK_SITES;
      const mismatches=[],targeted=[];let compared=0,skipped=0,queryMs=0,nativeMs=0,
        mismatchCount=0,seedCompared=0,seedMismatchCount=0,
        baseCompared=0,baseMismatchCount=0,specialCompared=0,specialMismatchCount=0,
        phaseCompared=0,phaseMismatchCount=0;
      const pairViewFieldCounts={};
      const comparePhase=(pair,t,clickIndex,index,seedIndex,ai,bi)=>{
        if(pair.run.entryRefusal||pair.run.click.positionRefusal)return;
        const native=dosNativeClickContextSnapshot(wasm,t,clickIndex,index,seedIndex,ai,bi);
        const admission=dosNativeMatchPair(wasm,t,clickIndex,ai,bi);
        const admissionDifference=admission.findIndex((value,i)=>value!==native.admission[i]);
        if(admissionDifference>=0){phaseMismatchCount++;
          if(mismatches.length<12)mismatches.push({ai,bi,admissionDifference,
            expected:admission[admissionDifference],actual:native.admission[admissionDifference]});}
        const isolatedCalls=dosNativeSpecialMatchCalls(wasm,t,clickIndex,index,ai,bi);
        const isolatedSeed=dosNativePlanSeed(wasm,t,seedIndex,ai,bi,
          !!native.admission[2]);
        const seedDifference=isolatedSeed.findIndex((value,i)=>value!==native.seed[i]);
        phaseCompared++;
        if(seedDifference>=0){phaseMismatchCount++;
          if(mismatches.length<12)mismatches.push({ai,bi,contextSeedDifference:seedDifference,
            expected:isolatedSeed[seedDifference],actual:native.seed[seedDifference]});}
        if(isolatedCalls.mask!==native.mask){phaseMismatchCount++;
          if(mismatches.length<12)mismatches.push({ai,bi,callMaskExpected:isolatedCalls.mask,
            callMaskActual:native.mask});}
        for(let slot=0;slot<5;slot++){
          const expected=isolatedCalls.calls[slot],actual=native.calls[slot];
          if(!expected&&!actual)continue;
          phaseCompared++;
          const difference=expected?.findIndex((value,i)=>value!==actual?.[i]);
          if(difference>=0||!expected||!actual){phaseMismatchCount++;
            if(mismatches.length<12)mismatches.push({ai,bi,slot,
              specialSnapshotDifference:difference,expected:expected?.[difference],
              actual:actual?.[difference]});}
        }
        const numer=p=>Math.round(p*512);
        const context=dosClickContext(pair.a,pair.b,!!pair.a.dos.exchange?.ranged,false);
        const fearExpected=pair.a.dos.exchange?.ranged?[0,0,0,0]:[
          Number(!!context.aFear),Number(!!context.bFear),
          numer(context.bPFear),numer(context.aPFear)];
        const fearDifference=fearExpected.findIndex((value,i)=>value!==native.fear[i]);
        phaseCompared++;
        if(fearDifference>=0){phaseMismatchCount++;
          if(mismatches.length<12)mismatches.push({ai,bi,phaseFearDifference:fearDifference,
            expected:fearExpected,actual:native.fear,rawFear:[pair.a.dos.fear,pair.b.dos.fear],
            ranged:pair.a.dos.exchange?.ranged});}
        const wall=pair.a.dos.wallOfFire;
        const liveWall=wall&&!wall.exit;
        const wallExpected=[Number(!!wall),wall?.exit
          ?wall.exit.startsWith('Righteousness')?1:2:0,
          liveWall?wall.attack_strength:0,liveWall?wall.attack_flags:0,
          liveWall?wall.defense:0,liveWall?wall.to_block:0,
          Number(!!(liveWall&&wall.invulnerability)),
          Number(!!(liveWall&&wall.automatic)),Number(!!liveWall),
          liveWall&&!wall.automatic?numer(dosHitChance(0)):0,
          liveWall&&!wall.automatic?numer(dosBlockChance(wall.to_block)):0,
          Number(!!wall)];
        const wallDifference=wallExpected.findIndex((value,i)=>value!==native.wall[i]);
        phaseCompared++;
        if(wallDifference>=0){phaseMismatchCount++;
          if(mismatches.length<12)mismatches.push({ai,bi,phaseWallDifference:wallDifference,
            expected:wallExpected,actual:native.wall,wall});}
        const sourceRecord=side=>dosCreateHealingSource(
          pair.run.preparedUnits[side].g,pair.run.preparedUnits[side].battle,
          pair.run.preparedUnits[side].row).battle;
        const sourceFields=record=>[...record.damage,record.front_figure_damage,
          record.Cur_Figures,record.Extra_Hits,record.hits,record.Max_Figures];
        const snapshot=[...sourceFields(sourceRecord('a')),
          ...sourceFields(sourceRecord('b'))];
        const slots=[pair.a.dos.calls.ranged,pair.a.dos.calls.shared,
          pair.b.dos.calls.shared,pair.a.dos.calls.melee,pair.b.dos.calls.melee];
        const flatten=(value,path='',out=new Map())=>{
          if(value===null||typeof value!=='object')out.set(path,value);
          else if(Array.isArray(value)){
            out.set(path+'.length',value.length);
            value.forEach((entry,i)=>flatten(entry,`${path}[${i}]`,out));
          }else for(const [key,entry] of Object.entries(value))
            flatten(entry,path?`${path}.${key}`:key,out);
          return out;
        };
        for(let slot=0;slot<slots.length;slot++){
          const expected=flatten(slots[slot]||null);
          const actual=flatten(dosNativeCallView(native,slot));
          for(const key of new Set([...expected.keys(),...actual.keys()])){
            phaseCompared++;
            if(!expected.has(key)||!actual.has(key)
                ||!Object.is(expected.get(key),actual.get(key))){phaseMismatchCount++;
              if(mismatches.length<12)mismatches.push({ai,bi,slot,callField:key,
                expected:expected.get(key),actual:actual.get(key),
                expectedPresent:expected.has(key),actualPresent:actual.has(key)});
            }
          }
        }
        const thresholds=slots.map(call=>{
          const touch=dosTouchParams(call,false);
          return touch.lifeStealMod===null?-1:touch.lifeStealRes+touch.lifeStealMod;
        });
        const gazeActive=(unit,gaze,kill,sleep)=>!sleep&&!!gaze&&
          (kill.stoningActive||kill.deathActive
            ||unit.effectiveGazeRanged>0||unit.effectiveDoomGaze>0);
        const stateExpected=[...snapshot,Number(!!pair.a.dos.healingSource),
          Number(!!pair.b.dos.healingSource),...thresholds,
          Number(!!context.hasFirstStrike),Number(!!context.aHaste),
          Number(!!context.bHaste),Number(!!context.aHasteRangedRepeat),
          Number(!!context.aBlackSleep),Number(!!context.bBlackSleep),
          Number(!pair.a.dos.exchange?.ranged&&context.a.thrownType!=='none'
            &&context.a.rtb>0&&!context.aBlackSleep),
          Number(gazeActive(context.a,context.aGaze,context.aGazeKill,
            context.aBlackSleep)),
          Number(gazeActive(context.b,context.bGaze,context.bGazeKill,
            context.bBlackSleep))];
        const stateDifference=stateExpected.findIndex((value,i)=>value!==native.state[i]);
        phaseCompared++;
        if(stateDifference>=0){phaseMismatchCount++;
          if(mismatches.length<12)mismatches.push({ai,bi,phaseStateDifference:stateDifference,
            expected:stateExpected,actual:native.state});}
        // Check the cross-call scalar context that dosClickContext assembles,
        // including which delivered call supplies each target's defenses.
        const ranged=!!pair.a.dos.exchange?.ranged;
        const [volley,aJoint,bJoint,aMelee,bMelee]=native.phases;
        const aShared=ranged?volley:aJoint;
        const delivered=call=>call&&call[0]?call:null;
        const againstA=delivered(bMelee)||delivered(bJoint);
        const againstB=delivered(aMelee)||delivered(aShared);
        const aGaze=!ranged&&aJoint&&aJoint[19]?aJoint:null;
        const bGaze=bJoint&&bJoint[19]?bJoint:null;
        const numerOrZero=(call,index)=>call?call[index]:0;
        const contextActual={
          aAtk:numerOrZero(aMelee,1),bAtk:numerOrZero(bMelee,1),
          aRtb:numerOrZero(aShared,1),bRtb:numerOrZero(bJoint,1),
          aHitMelee:numerOrZero(aMelee,2),bHitMelee:numerOrZero(bMelee,2),
          aHitRtb:numerOrZero(aShared,2),bHitRtb:numerOrZero(bJoint,2),
          aGazeRanged:aGaze&&aGaze[19]!==3?aGaze[1]:0,
          aGazeDoom:aGaze&&aGaze[19]===3?aGaze[1]:0,
          bGazeRanged:bGaze&&bGaze[19]!==3?bGaze[1]:0,
          bGazeDoom:bGaze&&bGaze[19]===3?bGaze[1]:0,
          firstStrike:native.state[23],aHaste:native.state[24],
          bHaste:native.state[25],aHasteRangedRepeat:native.state[26],
          aBlackSleep:native.state[27],bBlackSleep:native.state[28],
          aMeleeDoomsB:numerOrZero(aMelee,5),
          bMeleeDoomsA:numerOrZero(bMelee,5),
          aSharedDoomsB:numerOrZero(aShared,5),
          aInvulnBonus:againstA&&againstA[17]?2:0,
          bInvulnBonus:againstB&&againstB[17]?2:0,
          aBlur:numerOrZero(againstA,18),bBlur:numerOrZero(againstB,18),
          bBlockAMelee:numerOrZero(aMelee,3),
          bBlockAShared:numerOrZero(aShared,3),
          aBlockBMelee:numerOrZero(bMelee,3),
          aBlockBShared:numerOrZero(bJoint,3),
          bDefAMelee:numerOrZero(aMelee,4),
          bDefAShared:numerOrZero(aShared,4),
          aDefBMelee:numerOrZero(bMelee,4),
          aDefBShared:numerOrZero(bJoint,4),
          aFear:native.fear[0],bFear:native.fear[1],
          bPFear:native.fear[2],aPFear:native.fear[3],
        };
        const contextExpected={
          aAtk:context.a.atk,bAtk:context.b.atk,
          aRtb:context.a.rtb,bRtb:context.b.rtb,
          aHitMelee:numer(context.a.toHitMelee),
          bHitMelee:numer(context.b.toHitMelee),
          aHitRtb:numer(context.a.toHitRtb),bHitRtb:numer(context.b.toHitRtb),
          aGazeRanged:context.a.effectiveGazeRanged,
          aGazeDoom:context.a.effectiveDoomGaze,
          bGazeRanged:context.b.effectiveGazeRanged,
          bGazeDoom:context.b.effectiveDoomGaze,
          firstStrike:Number(!!context.hasFirstStrike),
          aHaste:Number(!!context.aHaste),bHaste:Number(!!context.bHaste),
          aHasteRangedRepeat:Number(!!context.aHasteRangedRepeat),
          aBlackSleep:Number(!!context.aBlackSleep),
          bBlackSleep:Number(!!context.bBlackSleep),
          aMeleeDoomsB:Number(!!context.aMeleeDoomsB),
          bMeleeDoomsA:Number(!!context.bMeleeDoomsA),
          aSharedDoomsB:Number(!!context.aSharedDoomsB),
          aInvulnBonus:context.aInvulnBonus,bInvulnBonus:context.bInvulnBonus,
          aBlur:numer(context.aBlurChance),bBlur:numer(context.bBlurChance),
          bBlockAMelee:numer(context.bToBlockVsAMelee),
          bBlockAShared:numer(context.bToBlockVsAShared),
          aBlockBMelee:numer(context.aToBlockVsBMelee),
          aBlockBShared:numer(context.aToBlockVsBShared),
          bDefAMelee:context.bDefVsA,bDefAShared:context.bDefVsAShared,
          aDefBMelee:context.aDefVsB,aDefBShared:context.aDefVsBShared,
          aFear:Number(!!context.aFear),bFear:Number(!!context.bFear),
          bPFear:numer(context.bPFear),aPFear:numer(context.aPFear),
        };
        for(const key of Object.keys(contextExpected)){
          phaseCompared++;
          if(contextExpected[key]!==contextActual[key]){
            phaseMismatchCount++;
            if(mismatches.length<12)mismatches.push({ai,bi,contextField:key,
              expected:contextExpected[key],actual:contextActual[key]});
          }
        }
        for(let slot=0;slot<slots.length;slot++){
          const call=slots[slot],got=native.phases[slot];
          if(!call||!got){if(!!call!==!!got){phaseMismatchCount++;
            if(mismatches.length<12)mismatches.push({ai,bi,slot,phasePresence:true});}continue;}
          const touch=dosTouchParams(call,false);
          const gaze=call.gazeKills?dosGazeKillParams(call,false):{
            stoningActive:call.attack_ranged_type===103||call.attack_ranged_type===104,
            deathActive:call.attack_ranged_type===104||call.attack_ranged_type===105,
            stoningReaches:false,stoningFail:0,deathFail:0};
          const imm=call.immolation;
          const riderMask=(touch.placed.dispelEvil?1:0)
            |(touch.placed.stoningTouch?2:0)|(touch.placed.deathTouch?4:0)
            |(touch.placed.lifeSteal?8:0)|(touch.placed.destruction?16:0)
            |(touch.placed.poison?32:0);
          const gazeMask=(gaze.stoningActive?1:0)|(gaze.deathActive?2:0);
          const gazeReach=(gaze.stoningReaches?1:0)
            |(call.gazeKills?.some(entry=>entry.key==='deathGaze')?2:0);
          const expected=[Number(dosCallDelivers(call)),dosCallStrength(call),
            dosCallDelivers(call)?numer(dosHitChance(call.to_hit)):0,
            dosCallDelivers(call)?numer(dosBlockChance(call.defender_to_block)):0,
            dosCallDelivers(call)?Math.max(0,call.defense_special):0,
            Number(dosCallAutomatic(call)),touch.conventionalKind,touch.poisonKind,
            touch.poisonStr,numer(touch.poisonFail),numer(touch.stoningFail),
            numer(touch.deathTouchFail),numer(touch.dispelEvilFail),
            numer(touch.destructionFail),touch.lifeStealMod??-1,
            touch.lifeStealRes??-1,riderMask,
            Number(!!(dosCallDelivers(call)&&call.invulnerability)),
            dosCallDelivers(call)&&call.blur?numer(mom131RandomFaceChance(10,10)):0,
            gazeMask,gazeReach,numer(gaze.stoningFail),numer(gaze.deathFail),
            Number(!!imm),Number(!!imm?.exit),imm&&!imm.exit?imm.attack_strength:0,
            imm&&!imm.exit?imm.attack_flags:0,imm&&!imm.exit?imm.defense:0,
            imm&&!imm.exit?imm.to_block:0,
            Number(!!(imm&&!imm.exit&&imm.automatic)),
            Number(!!(imm&&!imm.exit&&imm.invulnerability)),
            Number(!!(dosCallDelivers(call)&&call.riders?.some(entry=>
              entry.key==='lifeSteal'&&entry.heals))),
            imm&&!imm.exit&&dosCallDelivers(call)&&!imm.automatic
              ?numer(dosHitChance(0)):0,
            imm&&!imm.exit&&dosCallDelivers(call)&&!imm.automatic
              ?numer(dosBlockChance(imm.to_block)):0,
            Number(!!(imm&&!imm.exit&&dosCallDelivers(call)))];
          const difference=expected.findIndex((value,i)=>value!==got[i]);
          phaseCompared++;
          if(difference>=0){phaseMismatchCount++;
            if(mismatches.length<12)mismatches.push({ai,bi,slot,phaseDifference:difference,
              expected:expected[difference],actual:got[difference],call,got});}
        }
      };
      const comparePreparedUnitView=(pair,t,side,row,ai,bi)=>{
        const view=dosNativePreparedUnitView(wasm,t,side,row);
        const {record, ...expected}=view;
        for(const [field,value] of Object.entries(expected)){
          phaseCompared++;
          if(pair[side][field]!==value){phaseMismatchCount++;
            if(mismatches.length<12)mismatches.push({ai,bi,side,unitField:field,
              expected:value,actual:pair[side][field]});}
        }
        for(const field of MOM131_CELL_RECORD_FIELDS){
          phaseCompared++;
          const actual=pair[side].dos.record[field],value=record[field];
          if(JSON.stringify(actual)!==JSON.stringify(value)){phaseMismatchCount++;
            if(mismatches.length<12)mismatches.push({ai,bi,side,recordField:field,
              expected:value,actual});}
        }
      };
      const firstDeepDifference=(expected,actual,path='')=>{
        if(Object.is(expected,actual))return null;
        if(expected===null||actual===null||typeof expected!=='object'
            ||typeof actual!=='object')return {path,expected,actual};
        const left=Object.keys(expected),right=Object.keys(actual);
        for(const key of new Set([...left,...right])){
          const child=path?`${path}.${key}`:key;
          if(!Object.hasOwn(expected,key)||!Object.hasOwn(actual,key))
            return {path:child,expected:expected[key],actual:actual[key],
              expectedPresent:Object.hasOwn(expected,key),actualPresent:Object.hasOwn(actual,key)};
          const difference=firstDeepDifference(expected[key],actual[key],child);
          if(difference)return difference;
        }
        return null;
      };
      const comparePairView=(pair,t,clickIndex,index,seedIndex,
        aPreparedRows,bPreparedRows,ai,bi)=>{
        const snapshot=dosNativeClickContextSnapshot(wasm,t,clickIndex,index,
          seedIndex,ai,bi);
        const admission=dosNativeAdmission(wasm,t,clickIndex,ai,bi,
          aPreparedRows,bPreparedRows);
        const reconstructed=dosNativePairView(wasm,t,snapshot,admission,
          aPreparedRows[ai],bPreparedRows[bi],ai,bi);
        for(const side of ['a','b']){
          phaseCompared++;
          const difference=firstDeepDifference(pair[side],reconstructed[side]);
          if(difference){phaseMismatchCount++;
            pairViewFieldCounts[difference.path]=(pairViewFieldCounts[difference.path]||0)+1;
            if(mismatches.length<12)mismatches.push({ai,bi,side,pairViewDifference:difference});}
        }
        const ranged=!!pair.a.dos.exchange?.ranged;
        const expectedContext=dosClickContext(pair.a,pair.b,ranged,false);
        const actualContext=dosNativeClickContextView(snapshot,reconstructed);
        phaseCompared++;
        const contextDifference=firstDeepDifference(expectedContext,actualContext);
        if(contextDifference){phaseMismatchCount++;
          pairViewFieldCounts[`context.${contextDifference.path}`]=
            (pairViewFieldCounts[`context.${contextDifference.path}`]||0)+1;
          if(mismatches.length<12)mismatches.push({ai,bi,
            contextViewDifference:contextDifference});}
      };
      const compareSpecial=(pair,t,clickIndex,index,ai,bi)=>{
        if(pair.run.entryRefusal||pair.run.click.positionRefusal)return;
        const native=dosNativeSpecialMatchCalls(wasm,t,clickIndex,index,ai,bi);
        const wall=pair.a.dos.wallOfFire;
        const wallExpected=[Number(!!wall),wall?.exit
          ?wall.exit.startsWith('Righteousness')?1:2:0,
          wall&&!wall.exit?wall.attack_strength:0,
          wall&&!wall.exit?wall.attack_flags:0,
          wall&&!wall.exit?wall.defense:0,
          wall&&!wall.exit?wall.to_block:0,
          Number(!!(wall&&!wall.exit&&wall.invulnerability)),
          Number(!!(wall&&!wall.exit&&wall.automatic))];
        if(wallExpected.some((value,i)=>value!==native.wall[i])){
          specialMismatchCount++;
          if(mismatches.length<12)mismatches.push({ai,bi,wallExpected,
            wallActual:native.wall,wall});
        }
        specialCompared++;
        if(native.mask && !pair.a.dos.exchange?.ranged){
          const fears=[pair.a.dos.fear,pair.b.dos.fear];
          for(let side=0;side<2;side++){
            const expected=[Number(!!fears[side]?.fears),Number(!!fears[side]?.roll),
              fears[side]?.roll?.resistance||0];
            const actual=native.fear.slice(side*3,side*3+3);
            specialCompared++;
            if(expected.some((value,i)=>value!==actual[i])){
              specialMismatchCount++;
              if(mismatches.length<12)mismatches.push({ai,bi,side,fearExpected:expected,
                fearActual:actual});
            }
          }
        }
        const slots=[pair.a.dos.calls.ranged,pair.a.dos.calls.shared,
          pair.b.dos.calls.shared,pair.a.dos.calls.melee,pair.b.dos.calls.melee];
        for(let slot=0;slot<5;slot++){
          const call=slots[slot],got=native.calls[slot];
          if(!call||!got)continue;
          const attacker=pair.run.g.BATTLE_UNIT[slot===2||slot===4?1:0];
          const defender=pair.run.g.BATTLE_UNIT[slot===2||slot===4?0:1];
          const g=pair.run.g,imm=call.immolation;
          const res=realm=>Combat_Effective_Resistance(g,defender,realm);
          const rider=key=>call.riders?.find(entry=>entry.key===key);
          const mask=(rider('dispelEvil')?1:0)|(rider('stoningTouch')?2:0)
            |(rider('deathTouch')?4:0)|(rider('lifeSteal')?8:0)
            |(rider('destruction')?16:0)|(call.poison?32:0);
          const gaze=(call.gazeKills?.some(entry=>entry.key==='stoningGaze')?1:0)
            |(call.gazeKills?.some(entry=>entry.key==='deathGaze')?2:0);
          const expected={13:Number(!!imm),14:Number(!!imm?.exit),
            15:imm&&!imm.exit?imm.defense:0,16:imm&&!imm.exit?imm.to_block:0,
            17:Number(!!(imm&&!imm.exit&&imm.automatic)),
            18:Number(!!(imm&&!imm.exit&&imm.invulnerability)),
            19:gaze,20:-Math.abs(attacker.Spec_Att_Attrib),
            21:mask,22:rider('dispelEvil')?.save_modifier||0,
            23:rider('stoningTouch')?.save_modifier||0,
            24:rider('deathTouch')?.save_modifier||0,
            25:rider('lifeSteal')?.save_modifier||0,
            26:call.automatic_damage??-1,27:call.conventional_kind,
            28:call.poison?.rolls||0,29:res(sbr_Nature),30:res(sbr_Death),
            31:res(sbr_Life),32:res(sbr_Chaos),33:res(sbr_NONE),
            34:Number(!!call.invulnerability),35:Number(!!call.blur),
            36:Number(!!rider('lifeSteal')?.heals),
            37:imm&&!imm.exit?imm.attack_flags:0,
            38:imm&&!imm.exit?imm.attack_strength:0};
          const indices=call.exit?call.exit.startsWith('attack strength 0')
            ?[13,14,15,16,17,18,19,20,29,30,31,32,33,37,38]:[]
            :Object.keys(expected).map(Number);
          const difference=indices.find(i=>expected[i]!==got[i]);
          specialCompared++;
          if(difference!==undefined){
            specialMismatchCount++;
            if(mismatches.length<12)mismatches.push({ai,bi,slot,specialDifference:difference,
              expected:expected[difference],actual:got[difference],call,got});
          }
        }
      };
      const compareBase=(pair,t,clickIndex,index,ai,bi)=>{
        if(pair.run.entryRefusal||pair.run.click.positionRefusal)return;
        const nativeMatch=dosNativeBaseMatchCalls(wasm,t,clickIndex,index,ai,bi);
        const slotKeys=[['a','ranged'],['a','shared'],['b','shared'],
          ['a','melee'],['b','melee']];
        const expectedMask=slotKeys.reduce((mask,[side,key],slot)=>
          mask|(pair[side].dos.calls[key]?(1<<slot):0),0);
        if(nativeMatch.mask!==expectedMask){
          baseMismatchCount++;
          if(mismatches.length<12)mismatches.push({ai,bi,expectedMask,
            nativeMask:nativeMatch.mask});
        }
        const calls=[[pair.a.dos.calls,'a',0],[pair.b.dos.calls,'b',1]];
        for(const [bundle,side,sideIndex] of calls)for(const [key,mode] of
          [['melee',0],['shared',1],['ranged',2]]){
          const call=bundle[key];if(!call)continue;
          const counter=sideIndex;
          const slot=slotKeys.findIndex(([s,k])=>s===side&&k===key);
          const native=nativeMatch.calls[slot];
          const exit=call.exit?.startsWith('Figs <=')?1:
            call.exit===BU_PA_EXIT_FLYING_DEFENDER?2:
            call.exit?.startsWith('attack strength 0')?3:0;
          const expected=[exit,mode,counter,
            pair.run.g.BATTLE_UNIT[sideIndex].Cur_Figures,
            call.attack_strength,call.to_hit,call.defender_to_block,
            call.defense_special,call.attack_flags,call.channel_attack_flags,
            call.attack_ranged_type,call.attack_magic_realm,call.attack_immunities];
          const limit=exit===1||exit===2?4:exit===3?1:13;
          const difference=Array.from({length:limit},(_,i)=>i)
            .find(i=>expected[i]!==native[i]);
          const typeDifference=exit===3&&call.attack_ranged_type!==native[10];
          baseCompared++;
          if(difference!==undefined||typeDifference){
            baseMismatchCount++;
            if(mismatches.length<12)mismatches.push({ai,bi,side,key,
              baseDifference:difference,typeDifference,expected,native,
              attacker:pair.run.g.BATTLE_UNIT[sideIndex],
              defender:pair.run.g.BATTLE_UNIT[1-sideIndex],
              wall:pair.run.g.battlefield.walls,
              walled:pair.run.g.battlefield.walled});
          }
        }
      };
      const seedMismatch=(pair,seed)=>{
        const sides=[pair.a,pair.b];
        const expected=sides.flatMap((unit,side)=>{
          const record=unit.dos.record;
          const damage=record.damage.reduce((sum,value)=>sum+(value&255),0);
          return [...record.damage,record.front_figure_damage,record.Cur_Figures,
            record.Extra_Hits,record.hits,unit.figs*unit.hp-damage,
            Number(unit.dos.firstStrike),Number(unit.dos.negateFirstStrike),
            Number(unit.dos.haste),Number(unit.dos.blackSleep),
            Number(side===0&&unit.dos.hasteRangedRepeat)];
        });
        return expected.findIndex((value,index)=>value!==seed[index]);
      };
      for(let ai=0;ai<aRows.length;ai++)for(let bi=0;bi<bRows.length;bi++){
        if(!aRows[ai].supported||!bRows[bi].supported){skipped++;continue;}
        let start=performance.now();
        const pair=portResolvePrepared({a:aRows[ai],b:bRows[bi]},{matrixMeans:true});
        queryMs+=performance.now()-start;
        if(!pair.supported){skipped++;continue;}
        start=performance.now();
        const native=dosNativeMatchPair(wasm,transport,indices,ai,bi);
        nativeMs+=performance.now()-start;
        const decoded=dosNativeAdmission(wasm,transport,indices,ai,bi,aRows,bRows);
        phaseCompared+=2;
        for(const field of ['test','site'])if(
          (pair.a.dos.refusal?.[field]??null)!==(decoded.refusal?.[field]??null)){
          phaseMismatchCount++;
          if(mismatches.length<12)mismatches.push({ai,bi,refusalField:field,
            expected:pair.a.dos.refusal,actual:decoded.refusal});
        }
        const seed=dosNativePlanSeed(wasm,transport,seedIndices,ai,bi,!!native[2]);
        comparePreparedUnitView(pair,transport,'a',ai,ai,bi);
        comparePreparedUnitView(pair,transport,'b',bi,ai,bi);
        compareBase(pair,transport,indices,baseIndices,ai,bi);
        compareSpecial(pair,transport,indices,specialIndices,ai,bi);
        comparePhase(pair,transport,indices,specialIndices,seedIndices,ai,bi);
        comparePairView(pair,transport,indices,specialIndices,seedIndices,
          aRows,bRows,ai,bi);
        const seedDifference=seedMismatch(pair,seed);
        seedCompared++;
        if(seedDifference>=0){
          seedMismatchCount++;
          if(mismatches.length<12)mismatches.push({ai,bi,seedDifference,seed});
        }
        if(pair.run.entryRefusal||pair.run.click.positionRefusal){
          compared++;
          const expectedStatus=pair.run.entryRefusal?5:4;
          if(native[0]!==expectedStatus){
            mismatchCount++;
            if(mismatches.length<12)mismatches.push({ai,bi,
              expectedStatus,entry:pair.run.entryRefusal,position:pair.run.click.positionRefusal,
              native});
          }
          continue;
        }
        const {a,b}=pair.run.squares;
        const attack=pair.run.attack;
        const expectedSite=attack.attack?.decided||attack.attack?.refused||attack.stopped;
        const actualSite=sites[native[1]];
        const ranged=attack.attack?.ranged_attack===1;
        const g=pair.run.g;
        const check=Check_Attack_Ranged(g,0,1);
        const image=[g.BATTLE_UNIT[0].Image_Effect,g.BATTLE_UNIT[1].Image_Effect];
        const cell=g.combat_grid[b[1]].cell[b[0]];
        const rangedGate=pair.a.dos.refusal?.site==='BU_AttackTarget@mom131:0x992EF';
        const wallOfFire=!!pair.a.dos.wallOfFire;
        compared++;
        if(actualSite!==expectedSite||!!native[2]!==ranged
            ||native[12]!==a[0]||native[13]!==a[1]
            ||native[14]!==b[0]||native[15]!==b[1]
            ||native[3]!==check||native[4]!==cell
            ||native[5]!==image[0]||native[6]!==image[1]
            ||!!(native[11]&1)!==rangedGate
            ||!!(native[11]&2)!==wallOfFire){
          mismatchCount++;
          if(mismatches.length<12)mismatches.push({ai,bi,expectedSite,actualSite,
            expectedRanged:ranged,check,image,cell,rangedGate,wallOfFire,native});
        }
      }
      for(const name of ['cityWallGateMelee131','hiddenWallCrusher131',
        'cityWallIntact131','cityWallDamaged131','cityWallInnerSquareMeleeRefused131',
        'cityWallBothInside131','cityWallStrategicDefenderA131',
        'waterWalkingRefused131','navalCityRefused131','invisibleRangedRefusedMoM131',
        'cityWallOfFireFlyingAttacker131','cityWallOfDarknessRanged131',
        'casterCustomMagicRangedMoM131',
        'firstStrikeKillsBeforeCounter','firstStrikeMultiFig',
        'firstStrikeNoKillUnchanged','firstStrikeIgnoredOnRanged',
        'lifeStealFirstStrikeHasteFearFiguresMoM131',
        'wallOfFireLifeStealHealMoM131',
        'destructionFiguresMoM131','destructionGaze131',
        'blackChannelsCastUndeadDispelEvilMoM131',
        'vertigoImmolationDefenseMoM','createUndeadPoisonMoM131',
        'createUndeadDeathGazeRegularMoM131',
        'charmedPoisonMoM','chaosSpawnPoisonGazeMom',
        'stoningTouchNegativeResistMoM131','stoningTouchMeleeAtkZeroMoM',
        'lifeStealIntegerHitsGazeImmolationMoM131',
        'lifeStealIntegerExtraHitsHasteThrownMoM131',
        'immolationMelee','immolationRangedMoM','immolationWithThrown',
        'immolationMagicImmunity','immolationRighteousness',
        'immolationFireImmunity','immolationAtkZeroNoFire',
        'blessCauseFear','blessCauseFearImmune','blessLifeSteal',
        'righteousnessCauseFear','righteousnessLifeStealDrain',
        'righteousnessDeathGaze','righteousnessStoningGazeNotBlocked',
        'dispelEvilBasicDC','dispelEvilUndead','dispelEvilMagicImmune',
        'dispelEvilThrown','dispelEvilRanged',
        'createUndeadConventionalMoM131','createUndeadMagicImmunityMoM131',
        'deathTouchMultiFig','stoningTouchMeleeAtkZeroMoM']){
        const fixture=PRESETS[name];
        if(!fixture)continue;
        const cards=presetToCardState(name,structuredClone(fixture),
          {version:'mom_1.31',origin:'authored'});
        const p=portPrepareCards(cards.a,cards.b,cards.globals);
        if(!p.a.supported||!p.b.supported){targeted.push({name,prepared:false});continue;}
        const match=portResolvePrepared(p,{matrixMeans:true});
        if(!match.supported){targeted.push({name,unsupported:match.unsupported});continue;}
        const t=dosNativeAbiTransport([p.a],[p.b],p.a.context,wasm);
        const ti=dosNativeClickIndexTable(t,wasm);
        const si=dosNativePlanIndexTable(t,wasm);
        const bci=dosNativeBaseCallIndexTable(t,wasm);
        const sci=dosNativeSpecialCallIndexTable(t,wasm);
        const native=dosNativeMatchPair(wasm,t,ti,0,0);
        comparePreparedUnitView(match,t,'a',0,0,0);
        comparePreparedUnitView(match,t,'b',0,0,0);
        const seed=dosNativePlanSeed(wasm,t,si,0,0,!!native[2]);
        compareBase(match,t,ti,bci,0,0);
        compareSpecial(match,t,ti,sci,0,0);
        comparePhase(match,t,ti,sci,si,0,0);
        comparePairView(match,t,ti,sci,si,[p.a],[p.b],0,0);
        const seedDifference=seedMismatch(match,seed);
        seedCompared++;
        if(seedDifference>=0){
          seedMismatchCount++;
          if(mismatches.length<12)mismatches.push({name,seedDifference,seed});
        }
        const decoded=dosNativeAdmission(wasm,t,ti,0,0,[p.a],[p.b]);
        if(match.run.entryRefusal||match.run.click.positionRefusal){
          const expectedStatus=match.run.entryRefusal?5:4;
          targeted.push({name,expectedStatus,actualStatus:native[0],
            expectedRefusal:match.a.dos.refusal,
            actualRefusal:decoded.refusal,
            entryOrPositionRefusal:match.run.entryRefusal||match.run.click.positionRefusal,
            native});continue;
        }
        const {a,b}=match.run.squares;
        const attack=match.run.attack;
        const expectedSite=attack.attack?.decided||attack.attack?.refused||attack.stopped;
        const g=match.run.g;
        const expectedCheck=Check_Attack_Ranged(g,0,1);
        const expectedImages=[g.BATTLE_UNIT[0].Image_Effect,
          g.BATTLE_UNIT[1].Image_Effect];
        const expectedCell=g.combat_grid[b[1]].cell[b[0]];
        const expectedIntactWall=!!Combat_Grid_Cell_Has_City_Wall(g,b[0],b[1]);
        targeted.push({name,squares:match.run.squares,expectedSite,
          actualSite:sites[native[1]],expectedRanged:attack.attack?.ranged_attack===1,
          actualRanged:!!native[2],expectedWallOfFire:!!match.a.dos.wallOfFire,
          actualWallOfFire:decoded.click.wallOfFire,
          expectedCheck,expectedImages,expectedCell,expectedIntactWall,
          expectedRefusal:match.a.dos.refusal,actualRefusal:decoded.refusal,native});
      }
      {
        const name='vortexOnGate131',fixture=PRESETS.cityWallGateMelee131;
        const cards=presetToCardState(name,structuredClone(fixture),
          {version:'mom_1.31',origin:'authored'});
        const prepared=portPrepareCards(cards.a,cards.b,cards.globals);
        const a={...prepared.a,g:{...prepared.a.g,vortices:[{cgx:8,cgy:12}]}};
        const p={a,b:prepared.b};
        const match=portResolvePrepared(p,{matrixMeans:true});
        const t=dosNativeAbiTransport([a],[p.b],a.context,wasm);
        const ti=dosNativeClickIndexTable(t,wasm);
        const native=dosNativeMatchPair(wasm,t,ti,0,0);
        const attack=match.run.attack;
        const expectedSite=attack.attack?.decided||attack.attack?.refused||attack.stopped;
        const bs=match.run.squares.b;
        const g=match.run.g;
        targeted.push({name,squares:match.run.squares,expectedSite,
          actualSite:sites[native[1]],expectedRanged:attack.attack?.ranged_attack===1,
          actualRanged:!!native[2],expectedWallOfFire:!!match.a.dos.wallOfFire,
          actualWallOfFire:!!(native[11]&2),expectedCheck:Check_Attack_Ranged(g,0,1),
          expectedImages:[g.BATTLE_UNIT[0].Image_Effect,g.BATTLE_UNIT[1].Image_Effect],
          expectedCell:g.combat_grid[bs[1]].cell[bs[0]],
          expectedIntactWall:!!Combat_Grid_Cell_Has_City_Wall(g,bs[0],bs[1]),
          expectedRefusal:match.a.dos.refusal,actualRefusal:null,native});
      }
      const targetedMismatchCount=targeted.filter(item=>{
        if(item.unsupported)return false;
        if(item.expectedStatus!==undefined)return item.expectedStatus!==item.actualStatus
          ||item.expectedRefusal?.test!==item.actualRefusal?.test
          ||item.expectedRefusal?.site!==item.actualRefusal?.site;
        return item.expectedSite!==item.actualSite
          ||item.expectedRanged!==item.actualRanged
          ||item.expectedWallOfFire!==item.actualWallOfFire
          ||item.expectedRefusal?.site!==item.actualRefusal?.site
          ||item.expectedCheck!==item.native[3]
          ||item.expectedCell!==item.native[4]
          ||item.expectedImages[0]!==item.native[5]
          ||item.expectedImages[1]!==item.native[6]
          ||item.expectedIntactWall!==!!item.native[10]
          ||item.squares.a[0]!==item.native[12]||item.squares.a[1]!==item.native[13]
          ||item.squares.b[0]!==item.native[14]||item.squares.b[1]!==item.native[15];
      }).length;
      return {setting,mode,compared,skipped,seedCompared,seedMismatchCount,
        baseCompared,baseMismatchCount,specialCompared,specialMismatchCount,
        phaseCompared,phaseMismatchCount,pairViewFieldCounts,
        packMs,queryMs,nativeMs,mismatchCount,mismatches,targetedMismatchCount,targeted};
    },{mode:process.argv[2]||'melee',setting:process.argv[3]||'default'});
    console.log(JSON.stringify(result,null,2));
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
