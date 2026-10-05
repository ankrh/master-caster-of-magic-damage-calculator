// INSTRUMENT: compare a newly sampled profile cohort to uncapped exact WASM means.
'use strict';
const fs=require('fs'),http=require('http'),path=require('path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const files=process.argv.slice(2);
if(!files.length)throw Error('Pass one or more matrix_profile.js JSON files with MATRIX_PROFILE_CELLS=1');
const cohorts=files.map(file=>{
  const profile=JSON.parse(fs.readFileSync(file,'utf8'));
  if(profile.mode!=='melee'||!['haste','mixed'].includes(profile.settings)||!profile.retainCells)
    throw Error('Expected retained melee Haste/mixed profile: '+file);
  return {file,setting:profile.settings,
    cells:profile.runs[0].cellTimings.filter(cell=>cell.samples).map(cell=>({
      index:cell.cell,a:cell.a,b:cell.b,samples:cell.samples,
      sampledMeans:cell.sampledMeans}))};
});
async function main(){
  const server=http.createServer((req,res)=>{
    const url=decodeURIComponent(req.url.split('?')[0]);
    const file=path.resolve(root,'.'+(url==='/'?'/index.html':url));
    if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    fs.readFile(file,(error,data)=>{
      if(error){res.writeHead(404).end();return;}
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':
        file.endsWith('.wasm')?'application/wasm':file.endsWith('.css')?'text/css':'text/html');
      res.end(data);
    });
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const output=[];
    for(const cohort of cohorts){
      const page=await browser.newPage();
      await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
      const setup=await page.evaluate(async setting=>{
        document.getElementById('gameVersion').value='mom_1.31';
        document.getElementById('gameVersion').dispatchEvent(new Event('change'));
        ensureMatrixPropertyStateLoaded();
        const effects=setting==='mixed'
          ?{a:['haste','flameBlade'],b:['bless','stoneSkin']}
          :{a:['haste'],b:['haste']};
        for(const side of ['a','b'])for(const key of effects[side]){
          const def=abilityUiDefs().find(d=>d.source==='enchantment'&&d.key===key);
          matrixPropertyState[side].push({key:def.uiKey,enabled:true,value:true});
        }
        const selectedA=selectedMatrixUnitRow('a'),selectedB=selectedMatrixUnitRow('b');
        const attackers=[...predefinedMatrixUnitRows('a',matrixEnchantmentRows('a')),selectedA];
        const defenders=[...predefinedMatrixUnitRows('b',matrixEnchantmentRows('b')),selectedB];
        const globals=matrixGlobalsForSide('a','melee','mom_1.31');
        const context=dosCreatePreparationContext(selectedA.state,selectedB.state,globals);
        globalThis.accRows={attackers,defenders,
          a:attackers.map(row=>dosPrepareUnit(row.state,'a',context)),
          b:defenders.map(row=>dosPrepareUnit(row.state,'b',context))};
        const bytes=await (await fetch('/Calculator/combat_wasm_frontier.wasm')).arrayBuffer();
        const instance=await WebAssembly.instantiate(bytes,
          {env:{frontier_clock_now:()=>performance.now()}});
        globalThis.accWasm=instance.instance.exports;
        const transport=dosNativeAbiTransport(accRows.a,accRows.b,context,accWasm);
        const click=dosNativeClickIndexTable(transport,accWasm);
        const plan=dosNativePlanIndexTable(transport,accWasm);
        const special=dosNativeSpecialCallIndexTable(transport,accWasm);
        globalThis.accNative={transport,click,plan,special,
          inputEnd:special+DOS_NATIVE_SPECIAL_CALL_FIELDS.length*8};
        return {attackers:attackers.length,defenders:defenders.length,wasmBytes:bytes.byteLength};
      },cohort.setting);
      if(setup.attackers!==184||setup.defenders!==184)throw Error('Unexpected matrix dimensions');
      const rows=[];
      for(let start=0;start<cohort.cells.length;start+=12){
        const chunk=cohort.cells.slice(start,start+12);
        const results=await page.evaluate(chunk=>chunk.map(request=>{
          const ai=Math.floor(request.index/accRows.defenders.length);
          const bi=request.index%accRows.defenders.length;
          if(accRows.attackers[ai].label!==request.a||
            accRows.defenders[bi].label!==request.b)
            throw Error('Cell identity mismatch '+request.index);
          const {transport,click,plan,special,inputEnd}=accNative;
          const status=accWasm.native_plan_pair(transport.unitPointers.a[ai],
            transport.unitPointers.b[bi],transport.contextPointer,click,special,plan,inputEnd);
          if(status!==0)throw Error('Sampled cell native plan status '+status+' '+request.index);
          const caps=[accWasm.native_plan_cap_get(0),accWasm.native_plan_cap_get(1)];
          const exactStart=performance.now();
          const solved=accWasm.native_plan_solve(-1);
          const exactMs=performance.now()-exactStart;
          if(solved!==0)throw Error('Sampled cell native solve status '+solved+' '+request.index);
          const exactMeans=[accWasm.frontier_terminal_mean_get(0),
            accWasm.frontier_terminal_mean_get(1)];
          return {...request,exactMeans,caps,exactMs};
        }),chunk);
        rows.push(...results);
        console.log('ACCURACY progress '+cohort.setting+' '+rows.length+'/'+cohort.cells.length);
      }
      await page.close();
      const errors=rows.flatMap(row=>row.sampledMeans.map((value,side)=>({
        cell:row.index,a:row.a,b:row.b,side,sample:value,exact:row.exactMeans[side],
        absolute:Math.abs(value-row.exactMeans[side]),
        normalized:Math.abs(value-row.exactMeans[side])/row.caps[side]})));
      errors.sort((a,b)=>b.absolute-a.absolute);
      const rms=Math.sqrt(errors.reduce((sum,e)=>sum+e.absolute**2,0)/errors.length);
      const maxNormalized=Math.max(...errors.map(e=>e.normalized));
      const ratio=(means,caps)=>{
        const a=means[0]/caps[0],b=means[1]/caps[1];
        return a===0?(b>0?Infinity:1):b/a;
      };
      const cappedLog=value=>value<=0?-2:!Number.isFinite(value)?2:
        Math.max(-2,Math.min(2,Math.log10(value)));
      const ratioErrors=rows.map(row=>{
        const sampled=ratio(row.sampledMeans,row.caps);
        const exact=ratio(row.exactMeans,row.caps);
        return {cell:row.index,a:row.a,b:row.b,
          sampled,exact,clippedLogError:Math.abs(cappedLog(sampled)-cappedLog(exact)),
          winnerChanged:(sampled>1)!==(exact>1)};
      }).sort((a,b)=>b.clippedLogError-a.clippedLogError);
      const report={file:cohort.file,setting:cohort.setting,cells:rows.length,
        means:errors.length,allSamples100k:rows.every(row=>row.samples===100000),
        exactTotalMs:rows.reduce((sum,row)=>sum+row.exactMs,0),
        exactSlowest:rows.toSorted((a,b)=>b.exactMs-a.exactMs).slice(0,12)
          .map(({index,a,b,exactMs})=>({index,a,b,exactMs})),
        maxAbsolute:errors[0]?.absolute||0,maxNormalized,rms,
        maxClippedLogRatioError:ratioErrors[0]?.clippedLogError||0,
        winnerChanges:ratioErrors.filter(row=>row.winnerChanged).length,
        topErrors:errors.slice(0,8),topRatioErrors:ratioErrors.slice(0,8)};
      output.push(report);
      console.log('ACCURACY result '+JSON.stringify(report));
    }
    console.log('ACCURACY summary '+JSON.stringify(output));
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1});
