// INSTRUMENT: frozen-selector and baseline matrix latency; read by F619/F620 study maintainers.
'use strict';
// node tools/solver_selector_browser.js [model.json] [repeats=2] [exactMilliseconds=1500]
const fs=require('fs'),os=require('os'),path=require('path');
const {hash}=require('./solver_selector_study');
async function main() {
  const modelPath=process.argv[2]||path.join(__dirname,'solver_selector_model.json'),repeats=Number(process.argv[3]||2),timeoutMs=Number(process.argv[4]||1500);
  if(!Number.isInteger(repeats)||repeats<2||!Number.isInteger(timeoutMs)||timeoutMs<1)throw Error('Invalid timing protocol');
  const model=JSON.parse(fs.readFileSync(modelPath,'utf8')),compilation=require('./solver_wasm_study').build();
  const study=await require('./solver_wasm_study').createStudy({wasmPath:compilation.output}),workload=require('./solver_crossover_study').nativeWorkload();
  const source=require('./solver_validation_study').sourceIdentity();
  if(model.source!==source||model.workload!==workload.identity||model.heldOut!==workload.heldOutIdentity||model.kernel!==study.kernelId||
    model.selectorSource!==hash(fs.readFileSync(path.join(__dirname,'solver_selector.js'),'utf8')))throw Error('Frozen model identity mismatch');
  const output=path.join(os.tmpdir(),'solver-selector-browser-'+Date.now()+'.jsonl');
  const instruments=['solver_selector.js','solver_selector_study.js','solver_selector_browser.js','solver_crossover_browser.js','solver_crossover_study.js'];
  const identity={source,kernel:study.kernelId,workload:workload.identity,heldOut:workload.heldOutIdentity,modelHash:hash(model),
    instrumentSource:hash(instruments.map(f=>[f,hash(fs.readFileSync(path.join(__dirname,f),'utf8'))]))};
  const emit=r=>{fs.appendFileSync(output,JSON.stringify({...identity,...r})+'\n');if(r.type==='matrix')console.log(JSON.stringify(r));};
  emit({type:'protocol',repeats,timeoutMs,counts:require('./solver_selector').COUNTS,compilation,
    environment:{node:process.version,v8:process.versions.v8,platform:process.platform,release:os.release(),cpu:os.cpus()[0].model},
    note:'Policy frozen before held-out evaluation; no exact-work fallback. Timeout censors a failed selection, never silently samples it. All-sampled baseline samples deterministic cells; selector preserves them exactly.'});
  console.log(JSON.stringify({output,modelHash:identity.modelHash}));
  await require('./solver_crossover_browser').run({compilation,workload,repeats,timeoutMs,model,emit});
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
