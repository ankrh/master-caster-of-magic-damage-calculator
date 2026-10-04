// INSTRUMENT: bounded hard-cell exact frontier cost; read by matrix solver maintainers.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const limitMs = Number(process.argv[2] || 3000);
if (!Number.isFinite(limitMs) || limitMs <= 0) throw Error('Invalid diagnostic limit');
const requests = [
  {setting:'default', a:'Death Knights', b:'Pegasai', cell:28025, reason:'20/40ms deadline-aborted cohort; Life Steal'},
  {setting:'default', a:'Chimera', b:'Gorgons', cell:29427, reason:'20/40/60ms deadline-aborted cohort; multiple phases'},
  {setting:'haste', a:'Death Knights', b:'Gorgons', reason:'Haste plus Life Steal and gaze'},
  {setting:'haste', a:'Chimera', b:'Gorgons', reason:'Haste plus multiple phases'},
];
async function main() {
  const server = http.createServer((req,res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const file = path.resolve(root, '.' + (url === '/' ? '/index.html' : url));
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(file,(error,data) => {
      if (error) { res.writeHead(404).end(); return; }
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html');
      res.end(data);
    });
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    const rows = await page.evaluate(({requests,limitMs}) => {
      document.getElementById('gameVersion').value='mom_1.31';
      document.getElementById('gameVersion').dispatchEvent(new Event('change'));
      ensureMatrixPropertyStateLoaded();
      const output=[];
      for (const request of requests) {
        matrixPropertyState.a=[]; matrixPropertyState.b=[];
        if (request.setting==='haste') for (const side of ['a','b'])
          matrixPropertyState[side].push({key:'haste',enabled:true,value:true});
        const aRow=predefinedMatrixUnitRows('a',matrixEnchantmentRows('a')).find(r=>r.label===request.a);
        const bRow=predefinedMatrixUnitRows('b',matrixEnchantmentRows('b')).find(r=>r.label===request.b);
        if (!aRow||!bRow) throw Error('Missing roster row '+request.a+'/'+request.b);
        const globals=matrixGlobalsForSide('a','melee','mom_1.31');
        const context=dosCreatePreparationContext(aRow.state,bRow.state,globals);
        let start=performance.now();
        const a=dosPrepareUnit(aRow.state,'a',context),b=dosPrepareUnit(bRow.state,'b',context);
        const preparationMs=performance.now()-start;
        start=performance.now(); const click=portResolvePrepared({a,b});
        const queryMs=performance.now()-start;
        if (!click.supported) { output.push({...request,preparationMs,queryMs,unsupported:click.unsupported}); continue; }
        start=performance.now(); const plan=compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
        const compileMs=performance.now()-start;
        if (plan.tag!=='frontier') { output.push({...request,preparationMs,queryMs,compileMs,tag:plan.tag}); continue; }
        const before=performance.memory?.usedJSHeapSize??null;
        start=performance.now();
        const exact=solveCompactFrontier(plan,{deadline:start+limitMs,traceStages:true});
        const solveMs=performance.now()-start;
        const after=performance.memory?.usedJSHeapSize??null;
        let warmMs=null,referenceMs=null,referenceMeans=null,meanDifference=null;
        if (exact.tag==='exact') {
          start=performance.now();
          const warm=solveCompactFrontier(plan,{deadline:start+limitMs});
          warmMs=performance.now()-start;
          if (warm.tag!=='exact') throw Error('Warm result lost exact coverage');
          start=performance.now();
          const reference=resolveCombat(click.a,click.b,{version:'mom_1.31',outputMode:'means'});
          referenceMs=performance.now()-start;
          if (reference.unsupported) throw Error('Reference unsupported');
          referenceMeans=[reference.meanDmgToA,reference.meanDmgToB];
          meanDifference=Math.max(Math.abs(warm.meanDmgToA-reference.meanDmgToA),
            Math.abs(warm.meanDmgToB-reference.meanDmgToB),
            Math.abs(exact.meanDmgToA-reference.meanDmgToA),
            Math.abs(exact.meanDmgToB-reference.meanDmgToB));
        }
        output.push({...request,preparationMs,queryMs,compileMs,solveMs,
          exactTag:exact.tag,reason:exact.reason||request.reason,
          arenaBytes:exact.arenaBytes??null,stages:exact.stages?.length??null,
          means:exact.tag==='exact'?[exact.meanDmgToA,exact.meanDmgToB]:null,
          warmMs,referenceMs,referenceMeans,meanDifference,heapBefore:before,heapAfter:after});
      }
      return output;
    },{requests,limitMs});
    console.log(JSON.stringify({cpu:os.cpus()[0].model,chrome:browser.version(),limitMs,rows},null,2));
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
}
main().catch(error=>{console.error(error);process.exitCode=1});
