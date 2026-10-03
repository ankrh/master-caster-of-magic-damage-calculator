// INSTRUMENT: frozen experimental cost selector; read by selector and matrix-uncertainty study maintainers.
'use strict';
// Consumes sampler lowering, never roster identity, card names or measured outcomes.
const COUNTS=[1000,10000,100000,1000000];
function activePlans(p) {return (p.ranged?[p.volley]:[p.melee,p.counter,p.thrown,p.aGaze,p.bGaze]).filter(Boolean);}
const endpoint=p=>p===0||p===1;
function deterministicArea(p) {return !p||p.strength<=0||((p.automatic||endpoint(p.hit))&&(p.defense<=0||endpoint(p.block)));}
function trivial(p) {
  if(p.refused)return true;
  if(!endpoint(p.fear)||(!p.ranged&&!deterministicArea(p.wall)))return false;
  return activePlans(p).every(q=>{
    const t=q.touch;
    return (q.strength<=0||((t.automatic||endpoint(q.hit))&&(q.defense<=0||endpoint(q.block))&&endpoint(q.blur)))&&
      (t.poisonStr<=0||endpoint(t.poisonFail))&&
      [t.stoningFail,t.dispelEvilFail,t.deathTouchFail,t.destructionFail,q.gazeStone||0,q.gazeDeath||0].every(endpoint)&&
      t.lifeStealMod==null&&deterministicArea(q.area);
  });
}
function features(p) {
  const plans=activePlans(p),sum=fn=>plans.reduce((s,q)=>s+fn(q),0),max=fn=>Math.max(0,...plans.map(fn));
  const f={ranged:+p.ranged,firstStrike:+!!p.firstStrike,fear:p.fear,phases:plans.length,
    wall:+!!(!p.ranged&&p.wall),aFigures:p.sides[0].initial[3],bFigures:p.sides[1].initial[3],
    aHP:p.sides[0].baseHP,bHP:p.sides[1].baseHP,aCap:p.sides[0].cap,bCap:p.sides[1].cap,
    capProduct:p.sides[0].cap*p.sides[1].cap,
    figureProduct:p.sides[0].initial[3]*p.sides[1].initial[3],
    injury:p.sides.reduce((s,q)=>s+q.initial[4]+q.initial[0],0),
    strength:sum(q=>q.strength),maxStrength:max(q=>q.strength),defense:sum(q=>q.defense),
    maxDefense:max(q=>q.defense),hit:sum(q=>q.hit),block:sum(q=>q.block),
    haste:sum(q=>+!!q.haste),blur:max(q=>q.blur),invulnerability:max(q=>q.invulnerability),
    healing:sum(q=>+(q.touch.lifeStealMod!=null)),healingMagnitude:max(q=>Math.abs(q.touch.lifeStealMod||0)),
    poison:sum(q=>q.touch.poisonStr*q.touch.poisonFail),
    kills:sum(q=>q.touch.stoningFail+q.touch.deathTouchFail+q.touch.dispelEvilFail+q.touch.destructionFail+(q.gazeStone||0)+(q.gazeDeath||0)),
    area:sum(q=>q.area?.strength||0),automatic:sum(q=>+!!q.touch.automatic)};
  if(!Object.values(f).every(Number.isFinite))throw Error('Nonfinite selector feature');
  return f;
}
function select(model,p,samples) {
  if(!COUNTS.includes(samples)||model.version!==1)throw Error('Unsupported frozen selector/count');
  if(trivial(p))return {method:'exact',reason:'deterministic',exactMs:null,sampleMs:null};
  const f=features(p);let node=model.trees[samples];
  if(!node)throw Error('Missing selector tree');
  while(node.feature)node=f[node.feature]<=node.threshold?node.left:node.right;
  return {method:node.method,reason:node.censored?'censored-fit-leaf':'fitted-cost',
    exactMs:node.exactMs,exactIsLowerBound:!!node.censored,sampleMs:node.sampleMs};
}
module.exports={COUNTS,activePlans,trivial,features,select};
