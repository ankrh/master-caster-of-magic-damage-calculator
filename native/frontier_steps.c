// Frontier transitions: the booking of an outcome on a row (frontier_expand), the strike builds
// (attack, touch riders, Area spells and Life Steal's healing paths), their caches, and the rows of
// the attack, area, First Strike and gaze steps.
// Part of the engine module; included by native/engine.c, not compiled alone.
// The builds take a plan's descriptors as checked once when the plan is built (phase_valid and
// area_valid, below; plan_build, native/plan.c); each build checks only the values its row supplies.
// The DOS kernels' scratch buffers, in the arena (native/frontier_steps.c and native/terminal.c):
typedef struct {
  Doubles dist,work,next;                   // a damage distribution and its convolution
  Doubles hit_pmf,block_pmf,single,chain,blur[3]; // attack_build
  Doubles area_single,area_top;             // area_build
  Doubles rider_pmf;                        // touch_component
  Doubles fear_pmf;                         // Fear's failed rolls
  Doubles stoning_pmf,death_pmf;            // a gaze's kill loops
  BUFFER(AreaPath) area_paths[2];
  Outcomes touch[2];                        // strike outcomes, in two banks
  Outcomes mix,first;                       // the exchange's outcome lists
  HealPaths heal[2];                        // heal paths, in two banks
  HealPaths first_paths,drain_paths;
  BUFFER(DrainGroup) raw;                   // drain groups as they are merged
  // The heal cache, its pool of healed records and the entries' drain groups, and the run's
  // distinct strike phases, which the strike keys index.
  Cache heal_cache;
  BUFFER(HealedRecord) heal_pool;
  BUFFER(FrontierPhase) strike_phases;
  BUFFER(DrainGroups) drains;
  BUFFER(DrainGroup) drain_pool;
  int32_t heal_pool_count,strike_phase_count,drains_count,drain_pool_count;
} KernelScratch;
static KernelScratch kernel;
// The DOS start of a run (frontier_start): the kernels' buffers emptied, and on a card run the card
// sink started.
static void frontier_engine_start(int card_run){
  kernel=(KernelScratch){0};
  if(card_run)card_start();
}

// Whether BU_AttackTarget returns after its Wall of Fire call on the row `row`: it tests the
// attacker's status (131:0x99683  160:0x99683), which BU_ApplyDamage leaves active while a figure
// stands, and Wall of Fire's burn is the only damage applied to A's record before the test. A
// returned row makes no First Strike, counterattack or melee: no call strikes and no Cause Fear
// check is made, so those steps book nothing on it and leave both records as the wall left them.
static int attack_target_returned(const FrontierRow *row){
  return row->side[0][REC_CUR_FIGURES]<=0;
}
// Books `out` against `target`'s record on the row `before` of bank `src` and merges the result
// into bank `dst`: pending, or applied at once when `immediate`. A First Strike branch retains its
// Fear draw (`fear_k` and `origin_figs`, unless negative); a Life Steal branch writes the healed
// record of its path `heal` of side `heal_source` (unless negative), whose raw drain and healed HP
// shift the source's card histories.
static SolveStatus frontier_expand(int src,int dst,const FrontierRow *before,int target,
  int immediate,const FrontierOutcome *out,int32_t fear_k,int32_t origin_figs,
  int32_t heal_source,const HealPath *heal){
  if(out->probability==0)return SOLVE_OK;
  FrontierRow next=*before;
  if(fear_k>=0){next.ext.fear_k=fear_k;next.ext.origin_figs=origin_figs;}
  if(heal_source>=0&&heal_source<2&&heal)
    for(int i=0;i<SIDE_WORDS;i++)next.side[heal_source][i]=heal->state[i];
  int64_t record[SIDE_WORDS];
  for(int i=0;i<SIDE_WORDS;i++)record[i]=before->side[target][i];
  // A phase whose damage BU_ApplyDamage applies to the record at once rather than leaving it
  // pending beside it: the Wall of Fire burn.
  // PROVENANCE[stateImmediateWallDamage]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:38:456d5d75c0596308f2cd9a9f
  // ENGINE-CLAIM[stateImmediateWallDamage]
  if(immediate){
    for(int i=0;i<FRONTIER_OUTCOME_KINDS;i++)record[REC_PENDING+i]=out->kind[i];
    int64_t applied[REC_WORDS];
    if(record_apply(record,applied))return SOLVE_NATIVE_GAP;
    for(int i=0;i<REC_WORDS;i++)next.side[target][i]=applied[i];
  }else{
    SolveStatus status=record_book(record,out->kind[0],out->kind[1],out->kind[2]);
    if(status)return status;
    for(int i=REC_PENDING;i<SIDE_WORDS;i++)next.side[target][i]=record[i];
  }
  // On the means' run the branch's probability joins the row's.
  int32_t index;
  SolveStatus status=frontier_keep(dst,&next,before->mass*out->probability,&index);
  if(status||!frontier.card)return status;
  // Each card history's shift: the heal's source's raw drain and healed HP.
  int64_t history_shift[FRONTIER_CARD_HISTORIES]={0};
  if((status=card_transition(target,out,heal_source,heal,history_shift)))return status;
  return frontier_shift_histories(src,dst,before,index,(1u<<FRONTIER_CARD_HISTORIES)-1,
    history_shift,out->probability);
}
// CMB_DefenseRoll's blocks of `defense` dice, each blocking on `block` words, in `out`, `defense` + 1
// entries: in CoM 1 To Block lowers the threshold of the first COM1_TOBLOCK_DIE_LIMIT dice alone,
// and each later die blocks on `block_tail` words (com1:0x98FB5, 0x9A8CA..0x9A8CF).
static void defense_pmf(int defense,int32_t block,int32_t block_tail,double *out){
#if BUILD == COM1
  int near=defense<COM1_TOBLOCK_DIE_LIMIT?defense:COM1_TOBLOCK_DIE_LIMIT;
  binomial(near,words_probability(block),out);
  for(int k=near+1;k<=defense;k++)out[k]=0;
  double p=words_probability(block_tail);
  for(int die=near;die<defense;die++)for(int k=die+1;k>=0;k--)
    out[k]=out[k]*(1-p)+(k?out[k-1]*p:0);
#else
  (void)block_tail;
  binomial(defense,words_probability(block),out);
#endif
}
#if BUILD == COM1
// The Destruction floor of an attack roll of `hits`: `sar(hits - 5, 1)` (com1:0x9984E..0x99853).
static int destruction_floor(int hits){
  int v=hits-COM1_DESTRUCTION_FLOOR_BASE;
  return v>=0?v/2:-((1-v)/2);
}
#endif

// The descriptors the builds can take.
// An Area spell call the build reaches only where it does not exit.
static int area_valid(const FrontierArea *a){
  return a->exit||(a->strength>=0&&a->defense>=0&&a->invulnerability>=0&&a->invulnerability<=1&&
    a->automatic>=0&&a->automatic<=1&&words_valid(a->hit)&&words_valid(a->block)&&
    words_valid(a->block_tail));
}
// An attack call's strike, Immolation call where it makes one, and heal where it drains.
static int phase_valid(const FrontierPhase *p){
  const FrontierAttack *a=&p->attack;
  const FrontierTouch *t=&p->touch;
  return a->strength>=0&&a->defense>=0&&a->invulnerability>=0&&a->haste>=0&&a->haste<=1&&
    a->automatic>=0&&a->automatic<=1&&a->kind>=DMG_REGULAR&&a->kind<=DMG_UNDEATH&&
    words_valid(a->hit)&&words_valid(a->block)&&words_valid(a->blur)&&
    words_valid(a->block_tail)&&a->floor>=0&&a->floor<=1&&t->destruction_damage>=0&&
    t->poison_strength>=0&&t->poison_kind>=DMG_REGULAR&&t->poison_kind<=DMG_UNDEATH&&
    words_valid(t->poison_fail)&&words_valid(t->stoning_fail)&&
    words_valid(t->death_fail)&&words_valid(t->dispel_fail)&&
    words_valid(t->destruction_fail)&&
    (!p->area_active||area_valid(&p->area))&&(!p->heal.active||p->heal.max_figures>0);
}
// Adds `rolls` rolls failing on `fail` words, each charging `stride` to category `kind`,
// to the `*count` outcomes in kernel.touch[*bank]; on the card, captured as the rider of the
// roll `roll` (attack_roll_rider).
static SolveStatus touch_component(int32_t *count,int32_t *bank,int kind,int stride,int rolls,
                                   int32_t fail,int roll){
  if(rolls==0||fail==0)return SOLVE_OK;
  SolveStatus status=buffer_fit(kernel.rider_pmf,(int64_t)rolls+1);
  if(status)return status;
  double *pmf=kernel.rider_pmf.at;
  binomial(rolls,words_probability(fail),pmf);
  if(frontier.card&&(status=capture_set(attack_roll_rider(roll),pmf,(int64_t)rolls+1,stride)))
    return status;
  int32_t next=1-*bank,next_count=0;
  for(int n=0;n<*count;n++)for(int k=0;k<=rolls;k++)if(pmf[k]>0){
    FrontierOutcome out=kernel.touch[*bank].at[n];
    out.kind[kind]+=(int64_t)k*stride;
    out.probability*=pmf[k];
    if((status=outcome_add(&kernel.touch[next],&next_count,&out)))return status;
  }
  *bank=next;*count=next_count;
  return SOLVE_OK;
}
// The damage distribution of `strikes` per-figure attacks of `a` against a target of `hp` hits, in
// kernel.dist, `*width` entries of it.
static SolveStatus attack_build(const FrontierAttack *a,int hp,int strikes,int32_t *width){
  if(hp<=0||strikes<0)return SOLVE_INVALID_DESCRIPTOR;
  SolveStatus status;
  if(strikes==0){
    if((status=buffer_fit(kernel.dist,1)))return status;
    kernel.dist.at[0]=1;*width=1;return SOLVE_OK;
  }
  int strength=a->strength,stride=strength+1;
  int64_t outcomes=(int64_t)strikes*strength+1;
  if((status=buffer_fit(kernel.hit_pmf,stride))||
    (status=buffer_fit(kernel.block_pmf,(int64_t)a->defense+1))||
    (status=buffer_fit(kernel.single,stride))||
    (status=buffer_fit(kernel.chain,(int64_t)stride*stride))||
    (status=buffer_fit(kernel.blur[0],(int64_t)stride+1))||
    (status=buffer_fit(kernel.blur[1],(int64_t)stride+1))||
    (status=buffer_fit(kernel.blur[2],(int64_t)stride+1))||
    (status=buffer_fit(kernel.dist,outcomes))||
    (status=buffer_fit(kernel.work,outcomes))||
    (status=buffer_fit(kernel.next,outcomes)))return status;
  double *dist=kernel.dist.at,*work=kernel.work.at,*next=kernel.next.at;
  // Automatic damage jumps to the Poison gate (131:0x9A2D8), past Blur, defense and
  // Invulnerability; otherwise Blur filters the hits before the defense roll.
  // PROVENANCE[resolveBlur]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f | Reference docs/DOS reconstructed/combat.c@span:12:094b897d2d91784cc0d1c49b
  // ENGINE-CLAIM[resolveBlur]
  if(a->automatic){
    int damage=strikes*strength;
    for(int d=0;d<=damage;d++)dist[d]=0;
    dist[damage]=1;
    *width=damage+1;
    return SOLVE_OK;
  }
  double *hit_pmf=kernel.hit_pmf.at,*block_pmf=kernel.block_pmf.at,
    *single=kernel.single.at,*chain=kernel.chain.at;
  binomial(strength,words_probability(a->hit),hit_pmf);
  defense_pmf(a->defense,a->block,a->block_tail,block_pmf);
  for(int e=0;e<=strength;e++)for(int d=0;d<=strength;d++)chain[e*stride+d]=0;
  chain[0]=1;
  // Invulnerability subtracts its 2 after each conventional defense roll (131:0x9A2C9); the
  // automatic branch above bypasses it, and the gaze kill rolls book their damage before it.
  // PROVENANCE[resolveInvulnerability]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:10:3044c1148946b222eed83c0b | Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f | Reference docs/DOS reconstructed/combat.c@span:21:3e9f31946819e33ed233f503 | Reference docs/DOS reconstructed/combat.c@span:24:6d5d31acad9fd8f1011fcc59
  // ENGINE-CLAIM[resolveInvulnerability]
  for(int e=1;e<=strength;e++)for(int b=0;b<=a->defense;b++){
    int net=e-b-a->invulnerability;if(net<0)net=0;
    if(net<hp)chain[e*stride+net]+=block_pmf[b];
    else for(int d=0;d<=net-hp;d++)
      chain[e*stride+hp+d]+=block_pmf[b]*chain[(net-hp)*stride+d];
  }
  for(int d=0;d<=strength;d++)single[d]=0;
  // MoM 1.31's Blur loop drops a hit on each Random(10) of 10, its index climbing against that
  // shrinking bound (131:0x9A28D..0x9A2A8): `neg` is the distribution of the hits it negates
  // among `h`.
  // PROVENANCE[phaseBlurRoll]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:12:094b897d2d91784cc0d1c49b
  // ENGINE-CLAIM[phaseBlurRoll]
  if(a->blur==0){
    for(int d=0;d<=strength;d++)
      for(int h=0;h<=strength;h++)
        single[d]+=hit_pmf[h]*chain[h*stride+d];
  }else{
    double blur=words_probability(a->blur);
#if BUILD == MOM131
    double *prev2=kernel.blur[0].at,*prev1=kernel.blur[1].at,*blur_next=kernel.blur[2].at;
    for(int n=0;n<=stride;n++)
      prev2[n]=prev1[n]=0;
    prev2[0]=1;
    prev1[0]=1-blur;prev1[1]=blur;
    for(int h=0;h<=strength;h++){
      double *neg=h==0?prev2:prev1;
      if(h>=2){
        for(int n=0;n<=stride;n++)blur_next[n]=0;
        for(int n=0;n<=h-2;n++)blur_next[n+1]+=blur*prev2[n];
        for(int n=0;n<=h-1;n++)blur_next[n]+=(1-blur)*prev1[n];
        for(int n=0;n<=stride;n++){
          prev2[n]=prev1[n];prev1[n]=blur_next[n];
        }
        neg=prev1;
      }
      for(int n=0;n<=h;n++)if(neg[n]>0){
        int survived=h-n;
        for(int d=0;d<=survived;d++)
          single[d]+=hit_pmf[h]*neg[n]*chain[survived*stride+d];
      }
    }
#elif BUILD == CP160
    // CP 1.60's loop rolls once for each hit and negates it on face 1, its index climbing only
    // past a hit it keeps (160:0x9A28D..0x9A2A8): the hits it negates among `h` are binomial.
    double *neg=kernel.blur[0].at;
    for(int n=0;n<=stride;n++)neg[n]=0;
    neg[0]=1;
    for(int h=0;h<=strength;h++){
      if(h>=1){
        for(int n=h;n>=1;n--)neg[n]=(1-blur)*neg[n]+blur*neg[n-1];
        neg[0]*=1-blur;
      }
      for(int n=0;n<=h;n++)if(neg[n]>0){
        int survived=h-n;
        for(int d=0;d<=survived;d++)
          single[d]+=hit_pmf[h]*neg[n]*chain[survived*stride+d];
      }
    }
#endif
  }
#if BUILD == COM1
  // CoM 1 (com1:0x9A20E..0x9A2CD): the roll `h` sets Destruction's floor, sar(h - 5, 1); each of
  // the `h` hits is removed with the Blur and Invisibility chance, Random(100) at most it, so the
  // hits removed are binomial; the first defense roll and Invulnerability's 2 follow, then the
  // floor where `floor`, then the floor at zero. A figure-spill roll (`chain`) has no floor.
  if(a->blur||a->floor){
    for(int d=0;d<=strength;d++)single[d]=0;
    double blur=words_probability(a->blur);
    double *neg=kernel.blur[0].at;
    for(int n=0;n<=stride;n++)neg[n]=0;
    neg[0]=1;
    for(int h=0;h<=strength;h++){
      if(h>=1){
        for(int n=h;n>=1;n--)neg[n]=(1-blur)*neg[n]+blur*neg[n-1];
        neg[0]*=1-blur;
      }
      int floor=destruction_floor(h);
      for(int n=0;n<=h;n++)if(neg[n]>0){
        int survived=h-n;
        if(!a->floor){
          for(int d=0;d<=survived;d++)
            single[d]+=hit_pmf[h]*neg[n]*chain[survived*stride+d];
          continue;
        }
        for(int b=0;b<=a->defense;b++){
          int net=survived-b-a->invulnerability;
          if(net<floor)net=floor;                                             // com1:0x99870
          if(net<0)net=0;
          double w=hit_pmf[h]*neg[n]*block_pmf[b];
          if(net<hp)single[net]+=w;
          else for(int d=0;d<=net-hp;d++)single[hp+d]+=w*chain[(net-hp)*stride+d];
        }
      }
    }
  }
#endif
  int span=0;
  work[0]=1;
  for(int f=0;f<strikes;f++){
    int next_span=span+strength;
    for(int i=0;i<=next_span;i++)next[i]=0;
    for(int i=0;i<=span;i++)if(work[i]>0)
      for(int d=0;d<=strength;d++)if(single[d]>0)
        next[i+d]+=work[i]*single[d];
    for(int i=0;i<=next_span;i++)work[i]=next[i];
    span=next_span;
  }
  for(int i=0;i<=span;i++)dist[i]=work[i];
  *width=span+1;
  return SOLVE_OK;
}
// The ordinary roll and independent non-healing touch riders of `strikes` strikes against a
// target of `target_hp` hits share one native category joint, in kernel.touch[*bank]. On the
// card each component is also captured as its rider (native/solver_core/card.c), the roll as
// `melee`.
static SolveStatus touch_build(const FrontierAttack *a,const FrontierTouch *t,int hp,int strikes,
                               int target_hp,int32_t *bank,int32_t *count){
  int32_t width;
  SolveStatus status=frontier.card?capture_reset():SOLVE_OK;
  if(!status)status=attack_build(a,hp,strikes,&width);
  if(!status&&frontier.card)status=capture_set(CARD_RIDER_MELEE,kernel.dist.at,width,1);
  if(status)return status;
  *count=0;*bank=0;
  for(int d=0;d<width;d++)if(kernel.dist.at[d]>0){
    FrontierOutcome out={{0,0,0},kernel.dist.at[d]};
    out.kind[a->kind]=d;
    if((status=buffer_fit(kernel.touch[0],(int64_t)*count+1)))return status;
    kernel.touch[0].at[(*count)++]=out;
  }
  if(strikes<=0)return SOLVE_OK;
  if(target_hp<=0)return SOLVE_INVALID_DESCRIPTOR;
  if((status=touch_component(count,bank,t->poison_kind,1,strikes*t->poison_strength,
      t->poison_fail,ATTACK_ROLL_POISON))||
    (status=touch_component(count,bank,DMG_IRREVERSIBLE,target_hp,strikes,t->stoning_fail,
      ATTACK_ROLL_STONING_TOUCH))||
    (status=touch_component(count,bank,DMG_IRREVERSIBLE,target_hp,strikes,t->dispel_fail,
      ATTACK_ROLL_DISPEL_EVIL))||
    (status=touch_component(count,bank,DMG_REGULAR,target_hp,strikes,t->death_fail,
      ATTACK_ROLL_DEATH_TOUCH))||
    // Each attacking figure's failed Chaos save adds the target record's hits to its irreversible
    // damage, local_damage[2] (131:0x9A19E..0x9A1E3).
    // PROVENANCE[touchDestructionBucket]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:18:d984b6fe4bcab360dc644748
    // ENGINE-CLAIM[touchDestructionBucket]
    (status=touch_component(count,bank,DMG_IRREVERSIBLE,
      t->destruction_damage?t->destruction_damage:target_hp,strikes,
      t->destruction_fail,ATTACK_ROLL_DESTRUCTION)))
    return status;
  return SOLVE_OK;
}
// Area reads record figures/front damage, not the click's pending kinds. The
// signed-debt arm carries the native word-valued figure debt and total across
// iterations, merging equal carry states before the final floor. The distribution is in
// kernel.dist, `*width` entries of it.
// Apply_Battle_Unit_Damage_From_Spell makes one Area iteration per Cur_Figures. Automatic
// damage uses the strength; otherwise it rolls CMB_AttackRoll(strength, 0), subtracts the
// defense roll and Invulnerability's 2, and floors at 0. The first iteration adds a nonnegative
// front_figure_damage; the Area limit caps each iteration at hits, and the final total subtracts
// the record's front_figure_damage (131:0x871C6..0x87381).
// PROVENANCE[phaseAreaSpell]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:8:c7eba2818c8a1ec2a8b280d8 | Reference docs/DOS reconstructed/combat.c@span:24:8fec43b9d83cadd1f8a05340 | Reference docs/DOS reconstructed/combat.c@span:31:b8b4d3ab896a5f0cf6cfa31d | Reference docs/DOS reconstructed/combat.c@span:7:a37415c9bc80b9f2af4a709d
// ENGINE-CLAIM[phaseAreaSpell]
static SolveStatus area_build(const FrontierArea *a,const int64_t *target,int32_t *width){
  int64_t figures=target[REC_CUR_FIGURES],front=target[REC_FRONT_FIGURE_DAMAGE],
    hits=target[REC_HITS];
  SolveStatus status;
  if(a->exit||figures<=0){
    if((status=buffer_fit(kernel.dist,1)))return status;
    kernel.dist.at[0]=1;*width=1;return SOLVE_OK;
  }
  if((status=buffer_fit(kernel.hit_pmf,(int64_t)a->strength+1))||
    (status=buffer_fit(kernel.block_pmf,(int64_t)a->defense+1))||
    (status=buffer_fit(kernel.area_single,(int64_t)a->strength+1))||
    (status=buffer_fit(kernel.area_top,(int64_t)a->strength+1)))return status;
  double *hit_pmf=kernel.hit_pmf.at,*block_pmf=kernel.block_pmf.at,
    *area_single=kernel.area_single.at,*area_top=kernel.area_top.at;
  if(front<0||hits<=0){
    for(int d=0;d<=a->strength;d++)area_single[d]=0;
    if(a->automatic)area_single[a->strength]=1;
    else{
      binomial(a->strength,words_probability(a->hit),hit_pmf);
      defense_pmf(a->defense,a->block,a->block_tail,block_pmf);
      for(int h=0;h<=a->strength;h++)for(int b=0;b<=a->defense;b++){
        int net=h-b-(a->invulnerability?INVULNERABILITY_DAMAGE_REDUCTION:0);if(net<0)net=0;
        area_single[net]+=hit_pmf[h]*block_pmf[b];
      }
    }
    if((status=buffer_fit(kernel.area_paths[0],1)))return status;
    kernel.area_paths[0].at[0]=(AreaPath){front,0,1};
    int bank=0,count=1;
    for(int f=0;f<figures;f++){
      int next=1-bank,next_count=0;
      for(int p=0;p<count;p++)for(int d=0;d<=a->strength;d++)
        if(area_single[d]>0){
          AreaPath path=kernel.area_paths[bank].at[p];
          int64_t carry=d,figure_damage=path.figure_damage;
          if(f==0&&figure_damage>=0){
            carry=word(carry+figure_damage);figure_damage=0;
          }
          if(figure_damage<0){
            figure_damage=word(figure_damage+carry);
            carry=figure_damage>0?figure_damage:0;
            if(figure_damage>0)figure_damage=0;
          }
          int64_t total=word(path.total+(hits<carry?hits:carry));
          double mass=path.mass*area_single[d];
          AreaPath *paths=kernel.area_paths[next].at;
          int slot=0;
          for(;slot<next_count;slot++)
            if(paths[slot].figure_damage==figure_damage&&paths[slot].total==total)break;
          if(slot==next_count){
            if((status=buffer_fit(kernel.area_paths[next],(int64_t)next_count+1)))return status;
            paths=kernel.area_paths[next].at;
            paths[next_count++]=(AreaPath){figure_damage,total,0};
          }
          paths[slot].mass+=mass;
        }
      bank=next;count=next_count;
    }
    const AreaPath *paths=kernel.area_paths[bank].at;
    int64_t span=0;
    for(int p=0;p<count;p++){
      int64_t value=word(paths[p].total-front);
      if(value>span)span=value;
    }
    if((status=buffer_fit(kernel.dist,span+1)))return status;
    double *dist=kernel.dist.at;
    for(int d=0;d<=span;d++)dist[d]=0;
    for(int p=0;p<count;p++){
      int64_t value=word(paths[p].total-front);
      if(value<0)value=0;
      dist[value]+=paths[p].mass;
    }
    *width=(int32_t)span+1;
    return SOLVE_OK;
  }
  if(front>=hits)return SOLVE_INVALID_DESCRIPTOR;
  if(a->automatic){
    int64_t top=a->strength<hits-front?a->strength:hits-front;
    int64_t full=a->strength<hits?a->strength:hits;
    int64_t total=top+(figures-1)*full;
    if((status=buffer_fit(kernel.dist,total+1)))return status;
    for(int i=0;i<=total;i++)kernel.dist.at[i]=0;
    kernel.dist.at[total]=1;
    *width=(int32_t)total+1;
    return SOLVE_OK;
  }
  binomial(a->strength,words_probability(a->hit),hit_pmf);
  defense_pmf(a->defense,a->block,a->block_tail,block_pmf);
  int64_t outcomes=figures*a->strength+1;
  if((status=buffer_fit(kernel.dist,outcomes))||(status=buffer_fit(kernel.work,outcomes))||
    (status=buffer_fit(kernel.next,outcomes)))return status;
  double *dist=kernel.dist.at,*work=kernel.work.at,*next=kernel.next.at;
  for(int d=0;d<=a->strength;d++)area_single[d]=area_top[d]=0;
  for(int h=0;h<=a->strength;h++)for(int b=0;b<=a->defense;b++){
    int net=h-b-(a->invulnerability?INVULNERABILITY_DAMAGE_REDUCTION:0);if(net<0)net=0;
    int full=net<hits?net:(int)hits;
    int top=net<hits-front?net:(int)(hits-front);
    double p=hit_pmf[h]*block_pmf[b];
    area_single[full]+=p;area_top[top]+=p;
  }
  int span=0;
  work[0]=1;
  for(int f=0;f<figures;f++){
    int next_span=span+a->strength;
    for(int i=0;i<=next_span;i++)next[i]=0;
    double *part=f==0?area_top:area_single;
    for(int i=0;i<=span;i++)if(work[i]>0)
      for(int d=0;d<=a->strength;d++)if(part[d]>0)
        next[i+d]+=work[i]*part[d];
    for(int i=0;i<=next_span;i++)work[i]=next[i];
    span=next_span;
  }
  for(int i=0;i<=span;i++)dist[i]=work[i];
  *width=span+1;
  return SOLVE_OK;
}
// Adds `repeats` calls of the Area spell `area` on the target record `target` to the `*count`
// outcomes in kernel.touch[*bank], as regular damage; on the card, their sum captured as
// Immolation.
static SolveStatus touch_add_area(const FrontierArea *area,const int64_t *target,int repeats,
                                  int32_t *bank,int32_t *count){
  if(repeats<=0||target[REC_CUR_FIGURES]<=0)return SOLVE_OK;
  int32_t area_count;
  SolveStatus status=area_build(area,target,&area_count);
  if(status)return status;
  const double *dist=kernel.dist.at;
  if(frontier.card){
    status=capture_set(CARD_RIDER_IMMOLATION,dist,area_count,1);
    for(int repeat=1;!status&&repeat<repeats;repeat++)
      status=capture_convolve(CARD_RIDER_IMMOLATION,dist,area_count,1,0);
    if(status)return status;
  }
  for(int repeat=0;repeat<repeats;repeat++){
    int32_t next=1-*bank,next_count=0;
    for(int n=0;n<*count;n++)for(int d=0;d<area_count;d++)
      if(dist[d]>0){
        FrontierOutcome out=kernel.touch[*bank].at[n];
        out.kind[DMG_REGULAR]+=d;
        out.probability*=dist[d];
        if((status=outcome_add(&kernel.touch[next],&next_count,&out)))return status;
      }
    *bank=next;*count=next_count;
  }
  return SOLVE_OK;
}
// The outcomes of `strikes` figure strikes of `p` at the target record `target`, made in `calls`
// calls that strike with figures, overflowing at `hp` hits: the attack and touch riders, then
// Immolation's calls, one per call. They are at `*outcomes` in kernel.touch, `*count` of them.
static SolveStatus strike_build(const FrontierPhase *p,int hp,const int64_t *target,int strikes,
                                int calls,const FrontierOutcome **outcomes,int32_t *count){
  int32_t bank;
  SolveStatus status=touch_build(&p->attack,&p->touch,hp,strikes,(int)target[REC_HITS],
    &bank,count);
  if(!status&&calls>0&&p->area_active)
    status=touch_add_area(&p->area,target,calls,&bank,count);
  if(!status)*outcomes=kernel.touch[bank].at;
  return status;
}

// --- The strike and heal caches ---
// A run builds the same strike and the same heal paths from many rows. Each build's results are
// kept for the run (frontier_start empties them), keyed on what the build reads, and a build of a
// key already kept takes the kept results, in their order. On the card's run a strike's results
// include the rider captures its build makes (native/solver_core/card.c).

// Whether the strikes of `x` and `y` read the same descriptors.
static int strike_phase_same(const FrontierPhase *x,const FrontierPhase *y){
  const FrontierAttack *a=&x->attack,*b=&y->attack;
  const FrontierTouch *t=&x->touch,*u=&y->touch;
  const FrontierArea *e=&x->area,*f=&y->area;
  return a->strength==b->strength&&a->defense==b->defense&&
    a->invulnerability==b->invulnerability&&a->kind==b->kind&&a->automatic==b->automatic&&
    a->hit==b->hit&&a->block==b->block&&a->blur==b->blur&&a->block_tail==b->block_tail&&
    a->floor==b->floor&&
    t->poison_strength==u->poison_strength&&t->poison_kind==u->poison_kind&&
    t->poison_fail==u->poison_fail&&t->stoning_fail==u->stoning_fail&&
    t->death_fail==u->death_fail&&t->dispel_fail==u->dispel_fail&&
    t->destruction_fail==u->destruction_fail&&t->destruction_damage==u->destruction_damage&&
    x->area_active==y->area_active&&
    (!x->area_active||(e->strength==f->strength&&e->defense==f->defense&&
      e->invulnerability==f->invulnerability&&e->automatic==f->automatic&&e->exit==f->exit&&
      e->hit==f->hit&&e->block==f->block&&e->block_tail==f->block_tail));
}
// The index of `p`'s strike among the run's distinct strike phases, which it joins where new.
static SolveStatus strike_phase_index(const FrontierPhase *p,int64_t *index){
  for(int32_t n=0;n<kernel.strike_phase_count;n++)
    if(strike_phase_same(&kernel.strike_phases.at[n],p)){*index=n;return SOLVE_OK;}
  SolveStatus status=buffer_fit(kernel.strike_phases,(int64_t)kernel.strike_phase_count+1);
  if(status)return status;
  kernel.strike_phases.at[kernel.strike_phase_count]=*p;
  *index=kernel.strike_phase_count++;
  return SOLVE_OK;
}
// The strike cache's entry, by index, of strike_build's outcomes, and on the card's run the
// capture its build left: built and kept where new, and otherwise restored from the entry. Its
// key: the strike phase, `hp` and the strikes; the target's hits where a figure strikes; and
// where Immolation is called, the calls and the target's front figure damage and figures.
static SolveStatus strike_entry(const FrontierPhase *p,int hp,const int64_t *target,int strikes,
                                int calls,int32_t *index){
  int64_t key[CACHE_KEY_WORDS]={0};
  SolveStatus status=strike_phase_index(p,&key[0]);
  if(status)return status;
  int area=calls>0&&p->area_active&&target[REC_CUR_FIGURES]>0;
  key[1]=hp;key[2]=strikes;
  if(strikes>0)key[3]=target[REC_HITS];
  if(area){
    key[4]=calls;key[5]=target[REC_FRONT_FIGURE_DAMAGE];key[6]=target[REC_CUR_FIGURES];
  }
  const CacheEntry *kept=cache_find(&scratch.strike_cache,key);
  if(kept){
    *index=(int32_t)(kept-scratch.strike_cache.entries.at);
    return frontier.card?capture_restore(kept->captures):SOLVE_OK;
  }
  const FrontierOutcome *built;
  int32_t start=scratch.strike_pool_count,count,captures=0;
  if((status=strike_build(p,hp,target,strikes,calls,&built,&count))||
    (status=buffer_fit(scratch.strike_pool,(int64_t)start+count)))return status;
  for(int32_t n=0;n<count;n++)scratch.strike_pool.at[start+n]=built[n];
  scratch.strike_pool_count=start+count;
  if(frontier.card&&(status=capture_store(&captures)))return status;
  *index=scratch.strike_cache.count;
  if((status=cache_add(&scratch.strike_cache,key,start,count)))return status;
  scratch.strike_cache.entries.at[*index].captures=captures;
  return SOLVE_OK;
}
// The outcomes of `figures` figures of `p` each striking in `repeats` calls (strike_kept).
static SolveStatus strike_outcomes(const FrontierPhase *p,int hp,const int64_t *target,
                                   int figures,int repeats,const FrontierOutcome **outcomes,
                                   int32_t *count){
  int32_t index;
  SolveStatus status=strike_entry(p,hp,target,figures*repeats,figures>0?repeats:0,&index);
  return status?status:strike_kept(index,outcomes,count);
}
// The outcomes of two calls of `p`, of `first` and of `second` figures (strike_kept).
static SolveStatus strike_pair_outcomes(const FrontierPhase *p,int hp,const int64_t *target,
  int first,int second,const FrontierOutcome **outcomes,int32_t *count){
  int32_t index;
  SolveStatus status=strike_entry(p,hp,target,first+second,(first>0)+(second>0),&index);
  return status?status:strike_kept(index,outcomes,count);
}
// The totals of strike_outcomes' outcomes, on the means' run, made once per strike cache entry;
// SOLVE_INVALID_OUTCOME for a strike with no outcome of nonzero probability.
static SolveStatus strike_totals(const FrontierPhase *p,int hp,const int64_t *target,int figures,
                                 int repeats,StrikeTotals *totals){
  int32_t index;
  SolveStatus status=strike_entry(p,hp,target,figures*repeats,figures>0?repeats:0,&index);
  if(status)return status;
  CacheEntry *entry=&scratch.strike_cache.entries.at[index];
  if(entry->totals){*totals=scratch.totals.at[entry->totals-1];return SOLVE_OK;}
  const FrontierOutcome *outcomes=scratch.strike_pool.at+entry->start;
  StrikeTotals made={0};
  int64_t high=0;
  int any=0;
  for(int32_t n=0;n<entry->count;n++)if(outcomes[n].probability>0){
    const int64_t *kind=outcomes[n].kind;
    int64_t total=outcome_total(kind);
    if(!any||total<made.low)made.low=total;
    if(!any||total>high)high=total;
    for(int i=0;i<FRONTIER_OUTCOME_KINDS;i++){
      if(!any||kind[i]<made.kind_min[i])made.kind_min[i]=kind[i];
      if(!any||kind[i]>made.kind_max[i])made.kind_max[i]=kind[i];
    }
    any=1;
  }
  if(!any)return SOLVE_INVALID_OUTCOME;
  if(high-made.low+1>INT32_MAX)return SOLVE_CAPACITY;
  made.width=(int32_t)(high-made.low+1);
  made.bins=scratch.total_bin_count;
  if((status=buffer_fit(scratch.total_bins,(int64_t)made.bins+made.width))||
    (status=buffer_fit(scratch.totals,(int64_t)scratch.totals_count+1)))return status;
  TotalBin *bins=scratch.total_bins.at+made.bins;
  for(int32_t i=0;i<made.width;i++)bins[i]=(TotalBin){0,0,0,0};
  for(int32_t n=0;n<entry->count;n++)if(outcomes[n].probability>0){
    const int64_t *kind=outcomes[n].kind;
    bins[outcome_total(kind)-made.low].probability+=outcomes[n].probability;
  }
  double below=0,moment=0,above=0;
  for(int32_t i=0;i<made.width;i++){
    below+=bins[i].probability;moment+=bins[i].probability*(double)(made.low+i);
    bins[i].below=below;bins[i].moment=moment;
  }
  for(int32_t i=made.width-1;i>=0;i--){bins[i].above=above;above+=bins[i].probability;}
  scratch.total_bin_count=made.bins+made.width;
  scratch.totals.at[scratch.totals_count]=made;
  entry->totals=++scratch.totals_count;
  *totals=made;
  return SOLVE_OK;
}

static SolveStatus heal_path_add(int bank,int32_t *count,const int64_t *state,int64_t raw,
                                 double p){
  for(int n=0;n<*count;n++){
    HealPath *old=&kernel.heal[bank].at[n];
    if(old->raw!=raw)continue;
    int same=1;
    for(int i=0;i<SIDE_WORDS;i++)if(old->state[i]!=state[i]){same=0;break;}
    if(same){old->probability+=p;return SOLVE_OK;}
  }
  SolveStatus status=buffer_fit(kernel.heal[bank],(int64_t)*count+1);
  if(status)return status;
  HealPath *path=&kernel.heal[bank].at[(*count)++];
  for(int i=0;i<SIDE_WORDS;i++)path->state[i]=state[i];
  path->raw=raw;path->probability=p;
  return SOLVE_OK;
}
// Life Steal's healing paths of `figures` drains by the active `heal`'s source from its record
// `initial`: each path's healed source record, its summed raw drain and its probability, in
// kernel.heal[0], `*count` of them.
static SolveStatus heal_build(const FrontierHeal *heal,const int64_t *initial,int figures,
                              int32_t *count){
  SolveStatus status;
  if(figures<0)return SOLVE_INVALID_DESCRIPTOR;
  if((status=buffer_fit(kernel.heal[0],1)))return status;
  int32_t paths=1,bank=0;
  for(int i=0;i<SIDE_WORDS;i++)kernel.heal[0].at[0].state[i]=initial[i];
  kernel.heal[0].at[0].raw=0;kernel.heal[0].at[0].probability=1;
  for(int figure=0;figure<figures;figure++){
    int32_t next_count=0,next_bank=1-bank;
    for(int n=0;n<paths;n++)for(int face=1;face<=D10_SIDES;face++){
      const HealPath *prior=&kernel.heal[bank].at[n];
      int64_t raw=face-heal->eff_res;if(raw<0)raw=0;
      int64_t state[SIDE_WORDS];
      for(int i=0;i<SIDE_WORDS;i++)state[i]=prior->state[i];
      // Life Steal's Battle_Unit_Heal(attacker, i, 1) (131:0x9A196).
      if((status=Battle_Unit_Heal(state,heal->max_figures,raw,1,0)))return status;
      // The face's words of RANDOM_WORDS: one more for the faces up to the remainder.
      double p=prior->probability*(face<=RANDOM_WORDS%D10_SIDES
        ?(double)(RANDOM_WORDS/D10_SIDES+1):(double)(RANDOM_WORDS/D10_SIDES))
        /RANDOM_WORDS;
      if((status=heal_path_add(next_bank,&next_count,state,prior->raw+raw,p)))return status;
    }
    bank=next_bank;paths=next_count;
  }
  if(bank==1){
    if((status=buffer_fit(kernel.heal[0],paths)))return status;
    for(int n=0;n<paths;n++)kernel.heal[0].at[n]=kernel.heal[1].at[n];
  }
  *count=paths;
  return SOLVE_OK;
}
// The heal cache's entry, by index, of heal_build's paths for the active `heal`. Battle_Unit_Heal
// reads and writes the record and not its pending damage, which each path keeps from `initial`:
// the key is the heal, `figures` and the record.
static SolveStatus heal_entry(const FrontierHeal *heal,const int64_t *initial,int figures,
                              int32_t *index){
  int64_t key[CACHE_KEY_WORDS]={heal->max_figures,heal->eff_res,figures};
  for(int i=0;i<REC_WORDS;i++)key[3+i]=initial[i];
  const CacheEntry *kept=cache_find(&kernel.heal_cache,key);
  if(kept){*index=(int32_t)(kept-kernel.heal_cache.entries.at);return SOLVE_OK;}
  SolveStatus status;
  int32_t start=kernel.heal_pool_count,count;
  if((status=heal_build(heal,initial,figures,&count))||
    (status=buffer_fit(kernel.heal_pool,(int64_t)start+count)))return status;
  for(int32_t n=0;n<count;n++){
    const HealPath *path=&kernel.heal[0].at[n];
    HealedRecord *healed=&kernel.heal_pool.at[start+n];
    for(int i=0;i<REC_WORDS;i++)healed->record[i]=path->state[i];
    healed->raw=path->raw;healed->probability=path->probability;
  }
  kernel.heal_pool_count=start+count;
  *index=kernel.heal_cache.count;
  return cache_add(&kernel.heal_cache,key,start,count);
}
// heal_build's paths, in kernel.heal[0], `*count` of them, each with `initial`'s pending damage;
// an inactive heal has the one path that changes nothing.
static SolveStatus heal_paths(const FrontierHeal *heal,const int64_t *initial,int figures,
                              int32_t *count){
  SolveStatus status;
  if(!heal->active){
    if((status=buffer_fit(kernel.heal[0],1)))return status;
    HealPath *path=&kernel.heal[0].at[0];
    for(int i=0;i<SIDE_WORDS;i++)path->state[i]=initial[i];
    path->raw=0;path->probability=1;
    *count=1;return SOLVE_OK;
  }
  int32_t index;
  if((status=heal_entry(heal,initial,figures,&index)))return status;
  const CacheEntry *kept=&kernel.heal_cache.entries.at[index];
  if((status=buffer_fit(kernel.heal[0],kept->count)))return status;
  for(int32_t n=0;n<kept->count;n++){
    const HealedRecord *healed=&kernel.heal_pool.at[kept->start+n];
    HealPath *path=&kernel.heal[0].at[n];
    for(int i=0;i<REC_WORDS;i++)path->state[i]=healed->record[i];
    for(int i=REC_PENDING;i<SIDE_WORDS;i++)path->state[i]=initial[i];
    path->raw=healed->raw;path->probability=healed->probability;
  }
  *count=kept->count;
  return SOLVE_OK;
}

// The source's healing paths through its Haste repeat after its first strike's healing path
// `first`, in kernel.heal[0], `*count` of them, and the figures the repeat strikes with,
// `*repeat_figures`: the first strike struck with `figures` from the source's record `initial`,
// and the repeat is made where `repeat`. It strikes with the first strike's figures plus those
// the first strike's heals restored. A repeat of no figures heals nothing: its one path is
// `first`, with no further drain.
static SolveStatus repeat_heals(const FrontierHeal *heal,const int64_t *initial,int figures,
  int repeat,const HealPath *first,int *repeat_figures,int32_t *count){
  // The attacker's Haste repeat reads Cur_Figures again and takes off the first strike's
  // Feared_Figures (131:0x9996C..0x9999D), which counted the fear failures and the
  // pending damage's figures before the heals: it strikes with the first strike's
  // figures plus those the heals restored. The counterattacker's repeat passes the first
  // strike's Figs again (131:0x99876), so B's repeats add no restored figure.
  // PROVENANCE[touchRepeatFigures]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:16:a44e46010c0702d17ff09f04 | Reference docs/DOS reconstructed/combat.c@span:16:639009db4ac0e6e81124ebaf | Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
  // ENGINE-CLAIM[touchRepeatFigures]
  int second_figures=repeat
    ?figures+(int)first->state[REC_CUR_FIGURES]-(int)initial[REC_CUR_FIGURES]:0;
  if(second_figures<0)HALT("repeat_heals: the first strike's heals left fewer figures than it had.");
  *repeat_figures=second_figures;
  if(second_figures>0)return heal_paths(heal,first->state,second_figures,count);
  SolveStatus status=buffer_fit(kernel.heal[0],1);
  if(status)return status;
  kernel.heal[0].at[0]=*first;
  kernel.heal[0].at[0].raw=0;
  kernel.heal[0].at[0].probability=1;
  *count=1;
  return SOLVE_OK;
}

// Fear's chance that `k` of `figures` figures strike when `rolled` figures roll, from
// kernel.fear_pmf; all strike without Fear.
// BU_CauseFear rolls once per figure of its target's record (Cur_Figures, 131:0x9BBE5..
// 0x9BC33), the click's pending damage not taken off: the callers' `rolled`. Its caller
// subtracts the failures from a figure count of its own: the counterattack's living figures
// (131:0x997FB), or the attacker's (131:0x996CA, 0x998D6), whose check is, by 1.31's argument
// order, the attacker's on the defender (Reference docs/MoM binary analysis.md, Cause Fear
// direction and resistance modifier), and CP 1.60's the defender's on the attacker.
// PROVENANCE[touchFearDirection]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:3565f83213f8f4ea716892e9 | Reference docs/DOS reconstructed/combat.c@span:37:19bf70dd7cd83d8741f7c2d4 | Reference docs/DOS reconstructed/combat.c@span:13:18a65c391c6e8c8701554dd6 | Reference docs/DOS reconstructed/combat.c@span:34:fcc50c00fd36d0aa28eb44ec
// ENGINE-CLAIM[touchFearDirection]
// Failures beyond `figures` leave none: the counterattack's Figs > 0 (131:0x99803), and
// BU_ProcessAttack's return on its own figures (131:0x99A89).
// PROVENANCE[touchFearFigureFloor]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:11:57c2a2e83e8fa2b6f4457b8b | Reference docs/DOS reconstructed/combat.c@span:13:18a65c391c6e8c8701554dd6
// ENGINE-CLAIM[touchFearFigureFloor]
static double fear_weight(const FrontierFear *fear,int figures,int rolled,int k){
  if(!fear->active)return k==figures?1:0;
  double weight=0;
  for(int failed=0;failed<=rolled;failed++)
    if((figures-failed>0?figures-failed:0)==k)
      weight+=kernel.fear_pmf.at[failed];
  return weight;
}

// A step: one pass over the current frontier's rows (frontier_run, native/frontier_run.c). A step
// that builds the next bank keeps rows in it; the others read the rows into the run's sink: the two
// capped means (`mean`), or on a card run the card sink's distributions
// (native/solver_core/card.c). The exchange's steps record into the sink as well
// (native/terminal.c).
typedef enum {
  STEP_ATTACK,          // `phase` of `source` on `target`, with its Haste repeat
  STEP_AREA,            // the Area spell `area` on `target`, pending or `immediate`
  STEP_FIRST_STRIKE,    // A's First Strike `phase` on B, drawing `fear` once
  STEP_GAZE,            // the gaze `phase` of `source` on `target`
  STEP_COUNTER,         // B's counterattack `phase` on A, keeping its rows where `keeps`
  STEP_DIRECT,          // the terminal pass of the rows' damage (`cap`)
  STEP_MELEE,           // A's melee `phase` on B with its Haste repeat, the exchange's last
} StepKind;
typedef struct {
  StepKind kind;
  int32_t source,target,immediate;
  const FrontierPhase *phase;
  const FrontierArea *area;
  const FrontierFear *fear;
  int32_t cap[2],mode;             // the exchange's and the terminal pass; `mode` is the melee's
                                   // (terminal.c), and on the card the First Strike block's
                                   // (first_strike_row)
  int32_t keeps;                   // the counter keeps its rows (counter_row)
  int32_t deferred;                // the counter defers A's bookings (terminal.c)
  double *mean;                    // the means sink's output
} FrontierStep;

// The non-healing touch riders, Immolation and Life Steal of the attack share one native
// category joint before the signed-word pending stores; each Life Steal path writes its healed
// source record. As the thrown and ranged phases use it, with its Haste repeat, whose figures
// each of the first call's heal paths sets; melee's repeat and the counter's healing are the
// exchange's (native/terminal.c).
static SolveStatus attack_row(const FrontierStep *s,const FrontierRow *before,int src,int dst){
  const FrontierPhase *p=s->phase;
  const int64_t *initial=before->side[s->source];
  int64_t applied[REC_WORDS];
  if(record_apply(initial,applied))return SOLVE_NATIVE_GAP;
  // A volley's Haste repeat is gated on BU_AttackTarget's mana or ammunition branch and
  // Can_Attack_Again (haste_ranged_repeat, native/attack_calls.c). It and the thrown call's
  // repeat are second BU_ProcessAttack calls, each passed the attacker's Cur_Figures as the
  // first call's Life Steal heals (Battle_Unit_Heal, 131:0x9A196) leave it (131:0x9944B,
  // 0x99540): the first call's figures plus those its heals restored, as nothing is pending
  // against the attacker at its first call. Their damage and riders join the first call's.
  // PROVENANCE[resolveRangedHaste]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:29:0141d4ddac75745296b8cd29 | Reference docs/DOS reconstructed/combat.c@span:14:dba9c213a1a9a62685dcf36b | Reference docs/DOS reconstructed/combat.c@span:14:24279b438866a44a430e6292 | Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
  // ENGINE-CLAIM[resolveRangedHaste]
  int figures=(int)applied[REC_CUR_FIGURES];
  if(figures!=(int)initial[REC_CUR_FIGURES])
    HALT("attack_row: damage is pending against the attacker at a thrown or ranged call, whose "
      "Haste repeat would read the record's Cur_Figures.");
  const int64_t *target=before->side[s->target];
  int32_t first_heals;
  SolveStatus status=heal_paths(&p->heal,initial,figures,&first_heals);
  if(!status)status=buffer_fit(kernel.first_paths,first_heals);
  if(status)return status;
  for(int32_t i=0;i<first_heals;i++)kernel.first_paths.at[i]=kernel.heal[0].at[i];
  // On the card the strike's riders, where a figure makes it.
  uint32_t present=frontier.card&&figures>0?card_present(p,target):0;
  for(int32_t ah=0;ah<first_heals;ah++){
    const HealPath *first=&kernel.first_paths.at[ah];
    int second_figures;
    int32_t second_heals;
    const FrontierOutcome *outcomes;
    int32_t count;
    if((status=repeat_heals(&p->heal,initial,figures,p->attack.haste,first,&second_figures,
        &second_heals))||
      (status=strike_pair_outcomes(p,(int)target[REC_HITS],target,figures,second_figures,
        &outcomes,&count)))return status;
    if(present&&(status=card_riders(s->source,present,card.row_mass*first->probability)))
      return status;
    for(int32_t sh=0;sh<second_heals;sh++){
      const HealPath *second=&kernel.heal[0].at[sh];
      HealPath healed=*second;
      healed.raw=first->raw+second->raw;
      healed.probability=first->probability*second->probability;
      if(present&&(status=card_rider_heal(s->source,present,healed.state,healed.raw,
          card.row_remaining[s->source],card.row_mass*healed.probability)))return status;
      for(int d=0;d<count;d++)if(outcomes[d].probability>0){
        FrontierOutcome out=outcomes[d];
        out.kind[DMG_UNDEATH]+=healed.raw;
        out.probability*=healed.probability;
        if((status=frontier_expand(src,dst,before,s->target,0,&out,-1,-1,s->source,&healed)))
          return status;
      }
    }
  }
  return SOLVE_OK;
}
// A standalone Area spell call on the target's record: booked pending, or applied at once.
static SolveStatus area_row(const FrontierStep *s,const FrontierRow *before,int src,int dst){
  int32_t count;
  SolveStatus status=area_build(s->area,before->side[s->target],&count);
  if(status)return status;
  for(int d=0;d<count;d++)if(kernel.dist.at[d]>0){
    FrontierOutcome out={{d,0,0},kernel.dist.at[d]};
    if((status=frontier_expand(src,dst,before,s->target,s->immediate,&out,-1,-1,-1,0)))
      return status;
  }
  return SOLVE_OK;
}
// First Strike's figure read is distinct from BU_ApplyDamage's living count.
// Fear is sampled once here; the chosen k is retained on each frontier row for
// Haste's second First Strike block attack after the counterattack. With Life Steal, each
// branch writes A's healed record. On the card each draw's figures removed fill the open Cause
// Fear record, and its strike's riders the First Strike record: where the block strikes with
// figures, or with Haste (`mode` 2) where the draw leaves it some.
static SolveStatus first_strike_row(const FrontierStep *s,const FrontierRow *before,int src,
                                    int dst){
  const FrontierPhase *p=s->phase;
  const FrontierFear *fear=s->fear;
  int64_t first_figures;
  // The attacker's figures the block strikes with are its own count (record_first_figures),
  // where a count of zero or less makes no attack (131:0x99A89).
  // PROVENANCE[stateFirstStrikeFigures]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:26:42ce4cfbf613ff3af9e2513b | Reference docs/DOS reconstructed/combat.c@span:11:57c2a2e83e8fa2b6f4457b8b
  // ENGINE-CLAIM[stateFirstStrikeFigures]
  if(record_first_figures(before->side[0],&first_figures))return SOLVE_NATIVE_GAP;
  int figures=(int)first_figures;if(figures<0)figures=0;
  // The block stores BU_CauseFear in Feared_Figures before it counts the strike's figures
  // (131:0x996CA): MoM 1.31's (attacker, defender), CP 1.60's (defender, attacker), whose rolls
  // are the target's record figures (`fear->side`).
  // PROVENANCE[phaseFirstStrikeFear]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:17:e1390492fcea3ecd3481da5e
  // ENGINE-CLAIM[phaseFirstStrikeFear]
  // That count comes off the attacker's strike figures; on the card it fills the Cause Fear
  // record opened before the block.
  // PROVENANCE[resolveFirstStrikeFear]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:38:1f59c58e8a9ba05dd711c071
  // ENGINE-CLAIM[resolveFirstStrikeFear]
  int rolled=fear->active?(int)before->side[fear->side][REC_CUR_FIGURES]:0;
  // A row on which BU_AttackTarget returned after Wall of Fire makes neither the check nor the
  // strike (131:0x99683  160:0x99683).
  if(attack_target_returned(before))figures=rolled=0;
  if(rolled<0)return SOLVE_INVALID_DESCRIPTOR;
  SolveStatus status=buffer_fit(kernel.fear_pmf,(int64_t)rolled+1);
  if(status)return status;
  binomial(rolled,words_probability(fear->fail),kernel.fear_pmf.at);
  for(int k=0;k<=figures;k++){
    double draw=fear_weight(fear,figures,rolled,k);
    if(draw==0)continue;
    const FrontierOutcome *outcomes;
    int32_t count,heals;
    status=strike_outcomes(p,(int)before->side[1][REC_HITS],before->side[1],k,1,&outcomes,
      &count);
    if(!status)status=heal_paths(&p->heal,before->side[0],k,&heals);
    if(status)return status;
    uint32_t present=0;
    if(frontier.card){
      double weight=card.row_mass*draw;
      if((status=card_fear(0,figures-k,weight)))return status;
      if(s->mode==2?k>0:figures>0)present=card_present(p,before->side[1]);
      if(present&&(status=card_riders(0,present,weight)))return status;
    }
    for(int h=0;h<heals;h++){
      const HealPath *healed=&kernel.heal[0].at[h];
      if(present&&(status=card_rider_heal(0,present,healed->state,healed->raw,
          card.row_remaining[0],card.row_mass*draw*healed->probability)))return status;
      for(int d=0;d<count;d++)if(outcomes[d].probability>0){
        FrontierOutcome out=outcomes[d];
        out.kind[DMG_UNDEATH]+=healed->raw;
        out.probability*=draw*healed->probability;
        if((status=frontier_expand(src,dst,before,1,0,&out,k,
            (int32_t)before->side[0][REC_CUR_FIGURES],0,healed)))return status;
      }
    }
  }
  return SOLVE_OK;
}
// Conventional or automatic gaze with independent Stoning and Death kill
// loops. Each failed kill roll charges full target HP. All three components
// read the same pre-gaze records.
// 1.31 runs the Stoning and Death Gaze loops independently over the target's unchanged
// Cur_Figures. Each failed roll adds the target's hits: Stoning to local_damage[2], Death to
// local_damage[0] (131:0x99D73..0x99EAE). BU_ApplyDamage sums the buckets before dividing by
// hits and limiting figure loss to Cur_Figures (131:0x87399..0x874D3).
// PROVENANCE[specialIndependentGazeKills]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:3e9f31946819e33ed233f503 | Reference docs/DOS reconstructed/combat.c@span:22:efa05d08bbd825b91ac3fa5b | Reference docs/DOS reconstructed/combat.c@span:10:aac541683497ff7d56bd6318 | Reference docs/DOS reconstructed/combat.c@span:18:b8651823e3e56408ebfa6f97
// ENGINE-CLAIM[specialIndependentGazeKills]
// The kill loops write their damage independently of the conventional defense; a call with
// automatic damage (plan_phase, native/plan.c) bypasses defense in its conventional component.
// PROVENANCE[resolveGazeDefense]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:3e9f31946819e33ed233f503 | Reference docs/DOS reconstructed/combat.c@span:24:6d5d31acad9fd8f1011fcc59 | Reference docs/DOS reconstructed/combat.c@span:8:4e0df464ad8b118f7ed4ea7f | Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f
// ENGINE-CLAIM[resolveGazeDefense]
static SolveStatus gaze_row(const FrontierStep *s,const FrontierRow *before,int src,int dst){
  const FrontierPhase *p=s->phase;
  int source=s->source,target=s->target;
  int64_t applied[REC_WORDS];
  if(record_apply(before->side[source],applied))return SOLVE_NATIVE_GAP;
  int source_figures=(int)applied[REC_CUR_FIGURES];
  if(record_apply(before->side[target],applied))return SOLVE_NATIVE_GAP;
  int64_t target_cap=applied[REC_CUR_FIGURES]*applied[REC_HITS]-applied[REC_FRONT_FIGURE_DAMAGE];
  // The kill loops, as Cause Fear does (fear_weight), count the target's record Cur_Figures:
  // BU_AttackTarget keeps the calls' damage pending in its arrays, so that pending damage has not
  // reduced the record they read.
  // PROVENANCE[stateTargetRecordFigures]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:22:ee199a1903786b19af4ced14 | Reference docs/DOS reconstructed/combat.c@span:21:50ae295c7c9e8a31e5298add | Reference docs/DOS reconstructed/combat.c@span:21:3565f83213f8f4ea716892e9 | Reference docs/DOS reconstructed/combat.c@span:25:b473ea9cda4d3593ef596d62
  // ENGINE-CLAIM[stateTargetRecordFigures]
  int target_figures=(int)before->side[target][REC_CUR_FIGURES];
  // Kill loops read record figures; the call itself stops at exhausted HP. On the card the
  // gaze's riders are tallied where it strikes: the touch riders and Immolation, Stoning's and
  // Death's kills, and the base roll.
  uint32_t present=frontier.card&&source_figures>0&&target_cap>0
    ?card_present(p,before->side[target]):0;
  if(source_figures<=0||target_cap<=0)source_figures=target_figures=0;
  SolveStatus status;
  if((status=buffer_fit(kernel.stoning_pmf,(int64_t)target_figures+1))||
    (status=buffer_fit(kernel.death_pmf,(int64_t)target_figures+1)))return status;
  const FrontierOutcome *outcomes;
  int32_t count,heals;
  status=strike_outcomes(p,(int)before->side[target][REC_HITS],before->side[target],
    source_figures,1,&outcomes,&count);
  if(status)return status;
  double *stoning=kernel.stoning_pmf.at,*death=kernel.death_pmf.at;
  // Each kill loop rolls once per target figure and charges hits per failure
  // (131:0x99D97..0x99EAE), Stoning and Death apart, for their damage kinds and riders.
  // PROVENANCE[specialGazeKillDamage]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:3e9f31946819e33ed233f503 | Reference docs/DOS reconstructed/combat.c@span:22:efa05d08bbd825b91ac3fa5b
  // ENGINE-CLAIM[specialGazeKillDamage]
  binomial(target_figures,words_probability(p->kill.kill_fail),stoning);
  binomial(target_figures,words_probability(p->kill.death_fail),death);
  if((status=heal_paths(&p->heal,before->side[source],source_figures,&heals)))return status;
  if(present){
    int64_t hits=before->side[target][REC_HITS];
    if((status=capture_set(attack_roll_rider(ATTACK_ROLL_STONING_GAZE),stoning,
        target_figures+1,hits))||
      (status=capture_set(attack_roll_rider(ATTACK_ROLL_DEATH_GAZE),death,
        target_figures+1,hits))||
      (status=card_riders(source,present,card.row_mass)))return status;
    for(int h=0;h<heals;h++){
      const HealPath *healed=&kernel.heal[0].at[h];
      if((status=card_rider_heal(source,present,healed->state,healed->raw,
          card.row_remaining[source],card.row_mass*healed->probability)))return status;
    }
  }
  for(int d=0;d<count;d++)if(outcomes[d].probability>0)
    for(int k=0;k<=target_figures;k++)if(stoning[k]>0)
      for(int j=0;j<=target_figures;j++)if(death[j]>0)
      for(int h=0;h<heals;h++){
        const HealPath *healed=&kernel.heal[0].at[h];
        FrontierOutcome out=outcomes[d];
        out.probability*=stoning[k]*death[j];
        // A call reaching the Stoning Gaze loop rolls over the target's record figures and adds its
        // hits to local_damage[2] (kill_kind), before the per-attacker-figure loop.
        // PROVENANCE[touchStoningGazeBucket]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:22:ee199a1903786b19af4ced14
        // ENGINE-CLAIM[touchStoningGazeBucket]
        out.kind[p->kill.kill_kind]+=(int64_t)k*before->side[target][REC_HITS];
        out.kind[DMG_REGULAR]+=(int64_t)j*before->side[target][REC_HITS];
        out.kind[DMG_UNDEATH]+=healed->raw;
        out.probability*=healed->probability;
        if((status=frontier_expand(src,dst,before,target,0,&out,-1,-1,source,healed)))
          return status;
      }
  return SOLVE_OK;
}
