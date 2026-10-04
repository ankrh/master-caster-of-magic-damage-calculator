// INSTRUMENT: unified frontier browser coverage and timing; read by F626 study maintainers.
'use strict';
const fs=require('fs'),http=require('http'),path=require('path'),os=require('os');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
async function main() {
  const server=http.createServer((req,res)=>{
    const filename=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]));
    if(!filename.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    fs.readFile(filename,(error,data)=>{
      if(error){res.writeHead(404).end();return;}
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Content-Type',filename.endsWith('.js')?'application/javascript':filename.endsWith('.css')?'text/css':'text/html');
      res.end(data);
    });
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage();
    const start=performance.now();
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    const navigationMs=performance.now()-start;
    await page.addScriptTag({path:path.join(__dirname,'solver_compact_frontier_study.js')});
    const workloads=[];
    for(const setting of (process.env.F626_SETTINGS||'default,haste,mixed').split(',')) {
      const result=await page.evaluate(setting=>{
        document.getElementById('gameVersion').value='mom_1.31';
        document.getElementById('gameVersion').dispatchEvent(new Event('change'));
        ensureMatrixPropertyStateLoaded();
        matrixPropertyState.a=[];matrixPropertyState.b=[];
        const effects=setting==='mixed'?{a:['haste','flameBlade'],b:['bless','stoneSkin']}
          :{a:setting==='haste'?['haste']:[],b:setting==='haste'?['haste']:[]};
        for(const side of ['a','b'])for(const key of effects[side]){
          const def=abilityUiDefs().find(d=>d.source==='enchantment'&&d.key===key);
          matrixPropertyState[side].push({key:def.uiKey,enabled:true,value:true});
        }
        const globals=matrixGlobalsForSide('a','melee','mom_1.31');
        const attackers=[...predefinedMatrixUnitRows('a',matrixEnchantmentRows('a')),selectedMatrixUnitRow('a')];
        const defenders=[...predefinedMatrixUnitRows('b',matrixEnchantmentRows('b')),selectedMatrixUnitRow('b')];
        const context=dosCreatePreparationContext(attackers.at(-1).state,defenders.at(-1).state,globals);
        const tPrep=performance.now();
        for(const row of attackers)row.prepared=dosPrepareUnit(row.state,'a',context);
        for(const row of defenders)row.prepared=dosPrepareUnit(row.state,'b',context);
        const preparationMs=performance.now()-tPrep;
        const counts={cells:0,unsupported:0,refused:0,frontier:0,notHandled:0,aborted:0,parity:0,maxDifference:0,peakArenaBytes:0};
        const times={query:0,compile:0,compact:0,reference:0};
        const heap={start:performance.memory?.usedJSHeapSize??null,
          afterCompactPeak:null,afterReferencePeak:null};
        const sampleHeap=which=>{
          const value=performance.memory?.usedJSHeapSize;
          if(value!==undefined) heap[which]=Math.max(heap[which]||0,value);
        };
        const examples=[];
        for(const a of attackers)for(const b of defenders){
          counts.cells++;
          let t=performance.now();const click=portResolvePrepared({a:a.prepared,b:b.prepared});times.query+=performance.now()-t;
          if(!click.supported){counts.unsupported++;continue;}
          t=performance.now();const plan=compileCompactFrontierPlan(click.a,click.b,'mom_1.31');times.compile+=performance.now()-t;
          if(plan.tag==='refused'){counts.refused++;continue;}
          if(plan.tag==='notHandled'){counts.notHandled++;continue;}
          if(plan.tag!=='frontier')throw Error('Unexpected plan tag '+plan.tag);
          counts.frontier++;
          t=performance.now();const candidate=solveCompactFrontier(plan);times.compact+=performance.now()-t;
          sampleHeap('afterCompactPeak');
          if(candidate.tag!=='exact'){counts.aborted++;continue;}
          counts.peakArenaBytes=Math.max(counts.peakArenaBytes,candidate.arenaBytes);
          t=performance.now();const reference=resolveCombat(click.a,click.b,{version:'mom_1.31',outputMode:'means'});times.reference+=performance.now()-t;
          sampleHeap('afterReferencePeak');
          if(reference.unsupported)throw Error('Reference unsupported for compact cell');
          const delta=Math.max(Math.abs(reference.meanDmgToA-candidate.meanDmgToA),
            Math.abs(reference.meanDmgToB-candidate.meanDmgToB));
          counts.maxDifference=Math.max(counts.maxDifference,delta);counts.parity++;
          if(delta>1e-9&&examples.length<10)examples.push({a:a.label,b:b.label,delta});
        }
        return {setting,rows:[attackers.length,defenders.length],preparationMs,counts,times,heap,examples};
      },setting);
      workloads.push(result);
    }
    console.log(JSON.stringify({cpu:os.cpus()[0].model,chrome:browser.version(),navigationMs,workloads},null,2));
  } finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1});
