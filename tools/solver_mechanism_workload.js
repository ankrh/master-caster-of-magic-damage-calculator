// INSTRUMENT: canonical mechanism workload and executed-branch census; read by F616–F619 study maintainers.
'use strict';
// node tools/solver_mechanism_workload.js [samples=256] emits JSON lines, never assertions.
// Membership is fixed here before selector fitting. Held-out rows may be audited for
// admission/coverage, but their timings and errors must not tune the selector.
const crypto=require('crypto');
const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const BRANCHES=['melee','counter','thrown/breath','attacker-gaze','defender-gaze','volley',
  'wall-fire','first-strike','fear','haste-repeat','automatic','blur','invulnerability',
  'poison','stoning-touch','dispel-evil','death-touch','life-steal','destruction','immolation',
  'refusal','stoning-gaze','death-gaze'];
const ROSTER=['High Men Spearmen','High Men Swordsmen','Berserkers','Paladins',
  'High Men Pikemen','Wraiths','Death Knights','Hydra','Sky Drake','Great Wyrm',
  'Cockatrices','Gorgons','Night Stalker','Phantom Warriors','Angel','Longbowmen','High Men Magicians'];
const EFFECTS=['haste','blur','fear','blackSleep','immolation','ccFireBreath','invulnerability',
  'wraithForm','holyWeapon','magicImmunity','righteousness','blackChannels','invisibility',
  'trueSight','guardianWind','wallOfFire','wallOfDarkness'];
const flags=(...keys)=>Object.fromEntries(keys.map(key=>[key,true]));
const side=(...keys)=>({abilities:flags(...keys)});
const special=(magnitude,key)=>({magnitude,flags:Object.fromEntries(
  ['stoningTouch','deathTouch','lifeSteal','poison','holyBonus','resistanceToAll'].map(k=>[k,k===key]))});
const custom={race:'High Men',figs:2,atk:3,def:2,hp:4,res:5};
function descriptors() {
  const rows=[];
  const add=(id,family,preset,split='fit',purpose='positive')=>rows.push({id,family,split,purpose,preset});
  const pair=(a,b,ao={},bo={},globals={})=>({aUnitName:a,bUnitName:b,a:ao,b:bo,...globals});
  const swords=ROSTER[1],spears=ROSTER[0],pikes=ROSTER[4];
  for(const unit of ROSTER) {
    const key=unit.toLowerCase().replaceAll(' ','-');
    add('base-'+key,'unenchanted',pair(unit,swords));
    if(unit!==swords) add('reverse-'+key,'direction',pair(swords,unit));
  }
  for(const unit of ['Wraiths','Death Knights','Sky Drake','Cockatrices','Gorgons','Angel'])
    add('reverse-reachable-'+unit,'direction',pair(swords,unit,side('ccFlight')));
  for(const effect of EFFECTS.filter(k=>!['trueSight','guardianWind','wallOfFire','wallOfDarkness'].includes(k))) {
    const defender=['blur','blackSleep','invulnerability','wraithForm','magicImmunity','righteousness','invisibility'].includes(effect);
    add('isolated-'+effect,'isolated',pair(swords,spears,defender?{}:side(effect),defender?side(effect):{}));
  }
  add('sight-visible','targeting',pair(swords,spears,side('trueSight')));
  add('sight-invisible','targeting',pair(swords,spears,side('trueSight'),side('invisibility')));
  add('wind-missile','protection',pair('Longbowmen',swords,{},side('guardianWind'),{rangedCheck:true,rangedDist:3}));
  add('wind-magic-control','protection',pair('High Men Magicians',swords,{},side('guardianWind'),{rangedCheck:true,rangedDist:3}),'fit','immune-control');
  for(const [a,b] of [['Wraiths',spears],['Death Knights',swords],['Death Knights',pikes]])
    add('haste-'+a+'-'+b,'targeted',pair(a,b,side('haste')));
  add('berserkers-haste-blur','targeted',pair('Berserkers',swords,side('haste'),side('blur')));
  for(const a of [swords,'Paladins']) add('fear-haste-'+a,'targeted',pair(a,spears,side('fear','haste')));
  add('breath-immolation-haste','targeted',pair(swords,pikes,side('ccFireBreath','immolation','haste')));
  for(const a of ['Gorgons','Cockatrices']) for(const immune of [false,true])
    add('stone-'+a+'-'+immune,'targeted',pair(a,swords,{},immune?side('magicImmunity'):{}),'fit',immune?'immune-control':'positive');
  for(const a of ['Angel','Wraiths']) add('black-channels-'+a,'targeted',pair(a,swords,{},side('blackChannels')));
  for(const a of ['Longbowmen','High Men Magicians']) for(const effect of ['none','blackSleep','invulnerability','magicImmunity','righteousness'])
    add('ranged-'+a+'-'+effect,'ranged',pair(a,swords,side('haste','immolation'),effect==='none'?{}:side(effect),{rangedCheck:true,rangedDist:3}));
  // Both directions distinguish pre-counter from post-counter healing; wounds span
  // a front figure and a missing figure using each prepared roster's own base HP.
  for(const a of ['Wraiths','Death Knights']) for(const wound of ['full','front','missing']) for(const direction of ['a','b']) {
    const preset=direction==='a'?pair(a,swords,side('haste')):pair(swords,a,side('ccFlight'),side('haste'));
    add('healing-'+a+'-'+wound+'-'+direction,'healing',preset);
    rows.at(-1).wound={side:direction,kind:wound};
  }
  for(const resistance of [0,5]) for(const rider of ['lifeSteal','poison','stoningTouch','deathTouch']) {
    const source={...custom,dosSpecial:special(2,rider),abilities:{haste:true}};
    add('resistance-'+rider+'-'+resistance,'resistance',{a:source,b:{...custom,res:resistance}});
  }
  for(const effect of ['lionheart','ironSkin','berserk']) for(const n of [1,4,8])
    add('stats-'+effect+'-'+n,'stat-sweep',{a:{...custom,atk:n,def:n,abilities:{[effect]:true}},b:{...custom,atk:n,def:n}});
  for(const n of [0,1,7,8,9,127])
    add('numeric-strength-'+n,'numeric',{a:{...custom,figs:1,atk:n,def:0,hp:20},b:{...custom,figs:1,atk:0,def:0,hp:20}});
  // Poison creates count sizes beyond the 128-die alias table boundary with legal
  // native strength and figure fields. 7/8/9 isolates the hybrid cutoff.
  for(const [figs,magnitude] of [[1,7],[1,8],[1,9],[1,127],[2,64],[3,43],[9,127]])
    add('batch-'+figs+'x'+magnitude,'batch',{a:{...custom,figs,atk:0,dosSpecial:special(magnitude,'poison')},b:{...custom,figs:9,hp:20,res:0}});
  for(const [id,a,b] of [
    ['zero',{...custom,atk:0},{...custom,atk:0}],
    ['automatic',{...custom,atk:1,abilities:{doom:true}},{...custom,def:0}],
    ['destruction',{...custom,abilities:{destruction:0}},{...custom,res:0}],
    ['doom-gaze',{...custom,rtbType:'gaze_multiple',rtb:2},{...custom,res:5}],
    ['custom-maximum',{...custom,figs:9,atk:127,def:127,hp:127,res:127},{...custom,figs:9,atk:127,def:127,hp:127,res:127}],
    ['custom-injury',{...custom,figs:9,hp:127,dmg:200},{...custom,figs:1,hp:1}],
  ]) add(id,'numeric',{a,b});
  for(const magnitude of [128,255]) add('native-special-'+magnitude,'numeric',
    {a:{...custom,dosSpecial:special(magnitude,'lifeSteal')},b:{...custom,res:0}});
  for(const wall of ['wallOfFire','wallOfDarkness']) for(const control of ['cross','same-side','flight','trueSight']) {
    const ranged=wall==='wallOfDarkness';
    add(wall+'-'+control,'city',pair(ranged?'Longbowmen':swords,swords,
      {cityPosition:control==='same-side'?'wall':'outside',...side(...(control==='flight'?['ccFlight']:control==='trueSight'?['trueSight']:[]))},
      {cityPosition:'wall'}, {[wall]:true,cityWalls:'none',strategicDefender:'b',rangedCheck:ranged,rangedDist:ranged?3:1}),
      'fit',control==='cross'?'positive':'geometry-control');
  }
  add('sleep-refused-magic','admission',pair(swords,spears,{},side('magicImmunity','blackSleep')),'fit','refused-request');
  add('sleep-refused-resistance','admission',{a:custom,b:{...custom,res:20,abilities:flags('blackSleep')}},'fit','refused-request');
  add('flight-refused-innate','admission',pair('Sky Drake',swords,side('ccFlight')),'fit','refused-request');
  add('righteousness-death','protection',pair('Wraiths',swords,{},side('righteousness')),'fit','immune-control');
  add('magic-stone-control','protection',pair('Gorgons',swords,{},side('magicImmunity')),'fit','immune-control');
  // Explicit held-out membership: additional pair/effect combinations, never a
  // split chosen from measured timings or output errors. Keep these IDs stable.
  const held=[
    ['held-hydra-blur',pair('Hydra',pikes,side('haste'),side('blur'))],
    ['held-drake-protection',pair('Sky Drake','Paladins',side('haste'),side('invulnerability'))],
    ['held-wyrm-sleep',pair('Great Wyrm',swords,{},side('blackSleep'))],
    ['held-gorgon-fear',pair('Gorgons',spears,side('fear','haste'))],
    ['held-cockatrice-blur',pair('Cockatrices',pikes,side('haste'),side('blur'))],
    ['held-stalker-haste',pair('Night Stalker','Berserkers',side('haste'))],
    ['held-phantom-holy',pair('Phantom Warriors',swords,{},side('holyWeapon','haste'))],
    ['held-angel-channels',pair('Angel',pikes,side('haste'),side('blackChannels'))],
    ['held-wraith-lionheart',pair('Wraiths',pikes,side('haste'),side('lionheart'))],
    ['held-knights-iron',pair('Death Knights','Berserkers',side('haste'),side('ironSkin'))],
    ['held-paladins-fear',pair('Paladins',pikes,side('fear','haste'))],
    ['held-berserkers-breath',pair('Berserkers',pikes,side('ccFireBreath','immolation','haste'))],
    ['held-bow-darkness',pair('Longbowmen',pikes,{...side('trueSight','haste'),cityPosition:'outside'},{cityPosition:'wall'}, {wallOfDarkness:true,rangedCheck:true,rangedDist:5})],
    ['held-mages-wind',pair('High Men Magicians',pikes,side('haste','immolation'),side('guardianWind','blur'),{rangedCheck:true,rangedDist:5})],
    ['held-wraith-reverse',pair(pikes,'Wraiths',side('holyWeapon','ccFlight'),{...side('haste'),dmg:4})],
    ['held-fire-flight',pair('Sky Drake',pikes,{cityPosition:'outside'},{cityPosition:'wall'}, {wallOfFire:true})],
  ];
  for(const [id,preset] of held) add(id,'held-out',preset,'held-out');
  return rows;
}
function createWorkload() {
  const foundation=require('./solver_sampler_foundation').createPreparation();
  const runtime=foundation.runtime, rows=descriptors();
  function prepareCell(row,{trace=false}={}) {
    const card=runtime.presetToCardState(row.id,row.preset,{version:'mom_1.31',origin:'authored'});
    if(row.wound) {
      const base=runtime.portPrepareCards(card.a,card.b,card.globals);
      const s=row.wound.side,hp=base[s].battle.hits;
      card[s].dmg= row.wound.kind==='full'?0:row.wound.kind==='front'?1:hp+1;
    }
    const prepared=runtime.portPrepareCards(card.a,card.b,card.globals,{trace});
    const click=runtime.portResolvePrepared(prepared);
    return {id:row.id,inputId:hash(card),card,prepared,click,supported:click.supported,unsupported:click.unsupported};
  }
  // Both exact and sampled lowering consume this SAME click; no re-preparation.
  const exact=(input,outputMode='means')=>{
    if(!['means','full'].includes(outputMode)) throw Error('Expected means or full');
    return runtime.resolveCombat(input.click.a,input.click.b,{...input.card.globals,version:'mom_1.31',
      ...(outputMode==='means'?{outputMode}: {})});
  };
  return {rows,prepareCell,exact,identity:hash(rows),heldOutIdentity:hash(rows.filter(r=>r.split==='held-out'))};
}
function admission(input) {
  return ['a','b'].map(side=>({side,requests:input.prepared[side].requests,
    writes:(input.prepared[side].log||[]).filter(e=>JSON.stringify(e.before)!==JSON.stringify(e.after))
      .map(({site,field,before,after,stack})=>({site,field,before,after,stack}))}));
}
async function census(samples=256) {
  if(!Number.isSafeInteger(samples)||samples<1) throw Error('Invalid coverage sample count');
  const workload=createWorkload();
  const study=await require('./solver_wasm_study').createStudy({defines:{RNG:3,BINOMIAL:2,BIN_MIN_N:8,COVERAGE:1}});
  console.log(JSON.stringify({workload:workload.identity,heldOut:workload.heldOutIdentity,rows:workload.rows.length,
    split:Object.fromEntries(['fit','held-out'].map(s=>[s,workload.rows.filter(r=>r.split===s).length])),samples,seed:615,roster:ROSTER,effects:EFFECTS}));
  for(const row of workload.rows) {
    try {
      const input=workload.prepareCell(row,{trace:true});
      if(!input.supported) {console.log(JSON.stringify({id:row.id,unsupported:input.unsupported}));continue;}
      const p=study.prepareInput(input);
      const out=study.sample(p,{samples,seed:615,traces:Math.min(samples,8)});
      const mask=study.wasm.coverage();
      console.log(JSON.stringify({id:row.id,split:row.split,family:row.family,purpose:row.purpose,inputId:input.inputId,
        requests:admission(input).map(({side,requests})=>({side,requests})),
        refusedRequests:admission(input).flatMap(({side,requests})=>(requests||[])
          .filter(r=>r.refused||r.stored===false).map(r=>({side,...r}))),
        classification:p.refused?'refused-click':row.purpose,
        writes:admission(input).map(({side,writes})=>({side,count:writes.length,digest:hash(writes),sites:[...new Set(writes.map(w=>w.site))]})),
        initial:p.sides.map(s=>({state:Array.from(s.initial),hp:s.baseHP,maxFigures:s.maxFigures,cap:s.cap})),
        geometry:{a:input.card.a.cityPosition,b:input.card.b.cityPosition,...input.card.globals},refusal:p.refusal,
        plans:Object.fromEntries(['melee','counter','thrown','aGaze','bGaze','volley','wall','firstStrike','fear','ranged'].map(k=>[k,p[k]])),
        branches:BRANCHES.filter((_,i)=>mask&(1<<i)),stats:out.stats,healing:out.meanHealing,
        healEvents:out.traces.filter((_,i)=>i%16===1&&out.traces[i]===1).length}));
    } catch(error) {console.log(JSON.stringify({id:row.id,error:error.message}));}
  }
}
module.exports={BRANCHES,ROSTER,EFFECTS,descriptors,createWorkload,admission,census};
if(require.main===module) census(Number(process.argv[2]||256)).catch(error=>{console.error(error);process.exitCode=1;});
