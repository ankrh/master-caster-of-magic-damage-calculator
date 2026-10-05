// INSTRUMENT: F634 native compact-plan and exact-mean parity for calculator maintainers.
'use strict';
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((request,response)=>{
  const filename=path.resolve(root,'.'+decodeURIComponent(request.url.split('?')[0]==='/'
    ?'/index.html':request.url.split('?')[0]));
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
    await page.addScriptTag({path:path.join(root,'tools','wasm_frontier_plan_adapter.js')});
    const result=await page.evaluate(async names=>{
      const wasm=(await WebAssembly.instantiate(await (await fetch(
        'Calculator/combat_wasm_frontier.wasm')).arrayBuffer(),
        {env:{frontier_clock_now:()=>performance.now()}})).instance.exports;
      const legacyWasm=(await WebAssembly.instantiate(await (await fetch(
        'Calculator/combat_wasm_frontier.wasm')).arrayBuffer(),
        {env:{frontier_clock_now:()=>performance.now()}})).instance.exports;
      const errors=[],results=[];
      const near=(a,b)=>Math.abs(a-b)<=1e-12;
      const compare=(name,path,expected,actual)=>{
        if(!near(expected,actual))errors.push({name,path,expected,actual});
      };
      const matrixMode=names[0]==='--matrix',inputs=[];
      let matrix=null;
      if(matrixMode){
        const mode=names[1]||'melee',setting=names[2]||'default';
        document.getElementById('gameVersion').value='mom_1.31';
        document.getElementById('gameVersion').dispatchEvent(new Event('change'));
        ensureMatrixPropertyStateLoaded();
        if(mode==='ranged'){
          matrixPropertyState.global=matrixPropertyState.global.filter(
            row=>row.key!=='rangedDist');
          matrixPropertyState.global.push({key:'rangedDist',enabled:true,value:2});
        }
        const effects=setting==='mixed'
          ?{a:['haste','flameBlade'],b:['bless','stoneSkin']}
          :{a:setting==='default'?[]:[setting],
            b:setting==='default'?[]:[setting]};
        for(const side of ['a','b'])for(const key of effects[side]){
          const def=abilityUiDefs().find(d=>d.source==='enchantment'&&d.key===key);
          matrixPropertyState[side].push({key:def.uiKey,enabled:true,value:true});
        }
        const aCandidates=[...predefinedMatrixUnitRows('a',matrixEnchantmentRows('a')),
          selectedMatrixUnitRow('a')];
        const bCandidates=[...predefinedMatrixUnitRows('b',matrixEnchantmentRows('b')),
          selectedMatrixUnitRow('b')];
        const globals=matrixGlobalsForSide('a',mode,'mom_1.31');
        const context=dosCreatePreparationContext(aCandidates.at(-1).state,
          bCandidates.at(-1).state,globals);
        const aRows=aCandidates.map(row=>dosPrepareUnit(row.state,'a',context));
        const bRows=bCandidates.map(row=>dosPrepareUnit(row.state,'b',context));
        const transport=dosNativeAbiTransport(aRows,bRows,context,wasm);
        matrix={aRows,bRows,transport,ci:dosNativeClickIndexTable(transport,wasm),
          pi:dosNativePlanIndexTable(transport,wasm),
          si:dosNativeSpecialCallIndexTable(transport,wasm)};
        for(let ai=0;ai<aRows.length;ai++)for(let bi=0;bi<bRows.length;bi++)
          inputs.push({name:`${ai}:${bi}`,p:{a:aRows[ai],b:bRows[bi]},ai,bi});
      }else for(const name of names)inputs.push({name});
      let skipped=0;
      for(const input of inputs){
        const {name,ai=0,bi=0}=input;
        let p=input.p;
        if(!p){
          const fixture=PRESETS[name];
          if(!fixture){errors.push({name,missingFixture:true});continue;}
          const cards=presetToCardState(name,structuredClone(fixture),
            {version:'mom_1.31',origin:'authored'});
          p=portPrepareCards(cards.a,cards.b,cards.globals);
        }
        if(!p.a.supported||!p.b.supported)continue;
        const match=portResolvePrepared(p,{matrixMeans:true});
        if(!match.supported){skipped++;continue;}
        const plan=compileCompactFrontierPlan(match.a,match.b,'mom_1.31');
        if(plan.tag!=='frontier'){skipped++;continue;}
        const transport=matrix?.transport||dosNativeAbiTransport([p.a],[p.b],p.a.context,wasm);
        const ci=matrix?.ci??dosNativeClickIndexTable(transport,wasm);
        const pi=matrix?.pi??dosNativePlanIndexTable(transport,wasm);
        const si=matrix?.si??dosNativeSpecialCallIndexTable(transport,wasm);
        const end=si+DOS_NATIVE_SPECIAL_CALL_FIELDS.length*8;
        const status=wasm.native_plan_pair(transport.unitPointers.a[ai],
          transport.unitPointers.b[bi],transport.contextPointer,ci,si,pi,end);
        if(status){errors.push({name,status});continue;}
        const D=plan.D;
        const flags=[plan.ranged,D.hasFirstStrike,D.aHaste,D.bHaste,
          D.aHasteRangedRepeat,D.aBlackSleep,D.bBlackSleep,!!D.wallOfFire];
        flags.forEach((value,i)=>compare(name,`flags.${i}`,Number(!!value),
          wasm.native_plan_flag_get(i)));
        plan.caps.forEach((value,i)=>compare(name,`caps.${i}`,value,
          wasm.native_plan_cap_get(i)));
        [D.a,D.b].forEach((unit,side)=>{
          const s=combatHealStateFromUnit(unit);
          const values=[...s.record.damage,s.record.front_figure_damage,
            s.record.Cur_Figures,s.record.Extra_Hits,s.record.hits,...s.pending];
          values.forEach((value,i)=>compare(name,`seed.${side}.${i}`,value,
            wasm.native_plan_seed_get(side,i)));
        });
        compare(name,'fear',D.bPFear,wasm.native_plan_fear_get());
        const area=spell=>!spell?[0,0,0,0,0,0,0]:[
          spell.exit?0:spell.attack_strength,spell.exit?0:dosHitChance(0),
          spell.exit?0:Math.max(0,spell.defense),
          spell.exit?0:dosBlockChance(spell.to_block),
          Number(!!spell.invulnerability),Number(!!spell.automatic),
          Number(!!spell.exit)];
        area(D.wallOfFire).forEach((value,i)=>compare(name,`wall.${i}`,value,
          wasm.native_plan_wall_get(i)));
        const desc=[
          [D.a,D.b,D.aTouchShared,D.aImm.ranged,D.bDefVsAShared,
            D.bToBlockVsAShared,D.bInvulnBonus,D.bBlurChance,D.aSharedDoomsB,
            D.aHasteRangedRepeat],
          [D.a,D.b,D.aTouchShared,D.aImm.thrown,D.bDefVsAShared,
            D.bToBlockVsAShared,D.bInvulnBonus,D.bBlurChance,D.aSharedDoomsB,
            D.aHaste],
          [D.b,D.a,gazeTouchParams(D.bGaze,true,D.bBlackSleep,false),D.bImm.gaze,D.aDefVsBShared,
            D.aToBlockVsBShared,D.aInvulnBonus,D.aBlurChance,D.aBlackSleep,0],
          [D.a,D.b,D.aTouchMelee,D.aImm.melee,D.bDefVsA,
            D.bToBlockVsAMelee,D.bInvulnBonus,D.bBlurChance,D.aMeleeDoomsB,
            !D.hasFirstStrike&&D.aHaste],
          [D.b,D.a,D.bTouchMelee,D.bImm.melee,D.aDefVsB,
            D.aToBlockVsBMelee,D.aInvulnBonus,D.aBlurChance,D.bMeleeDoomsA,
            D.bHaste],
        ];
        const snap=dosNativeClickContextSnapshot(wasm,transport,ci,si,pi,ai,bi);
        for(let slot=0;slot<5;slot++){
          if(!(snap.mask&(1<<slot)))continue;
          let [unit,target,touch,spell,def,block,inv,blur,auto,haste]=desc[slot];
          const source=slot===2||slot===4?1:0;
          const gaze=slot===1&&D.aGaze||slot===2&&D.bGaze;
          if(slot===1&&gaze)touch=gazeTouchParams(D.aGaze,true,D.aBlackSleep,false);
          if(gaze)haste=0;
          compare(name,`phase.${slot}.active`,1,
            wasm.native_plan_phase_get(slot,5,0));
          compare(name,`phase.${slot}.areaActive`,Number(!!spell),
            wasm.native_plan_phase_get(slot,5,1));
          const attack=[slot===2&&D.bBlackSleep?0:
            slot===4&&D.bBlackSleep?0:
            gaze?unit.effectiveGazeRanged:slot===0||slot===1?unit.rtb:unit.atk,
            slot===0||slot===1||gaze?unit.toHitRtb:unit.toHitMelee,
            def,block,target.hp,inv,Number(!!haste),touch.conventionalKind,
            blur,Number(!!(gaze&&slot===1?D.bBlackSleep:auto))];
          if(slot===3&&D.hasFirstStrike)attack[6]=0;
          const expectedTouch=[touch.poisonStr,touch.poisonFail,touch.poisonKind,
            touch.stoningFail,touch.deathTouchFail,touch.dispelEvilFail,
            touch.destructionFail];
          const heal=unit.dos.healingSource?.battle;
          const expectedHeal=[heal?.Max_Figures||0,
            heal?heal.hits-heal.Extra_Hits:0,
            touch.lifeStealMod!=null?touch.lifeStealRes+touch.lifeStealMod:0,
            Number(touch.lifeStealMod!=null)];
          for(const [group,values] of [[0,attack],[1,expectedTouch],
            [2,area(spell)],[3,expectedHeal]])
            values.forEach((value,i)=>compare(name,`phase.${slot}.${group}.${i}`,
              value,wasm.native_plan_phase_get(slot,group,i)));
          if(gaze){
            const kill=source?D.bGazeKill:D.aGazeKill;
            [kill.stoningFail,target.hp,2,kill.deathFail,
              unit.effectiveDoomGaze].forEach((value,i)=>
              compare(name,`phase.${slot}.kill.${i}`,value,
                wasm.native_plan_phase_get(slot,4,i)));
          }
        }
        const nstatus=wasm.native_plan_solve(-1);
        const native=[wasm.frontier_terminal_mean_get(0),
          wasm.frontier_terminal_mean_get(1)];
        const legacy=wasmFrontierMeans(plan,legacyWasm).means;
        const difference=native.map((value,i)=>value-legacy[i]);
        if(nstatus||difference.some(value=>Math.abs(value)>1e-9))
          errors.push({name,nstatus,native,legacy,difference,
            ...(errors.length<3?{ranged:plan.ranged,
              sharedTouch:D.aTouchShared,meleeTouch:D.aTouchMelee,
              nativeHeal:[0,1,2,3].map(i=>wasm.native_plan_phase_get(0,3,i))}: {})});
        if(!matrixMode||results.length<6)
          results.push({name,nstatus,native,legacy,difference});
      }
      return {cases:inputs.length,skipped,results,errors};
    },process.argv.slice(2).length?process.argv.slice(2):
      ['firstStrikeMultiFig','immolationMelee','blessCauseFear']);
    console.log(JSON.stringify(result,null,2));
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
