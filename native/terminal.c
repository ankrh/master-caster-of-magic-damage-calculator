// Terminal means: the exact means of the final melee exchange, with and without Life Steal.
// Part of the matrix module; included by native/matrix.c, not compiled alone.
// Factorized terminal exchange when neither attack changes its source record.
// Both sides read the same pre-exchange row; each pending-damage history stays
// conditional on that row. A First Strike row retains its sampled Fear count
// through Haste; ordinary bilateral Fear makes one native sample per call.
__attribute__((export_name("frontier_terminal_attack_set")))
void frontier_terminal_attack_set(int32_t source,int32_t field,double value){
  if(source<0||source>1)return;
  FrontierAttack save=frontier_attack;
  frontier_attack=frontier_terminal_attack[source];
  frontier_attack_set(field,value);
  frontier_terminal_attack[source]=frontier_attack;
  frontier_attack=save;
}
__attribute__((export_name("frontier_terminal_touch_set")))
void frontier_terminal_touch_set(int32_t source,int32_t field,double value){
  if(source<0||source>1)return;
  FrontierTouch save=frontier_touch;
  frontier_touch=frontier_terminal_touch[source];
  frontier_touch_set(field,value);
  frontier_terminal_touch[source]=frontier_touch;
  frontier_touch=save;
}
__attribute__((export_name("frontier_terminal_touch_clear")))
void frontier_terminal_touch_clear(int32_t source){
  if(source>=0&&source<2)frontier_terminal_touch[source]=(FrontierTouch){0};
}
__attribute__((export_name("frontier_terminal_mean_get")))
double frontier_terminal_mean_get(int32_t target){
  return target>=0&&target<2?frontier_terminal_mean[target]:0;
}
// Ranged and already-resolved phase frontiers have no terminal exchange.
__attribute__((export_name("frontier_direct_means")))
int32_t frontier_direct_means(int32_t cap_a,int32_t cap_b){
  if(cap_a<0||cap_b<0)return 4;
  frontier_terminal_mean[0]=frontier_terminal_mean[1]=0;
  double mass[2]={0,0};
  int src=frontier_current;
  for(int n=0;n<frontier_row_count[src];n++)for(int side=0;side<2;side++){
    int32_t cap=side?cap_b:cap_a;
    for(int h=frontier_rows[src][n].hist_head[side];h;
      h=frontier_hist[src][h].next){
      FrontierHist *hist=&frontier_hist[src][h];
      int64_t shown=hist->damage;
      if(shown<0)shown=0;if(shown>cap)shown=cap;
      frontier_terminal_mean[side]+=hist->mass*(double)shown;
      mass[side]+=hist->mass;
    }
  }
  for(int side=0;side<2;side++)if(mass[side]<1-1e-9||mass[side]>1+1e-9)
    return 3;
  return 0;
}
__attribute__((export_name("frontier_terminal_means")))
int32_t frontier_terminal_means(int32_t cap_a,int32_t cap_b,int32_t mode){
  frontier_capacity_error=0;
  if(cap_a<0||cap_b<0||mode<0||mode>2||
    !__builtin_isfinite(frontier_fear_probability)||
    frontier_fear_probability<0||frontier_fear_probability>1)return 4;
  frontier_terminal_mean[0]=frontier_terminal_mean[1]=0;
  int src=frontier_current;
  for(int n=0;n<frontier_row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *row=&frontier_rows[src][n];
    for(int source=0;source<2;source++){
      int target=1-source,cap=target?cap_b:cap_a;
      frontier_attack=frontier_terminal_attack[source];
      for(int i=0;i<10;i++)cell[i]=row->side[source][i];
      if(cell_apply())return 2;
      int figures=applied[4];
      if(source==0&&mode==1)figures=0;
      if(source==0&&mode==2){
        if(row->fear_k<0||row->origin_figs<0)return 4;
        figures=row->fear_k+(int)row->side[0][4]-row->origin_figs;
        if(figures<0)figures=0;
      }
      int rolled=(frontier_fear_active&&!(source==0&&mode!=0))
        ?(int)row->side[1][4]:0;
      if(rolled<0)return 4;
      if(frontier_grow_dice(rolled))return 1;
      binomial(rolled,frontier_fear_probability,fear_pmf);
      frontier_touch=frontier_terminal_touch[source];
      int count=0;
      for(int failed=0;failed<=rolled;failed++)if(fear_pmf[failed]>0){
        int k=figures-failed;if(k<0)k=0;
        int bank=0;
        int current=touch_build(k,k*(frontier_attack.haste+1),
          (int)row->side[target][6],&bank);
        if(current<0)return capacity_or_descriptor_status();
        if(k>0&&frontier_terminal_area_active[source]){
          FrontierArea save_area=frontier_area;
          int save_active=frontier_immolation_active;
          frontier_area=frontier_terminal_area[source];
          frontier_immolation_active=1;
          current=touch_add_area(row,target,current,&bank,
            frontier_attack.haste+1);
          frontier_area=save_area;
          frontier_immolation_active=save_active;
          if(current<0)return capacity_or_descriptor_status();
        }
        for(int d=0;d<current;d++){
          FrontierOutcome out=touch_outcomes[bank][d];
          out.probability*=fear_pmf[failed];
          if(terminal_touch_add(&count,&out)){
            frontier_capacity_error=1;return 1;
          }
        }
      }
      for(int d=0;d<count;d++)if(terminal_touch_mix[d].probability>0){
        for(int i=0;i<10;i++)cell[i]=row->side[target][i];
        int64_t old_pending=cell[7]+cell[8]+cell[9];
        FrontierOutcome *out=&terminal_touch_mix[d];
        cell_book(out->kind[0],out->kind[1],out->kind[2]);
        if(cell_apply_would_divide_by_zero())return 2;
        int64_t shift=cell[7]+cell[8]+cell[9]-old_pending;
        for(int h=row->hist_head[target];h;h=frontier_hist[src][h].next){
          FrontierHist *hist=&frontier_hist[src][h];
          int64_t shown=hist->damage+shift;
          if(shown<0)shown=0;
          if(shown>cap)shown=cap;
          frontier_terminal_mean[target]+=hist->mass*out->probability*(double)shown;
        }
      }
    }
  }
  return 0;
}
static int terminal_heal_build(const int64_t *initial,int side,int figures){
  if(!heal_active[side]){
    for(int i=0;i<10;i++)heal_paths[0][0].state[i]=initial[i];
    heal_paths[0][0].raw=0;heal_paths[0][0].probability=1;
    return 1;
  }
  return heal_build(initial,side,figures);
}
static int terminal_build_touch(const FrontierRow *row,int source,int target,
  const int64_t *target_state,int figures,int repeats,int *bank){
  FrontierAttack save_attack=frontier_attack;
  FrontierTouch save_touch=frontier_touch;
  frontier_attack=frontier_terminal_attack[source];
  frontier_attack.hp=(int32_t)target_state[6];
  frontier_attack.haste=repeats-1;
  frontier_touch=frontier_terminal_touch[source];
  int count=touch_build(figures,figures*repeats,
    (int)target_state[6],bank);
  if(count>=0&&figures>0&&frontier_terminal_area_active[source]){
    FrontierRow area_row=*row;
    for(int i=0;i<10;i++)area_row.side[target][i]=target_state[i];
    FrontierArea save_area=frontier_area;
    int save_active=frontier_immolation_active;
    frontier_area=frontier_terminal_area[source];
    frontier_immolation_active=1;
    count=touch_add_area(&area_row,target,count,bank,repeats);
    frontier_area=save_area;
    frontier_immolation_active=save_active;
  }
  frontier_attack=save_attack;
  frontier_touch=save_touch;
  return count;
}
static double terminal_fear_weight(int figures,int rolled,int k){
  if(!frontier_fear_active)return k==figures?1:0;
  double weight=0;
  for(int failed=0;failed<=rolled;failed++)
    if((figures-failed>0?figures-failed:0)==k)
      weight+=terminal_fear_pmf[failed];
  return weight;
}
static int terminal_raw_add(int *count,int figures,int64_t raw,double p){
  if((++terminal_raw_deadline_work&4095)==0&&frontier_deadline_hit())return 5;
  for(int i=0;i<*count;i++)if(terminal_raw[i].figures==figures&&
    terminal_raw[i].raw==raw){terminal_raw[i].probability+=p;return 0;}
  if(frontier_grow_terminal_raw((int64_t)*count+1))return 1;
  terminal_raw[(*count)++]=(TerminalRawGroup){figures,raw,p};
  return 0;
}
static int terminal_add_mean(FrontierRow *row,int target,const int64_t *state,
  int64_t normal,int64_t undead,int64_t irreversible,double p,int cap){
  prof_terminal_adds++;
  if((prof_terminal_adds&4095)==0&&frontier_deadline_hit())return 5;
  if(p==0)return 0;
  int64_t n0=word(state[7]+normal);
  int64_t n1=word(state[8]+undead);
  int64_t n2=word(state[9]+irreversible);
  if(state[4]>0&&state[6]==0){
    int64_t total=word(word(word(n0+n1)+n2));
    if(total>0&&word(total+state[3])>0)return 2;
  }
  int64_t shift=(n0-state[7])+(n1-state[8])+(n2-state[9]);
  for(int h=row->hist_head[target];h;h=frontier_hist[frontier_current][h].next){
    FrontierHist *hist=&frontier_hist[frontier_current][h];
    int64_t shown=hist->damage+shift;
    if(shown<0)shown=0;if(shown>cap)shown=cap;
    frontier_terminal_mean[target]+=hist->mass*p*(double)shown;
  }
  return 0;
}
// Exact means for the coupled terminal counter→melee exchange with Life Steal
// on either side. Counter healing changes B before A reads target figures/hits;
// counter damage is booked against A's pre-strike state. A's Haste repeat
// rereads figures restored by its first heal. First Strike mode 2 uses its
// retained Fear draw for one post-counter strike.
__attribute__((export_name("frontier_terminal_heal_means")))
int32_t frontier_terminal_heal_means(int32_t cap_a,int32_t cap_b,int32_t mode){
  frontier_capacity_error=0;
  if(cap_a<0||cap_b<0||mode<0||mode>2||
    !__builtin_isfinite(frontier_fear_probability)||
    frontier_fear_probability<0||frontier_fear_probability>1||
    heal_active[0]<0||heal_active[0]>1||heal_active[1]<0||heal_active[1]>1)
    return 4;
  frontier_terminal_mean[0]=frontier_terminal_mean[1]=0;
  for(int n=0;n<frontier_row_count[frontier_current];n++){
    if((n&31)==0&&frontier_deadline_hit())return 5;
    FrontierRow *row=&frontier_rows[frontier_current][n];
    if(mode==1)for(int h=row->hist_head[1];h;
      h=frontier_hist[frontier_current][h].next){
      FrontierHist *hist=&frontier_hist[frontier_current][h];
      int64_t shown=hist->damage;
      if(shown<0)shown=0;if(shown>cap_b)shown=cap_b;
      frontier_terminal_mean[1]+=hist->mass*(double)shown;
    }
    for(int i=0;i<10;i++)cell[i]=row->side[1][i];
    if(cell_apply())return 2;
    int b_figures=applied[4];
    int b_rolled=frontier_fear_active?(int)row->side[1][4]:0;
    if(b_rolled<0)return 4;
    if(frontier_grow_dice(b_figures>b_rolled?b_figures:b_rolled))return 1;
    binomial(b_rolled,frontier_fear_probability,terminal_fear_pmf);
    for(int kb=0;kb<=b_figures;kb++)
      terminal_counter_fear[kb]=terminal_fear_weight(b_figures,b_rolled,kb);
    for(int kb=0;kb<=b_figures;kb++){
      double fear_b=terminal_counter_fear[kb];
      if(fear_b==0)continue;
      int b_bank=0;
      int b_repeats=frontier_terminal_attack[1].haste+1;
      int b_count=terminal_build_touch(row,1,0,row->side[0],kb,b_repeats,
        &b_bank);
      if(b_count<0)return capacity_or_descriptor_status();
      for(int d=0;d<b_count;d++)
        terminal_counter_outcomes[d]=touch_outcomes[b_bank][d];
      int b_heals=terminal_heal_build(row->side[1],1,
        kb*b_repeats);
      if(b_heals<0)return b_heals==-4?capacity_or_descriptor_status():2;
      for(int i=0;i<b_heals;i++)terminal_counter_paths[i]=heal_paths[0][i];
      for(int bh=0;bh<b_heals;bh++){
        HealPath bpath=terminal_counter_paths[bh];
        double b_probability=fear_b*bpath.probability;
        for(int db=0;db<b_count;db++)
          if(terminal_counter_outcomes[db].probability>0){
          FrontierOutcome *bout=&terminal_counter_outcomes[db];
          int status=terminal_add_mean(row,0,row->side[0],bout->kind[0],
            bout->kind[1]+bpath.raw,bout->kind[2],
            b_probability*bout->probability,cap_a);
          if(status)return status;
        }
        if(mode==1)continue;
        for(int i=0;i<10;i++)cell[i]=row->side[0][i];
        if(cell_apply())return 2;
        int a_figures=applied[4];
        if(mode==2){
          if(row->fear_k<0||row->origin_figs<0)return 4;
          a_figures=row->fear_k+(int)row->side[0][4]-row->origin_figs;
          if(a_figures<0)a_figures=0;
        }
        int a_rolled=mode==0&&frontier_fear_active?(int)bpath.state[4]:0;
        if(a_rolled<0)return 4;
        if(frontier_grow_dice(a_figures>a_rolled?a_figures:a_rolled))return 1;
        binomial(a_rolled,frontier_fear_probability,terminal_fear_pmf);
        for(int ka=0;ka<=a_figures;ka++){
          double fear_a=mode==2?(ka==a_figures?1:0)
            :terminal_fear_weight(a_figures,a_rolled,ka);
          if(fear_a==0)continue;
          int first_bank=0;
          int first_count=terminal_build_touch(row,0,1,bpath.state,ka,1,
            &first_bank);
          if(first_count<0)return capacity_or_descriptor_status();
          for(int d=0;d<first_count;d++)
            terminal_first_outcomes[d]=touch_outcomes[first_bank][d];
          int first_heals=terminal_heal_build(row->side[0],0,ka);
          if(first_heals<0)return first_heals==-4?capacity_or_descriptor_status():2;
          for(int i=0;i<first_heals;i++)terminal_first_paths[i]=heal_paths[0][i];
          // Healing state controls the repeat's figure count, but attack
          // damage reads only that count and the sum of raw drains. Aggregate
          // the healing branches on those two values before rolling damage.
          int raw_count=0;
          for(int ah=0;ah<first_heals;ah++){
            HealPath first=terminal_first_paths[ah];
            int second_figures=mode==0&&frontier_terminal_attack[0].haste
              ?ka+(int)first.state[4]-(int)row->side[0][4]:0;
            if(second_figures<0)second_figures=0;
            int second_heals;
            if(second_figures==0){
              heal_paths[0][0]=first;
              heal_paths[0][0].raw=0;
              heal_paths[0][0].probability=1;
              second_heals=1;
            }else{
              second_heals=terminal_heal_build(first.state,0,second_figures);
              if(second_heals<0)return second_heals==-4?capacity_or_descriptor_status():2;
            }
            for(int sh=0;sh<second_heals;sh++){
              HealPath *second=&heal_paths[0][sh];
              // The counter was pending while A healed. Validate its native
              // application against the healed A record before finalizing it.
              for(int db=0;db<b_count;db++)
                if(terminal_counter_outcomes[db].probability>0){
                for(int i=0;i<10;i++)cell[i]=second->state[i];
                FrontierOutcome *bout=&terminal_counter_outcomes[db];
                cell_book(bout->kind[0],bout->kind[1]+bpath.raw,
                  bout->kind[2]);
                if(cell_apply_would_divide_by_zero())return 2;
              }
              int64_t raw=first.raw+second->raw;
              int status=terminal_raw_add(&raw_count,second_figures,raw,
                first.probability*second->probability);
              if(status)return status;
            }
          }
          for(int g=0;g<raw_count;g++){
            TerminalRawGroup group=terminal_raw[g];
            int second_bank=0,second_count;
            if(group.figures==0){
              touch_outcomes[0][0]=(FrontierOutcome){{0,0,0},1};
              second_count=1;
            }else{
              second_count=terminal_build_touch(row,0,1,bpath.state,
                group.figures,1,&second_bank);
              if(second_count<0)return capacity_or_descriptor_status();
            }
            double p=b_probability*fear_a*group.probability;
            for(int d1=0;d1<first_count;d1++)
              if(terminal_first_outcomes[d1].probability>0)
              for(int d2=0;d2<second_count;d2++)
                if(touch_outcomes[second_bank][d2].probability>0){
                FrontierOutcome *first_out=&terminal_first_outcomes[d1];
                FrontierOutcome *second_out=&touch_outcomes[second_bank][d2];
                int status=terminal_add_mean(row,1,bpath.state,
                  first_out->kind[0]+second_out->kind[0],
                  group.raw+first_out->kind[1]+second_out->kind[1],
                  first_out->kind[2]+second_out->kind[2],
                  p*first_out->probability*second_out->probability,cap_b);
                if(status)return status;
              }
          }
        }
      }
    }
  }
  return 0;
}
