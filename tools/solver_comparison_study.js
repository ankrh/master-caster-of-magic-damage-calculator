// INSTRUMENT: bounded severe-case search and actual browser matrix finalist measurement; read by solver-study maintainers.
'use strict';
// node tools/solver_comparison_study.js search [timeout-ms]
// node tools/solver_comparison_study.js cell <case> [baseline|finalist]
// node tools/solver_comparison_study.js matrix [prefilter] [worker-count]
// node tools/solver_comparison_study.js sample <custom-case> [samples] [seed]
// Empty prefilter measures one complete MoM 1.31 Haste melee matrix. No runtime files change.
const fs = require('fs'), path = require('path'), vm = require('vm');
function severeCases(realm) {
  const cases = require('./solver_profile_cases')(realm);
  const base = cases.customHeavyLifeSteal.a;
  for (const [name, a, b] of [
    ['partial', {dmg:17}, {dmg:25}],
    ['oneSided', {dosSpecial:undefined}, {dmg:17}],
    ['high', {atk:24,def:24}, {atk:24,def:24}],
    ['asymmetric', {atk:20,def:8,dmg:9}, {atk:8,def:20,dmg:17}],
    ['lowResistance', {res:1,dmg:17}, {res:1,dmg:25}],
    ['broadDamage', {atk:20,def:12,res:8,dmg:9}, {atk:20,def:12,res:8,dmg:17}],
    ['manyFigures', {figs:8,hp:12,atk:16,def:16,res:8,dmg:13}, {figs:8,hp:12,atk:16,def:16,res:8,dmg:25}],
    ['boundary', {figs:9,hp:20,atk:50,def:50,res:1,dmg:21}, {figs:9,hp:20,atk:50,def:50,res:1,dmg:41}],
  ]) cases[name] = {a:{...base,...a},b:{...base,...b}};
  return cases;
}
function installFinalist() {
  require('./solver_terminal_study').install();
  require('./solver_haste_study').install({prototype:true,measure:false});
  require('./solver_storage_study').install({measure:false});
}
function browserInstall() {
  // Run the same exported installers with a realm-local vm shim. Module CLI blocks
  // remain inactive; no copies of the experiment algorithms are maintained here.
  return ['terminal','haste','storage'].map(name => {
    const source = fs.readFileSync(path.join(__dirname,`solver_${name}_study.js`),'utf8');
    const options = name === 'haste' ? '{prototype:true,measure:false}' : name === 'storage' ? '{measure:false}' : '';
    return `(function(){const module={exports:{}}; const require = id => id==='vm' ? {runInThisContext:s=>(0,eval)(s)} : id==='perf_hooks' ? {performance:globalThis.performance} : {}; ${source}\nmodule.exports.install(${options});})();`;
  }).join('\n');
}
function cell(name, variant) {
  require('./calculator_sources').loadPresetSourcesIntoRealm();
  const realm=vm.runInThisContext('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat})');
  const preset=severeCases(realm)[name];
  if (!preset || !['baseline','finalist'].includes(variant)) throw new Error('Unknown case or variant');
  if (variant === 'finalist') installFinalist();
  const card=realm.presetToCardState('comparison',preset,{version:'mom_1.31',origin:'authored'});
  const t=performance.now(), click=realm.portResolvePrepared(realm.portPrepareCards(card.a,card.b,card.globals));
  if (!click.supported) throw new Error(JSON.stringify(click.unsupported));
  const preparationMs=performance.now()-t;
  const inputs=Object.fromEntries(['a','b'].map(side => [side,{...Object.fromEntries(Object.entries(click[side]).filter(([key])=>key!=='dos')),haste:click[side].dos.haste,record:click[side].dos.record}]));
  console.log(JSON.stringify({name,variant,preset,inputs,preparationMs,started:true}));
  const start=performance.now();
  const result=realm.resolveCombat(click.a,click.b,{...card.globals,version:'mom_1.31',isRanged:card.globals.rangedCheck});
  const fullMs=performance.now()-start;
  const mean=dist=>dist?.reduce((sum,p,i)=>sum+p*(i+(dist.offset||0)),0);
  console.log(JSON.stringify({name,variant,preset,inputs,preparationMs,fullMs,memory:process.memoryUsage(),unsupported:result.unsupported,meanDmgToA:mean(result.totalDmgToA),meanDmgToB:mean(result.totalDmgToB)}));
}
function search(timeoutMs) {
  if (!Number.isFinite(timeoutMs) || timeoutMs<1000) throw new Error('Invalid timeout');
  const names=['ordinaryHaste','spearmenHasteWraith','customHeavyLifeSteal','partial','oneSided','high','asymmetric','lowResistance','broadDamage','manyFigures','boundary'];
  const rows=[];
  for (const name of names) {
    const child=require('child_process').spawnSync(process.execPath,[__filename,'cell',name,'finalist'],{encoding:'utf8',timeout:timeoutMs,maxBuffer:1048576});
    const lines=child.stdout.trim().split('\n').filter(Boolean).map(line=>JSON.parse(line));
    const row=child.status===0 ? lines.at(-1) : {...lines[0],name,incomplete:true,timeoutMs,error:child.error?.code,stderr:child.stderr};
    rows.push(row); console.log(JSON.stringify(row));
  }
  const file=path.join(require('os').tmpdir(),`solver-comparison-search-${Date.now()}.json`);
  fs.writeFileSync(file,JSON.stringify(rows,null,2)); console.log(JSON.stringify({file}));
}
function matrix(prefilter='',workers='') {
  const filename=path.join(__dirname,'matrix_profile.js');
  let source=fs.readFileSync(filename,'utf8');
  const marker="originalSource() + `";
  const signature='({ mode, settings, prefilter }) => {';
  const argumentsText='}, { mode, settings, prefilter });';
  if (![marker,signature,argumentsText].every(text=>source.split(text).length===2)) throw new Error('Matrix profiler injection site changed');
  // Payload is passed as page.evaluate data, then appended after worker imports.
  source=source.replace(signature,'({ mode, settings, prefilter, finalistSource }) => {')
    .replace(marker,'originalSource() + finalistSource + `')
    .replace(argumentsText,'}, { mode, settings, prefilter, finalistSource: '+JSON.stringify(browserInstall())+' });')
    .replace('const output = { mode,','const output = { solverVariant:"isolated-exact-finalist", mode,');
  process.argv=[process.execPath,filename,'melee','haste','cold',workers,prefilter];
  const Module=require('module'), instrument=new Module(filename,module);
  instrument.filename=filename; instrument.paths=module.paths;
  instrument._compile(source,filename);
}
function sample(name,count=20000,seed=1) {
  const study=require('./solver_sampled_study').createStudy();
  const preset=severeCases({PRESETS:{}})[name];
  if (!preset) throw new Error('Unknown custom case');
  const result=study.sample(study.prepare(preset),{samples:Number(count),seed:Number(seed),full:true});
  const file=path.join(require('os').tmpdir(),`solver-comparison-sample-${name}-${Date.now()}.json`);
  fs.writeFileSync(file,JSON.stringify({name,preset,...result},null,2));
  console.log(JSON.stringify({name,file,elapsedMs:result.elapsedMs,stats:result.stats,totalHP:result.totalHP,samples:result.samples,memory:result.memory}));
}
function census() {
  require('./calculator_sources').loadPresetSourcesIntoRealm();
  const roster=vm.runInThisContext('rosterRecordsForVersion');
  // Projection mirrors the present combobox admission in ui_units.js; it does
  // not execute deferred Warlord preparation or combat.
  console.log(JSON.stringify(['mom_1.31','com2_warlord_1.5.12.9'].map(version=>({version,
    roster:roster(version).length,shown:roster(version).filter(u=>!u.abilities?.includes('CreateOutpost')&&u.name!=='Floating Island'&&(u.category!=='Heroes'||version==='mom_1.31')).length}))));
}
module.exports={severeCases,browserInstall};
if(require.main===module) {
  const [mode,...args]=process.argv.slice(2);
  if(mode==='cell') cell(args[0],args[1]||'finalist');
  else if(mode==='search') search(Number(args[0]||20000));
  else if(mode==='matrix') matrix(...args);
  else if(mode==='sample') sample(...args);
  else if(mode==='census') census();
  else throw new Error('Expected search, cell, matrix or sample');
}


