// INSTRUMENT: isolated exact JS/WASM means comparison on hard MoM 1.31 cells.
'use strict';
const http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),vm=require('vm');
const {spawnSync}=require('child_process');
const {chromium}=require('playwright');
require('./calculator_sources').loadPresetSourcesIntoRealm();
const presets=vm.runInThisContext('PRESETS');
const root=path.resolve(__dirname,'..');
const compiler=process.env.WASM_CC;
if(!compiler)throw Error('Set WASM_CC to a Zig or Clang compiler with wasm32 support');
const output=path.join(os.tmpdir(),'matrix-wasm-frontier-benchmark.wasm');
const zig=/^zig(?:\.exe)?$/i.test(path.basename(compiler));
const build=spawnSync(compiler,[...(zig?['cc']:[]),'-target','wasm32-freestanding',
  '-O3','-nostdlib','-Wl,--no-entry','-Wl,--export-memory',
  path.join(__dirname,'matrix_wasm_frontier_state.c'),'-o',output],
  {encoding:'utf8',windowsHide:true});
if(build.error||build.status!==0)throw Error(build.error?.message||build.stderr);
const bytes=fs.readFileSync(output);
const cases=[
  {name:'Chimera→Gorgons',kind:'roster',a:'Chimera',b:'Gorgons',
    reason:'prior deadline-aborted multi-phase cohort'},
  {name:'Death Knights→Pegasai',kind:'roster',a:'Death Knights',b:'Pegasai',
    reason:'prior deadline-aborted Life Steal cohort'},
  {name:'Death Knights→Orc Swordsmen',kind:'roster',a:'Death Knights',b:'Orc Swordsmen',
    reason:'frozen baseline slow exact cell'},
  {name:'Barbarian Swordsmen→Death Knights',kind:'roster',
    a:'Barbarian Swordsmen',b:'Death Knights',
    reason:'frozen baseline slow exact cell with reversed healing side'},
  {name:'Death Knights→War Trolls',kind:'roster',a:'Death Knights',b:'War Trolls',
    reason:'frozen baseline slow exact healing cell'},
  {name:'Chimera→Gorgons Haste',kind:'roster',a:'Chimera',b:'Gorgons',haste:true,
    reason:'multi-phase Haste continuation'},
  {name:'Death Knights→Gorgons Haste',kind:'roster',a:'Death Knights',b:'Gorgons',haste:true,
    reason:'Life Steal, Haste, gaze'},
];
const bilateral=structuredClone(presets.lifeStealBasic);
bilateral.a.atk=1;bilateral.a.res=9;bilateral.a.hp=4;
bilateral.a.abilities={firstStrike:true,haste:true,immolation:true,fear:true};
bilateral.a.dosSpecial.flags.poison=true;
bilateral.b.atk=1;bilateral.b.toHitMod=70;bilateral.b.hp=4;bilateral.b.res=9;
bilateral.b.abilities={haste:true,immolation:true,blur:true};
bilateral.b.dosSpecial={magnitude:1,flags:{stoningTouch:false,deathTouch:false,
  lifeSteal:true,poison:true,holyBonus:false,resistanceToAll:false}};
cases.push({name:'Bilateral Life Steal/Haste/riders',kind:'preset',input:bilateral,
  reason:'generated coupled bilateral healing case'});
async function main(){
  const server=http.createServer((req,res)=>{
    const url=decodeURIComponent(req.url.split('?')[0]);
    if(url==='/__frontier.wasm'){
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Content-Type','application/wasm');
      res.end(bytes);return;
    }
    const file=path.resolve(root,'.'+(url==='/'?'/index.html':url));
    if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    fs.readFile(file,(error,data)=>{
      if(error){res.writeHead(404).end();return;}
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':
        file.endsWith('.css')?'text/css':'text/html');res.end(data);
    });
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',headless:true,
    args:['--enable-precise-memory-info','--js-flags=--expose-gc']});
  try{
    const rows=[];
    for(const request of cases.filter(c=>!process.env.F629_CASE||
      c.name.includes(process.env.F629_CASE))){
      const page=await browser.newPage();
      const navigationStart=performance.now();
      await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
      await page.addScriptTag({path:path.join(root,'tools','wasm_frontier_plan_adapter.js')});
      const pageLoadMs=performance.now()-navigationStart;
      const boot=await page.evaluate(async()=>{
        const start=performance.now();
        const response=await fetch('/__frontier.wasm',{cache:'no-store'});
        const data=await response.arrayBuffer();
        const fetchMs=performance.now()-start;
        const compileStart=performance.now();
        const module=new WebAssembly.Module(data);
        const compileMs=performance.now()-compileStart;
        const instantiateStart=performance.now();
        const wasm=new WebAssembly.Instance(module,
          {env:{frontier_clock_now:()=>performance.now()}}).exports;
        const instantiateMs=performance.now()-instantiateStart;
        globalThis.benchmarkWasm=wasm;
        return {fetchMs,compileMs,instantiateMs,
          linearMemoryBytes:wasm.memory.buffer.byteLength};
      });
      const result=await page.evaluate(({request,iterations})=>{
        document.getElementById('gameVersion').value='mom_1.31';
        document.getElementById('gameVersion').dispatchEvent(new Event('change'));
        let prepared,setupMs=0,prepareStart;
        if(request.kind==='roster'){
          const setupStart=performance.now();
          ensureMatrixPropertyStateLoaded();
          matrixPropertyState.a=[];matrixPropertyState.b=[];
          if(request.haste)for(const side of ['a','b'])
            matrixPropertyState[side].push({key:'haste',enabled:true,value:true});
          const aRow=predefinedMatrixUnitRows('a',matrixEnchantmentRows('a'))
            .find(row=>row.label===request.a);
          const bRow=predefinedMatrixUnitRows('b',matrixEnchantmentRows('b'))
            .find(row=>row.label===request.b);
          if(!aRow||!bRow)throw Error('Missing roster row');
          setupMs=performance.now()-setupStart;
          prepareStart=performance.now();
          const globals=matrixGlobalsForSide('a','melee','mom_1.31');
          const context=dosCreatePreparationContext(aRow.state,bRow.state,globals);
          prepared={a:dosPrepareUnit(aRow.state,'a',context),
            b:dosPrepareUnit(bRow.state,'b',context)};
        }else{
          prepareStart=performance.now();
          const card=presetToCardState(request.name,request.input,
            {version:'mom_1.31',origin:'authored'});
          prepared=portPrepareCards(card.a,card.b,card.globals);
        }
        const prepareMs=performance.now()-prepareStart;
        const queryStart=performance.now(),click=portResolvePrepared(prepared);
        const queryMs=performance.now()-queryStart;
        if(!click.supported)throw Error(request.name+' unsupported '+click.unsupported);
        const planStart=performance.now();
        const plan=compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
        const planMs=performance.now()-planStart;
        if(plan.tag!=='frontier')throw Error(request.name+' plan '+plan.tag);
        const wasm=benchmarkWasm;
        const runs=[];
        for(let iteration=0;iteration<iterations;iteration++){
          let js,jsMs,jsBefore,jsAfter,native,wasmMs,wasmBefore,wasmAfter;
          const runJS=()=>{
            jsBefore=performance.memory?.usedJSHeapSize??null;
            const start=performance.now();
            js=solveCompactFrontier(plan);
            jsMs=performance.now()-start;
            jsAfter=performance.memory?.usedJSHeapSize??null;
          };
          const runWasm=()=>{
            wasmBefore=performance.memory?.usedJSHeapSize??null;
            const start=performance.now();
            native=wasmFrontierMeans(plan,wasm);
            wasmMs=performance.now()-start;
            wasmAfter=performance.memory?.usedJSHeapSize??null;
          };
          if(iteration%2===0){runJS();runWasm();}
          else{runWasm();runJS();}
          if(js.tag!=='exact')throw Error(request.name+' JS '+js.tag+' '+js.reason);
          const jsMeans=[js.meanDmgToA,js.meanDmgToB];
          const delta=Math.max(...jsMeans.map((value,i)=>Math.abs(value-native.means[i])));
          if(delta>1e-9)throw Error(request.name+' means parity '+
            JSON.stringify({jsMeans,native:native.means,delta}));
          runs.push({order:iteration%2===0?'JS→WASM':'WASM→JS',
            jsMs,wasmMs,jsMeans,wasmMeans:native.means,delta,
            jsHeapBefore:jsBefore,jsHeapAfter:jsAfter,
            wasmHeapBefore:wasmBefore,wasmHeapAfter:wasmAfter,
            linearMemoryBytes:native.memoryBytes,
            wasmAllocatedBytes:native.allocatedBytes,
            wasmAllocations:native.allocations,
            wasmMemoryGrows:native.memoryGrows,
            wasmProfile:native.profile,
            jsArenaBytes:js.arenaBytes??null});
        }
        return {name:request.name,reason:request.reason,setupMs,prepareMs,queryMs,planMs,
          caps:plan.caps,runs};
      },{request,iterations:Number(process.env.F629_RUNS||4)});
      const row={...result,pageLoadMs,boot};
      rows.push(row);
      console.log(JSON.stringify(row));
      await page.close();
    }
    console.log(JSON.stringify({summary:{cpu:os.cpus()[0].model,chrome:browser.version(),
      wasmBytes:bytes.length,cases:rows.length}},null,2));
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1});
