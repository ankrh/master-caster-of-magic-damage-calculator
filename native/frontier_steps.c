// Frontier transitions: the attack, touch, area, gaze, First Strike and Life Steal steps.
// Part of the matrix module; included by native/matrix.c, not compiled alone.
static void binomial(int n,double p,double *out){
  for(int k=0;k<=n;k++)out[k]=0;
  out[0]=1;
  for(int die=0;die<n;die++)for(int k=die+1;k>=0;k--)
    out[k]=out[k]*(1-p)+(k?out[k-1]*p:0);
}
__attribute__((export_name("frontier_touch_clear")))
void frontier_touch_clear(void){frontier_touch=(FrontierTouch){0};}
__attribute__((export_name("frontier_touch_set")))
void frontier_touch_set(int32_t field,double value){
  switch(field){
  case 0:frontier_touch.poison_strength=(int32_t)value;break;
  case 1:frontier_touch.poison_fail=value;break;
  case 2:frontier_touch.poison_kind=(int32_t)value;break;
  case 3:frontier_touch.stoning_fail=value;break;
  case 4:frontier_touch.death_fail=value;break;
  case 5:frontier_touch.dispel_fail=value;break;
  case 6:frontier_touch.destruction_fail=value;break;
  }
}
static int touch_add(int bank,int *count,const FrontierOutcome *out){
  for(int n=0;n<*count;n++){
    FrontierOutcome *prior=&touch_outcomes[bank][n];
    if(prior->kind[0]==out->kind[0]&&prior->kind[1]==out->kind[1]&&
      prior->kind[2]==out->kind[2]){
      prior->probability+=out->probability;return 0;
    }
  }
  if(frontier_grow_touch((int64_t)*count+1))return 1;
  touch_outcomes[bank][(*count)++]=*out;
  return 0;
}
static int terminal_touch_add(int *count,const FrontierOutcome *out){
  for(int n=0;n<*count;n++){
    FrontierOutcome *prior=&terminal_touch_mix[n];
    if(prior->kind[0]==out->kind[0]&&prior->kind[1]==out->kind[1]&&
      prior->kind[2]==out->kind[2]){
      prior->probability+=out->probability;return 0;
    }
  }
  if(frontier_grow_touch((int64_t)*count+1))return 1;
  terminal_touch_mix[(*count)++]=*out;
  return 0;
}
static int touch_component(int count,int *bank,int kind,int stride,int rolls,double fail){
  if(rolls==0||fail==0)return count;
  if(rolls<0||kind<0||kind>2||stride<0||
    !__builtin_isfinite(fail)||fail<0||fail>1)return -4;
  if(frontier_grow_dice(rolls))return capacity_build_failure();
  binomial(rolls,fail,hit_pmf);
  int next=1-*bank,next_count=0;
  for(int n=0;n<count;n++)for(int k=0;k<=rolls;k++)if(hit_pmf[k]>0){
    FrontierOutcome out=touch_outcomes[*bank][n];
    out.kind[kind]+=(int64_t)k*stride;
    out.probability*=hit_pmf[k];
    if(touch_add(next,&next_count,&out))return capacity_build_failure();
  }
  *bank=next;
  return next_count;
}
static int attack_build(int figures){
  prof_attack_builds++;
  FrontierAttack *a=&frontier_attack;
  if(a->strength<0||a->defense<0||
    a->hp<=0||a->invulnerability<0||a->hit<0||a->hit>1||a->block<0||a->block>1||
    !__builtin_isfinite(a->hit)||!__builtin_isfinite(a->block)||
    !__builtin_isfinite(a->blur)||a->blur<0||a->blur>1||
    a->haste<0||a->haste>1||
    a->automatic<0||a->automatic>1||
    a->kind<0||a->kind>1||figures<0)
    return -4;
  if(figures==0){attack_dist[0]=1;return 1;}
  if(frontier_grow_dice(a->strength>a->defense?a->strength:a->defense))
    return capacity_build_failure();
  if(frontier_grow_outcomes((int64_t)figures*a->strength*(a->haste+1)+1))
    return capacity_build_failure();
  if(a->automatic){
    int damage=figures*a->strength*(a->haste+1);
    for(int d=0;d<=damage;d++)attack_dist[d]=0;
    attack_dist[damage]=1;
    return damage+1;
  }
  binomial(a->strength,a->hit,hit_pmf);
  binomial(a->defense,a->block,block_pmf);
  for(int e=0;e<=a->strength;e++)for(int d=0;d<=a->strength;d++)chain[(e)*dice_stride+(d)]=0;
  chain[(0)*dice_stride+(0)]=1;
  for(int e=1;e<=a->strength;e++)for(int b=0;b<=a->defense;b++){
    int net=e-b-a->invulnerability;if(net<0)net=0;
    if(net<a->hp)chain[(e)*dice_stride+(net)]+=block_pmf[b];
    else for(int d=0;d<=net-a->hp;d++)
      chain[(e)*dice_stride+(a->hp+d)]+=block_pmf[b]*chain[(net-a->hp)*dice_stride+(d)];
  }
  for(int d=0;d<=a->strength;d++)attack_single[d]=0;
  if(a->blur==0){
    for(int d=0;d<=a->strength;d++)
      for(int h=0;h<=a->strength;h++)
        attack_single[d]+=hit_pmf[h]*chain[(h)*dice_stride+(d)];
  }else{
    for(int n=0;n<=dice_capacity;n++)
      blur_prev2[n]=blur_prev1[n]=0;
    blur_prev2[0]=1;
    blur_prev1[0]=1-a->blur;blur_prev1[1]=a->blur;
    for(int h=0;h<=a->strength;h++){
      double *neg=h==0?blur_prev2:blur_prev1;
      if(h>=2){
        for(int n=0;n<=dice_capacity;n++)blur_next[n]=0;
        for(int n=0;n<=h-2;n++)blur_next[n+1]+=a->blur*blur_prev2[n];
        for(int n=0;n<=h-1;n++)blur_next[n]+=(1-a->blur)*blur_prev1[n];
        for(int n=0;n<=dice_capacity;n++){
          blur_prev2[n]=blur_prev1[n];blur_prev1[n]=blur_next[n];
        }
        neg=blur_prev1;
      }
      for(int n=0;n<=h;n++)if(neg[n]>0){
        int survived=h-n;
        for(int d=0;d<=survived;d++)
          attack_single[d]+=hit_pmf[h]*neg[n]*chain[(survived)*dice_stride+(d)];
      }
    }
  }
  int width=0;
  attack_work[0]=1;
  for(int f=0;f<figures*(a->haste+1);f++){
    int next_width=width+a->strength;
    for(int i=0;i<=next_width;i++)attack_next[i]=0;
    for(int i=0;i<=width;i++)if(attack_work[i]>0)
      for(int d=0;d<=a->strength;d++)if(attack_single[d]>0)
        attack_next[i+d]+=attack_work[i]*attack_single[d];
    for(int i=0;i<=next_width;i++)attack_work[i]=attack_next[i];
    width=next_width;
  }
  for(int i=0;i<=width;i++)attack_dist[i]=attack_work[i];
  return width+1;
}
static int touch_build(int figures,int touch_figures,int target_hp,int *bank){
  int conventional=attack_build(figures);
  if(conventional<0)return conventional;
  int count=0;*bank=0;
  for(int d=0;d<conventional;d++)if(attack_dist[d]>0){
    FrontierOutcome out={{0,0,0},attack_dist[d]};
    out.kind[frontier_attack.kind]=d;
    if(frontier_grow_touch((int64_t)count+1))return capacity_build_failure();
    touch_outcomes[0][count++]=out;
  }
  if(touch_figures<=0)return count;
  FrontierTouch *t=&frontier_touch;
  if(t->poison_strength<0||t->poison_kind<0||t->poison_kind>1||
    target_hp<=0)return -4;
  int next=touch_component(count,bank,t->poison_kind,1,
    touch_figures*t->poison_strength,t->poison_fail);
  if(next<0)return next;count=next;
  next=touch_component(count,bank,2,target_hp,touch_figures,t->stoning_fail);
  if(next<0)return next;count=next;
  next=touch_component(count,bank,2,target_hp,touch_figures,t->dispel_fail);
  if(next<0)return next;count=next;
  next=touch_component(count,bank,0,target_hp,touch_figures,t->death_fail);
  if(next<0)return next;count=next;
  next=touch_component(count,bank,2,target_hp,touch_figures,t->destruction_fail);
  if(next<0)return next;count=next;
  return count;
}
static void frontier_begin(int dst){
  frontier_capacity_error=0;
  frontier_row_count[dst]=frontier_hist_count[dst]=0;
  for(int i=0;i<frontier_hash_capacity;i++)frontier_hash[i]=0;
}
static int32_t frontier_expand_meta(int src,int dst,FrontierRow *before,int target,
  int immediate,const FrontierOutcome *out,int32_t fear_k,int32_t origin_figs,
  int32_t heal_source,const int64_t *healed){
  if(out->probability==0)return 0;
  FrontierRow next=*before;
  next.hist_head[0]=next.hist_head[1]=0;
  if(fear_k>=0){next.fear_k=fear_k;next.origin_figs=origin_figs;}
  if(heal_source>=0&&heal_source<2&&healed)
    for(int i=0;i<10;i++)next.side[heal_source][i]=healed[i];
  for(int i=0;i<10;i++)cell[i]=before->side[target][i];
  int64_t old_pending=cell[7]+cell[8]+cell[9];
  int64_t shift;
  if(immediate){
    for(int i=0;i<3;i++)cell[7+i]=out->kind[i];
    if(cell_apply())return 2;
    for(int i=0;i<7;i++)next.side[target][i]=applied[i];
    shift=out->kind[0]+out->kind[1]+out->kind[2];
  }else{
    cell_book(out->kind[0],out->kind[1],out->kind[2]);
    if(cell_apply_would_divide_by_zero())return 2;
    for(int i=7;i<10;i++)next.side[target][i]=cell[i];
    shift=cell[7]+cell[8]+cell[9]-old_pending;
  }
  uint32_t slot=frontier_key_hash(&next)&(frontier_hash_capacity-1);
  int32_t index;
  while(frontier_hash[slot]){
    index=frontier_hash[slot]-1;
    if(frontier_same(&frontier_rows[dst][index],&next))break;
    slot=(slot+1)&(frontier_hash_capacity-1);
  }
  if(!frontier_hash[slot]){
    if(frontier_grow_rows(dst,frontier_row_count[dst]+1)||
      frontier_grow_hash(dst,frontier_row_count[dst]+1))return 1;
    slot=frontier_key_hash(&next)&(frontier_hash_capacity-1);
    while(frontier_hash[slot])slot=(slot+1)&(frontier_hash_capacity-1);
    index=frontier_row_count[dst]++;
    frontier_rows[dst][index]=next;
    frontier_hash[slot]=index+1;
  }
  for(int side=0;side<2;side++){
    int64_t side_shift=side==target?shift:0;
    for(int h=before->hist_head[side];h;h=frontier_hist[src][h].next){
      FrontierHist *prior=&frontier_hist[src][h];
      if(frontier_add_hist(dst,index,side,prior->damage+side_shift,
        prior->mass*out->probability))return 1;
    }
  }
  return 0;
}
static int32_t frontier_expand(int src,int dst,FrontierRow *before,int target,
  int immediate,const FrontierOutcome *out){
  return frontier_expand_meta(src,dst,before,target,immediate,out,-1,-1,-1,0);
}
static int32_t frontier_finish(int dst){
  double mass[2]={0,0};
  for(int n=0;n<frontier_row_count[dst];n++)for(int side=0;side<2;side++)
    for(int h=frontier_rows[dst][n].hist_head[side];h;h=frontier_hist[dst][h].next)
      mass[side]+=frontier_hist[dst][h].mass;
  for(int side=0;side<2;side++)
    if(!__builtin_isfinite(mass[side])||mass[side]<1-1e-9||mass[side]>1+1e-9)return 3;
  frontier_current=dst;
  return 0;
}
// Returns 0 on success, 1 on capacity, 2 on native applied-state gap,
// 3 on invalid outcome. No partial result is published after a nonzero status.
__attribute__((export_name("frontier_step")))
int32_t frontier_step(int32_t target,int32_t immediate,int32_t outcome_count){
  if(frontier_capacity_error)return 1;
  if(frontier_grow_outcomes(outcome_count))return 1;
  if(target<0||target>1||outcome_count<0)return 3;
  double outcome_mass=0;
  for(int o=0;o<outcome_count;o++){
    double p=frontier_outcome[o].probability;
    if(!__builtin_isfinite(p)||p<0||p>1)return 3;
    outcome_mass+=p;
  }
  if(outcome_mass<1-1e-9||outcome_mass>1+1e-9)return 3;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int o=0;o<outcome_count;o++){
      FrontierOutcome *out=&frontier_outcome[o];
      int32_t status=frontier_expand(src,dst,before,target,immediate,out);
      if(status)return status;
    }
  }
  return frontier_finish(dst);
}
// Fully native conventional thrown/breath expansion from each evolving source
// row. A source with no surviving figures gives an identity outcome; thrown
// still rolls against a dead target in the reference phase. No JS outcome
// distribution crosses this boundary.
__attribute__((export_name("frontier_step_attack")))
int32_t frontier_step_attack(int32_t source,int32_t target,int32_t immediate){
  if(source<0||source>1||target<0||target>1||source==target)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int i=0;i<10;i++)cell[i]=before->side[source][i];
    if(cell_apply())return 2;
    int figures=applied[4];
    frontier_attack.hp=(int32_t)before->side[target][6];
    int count=attack_build(figures);
    if(count<0)return capacity_or_descriptor_status();
    for(int o=0;o<count;o++){
      FrontierOutcome out={{0,0,0},attack_dist[o]};
      out.kind[frontier_attack.kind]=o;
      int32_t status=frontier_expand(src,dst,before,target,immediate,&out);
      if(status)return status;
    }
  }
  return frontier_finish(dst);
}
// The ordinary roll and independent non-healing touch riders share one native
// category joint before the signed-word pending stores. Source record is fixed.
static int touch_add_area(const FrontierRow *row,int target,int count,int *bank,
  int repeats);
__attribute__((export_name("frontier_step_touch")))
int32_t frontier_step_touch(int32_t source,int32_t target){
  if(source<0||source>1||target<0||target>1||source==target)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int i=0;i<10;i++)cell[i]=before->side[source][i];
    if(cell_apply())return 2;
    int figures=applied[4],bank=0;
    frontier_attack.hp=(int32_t)before->side[target][6];
    int count=touch_build(figures,figures*(frontier_attack.haste+1),
      (int)before->side[target][6],&bank);
    if(count<0)return capacity_or_descriptor_status();
    if(figures>0){
      count=touch_add_area(before,target,count,&bank,
        frontier_attack.haste+1);
      if(count<0)return capacity_or_descriptor_status();
    }
    for(int o=0;o<count;o++){
      int32_t status=frontier_expand(src,dst,before,target,0,
        &touch_outcomes[bank][o]);
      if(status)return status;
    }
  }
  return frontier_finish(dst);
}
__attribute__((export_name("frontier_area_set")))
void frontier_area_set(int32_t field,double value){
  switch(field){
  case 0:frontier_area.strength=(int32_t)value;break;
  case 1:frontier_area.hit=value;break;
  case 2:frontier_area.defense=(int32_t)value;break;
  case 3:frontier_area.block=value;break;
  case 4:frontier_area.invulnerability=(int32_t)value;break;
  case 5:frontier_area.automatic=(int32_t)value;break;
  case 6:frontier_area.exit=(int32_t)value;break;
  }
}
__attribute__((export_name("frontier_immolation_enable")))
void frontier_immolation_enable(int32_t active){
  frontier_immolation_active=active?1:0;
}
__attribute__((export_name("frontier_terminal_area_set")))
void frontier_terminal_area_set(int32_t source,int32_t field,double value){
  if(source<0||source>1)return;
  FrontierArea save=frontier_area;
  frontier_area=frontier_terminal_area[source];
  frontier_area_set(field,value);
  frontier_terminal_area[source]=frontier_area;
  frontier_area=save;
}
__attribute__((export_name("frontier_terminal_area_enable")))
void frontier_terminal_area_enable(int32_t source,int32_t active){
  if(source>=0&&source<2)frontier_terminal_area_active[source]=active?1:0;
}
// Area reads record figures/front damage, not the click's pending kinds. The
// signed-debt arm carries the native word-valued figure debt and total across
// iterations, merging equal carry states before the final floor.
static int area_build(const FrontierRow *row,int target){
  FrontierArea *a=&frontier_area;
  int64_t figures=row->side[target][4],front=row->side[target][3],
    hits=row->side[target][6];
  if(a->exit||figures<=0){attack_dist[0]=1;return 1;}
  if(a->strength<0||a->defense<0||
    a->invulnerability<0||a->invulnerability>1||a->automatic<0||a->automatic>1||
    !__builtin_isfinite(a->hit)||!__builtin_isfinite(a->block)||
    a->hit<0||a->hit>1||a->block<0||a->block>1)return -4;
  if(frontier_grow_dice(a->strength>a->defense?a->strength:a->defense))
    return capacity_build_failure();
  if(front<0||hits<=0){
    for(int d=0;d<=a->strength;d++)area_single[d]=0;
    if(a->automatic)area_single[a->strength]=1;
    else{
      binomial(a->strength,a->hit,hit_pmf);
      binomial(a->defense,a->block,block_pmf);
      for(int h=0;h<=a->strength;h++)for(int b=0;b<=a->defense;b++){
        int net=h-b-(a->invulnerability?2:0);if(net<0)net=0;
        area_single[net]+=hit_pmf[h]*block_pmf[b];
      }
    }
    area_paths[0][0]=(AreaPath){front,0,1};
    int bank=0,count=1;
    for(int f=0;f<figures;f++){
      int next=1-bank,next_count=0;
      for(int p=0;p<count;p++)for(int d=0;d<=a->strength;d++)
        if(area_single[d]>0){
          AreaPath path=area_paths[bank][p];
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
          int slot=0;
          for(;slot<next_count;slot++)
            if(area_paths[next][slot].figure_damage==figure_damage&&
              area_paths[next][slot].total==total)break;
          if(slot==next_count){
            if(frontier_grow_area_paths((int64_t)next_count+1))
              return capacity_build_failure();
            area_paths[next][next_count++]=(AreaPath){figure_damage,total,0};
          }
          area_paths[next][slot].mass+=mass;
        }
      bank=next;count=next_count;
    }
    if(frontier_grow_outcomes((int64_t)figures*a->strength+1+
      (front<0?-front:front)))return capacity_build_failure();
    for(int d=0;d<frontier_outcome_capacity;d++)attack_dist[d]=0;
    int width=0;
    for(int p=0;p<count;p++){
      int64_t value=word(area_paths[bank][p].total-front);
      if(value<0)value=0;
      if(frontier_grow_outcomes(value+1))return capacity_build_failure();
      attack_dist[value]+=area_paths[bank][p].mass;
      if(value>width)width=(int)value;
    }
    return width+1;
  }
  if(front>=hits)return -4;
  if(a->automatic){
    int64_t top=a->strength<hits-front?a->strength:hits-front;
    int64_t full=a->strength<hits?a->strength:hits;
    int64_t total=top+(figures-1)*full;
    if(frontier_grow_outcomes(total+1))return capacity_build_failure();
    for(int i=0;i<=total;i++)attack_dist[i]=0;
    attack_dist[total]=1;
    return (int)total+1;
  }
  binomial(a->strength,a->hit,hit_pmf);
  binomial(a->defense,a->block,block_pmf);
  if(frontier_grow_outcomes((int64_t)figures*a->strength+1))
    return capacity_build_failure();
  for(int d=0;d<=a->strength;d++)area_single[d]=area_top[d]=0;
  for(int h=0;h<=a->strength;h++)for(int b=0;b<=a->defense;b++){
    int net=h-b-(a->invulnerability?2:0);if(net<0)net=0;
    int full=net<hits?net:(int)hits;
    int top=net<hits-front?net:(int)(hits-front);
    double p=hit_pmf[h]*block_pmf[b];
    area_single[full]+=p;area_top[top]+=p;
  }
  int width=0;
  attack_work[0]=1;
  for(int f=0;f<figures;f++){
    int next_width=width+a->strength;
    for(int i=0;i<=next_width;i++)attack_next[i]=0;
    double *part=f==0?area_top:area_single;
    for(int i=0;i<=width;i++)if(attack_work[i]>0)
      for(int d=0;d<=a->strength;d++)if(part[d]>0)
        attack_next[i+d]+=attack_work[i]*part[d];
    for(int i=0;i<=next_width;i++)attack_work[i]=attack_next[i];
    width=next_width;
  }
  for(int i=0;i<=width;i++)attack_dist[i]=attack_work[i];
  return width+1;
}
static int touch_add_area(const FrontierRow *row,int target,int count,int *bank,
  int repeats){
  if(!frontier_immolation_active||repeats<=0||row->side[target][4]<=0)
    return count;
  int area_count=area_build(row,target);
  if(area_count<0)return area_count;
  for(int repeat=0;repeat<repeats;repeat++){
    int next=1-*bank,next_count=0;
    for(int n=0;n<count;n++)for(int d=0;d<area_count;d++)
      if(attack_dist[d]>0){
        FrontierOutcome out=touch_outcomes[*bank][n];
        out.kind[0]+=d;
        out.probability*=attack_dist[d];
        if(touch_add(next,&next_count,&out))return capacity_build_failure();
      }
    *bank=next;count=next_count;
  }
  return count;
}
// Diagnostic access to the native Area PMF before applying it to a cell.
__attribute__((export_name("frontier_area_probe")))
int32_t frontier_area_probe(int32_t target){
  frontier_capacity_error=0;
  if(target<0||target>1||frontier_row_count[frontier_current]<1)return -4;
  return area_build(&frontier_rows[frontier_current][0],target);
}
__attribute__((export_name("frontier_area_dist_get")))
double frontier_area_dist_get(int32_t index){
  return index>=0&&index<frontier_outcome_capacity?attack_dist[index]:0;
}
int32_t frontier_step_area_target(int32_t target,int32_t immediate);
__attribute__((export_name("frontier_step_area")))
int32_t frontier_step_area(void){
  return frontier_step_area_target(0,1);
}
__attribute__((export_name("frontier_step_area_target")))
int32_t frontier_step_area_target(int32_t target,int32_t immediate){
  if(target<0||target>1||immediate<0||immediate>1)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    int count=area_build(before,target);
    if(count<0)return capacity_or_descriptor_status();
    for(int d=0;d<count;d++)if(attack_dist[d]>0){
      FrontierOutcome out={{d,0,0},attack_dist[d]};
      int32_t status=frontier_expand(src,dst,before,target,immediate,&out);
      if(status)return status;
    }
  }
  return frontier_finish(dst);
}
__attribute__((export_name("frontier_fear_set")))
void frontier_fear_set(int32_t active,double probability){
  frontier_fear_active=active;
  frontier_fear_probability=probability;
}
// First Strike's figure read is distinct from BU_ApplyDamage's living count.
// Fear is sampled once here; the chosen k is retained on each frontier row for
// Haste's second First Strike block attack after the counterattack.
__attribute__((export_name("frontier_step_first")))
int32_t frontier_step_first(void){
  if(frontier_attack.haste||frontier_fear_active<0||frontier_fear_active>1||
    !__builtin_isfinite(frontier_fear_probability)||
    frontier_fear_probability<0||frontier_fear_probability>1)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int i=0;i<10;i++)cell[i]=before->side[0][i];
    if(cell_first_figures())return 2;
    int figures=applied[4];if(figures<0)figures=0;
    frontier_attack.hp=(int32_t)before->side[1][6];
    int rolled=frontier_fear_active?(int)before->side[1][4]:0;
    if(rolled<0)return 4;
    if(frontier_grow_dice(figures>rolled?figures:rolled))return 1;
    binomial(rolled,frontier_fear_probability,fear_pmf);
    for(int k=0;k<=figures;k++){
      double draw=0;
      if(!frontier_fear_active)draw=k==figures?1:0;
      else for(int failed=0;failed<=rolled;failed++)
        if((figures-failed>0?figures-failed:0)==k)draw+=fear_pmf[failed];
      if(draw==0)continue;
      int bank=0;
      int count=touch_build(k,k,(int)before->side[1][6],&bank);
      if(count<0)return capacity_or_descriptor_status();
      if(k>0){
        count=touch_add_area(before,1,count,&bank,1);
        if(count<0)return capacity_or_descriptor_status();
      }
      for(int d=0;d<count;d++)
        if(touch_outcomes[bank][d].probability>0){
        FrontierOutcome out=touch_outcomes[bank][d];
        out.probability*=draw;
        int32_t status=frontier_expand_meta(src,dst,before,1,0,&out,k,
          (int32_t)before->side[0][4],-1,0);
        if(status)return status;
      }
    }
  }
  return frontier_finish(dst);
}
__attribute__((export_name("frontier_heal_set")))
void frontier_heal_set(int32_t source,int32_t field,int32_t value){
  if(source<0||source>1)return;
  if(field==0)heal_max_figures[source]=value;
  else if(field==1)heal_base_hits[source]=value;
  else if(field==2)heal_eff_res[source]=value;
  else if(field==3)heal_active[source]=value;
}
static int heal_path_add(int bank,int *count,const int64_t *state,int64_t raw,double p){
  for(int n=0;n<*count;n++){
    HealPath *old=&heal_paths[bank][n];
    if(old->raw!=raw)continue;
    int same=1;
    for(int i=0;i<10;i++)if(old->state[i]!=state[i]){same=0;break;}
    if(same){old->probability+=p;return 0;}
  }
  if(frontier_grow_heal((int64_t)*count+1))return 1;
  HealPath *path=&heal_paths[bank][(*count)++];
  for(int i=0;i<10;i++)path->state[i]=state[i];
  path->raw=raw;path->probability=p;
  return 0;
}
static int heal_build(const int64_t *initial,int source,int figures){
  if(source<0||source>1||figures<0||
    heal_max_figures[source]<=0||heal_base_hits[source]<0)return -4;
  int count=1,bank=0;
  for(int i=0;i<10;i++)heal_paths[0][0].state[i]=initial[i];
  heal_paths[0][0].raw=0;heal_paths[0][0].probability=1;
  for(int figure=0;figure<figures;figure++){
    int next_count=0,next_bank=1-bank;
    for(int n=0;n<count;n++)for(int face=1;face<=10;face++){
      HealPath *prior=&heal_paths[bank][n];
      int64_t raw=face-heal_eff_res[source];if(raw<0)raw=0;
      for(int i=0;i<10;i++)cell[i]=prior->state[i];
      int status=cell_heal_direct(raw,heal_max_figures[source],
        heal_base_hits[source]);
      if(status)return -status;
      double p=prior->probability*(face<=2?52.0:51.0)/512.0;
      if(heal_path_add(next_bank,&next_count,cell,prior->raw+raw,p))
        return capacity_build_failure();
    }
    bank=next_bank;count=next_count;
  }
  if(bank==1)for(int n=0;n<count;n++)heal_paths[0][n]=heal_paths[1][n];
  return count;
}
// Coupled Life Steal attack with an optional same-figure-count Haste repeat,
// as the thrown phase uses. Per-figure ten-face healing branches, record
// restoration and conventional damage are generated entirely natively.
// Melee's figure reread and terminal counter healing use later operators.
__attribute__((export_name("frontier_step_life")))
int32_t frontier_step_life(int32_t source,int32_t target){
  if(source<0||source>1||target<0||target>1||source==target)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int i=0;i<10;i++)cell[i]=before->side[source][i];
    if(cell_apply())return 2;
    int figures=applied[4];
    frontier_attack.hp=(int32_t)before->side[target][6];
    int bank=0;
    int count=touch_build(figures,figures*(frontier_attack.haste+1),
      (int)before->side[target][6],&bank);
    if(count<0)return capacity_or_descriptor_status();
    if(figures>0){
      count=touch_add_area(before,target,count,&bank,
        frontier_attack.haste+1);
      if(count<0)return capacity_or_descriptor_status();
    }
    int heal_count=heal_build(before->side[source],source,
      figures*(frontier_attack.haste+1));
    if(heal_count<0)return heal_count==-4?capacity_or_descriptor_status():2;
    for(int h=0;h<heal_count;h++){
      HealPath *healed=&heal_paths[0][h];
      for(int d=0;d<count;d++)if(touch_outcomes[bank][d].probability>0){
        FrontierOutcome out=touch_outcomes[bank][d];
        out.kind[1]+=healed->raw;
        out.probability*=healed->probability;
        int32_t status=frontier_expand_meta(src,dst,before,target,0,&out,
          -1,-1,source,healed->state);
        if(status)return status;
      }
    }
  }
  return frontier_finish(dst);
}
// First Strike with Life Steal writes A's healed source record into each
// branch, while retaining the one Fear sample for the Haste continuation.
__attribute__((export_name("frontier_step_first_life")))
int32_t frontier_step_first_life(void){
  if(frontier_attack.haste||!heal_active[0]||
    !__builtin_isfinite(frontier_fear_probability)||
    frontier_fear_probability<0||frontier_fear_probability>1)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int i=0;i<10;i++)cell[i]=before->side[0][i];
    if(cell_first_figures())return 2;
    int figures=applied[4];if(figures<0)figures=0;
    frontier_attack.hp=(int32_t)before->side[1][6];
    int rolled=frontier_fear_active?(int)before->side[1][4]:0;
    if(rolled<0)return 4;
    if(frontier_grow_dice(figures>rolled?figures:rolled))return 1;
    binomial(rolled,frontier_fear_probability,fear_pmf);
    for(int k=0;k<=figures;k++){
      double draw=0;
      if(!frontier_fear_active)draw=k==figures?1:0;
      else for(int failed=0;failed<=rolled;failed++)
        if((figures-failed>0?figures-failed:0)==k)draw+=fear_pmf[failed];
      if(draw==0)continue;
      int bank=0;
      int count=touch_build(k,k,(int)before->side[1][6],&bank);
      if(count<0)return capacity_or_descriptor_status();
      if(k>0){
        count=touch_add_area(before,1,count,&bank,1);
        if(count<0)return capacity_or_descriptor_status();
      }
      int heal_count=heal_build(before->side[0],0,k);
      if(heal_count<0)return heal_count==-4?capacity_or_descriptor_status():2;
      for(int h=0;h<heal_count;h++){
        HealPath *healed=&heal_paths[0][h];
        for(int d=0;d<count;d++)if(touch_outcomes[bank][d].probability>0){
          FrontierOutcome out=touch_outcomes[bank][d];
          out.kind[1]+=healed->raw;
          out.probability*=draw*healed->probability;
          int32_t status=frontier_expand_meta(src,dst,before,1,0,&out,k,
            (int32_t)before->side[0][4],0,healed->state);
          if(status)return status;
        }
      }
    }
  }
  return frontier_finish(dst);
}
// One independent Stoning kill loop charges full target HP per failed roll.
__attribute__((export_name("frontier_kill_set")))
void frontier_kill_set(int32_t field,double value){
  if(field==0)frontier_kill_fail=value;
  else if(field==1)frontier_kill_hp=(int32_t)value;
  else if(field==2)frontier_kill_kind=(int32_t)value;
  else if(field==3)frontier_death_fail=value;
  else if(field==4)frontier_doom_strength=(int32_t)value;
}
// Conventional or automatic gaze with independent Stoning and Death kill
// loops. All three components read the same pre-gaze records.
__attribute__((export_name("frontier_step_gaze")))
int32_t frontier_step_gaze(int32_t source,int32_t target){
  if(source<0||source>1||target<0||target>1||source==target||
    !__builtin_isfinite(frontier_kill_fail)||frontier_kill_fail<0||
    frontier_kill_fail>1||!__builtin_isfinite(frontier_death_fail)||
    frontier_death_fail<0||frontier_death_fail>1||
    frontier_doom_strength<0||frontier_kill_hp<=0||frontier_kill_kind<0||
    frontier_kill_kind>2||frontier_attack.haste)return 4;
  int src=frontier_current,dst=1-src;
  frontier_begin(dst);
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *before=&frontier_rows[src][n];
    for(int i=0;i<10;i++)cell[i]=before->side[source][i];
    if(cell_apply())return 2;
    int source_figures=applied[4];
    for(int i=0;i<10;i++)cell[i]=before->side[target][i];
    if(cell_apply())return 2;
    int64_t target_cap=applied[4]*applied[6]-applied[3];
    int target_figures=(int)before->side[target][4];
    // Kill loops read record figures; the call itself stops at exhausted HP.
    if(source_figures<=0||target_cap<=0)source_figures=target_figures=0;
    frontier_attack.hp=(int32_t)before->side[target][6];
    if(frontier_grow_dice(target_figures))return 1;
    int bank=0;
    int count=touch_build(source_figures,source_figures,
      (int)before->side[target][6],&bank);
    if(count<0)return capacity_or_descriptor_status();
    if(source_figures>0){
      count=touch_add_area(before,target,count,&bank,1);
      if(count<0)return capacity_or_descriptor_status();
    }
    binomial(target_figures,frontier_kill_fail,hit_pmf);
    binomial(target_figures,frontier_death_fail,frontier_death_pmf);
    int heal_count=heal_active[source]
      ?heal_build(before->side[source],source,source_figures):1;
    if(heal_count<0)return heal_count==-4?capacity_or_descriptor_status():2;
    for(int d=0;d<count;d++)if(touch_outcomes[bank][d].probability>0)
      for(int k=0;k<=target_figures;k++)if(hit_pmf[k]>0)
        for(int j=0;j<=target_figures;j++)if(frontier_death_pmf[j]>0)
        for(int h=0;h<heal_count;h++){
          FrontierOutcome out=touch_outcomes[bank][d];
          out.probability*=hit_pmf[k]*frontier_death_pmf[j];
          out.kind[frontier_kill_kind]+=(int64_t)k*before->side[target][6];
          out.kind[0]+=(int64_t)j*before->side[target][6]+
            (int64_t)source_figures*frontier_doom_strength;
          if(heal_active[source]){
            out.kind[1]+=heal_paths[0][h].raw;
            out.probability*=heal_paths[0][h].probability;
          }
          int32_t status=frontier_expand_meta(src,dst,before,target,0,
            &out,-1,-1,heal_active[source]?source:-1,
            heal_active[source]?heal_paths[0][h].state:0);
          if(status)return status;
        }
  }
  return frontier_finish(dst);
}
