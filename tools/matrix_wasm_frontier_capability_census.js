// INSTRUMENT: census MoM 1.31 compact plans admitted by the F629 means-only WASM ABI.
'use strict';
const vm=require('vm');
require('./calculator_sources').loadPresetSourcesIntoRealm();
const js=vm.runInThisContext('({PRESETS,presetToCardState,portPrepareCards,'+
  'portResolvePrepared,compileCompactFrontierPlan,gazeTouchParams})');
const result={scanned:0,frontier:0,refused:0,notHandled:0,prepareError:[],
  descriptorIssue:[],families:{},max:{},customEdges:[]};
const finite=(name,value,{integer=false,min=-Infinity,max=Infinity}={})=>{
  if(!Number.isFinite(value)||(integer&&!Number.isSafeInteger(value))||
    value<min||value>max)throw Error(name+'='+String(value));
  result.max[name]=Math.max(result.max[name]??-Infinity,value);
};
const probability=(name,value)=>finite(name,value,{min:0,max:1});
const integer=(name,value,min=0)=>finite(name,value,{integer:true,min});
const touch=(name,t)=>{
  integer(name+'.poisonStr',t.poisonStr);
  integer(name+'.poisonKind',t.poisonKind);
  if(t.poisonKind>1)throw Error(name+'.poisonKind='+t.poisonKind);
  for(const key of ['poisonFail','stoningFail','deathTouchFail',
    'dispelEvilFail','destructionFail'])probability(name+'.'+key,t[key]);
  if(t.lifeStealMod!=null)integer(name+'.lifeStealRes',t.lifeStealRes,-32768);
};
const attack=(name,strength,hit,defense,block,hp,inv,kind,blur,automatic)=>{
  integer(name+'.strength',strength);probability(name+'.hit',hit);
  integer(name+'.defense',defense);probability(name+'.block',block);
  integer(name+'.hp',hp,1);integer(name+'.inv',inv);
  integer(name+'.kind',kind);
  if(kind>1)throw Error(name+'.kind='+kind);
  probability(name+'.blur',blur);integer(name+'.automatic',Number(automatic));
};
const area=(name,a)=>{
  if(!a)return;
  integer(name+'.exit',Number(!!a.exit));
  if(a.exit)return;
  integer(name+'.strength',a.attack_strength);
  integer(name+'.defense',Math.max(0,a.defense));
  for(const key of ['invulnerability','automatic'])
    integer(name+'.'+key,Number(!!a[key]));
};
const add=(key)=>{result.families[key]=(result.families[key]||0)+1;};
const allRiders=structuredClone(js.PRESETS.lifeStealBasic);
allRiders.a={...allRiders.a,figs:9,atk:50,def:50,res:9,hp:99,dmg:200,
  rtbType:'gaze_multiple',rtb:50,
  abilities:{haste:true,firstStrike:true,immolation:true,fear:true,blur:true},
  dosSpecial:{magnitude:1,flags:{stoningTouch:true,deathTouch:true,
    lifeSteal:true,poison:true,holyBonus:false,resistanceToAll:false}}};
allRiders.b={...allRiders.b,figs:9,atk:50,def:50,res:9,hp:99,dmg:200,
  rtbType:'gaze_stoning',rtb:50,cityPosition:'wall',
  abilities:{haste:true,immolation:true,blur:true},
  dosSpecial:{magnitude:1,flags:{stoningTouch:true,deathTouch:true,
    lifeSteal:true,poison:true,holyBonus:false,resistanceToAll:false}}};
allRiders.wallOfFire=true;
const customEdges=[
  ['maxBaseStats',{a:{race:'Barbarian',figs:9,atk:50,def:50,res:50,hp:99},
    b:{race:'Barbarian',figs:9,atk:50,def:50,res:50,hp:99}}],
  ['maxDamageByte',{a:{race:'Barbarian',figs:9,atk:50,def:50,res:50,hp:99,dmg:200},
    b:{race:'Barbarian',figs:9,atk:50,def:50,res:50,hp:99,dmg:200}}],
  ['allRidersHighStats',allRiders],
  ['zeroHitPointInput',{a:{race:'Barbarian',figs:1,atk:1,hp:0},
    b:{race:'Barbarian',figs:1,atk:1,hp:1}}],
];
const entries=[
  ...Object.entries(js.PRESETS).map(([name,input])=>[name,input,false]),
  ...customEdges.map(([name,input])=>[name,input,true]),
];
for(const [name,input,custom] of entries){
  if(input.version&&input.version!=='mom_1.31')continue;
  if(!custom)result.scanned++;
  const edge=custom?{name,tag:null}:null;
  if(edge)result.customEdges.push(edge);
  let plan;
  try{
    const card=js.presetToCardState(name,structuredClone(input),
      {version:'mom_1.31',origin:'authored'});
    const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
    if(!click.supported){
      if(edge){edge.tag='unsupported';edge.reason=click.unsupported;continue;}
      throw Error('Unexpected unsupported prepared preset');
    }
    plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
  }catch(error){
    if(edge){edge.tag='error';edge.reason=error.message;}
    else result.prepareError.push({name,error:error.message});
    continue;
  }
  if(edge){edge.tag=plan.tag;edge.caps=plan.caps;}
  if(plan.tag!=='frontier'){
    if(!custom)result[plan.tag==='refused'?'refused':'notHandled']++;
    continue;
  }
  if(!custom)result.frontier++;
  const D=plan.D;
  try{
    for(const [side,unit,t] of [['a',D.a,D.aTouchMelee],
      ['b',D.b,D.bTouchMelee]]){
      touch(side+'.melee',t);
      const source=unit.dos.healingSource?.battle;
      if(t.lifeStealMod!=null){
        if(!source)throw Error(side+'.healingSource missing');
        integer(side+'.maxFigures',source.Max_Figures,1);
        integer(side+'.baseHits',source.hits-source.Extra_Hits);
        integer(side+'.effectiveRes',t.lifeStealRes+t.lifeStealMod,-32768);
      }
      const target=side==='a'?D.b:D.a;
      const strength=side==='a'?D.a.atk:(D.bBlackSleep?0:D.b.atk);
      const defense=side==='a'?D.bDefVsA:D.aDefVsB;
      const block=side==='a'?D.bToBlockVsAMelee:D.aToBlockVsBMelee;
      const inv=side==='a'?D.bInvulnBonus:D.aInvulnBonus;
      const blur=side==='a'?D.bBlurChance:D.aBlurChance;
      const doom=side==='a'?D.aMeleeDoomsB:D.bMeleeDoomsA;
      attack(side+'.melee',strength,unit.toHitMelee,defense,block,
        target.hp,inv,t.conventionalKind,blur,doom);
      area(side+'.immMelee',side==='a'?D.aImm.melee:D.bImm.melee);
      const gaze=js.gazeTouchParams(side==='a'?D.aGaze:D.bGaze,true,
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
    if(D.aBlackSleep)add('zeroFromABlackSleep');
    if(plan.ranged)add('ranged');
    else{
      add('melee');
      if(D.a.thrownType!=='none'&&D.a.rtb>0)add('thrown');
      if(D.hasFirstStrike)add('firstStrike');
      if(D.wallOfFire)add('wall');
      for(const side of ['a','b']){
        const unit=D[side],kill=D[side+'GazeKill'];
        if(kill.stoningActive||kill.deathActive||
          unit.effectiveGazeRanged>0||unit.effectiveDoomGaze>0)
          add(side+'Gaze');
      }
    }
    if(D.aHaste||D.bHaste)add('haste');
    if(D.aTouchMelee.lifeStealMod!=null||D.bTouchMelee.lifeStealMod!=null)
      add('terminalHealing');
  }catch(error){result.descriptorIssue.push({name,error:error.message});}
}
console.log(JSON.stringify(result));
if(result.descriptorIssue.length)process.exitCode=1;
