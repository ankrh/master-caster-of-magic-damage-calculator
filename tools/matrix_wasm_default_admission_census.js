// INSTRUMENT: check all default MoM 1.31 roster matrix plans against the means-only WASM numeric ABI without resolving combat.
'use strict';
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
async function main(){
  const server=http.createServer((req,res)=>{
    const file=path.resolve(root,'.'+decodeURIComponent(
      req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]));
    if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    fs.readFile(file,(error,data)=>{
      if(error){res.writeHead(404).end();return;}
      res.setHeader('Content-Type',file.endsWith('.js')
        ?'application/javascript':file.endsWith('.css')?'text/css':'text/html');
      res.end(data);
    });
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage();
    page.on('console',message=>{
      if(message.text().startsWith('ADMISSION '))console.error(message.text());
    });
    await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
    const result=await page.evaluate(()=>{
      document.getElementById('gameVersion').value='mom_1.31';
      document.getElementById('gameVersion').dispatchEvent(new Event('change'));
      ensureMatrixPropertyStateLoaded();
      const selectedA=selectedMatrixUnitRow('a'),selectedB=selectedMatrixUnitRow('b');
      const attackers=[...predefinedMatrixUnitRows('a',matrixEnchantmentRows('a')),
        selectedA];
      const defenders=[...predefinedMatrixUnitRows('b',matrixEnchantmentRows('b')),
        selectedB];
      const globals=matrixGlobalsForSide('a','melee','mom_1.31');
      const context=dosCreatePreparationContext(selectedA.state,selectedB.state,globals);
      const preparedA=attackers.map(row=>dosPrepareUnit(row.state,'a',context));
      const preparedB=defenders.map(row=>dosPrepareUnit(row.state,'b',context));
      const count={attackers:attackers.length,defenders:defenders.length,
        cells:0,supported:0,frontier:0,refused:0,notHandled:0,
        unsupported:0,descriptorIssues:[],errors:[],families:{}};
      const family=key=>{count.families[key]=(count.families[key]||0)+1;};
      const valid=(label,value,lo=-Infinity,hi=Infinity)=>{
        if(!Number.isFinite(value)||value<lo||value>hi)throw Error(label+'='+String(value));
      };
      const integer=(label,value,lo=0)=>{
        valid(label,value,lo);
        if(!Number.isSafeInteger(value))throw Error(label+' not integer: '+String(value));
      };
      const probability=(label,value)=>valid(label,value,0,1);
      const touch=(label,t)=>{
        integer(label+'.poisonStr',t.poisonStr);
        integer(label+'.poisonKind',t.poisonKind);
        if(t.poisonKind>1)throw Error(label+'.poisonKind='+t.poisonKind);
        for(const key of ['poisonFail','stoningFail','deathTouchFail',
          'dispelEvilFail','destructionFail'])probability(label+'.'+key,t[key]);
        if(t.lifeStealMod!=null){
          integer(label+'.lifeStealRes',t.lifeStealRes,-32768);
          integer(label+'.lifeStealMod',t.lifeStealMod,-32768);
        }
      };
      const area=(label,a)=>{
        if(!a)return;
        if(a.exit)return;
        integer(label+'.strength',a.attack_strength);
        integer(label+'.defense',Math.max(0,a.defense));
        probability(label+'.block',dosBlockChance(a.to_block));
      };
      const attack=(label,strength,hit,defense,block,hp,inv,kind,blur,auto)=>{
        integer(label+'.strength',strength);probability(label+'.hit',hit);
        integer(label+'.defense',defense);probability(label+'.block',block);
        integer(label+'.hp',hp,1);integer(label+'.inv',inv);
        integer(label+'.kind',kind);
        if(kind>1)throw Error(label+'.kind='+kind);
        probability(label+'.blur',blur);integer(label+'.automatic',Number(!!auto));
      };
      const check=plan=>{
        const D=plan.D;
        for(const [side,unit,t] of [['a',D.a,D.aTouchMelee],
          ['b',D.b,D.bTouchMelee]]){
          touch(side+'.melee',t);
          const source=unit.dos.healingSource?.battle;
          if(t.lifeStealMod!=null){
            if(!source)throw Error(side+'.healingSource missing');
            integer(side+'.maxFigures',source.Max_Figures,1);
            integer(side+'.baseHits',source.hits-source.Extra_Hits);
          }
          const target=side==='a'?D.b:D.a;
          attack(side+'.melee',side==='a'?D.a.atk:(D.bBlackSleep?0:D.b.atk),
            unit.toHitMelee,side==='a'?D.bDefVsA:D.aDefVsB,
            side==='a'?D.bToBlockVsAMelee:D.aToBlockVsBMelee,target.hp,
            side==='a'?D.bInvulnBonus:D.aInvulnBonus,t.conventionalKind,
            side==='a'?D.bBlurChance:D.aBlurChance,
            side==='a'?D.aMeleeDoomsB:D.bMeleeDoomsA);
          area(side+'.immMelee',side==='a'?D.aImm.melee:D.bImm.melee);
          const gaze=gazeTouchParams(side==='a'?D.aGaze:D.bGaze,true,
            side==='a'?D.aBlackSleep:D.bBlackSleep,false);
          touch(side+'.gaze',gaze);
          const kill=side==='a'?D.aGazeKill:D.bGazeKill;
          probability(side+'.stoningGaze',kill.stoningFail);
          probability(side+'.deathGaze',kill.deathFail);
          integer(side+'.doomGaze',unit.effectiveDoomGaze);
          area(side+'.immGaze',side==='a'?D.aImm.gaze:D.bImm.gaze);
        }
        touch('a.shared',D.aTouchShared);
        attack('a.shared',D.a.rtb,D.a.toHitRtb,D.bDefVsAShared,
          D.bToBlockVsAShared,D.b.hp,D.bInvulnBonus,
          D.aTouchShared.conventionalKind,D.bBlurChance,D.aSharedDoomsB);
        area('a.immThrown',D.aImm.thrown);
        area('a.immRanged',D.aImm.ranged);
        area('wall',D.wallOfFire);
        probability('fear',D.bPFear);
        if(D.aBlackSleep)family('aBlackSleep');
        if(plan.ranged)family('ranged');else{
          family('melee');
          if(D.a.thrownType!=='none'&&D.a.rtb>0)family('thrown');
          if(D.hasFirstStrike)family('firstStrike');
          if(D.wallOfFire)family('wall');
          for(const side of ['a','b']){
            const unit=D[side],kill=D[side+'GazeKill'];
            if(kill.stoningActive||kill.deathActive||
              unit.effectiveGazeRanged>0||unit.effectiveDoomGaze>0)
              family(side+'Gaze');
          }
        }
        if(D.aHaste||D.bHaste)family('haste');
        if(D.aTouchMelee.lifeStealMod!=null||D.bTouchMelee.lifeStealMod!=null)
          family('terminalHealing');
      };
      for(let a=0;a<preparedA.length;a++){
        for(let b=0;b<preparedB.length;b++){
          count.cells++;
          const label=attackers[a].label+' → '+defenders[b].label;
          try{
            const pair=portResolvePrepared({a:preparedA[a],b:preparedB[b]});
            if(!pair.supported){count.unsupported++;continue;}
            count.supported++;
            const plan=compileCompactFrontierPlan(pair.a,pair.b,'mom_1.31');
            if(plan.tag==='frontier'){
              count.frontier++;
              try{check(plan);}
              catch(error){count.descriptorIssues.push({label,error:error.message});}
            }else if(plan.tag==='refused')count.refused++;
            else count.notHandled++;
          }catch(error){count.errors.push({label,error:error.message});}
        }
        if((a+1)%20===0)console.log('ADMISSION rows '+(a+1)+'/'+preparedA.length);
      }
      return count;
    });
    console.log(JSON.stringify(result));
    if(result.cells!==33856||result.supported!==25600||
      result.frontier+result.refused!==25600||
      result.descriptorIssues.length||result.errors.length||result.notHandled)
      process.exitCode=1;
  }finally{
    await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
