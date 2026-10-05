// Plan: the per-cell plan built from the click context, and the solve that runs it.
// Part of the matrix module; included by native/matrix.c, not compiled alone.
// The matrix plan is a numeric projection of the native click snapshot. It is
// kept in WASM so a cell needs one admission/plan call and one solve call.
// The five slots follow BU_AttackTarget's ranged, shared A/B, melee A/B order.
typedef struct {
  double attack[10],touch[7],area[7],heal[4],kill[5];
  int active,area_active;
} NativePlanPhase;
static NativePlanPhase native_plan_phase[5];
static int32_t native_plan_seed[2][10],native_plan_cap[2];
static int32_t native_plan_flags[8]; // ranged, first, haste A/B, ranged repeat, sleep A/B, wall
static double native_plan_fear;
static FrontierArea native_plan_wall;
static uint32_t native_plan_input_end;

static NativePlanPhase *native_phase(int slot){return &native_plan_phase[slot];}
static int32_t *native_words(int slot){return &ctx_result[65+slot*PH_WORDS];}
static void native_phase_build(int slot,int target_inv,int target_blur,int haste,
                               int gaze){
  NativePlanPhase *p=native_phase(slot);
  int32_t *ph=native_words(slot),*sc=&ctx_result[240+slot*SC_WORDS];
  int source=slot==2||slot==4, target=1-source;
  // The slot mask determines whether a descriptor exists. The special thrown
  // and gaze gates are selected by native_plan_solve below.
  p->active=1;
  p->attack[0]=gaze&&sc[10]==104?0:ph[1];
  p->attack[1]=(double)ph[2]/512;
  p->attack[2]=ph[4];p->attack[3]=(double)ph[3]/512;
  p->attack[4]=native_plan_seed[target][6];
  p->attack[5]=target_inv;p->attack[6]=haste;
  p->attack[7]=ph[6];p->attack[8]=(double)target_blur/512;
  p->attack[9]=gaze?ctx_result[33+27+target]:ph[5];
  p->touch[0]=ph[8];p->touch[1]=(double)ph[9]/512;
  p->touch[2]=ph[7];p->touch[3]=(double)ph[10]/512;
  p->touch[4]=(double)ph[11]/512;p->touch[5]=(double)ph[12]/512;
  p->touch[6]=(double)ph[13]/512;
  p->area_active=!!ph[23];
  int area_exit=ph[23]&&(ph[24]||sc[0]);
  p->area[0]=area_exit?0:ph[25];
  p->area[1]=!ph[23]||area_exit?0:(double)ph_chance(8,0)/512;
  p->area[2]=area_exit?0:(ph[27]>0?ph[27]:0);
  p->area[3]=!ph[23]||area_exit?0:(double)ph_chance(8-sc[16],0)/512;
  p->area[4]=ph[30];p->area[5]=ph[29];p->area[6]=!!area_exit;
  int drains=ph[31]&&sc[30]+sc[25]<10;
  p->heal[0]=ctx_result[33+16+source]?ctx_result[33+source*8+7]:0;
  p->heal[1]=ctx_result[33+16+source]
    ?ctx_result[33+source*8+6]-ctx_result[33+source*8+5]:0;
  p->heal[2]=drains?sc[30]+sc[25]:0;
  p->heal[3]=drains;
  p->kill[0]=(double)ph[21]/512;p->kill[1]=native_plan_seed[target][6];
  p->kill[2]=2;p->kill[3]=(double)ph[22]/512;
  p->kill[4]=gaze&&sc[10]==104?ph[1]:0;
}

// Returns 0 for an admitted plan, 1 for a semantic refusal, -1 for invalid
// packed input. A separate status means the solver never invents a zero plan.
__attribute__((export_name("native_plan_pair")))
int32_t native_plan_pair(int32_t a,int32_t b,int32_t context,
                         int32_t click_map_ptr,int32_t special_map_ptr,
                         int32_t seed_map_ptr,int32_t input_end){
  int mask=click_context_pair(a,b,context,click_map_ptr,special_map_ptr,
    seed_map_ptr);
  if(mask<0)return -1;
  if(ctx_result[0]!=0||(ctx_result[11]&1))return 1;
  native_plan_input_end=(uint32_t)input_end;
  int ranged=ctx_result[2];
  for(int side=0;side<2;side++){
    int *seed=&ctx_result[435+side*13];
    for(int i=0;i<7;i++)native_plan_seed[side][i]=seed[i];
    for(int i=7;i<10;i++)native_plan_seed[side][i]=0;
    native_plan_cap[side]=seed[7]>0?seed[7]:0;
  }
  native_plan_flags[0]=ranged;
  native_plan_flags[1]=ctx_result[33+23];
  native_plan_flags[2]=ctx_result[33+24];
  native_plan_flags[3]=ctx_result[33+25];
  native_plan_flags[4]=ctx_result[33+26];
  native_plan_flags[5]=ctx_result[33+27];
  native_plan_flags[6]=ctx_result[33+28];
  native_plan_flags[7]=ctx_result[21];
  native_plan_fear=(double)ctx_result[19]/512;
  int *wall=&ctx_result[21];
  native_plan_wall=(FrontierArea){.strength=wall[1]?0:wall[2],
    .hit=!wall[0]||wall[1]?0:(double)ph_chance(8,0)/512,
    .defense=wall[1]?0:(wall[4]>0?wall[4]:0),
    .block=!wall[0]||wall[1]?0:(double)ph_chance(8-wall[5],0)/512,
    .invulnerability=wall[6],.automatic=wall[7],.exit=!!wall[1]};
  for(int slot=0;slot<5;slot++){
    native_plan_phase[slot]=(NativePlanPhase){0};
    if(!(mask&(1<<slot)))continue;
    int target=slot==2||slot==4?0:1;
    int on=target==0?(mask&16?4:mask&4?2:-1)
      :(mask&8?3:mask&2?1:mask&1?0:-1);
    int inv=on>=0?!!native_words(on)[17]*2:0;
    int blur=on>=0?native_words(on)[18]:0;
    int haste=slot==0?native_plan_flags[4]:slot==1?native_plan_flags[2]:
      slot==3?native_plan_flags[2]&&!native_plan_flags[1]:
      slot==4?native_plan_flags[3]:0;
    int gaze=(slot==1||slot==2)&&ctx_result[240+slot*SC_WORDS+10]>=103;
    if(gaze)haste=0;
    native_phase_build(slot,inv,blur,haste,gaze);
  }
  return 0;
}

__attribute__((export_name("native_plan_cap_get")))
int32_t native_plan_cap_get(int32_t side){return side>=0&&side<2?native_plan_cap[side]:0;}
__attribute__((export_name("native_plan_flag_get")))
int32_t native_plan_flag_get(int32_t index){return index>=0&&index<8?native_plan_flags[index]:0;}
__attribute__((export_name("native_plan_seed_get")))
int32_t native_plan_seed_get(int32_t side,int32_t index){
  return side>=0&&side<2&&index>=0&&index<10?native_plan_seed[side][index]:0;
}
__attribute__((export_name("native_plan_phase_get")))
double native_plan_phase_get(int32_t slot,int32_t group,int32_t index){
  if(slot<0||slot>=5||index<0)return 0;
  NativePlanPhase *p=native_phase(slot);
  if(group==0&&index<10)return p->attack[index];
  if(group==1&&index<7)return p->touch[index];
  if(group==2&&index<7)return p->area[index];
  if(group==3&&index<4)return p->heal[index];
  if(group==4&&index<5)return p->kill[index];
  if(group==5&&index<2)return index?p->area_active:p->active;
  return 0;
}
__attribute__((export_name("native_plan_fear_get")))
double native_plan_fear_get(void){return native_plan_fear;}
__attribute__((export_name("native_plan_wall_get")))
double native_plan_wall_get(int32_t index){
  switch(index){
    case 0:return native_plan_wall.strength;
    case 1:return native_plan_wall.hit;
    case 2:return native_plan_wall.defense;
    case 3:return native_plan_wall.block;
    case 4:return native_plan_wall.invulnerability;
    case 5:return native_plan_wall.automatic;
    case 6:return native_plan_wall.exit;
    default:return 0;
  }
}

static void native_load(int slot){
  NativePlanPhase *p=native_phase(slot);
  frontier_attack=(FrontierAttack){(int)p->attack[0],(int)p->attack[2],
    (int)p->attack[4],(int)p->attack[5],(int)p->attack[6],(int)p->attack[7],
    (int)p->attack[9],p->attack[1],p->attack[3],p->attack[8]};
  frontier_touch=(FrontierTouch){(int)p->touch[0],(int)p->touch[2],
    p->touch[1],p->touch[3],p->touch[4],p->touch[5],p->touch[6]};
  frontier_area=(FrontierArea){(int)p->area[0],(int)p->area[2],
    (int)p->area[4],(int)p->area[5],(int)p->area[6],
    p->area[1],p->area[3]};
  frontier_immolation_active=p->area_active;
  int side=slot==2||slot==4;
  heal_max_figures[side]=(int)p->heal[0];
  heal_base_hits[side]=(int)p->heal[1];
  heal_eff_res[side]=(int)p->heal[2];
  heal_active[side]=(int)p->heal[3];
}

// The plan's numeric fields are the only combat input here. The existing
// frontier transitions retain the exact state and correlation semantics.
__attribute__((export_name("native_plan_solve")))
int32_t native_plan_solve(double deadline){
  for(int side=0;side<2;side++)for(int i=0;i<10;i++)
    frontier_seed_cell[side][i]=native_plan_seed[side][i];
  frontier_reset();
  if(native_plan_input_end>frontier_heap_cursor)
    frontier_heap_cursor=(native_plan_input_end+7u)&~7u;
  frontier_profile_reset();frontier_set_deadline(deadline);
  if(frontier_deadline_hit())return 5;
  int cap_a=native_plan_cap[0],cap_b=native_plan_cap[1];
  if(native_plan_flags[5]){
    frontier_terminal_mean[0]=frontier_terminal_mean[1]=0;
    return 0;
  }
  frontier_fear_active=ctx_result[17]&&native_plan_fear>0;
  frontier_fear_probability=native_plan_fear;
  if(native_plan_flags[0]){
    native_load(0);
    int status=heal_active[0]?frontier_step_life(0,1):frontier_step_touch(0,1);
    return status?status:frontier_direct_means(cap_a,cap_b);
  }
  int status=0;
  if(ctx_result[33+29]){
    native_load(1);
    status=heal_active[0]?frontier_step_life(0,1):frontier_step_touch(0,1);
    if(status)return status;
  }
  for(int side=0;side<2;side++)if(ctx_result[33+30+side]){
    int slot=side?2:1;
    native_load(slot);
    NativePlanPhase *p=native_phase(slot);
    frontier_kill_fail=p->kill[0];frontier_kill_hp=(int)p->kill[1];
    frontier_kill_kind=(int)p->kill[2];
    frontier_death_fail=p->kill[3];frontier_doom_strength=(int)p->kill[4];
    status=frontier_step_gaze(side,1-side);
    if(status)return status;
  }
  if(native_plan_flags[7]){
    frontier_area=native_plan_wall;
    status=frontier_step_area();
    if(status)return status;
  }
  if(native_plan_flags[1]){
    native_load(3);frontier_attack.haste=0;
    status=heal_active[0]?frontier_step_first_life():frontier_step_first();
    if(status)return status;
  }
  for(int side=0;side<2;side++){
    int slot=side?4:3;
    native_load(slot);
    frontier_terminal_attack[side]=frontier_attack;
    frontier_terminal_touch[side]=frontier_touch;
    frontier_terminal_area[side]=frontier_area;
    frontier_terminal_area_active[side]=frontier_immolation_active;
  }
  if(native_plan_flags[6])frontier_terminal_attack[1].strength=0;
  int mode=native_plan_flags[1]?(native_plan_flags[2]?2:1):0;
  return heal_active[0]||heal_active[1]
    ?frontier_terminal_heal_means(cap_a,cap_b,mode)
    :frontier_terminal_means(cap_a,cap_b,mode);
}
