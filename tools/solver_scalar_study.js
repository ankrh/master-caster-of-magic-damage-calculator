// INSTRUMENT: allocation-free scalar combat sampling prototype; read by solver-study maintainers.
'use strict';
// node tools/solver_scalar_study.js [case] [samples] [seed] [means|histograms]
// Histograms are TOTAL damage only, not the calculator's complete phase/rider output.
// retain and auditHeals are API-only diagnostics; auditing allocates and invokes the port.
// Call createStudy once per fresh Node process (the source loader installs global bindings).
// Isolated MoM 1.31 experiment. Prepared calls remain authoritative for modifiers/admission.
// The duplicated transition arithmetic deliberately measures an alternative implementation;
// it is not a second shipping solver. Reference paths: engine.js, combat_phases.js,
// combat_fear_and_touch.js, combat_special_attacks.js, combat_state.js, and
// dos_attack.js:Battle_Unit_Heal. Unsupported phases fail closed.
const vm = require('vm');
const {performance} = require('perf_hooks');

// Each side resets only these nine numbers. hits = baseHP + EXTRA; projected alive/front
// are read from pending damage without committing it. Stored categories cannot recover
// injury after native category saturation, and pending damage must survive source healing.
const FIELDS = ['regular', 'undeath', 'irrecoverable', 'figures', 'frontDamage', 'extraHP',
  'pendingRegular', 'pendingUndeath', 'pendingIrrecoverable'];
const FIGS = 3, FRONT = 4, EXTRA = 5, PENDING = 6;
const word = value => (value << 16) >> 16;
function alive(s, baseHP) {
  let total = word(s[6] + s[7] + s[8]);
  if (total <= 0 || s[FIGS] <= 0) return s[FIGS];
  total = word(total + s[FRONT]);
  return total > 0 ? Math.max(0, s[FIGS] - Math.trunc(total / (baseHP + s[EXTRA]))) : s[FIGS];
}
function remaining(s, baseHP) {
  const hp = baseHP + s[EXTRA];
  let total = word(s[6] + s[7] + s[8]), figures = s[FIGS], front = s[FRONT];
  if (total > 0 && figures > 0) {
    total = word(total + front);
    if (total > 0) { figures = Math.max(0, figures - Math.trunc(total / hp)); front = total % hp; }
  }
  return Math.max(0, figures * hp - front);
}
function record(s, baseHP) {
  return {damage:Array.from(s.subarray(0, 3)), Cur_Figures:s[FIGS],
    front_figure_damage:s[FRONT], Extra_Hits:s[EXTRA], hits:baseHP + s[EXTRA]};
}
function heal(s, meta, amount) {
  // Battle_Unit_Heal(temp_hits=1), including its positive remainder -> Extra_Hits bug.
  // HP fields intentionally do not byte-wrap (project's MoM 1.31 HP deviation).
  const oldHP = meta.baseHP + s[EXTRA];
  s[0] -= amount;
  if (s[0] < 0) { s[1] = Math.max(0, s[1] + s[0]); s[0] = 0; }
  s[FRONT] -= amount;
  let surplus = 0;
  if (s[FRONT] < 0) {
    surplus = s[FRONT]; s[FRONT] = 0;
    while (surplus < 0 && s[FIGS] < meta.maxFigures) { s[FIGS]++; surplus += oldHP; }
    if (surplus > 0) s[FRONT] = surplus;
  }
  s[EXTRA] += Math.trunc(Math.abs(surplus) / meta.maxFigures);
}

function createStudy() {
  require('./calculator_sources').loadPresetSourcesIntoRealm();
  const runtime = vm.runInThisContext('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,dosClickContext,dosClickIsRanged,resolveCombat,dosLifeStealTransition,dosTouchParams,dosHitChance,dosBlockChance})');
  const cases = require('./solver_comparison_study').severeCases(runtime);
  function prepareInput(input) {
    if (!input.supported) throw new Error(JSON.stringify(input.unsupported));
    return prepareClick(input.click, input.card);
  }
  function prepare(nameOrPreset) {
    const preset = typeof nameOrPreset === 'string' ? cases[nameOrPreset] : nameOrPreset;
    if (!preset) throw new Error('Unknown scalar sample case: ' + nameOrPreset);
    const card = runtime.presetToCardState('scalar-study', preset, {version:'mom_1.31',origin:'authored'});
    const click = runtime.portResolvePrepared(runtime.portPrepareCards(card.a, card.b, card.globals));
    return prepareClick(click, card);
  }
  function prepareClick(click,card) {
    if (!click.supported) throw new Error(JSON.stringify(click.unsupported));
    const ranged = runtime.dosClickIsRanged(click.a);
    const d = runtime.dosClickContext(click.a, click.b, ranged, false);
    const sides = [click.a, click.b].map(unit => {
      const r = unit.dos.record, baseHP = r.hits - r.Extra_Hits;
      if (!Number.isSafeInteger(baseHP) || !Number.isInteger(unit.figs) || unit.figs<-128 || unit.figs>127)
        throw new Error('Sampler requires integer HP and native signed-byte maximum figures');
      const initial = Float64Array.from([...r.damage,r.Cur_Figures,r.front_figure_damage,r.Extra_Hits,0,0,0]);
      return {initial,baseHP,maxFigures:unit.figs,cap:Math.max(0,unit.figs * unit.hp - unit.dmg),
        totalHP:unit.figs * unit.hp,healingSource:unit.dos.healingSource};
    });
    const plan = (strength,hit,defense,block,invulnerability,blur,touch,haste,reread) =>
      ({strength,hit,defense,block,invulnerability,blur,touch,haste,reread});
    const melee = plan(d.a.atk,d.a.toHitMelee,d.bDefVsA,d.bToBlockVsAMelee,d.bInvulnBonus,d.bBlurChance,d.aTouchMelee,d.aHaste,true);
    const counter = plan(d.bBlackSleep ? 0 : d.b.atk,d.b.toHitMelee,d.aDefVsB,d.aToBlockVsBMelee,d.aInvulnBonus,d.aBlurChance,d.bTouchMelee,d.bHaste,false);
    const thrown = d.a.thrownType !== 'none' && d.a.rtb > 0
      ? plan(d.a.rtb,d.a.toHitRtb,d.bDefVsAShared,d.bToBlockVsAShared,d.bInvulnBonus,d.bBlurChance,d.aTouchShared,d.aHaste,false) : null;
    const area = spell => {
      if (!spell || spell.exit) return null;
      if (!spell.area) throw new Error('Sampler requires the native Area spell arm');
      return {strength:spell.attack_strength,hit:runtime.dosHitChance(0),
        defense:Math.max(0,spell.defense),block:runtime.dosBlockChance(spell.to_block),
        automatic:!!spell.automatic,invulnerability:spell.invulnerability?2:0};
    };
    // BU_AttackTarget ranged arm returns before gaze/wall/melee (131:0x99329..0x9946E).
    // The published repeat already includes its native mana/ammunition and Caster gate.
    const volley = ranged ? plan(d.a.rtb,d.a.toHitRtb,d.bDefVsAShared,d.bToBlockVsAShared,
      d.bInvulnBonus,d.bBlurChance,d.aTouchShared,
      d.aHasteRangedRepeat && d.a.rtb>0,false) : null;
    if(volley) volley.area=area(d.aImm.ranged);
    melee.area=area(d.aImm.melee); counter.area=area(d.bBlackSleep?null:d.bImm.melee);
    if(thrown) thrown.area=area(d.aImm.thrown);
    const gaze = (call,unit,kill,defense,block,inv,blur,spell,sleep) => {
      if(sleep || !call || !(kill.stoningActive || kill.deathActive
          || unit.effectiveGazeRanged>0 || unit.effectiveDoomGaze>0)) return null;
      const p=plan(unit.effectiveDoomGaze || unit.effectiveGazeRanged || 0,
        unit.toHitRtb,defense,block,inv,blur,runtime.dosTouchParams(call,false),false,false);
      p.area=area(spell); p.gazeStone=kill.stoningFail; p.gazeDeath=kill.deathFail;
      return p;
    };
    const aGaze=gaze(d.aGaze,d.a,d.aGazeKill,d.bDefVsAShared,d.bToBlockVsAShared,
      d.bInvulnBonus,d.bBlurChance,d.aImm.gaze,d.aBlackSleep);
    const bGaze=gaze(d.bGaze,d.b,d.bGazeKill,d.aDefVsBShared,d.aToBlockVsBShared,
      d.aInvulnBonus,d.aBlurChance,d.bImm.gaze,d.bBlackSleep);
    const wall=area(d.wallOfFire);
    for (const p of [melee,counter,thrown,aGaze,bGaze,volley].filter(Boolean)) {
      for (const probability of [p.hit,p.block,p.blur,p.touch.poisonFail,p.touch.stoningFail,
        p.touch.deathTouchFail,p.touch.dispelEvilFail,p.touch.destructionFail]) {
        if (!(probability >= 0 && probability <= 1 && Number.isInteger(probability * 512)))
          throw new Error('Non-native probability: ' + probability);
      }
    }
    return {click,card,sides,ranged,volley,refusal:d.refusal || null,melee,counter,thrown,aGaze,bGaze,wall,firstStrike:d.hasFirstStrike,
      fear:d.aFear ? d.bPFear : 0,refused:!!d.refusal || d.aBlackSleep};
  }
  function sample(prepared, {samples=100000,seed=1,histograms=false,retain=false,auditHeals=false}={}) {
    if (!Number.isSafeInteger(samples) || samples < 1) throw new Error('Invalid sample count');
    if (!Number.isInteger(seed) || seed < 0 || seed > 0xFFFFFFFF) throw new Error('Invalid seed');
    const initialSeed = seed;
    let draws = 0, healCalls = 0, healMismatches = 0, firstHealMismatch = null;
    const [ma,mb] = prepared.sides, a = ma.initial.slice(), b = mb.initial.slice();
    // Reused phase scratch: three damage categories, source HP gained, raw drain.
    const thrown = new Float64Array(5), melee = new Float64Array(5), counter = new Float64Array(5);
    const sums = new Float64Array(2), squares = new Float64Array(2), deaths = new Float64Array(2);
    const healing = new Float64Array(2), drains = new Float64Array(2);
    const bins = histograms ? [new Float64Array(ma.cap+1),new Float64Array(mb.cap+1)] : null;
    const raw = retain ? [new Float64Array(samples),new Float64Array(samples)] : null;
    let products = 0;
    function randomWord() {
      // Signed storage keeps V8 from boxing unsigned values above its small-int range
      // in this captured variable. Bitwise Mulberry32 output is unchanged.
      seed = (seed + 0x6D2B79F5) | 0;
      let x = seed;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      draws++;
      return ((x ^ (x >>> 14)) >>> 0) >>> 23;
    }
    function count(n,p) {
      let value = 0;
      for (let i=0;i<n;i++) if (randomWord() < p*512) value++;
      return value;
    }
    function areaDamage(p,target,targetMeta) {
      if(!p || target[FIGS]<=0) return 0;
      // Apply_Battle_Unit_Damage_From_Spell Area arm (131:0x871C6..0x87381).
      const hp=targetMeta.baseHP+target[EXTRA],front=target[FRONT];
      let total=0,debt=front;
      for(let f=0;f<target[FIGS];f++) {
        let value=p.automatic?p.strength:Math.max(0,count(p.strength,p.hit)-count(p.defense,p.block)-p.invulnerability);
        if(f===0 && debt>=0) {value=word(value+debt);debt=0;}
        if(debt<0) {debt=word(debt+value);value=Math.max(0,debt);if(debt>0) debt=0;}
        total=word(total+Math.min(hp,value));
      }
      return Math.max(0,word(total-front));
    }
    function strike(p,figures,hp,source,meta,out,target,targetMeta) {
      const t = p.touch;
      // Preliminary area/kill work reads retained target state before any source heal.
      if(figures>0) out[0]+=areaDamage(p.area,target,targetMeta);
      if(p.gazeStone) out[2]+=count(target[FIGS],p.gazeStone)*hp;
      if(p.gazeDeath) out[0]+=count(target[FIGS],p.gazeDeath)*hp;
      let conventional = 0;
      if (t.automatic) conventional = figures * p.strength;
      else if (p.strength > 0) for (let f=0;f<figures;f++) {
        let hits = count(p.strength,p.hit);
        if (p.blur) for (let i=0;i<hits;i++) if (randomWord() < p.blur*512) hits--;
        while (hits > 0) {
          const net = Math.max(0,hits-count(p.defense,p.block)-p.invulnerability);
          if (net < hp) { conventional += net; break; }
          conventional += hp; hits = net-hp;
        }
      }
      out[t.conventionalKind] += conventional;
      if (figures <= 0) return;
      if (t.poisonStr > 0 && t.poisonFail > 0) out[t.poisonKind] += count(figures*t.poisonStr,t.poisonFail);
      if (t.stoningFail > 0) out[2] += count(figures,t.stoningFail)*hp;
      if (t.dispelEvilFail > 0) out[2] += count(figures,t.dispelEvilFail)*hp;
      if (t.deathTouchFail > 0) out[0] += count(figures,t.deathTouchFail)*hp;
      if (t.lifeStealMod != null) for (let f=0;f<figures;f++) {
        const amount = Math.max(0,randomWord()%10+1-t.lifeStealRes-t.lifeStealMod);
        const before = remaining(source,meta.baseHP);
        const expected = auditHeals ? runtime.dosLifeStealTransition(meta.healingSource,record(source,meta.baseHP),amount) : null;
        heal(source,meta,amount);
        if (auditHeals) {
          healCalls++;
          const actual = record(source,meta.baseHP);
          if (expected.damage.some((value,i)=>value!==actual.damage[i])
              || ['Cur_Figures','front_figure_damage','Extra_Hits','hits'].some(k=>expected[k]!==actual[k])) {
            healMismatches++; firstHealMismatch ||= {expected,actual,amount};
          }
        }
        out[3] += remaining(source,meta.baseHP)-before;
        out[4] += amount; out[1] += amount;
      }
      if (t.destructionFail > 0) out[2] += count(figures,t.destructionFail)*hp;
    }
    function phase(p,source,target,meta,targetMeta,out,isThrown=false,forcedFigures=null,noRepeat=false) {
      out.fill(0);
      let figures = forcedFigures ?? alive(source,meta.baseHP);
      const oldFigures = source[FIGS];
      if (figures <= 0) return;
      if (!isThrown && forcedFigures == null && prepared.fear)
        figures = Math.max(0, figures-count(b[FIGS],prepared.fear));
      const hp = targetMeta.baseHP+target[EXTRA];
      strike(p,figures,hp,source,meta,out,target,targetMeta);
      if (p.haste && !noRepeat) {
        const repeat = p.reread ? Math.max(0,figures+source[FIGS]-oldFigures) : figures;
        if (isThrown || p.touch.lifeStealMod != null || (repeat > 0 && (p.strength > 0 || p.touch.iterates)))
          strike(p,repeat,hp,source,meta,out,target,targetMeta);
      }
    }
    function book(target,out) {
      for (let k=0;k<3;k++) target[PENDING+k] = word(target[PENDING+k]+out[k]);
    }
    const start = performance.now();
    for (let i=0;i<samples;i++) {
      a.set(ma.initial); b.set(mb.initial);
      thrown.fill(0); melee.fill(0); counter.fill(0);
      let fsHealing=0,fsDrain=0,wallDamage=0,gazeHealA=0,gazeHealB=0,gazeDrainA=0,gazeDrainB=0;
      if (!prepared.refused && prepared.ranged) {
        if(alive(a,ma.baseHP)>0 && remaining(b,mb.baseHP)>0) {
          phase(prepared.volley,a,b,ma,mb,melee,true); book(b,melee);
        }
      } else if (!prepared.refused) {
        if (prepared.thrown) { phase(prepared.thrown,a,b,ma,mb,thrown,true); book(b,thrown); }
        if(prepared.aGaze && alive(a,ma.baseHP)>0 && remaining(b,mb.baseHP)>0) {
          phase(prepared.aGaze,a,b,ma,mb,melee,true);book(b,melee);
          gazeHealA=melee[3];gazeDrainA=melee[4];
        }
        if(prepared.bGaze && alive(b,mb.baseHP)>0 && remaining(a,ma.baseHP)>0) {
          phase(prepared.bGaze,b,a,mb,ma,counter,true);book(a,counter);
          gazeHealB=counter[3];gazeDrainB=counter[4];
        }
        // Check_Wall_Of_Fire_Attack calls BU_ApplyDamage immediately (131:0x9EE79).
        wallDamage=areaDamage(prepared.wall,a,ma);
        if(wallDamage>0 && a[FIGS]>0) {
          a[0]=word(a[0]+wallDamage)>200?200:(a[0]+wallDamage)&255;
          const total=word(wallDamage+a[FRONT]);
          if(total>0) {const hp=ma.baseHP+a[EXTRA];a[FIGS]=Math.max(0,a[FIGS]-Math.trunc(total/hp));a[FRONT]=total%hp;}
        }
        if (prepared.firstStrike) {
          // 131:0x996D2..0x996FF: divide each category separately; ignore front injury.
          let lost=0;
          for(let k=0;k<3;k++) lost=word(lost+Math.trunc(a[PENDING+k]/(ma.baseHP+a[EXTRA])));
          let figures=Math.max(0,word(a[FIGS]-lost));
          const oldFigures=a[FIGS];
          if (prepared.fear) figures=Math.max(0,figures-count(b[FIGS],prepared.fear));
          phase(prepared.melee,a,b,ma,mb,melee,false,figures,true); book(b,melee);
          fsHealing=melee[3];fsDrain=melee[4];
          phase(prepared.counter,b,a,mb,ma,counter);
          melee.fill(0);
          if (prepared.melee.haste)
            phase(prepared.melee,a,b,ma,mb,melee,false,Math.max(0,figures+a[FIGS]-oldFigures),true);
        } else {
          // Counter heals precede melee, but damage is booked after both calls.
          phase(prepared.counter,b,a,mb,ma,counter);
          phase(prepared.melee,a,b,ma,mb,melee);
        }
        book(a,counter); book(b,melee);
      }
      // Melee publishes booked signed categories; ranged publishes the raw volley accumulator
      // before category booking (combat.js ranged arm).
      const da = Math.min(ma.cap,Math.max(0,a[6]+a[7]+a[8]+wallDamage));
      const db = Math.min(mb.cap,Math.max(0,prepared.ranged ? melee[0]+melee[1]+melee[2] : b[6]+b[7]+b[8]));
      sums[0]+=da; sums[1]+=db; squares[0]+=da*da; squares[1]+=db*db; products+=da*db;
      if (alive(a,ma.baseHP)<=0) deaths[0]++;
      if (alive(b,mb.baseHP)<=0) deaths[1]++;
      healing[0]+=thrown[3]+melee[3]+fsHealing+gazeHealA; healing[1]+=counter[3]+gazeHealB;
      drains[0]+=thrown[4]+melee[4]+fsDrain+gazeDrainA; drains[1]+=counter[4]+gazeDrainB;
      if (bins) { bins[0][da]++; bins[1][db]++; }
      if (raw) { raw[0][i]=da; raw[1][i]=db; }
    }
    const elapsedMs = performance.now()-start;
    return {refusal:prepared.refusal,samples,seed:initialSeed,elapsedMs,samplesPerSecond:samples*1000/elapsedMs,randomWords:draws,
      stateFields:FIELDS,totalHP:prepared.sides.map(m=>m.totalHP),
      stats:Array.from(sums,(sum,i)=>({mean:sum/samples,variance:samples>1?Math.max(0,(squares[i]-sum*sum/samples)/(samples-1)):null})),
      covariance:samples>1?(products-sums[0]*sums[1]/samples)/(samples-1):null,
      destructionProbability:Array.from(deaths,n=>n/samples),meanHealing:Array.from(healing,n=>n/samples),
      meanRawDrain:Array.from(drains,n=>n/samples),
      ...(bins?{totals:bins.map(hist=>Object.fromEntries(Array.from(hist,(n,i)=>[i,n/samples]).filter(([,p])=>p)))}:{}),
      ...(raw?{raw}:{}),...(auditHeals?{healAudit:{healCalls,healMismatches,firstHealMismatch}}:{})};
  }
  return {cases:Object.keys(cases),prepare,prepareInput,sample,exact:p=>runtime.resolveCombat(p.click.a,p.click.b,{version:'mom_1.31',outputMode:'means'})};
}
module.exports = {createStudy};
if (require.main === module) {
  const [name='spearmenHasteWraith',n='100000',seed='1',mode='means'] = process.argv.slice(2);
  if (!['means','histograms'].includes(mode)) throw new Error('Mode must be means or histograms (totals only, not UI phase output)');
  const study = createStudy(), start = performance.now(), prepared = study.prepare(name);
  const preparationMs = performance.now()-start;
  // Warm JIT separately; report neither source loading nor preparation as sampling time.
  study.sample(prepared,{samples:2000,seed:0});
  console.log(JSON.stringify({name,preparationMs,...study.sample(prepared,{samples:Number(n),seed:Number(seed),histograms:mode==='histograms'})}));
}
