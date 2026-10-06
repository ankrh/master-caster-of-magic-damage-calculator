// The row driver: every step and terminal pass is one run over the current frontier's rows.
// Part of the engine module; included by native/engine.c, not compiled alone.
// A switch over the step kind, rather than a transition function pointer, keeps each step's
// parameters in the one typed FrontierStep and its checks beside its row.

static int step_builds_frontier(StepKind kind){return kind<STEP_DIRECT;}

static int fear_valid(const FrontierFear *fear){
  return fear->active>=0&&fear->active<=1&&__builtin_isfinite(fear->probability)&&
    fear->probability>=0&&fear->probability<=1;
}
// The step's own descriptor checks, made before any row.
static SolveStatus step_check(const FrontierStep *s){
  int sides=s->source>=0&&s->source<=1&&s->target>=0&&s->target<=1&&s->source!=s->target;
  int terminal=s->cap[0]>=0&&s->cap[1]>=0&&s->mode>=0&&s->mode<=2;
  switch(s->kind){
    case STEP_ATTACK:return sides?SOLVE_OK:SOLVE_INVALID_DESCRIPTOR;
    case STEP_AREA:
      return s->target>=0&&s->target<=1&&s->immediate>=0&&s->immediate<=1
        ?SOLVE_OK:SOLVE_INVALID_DESCRIPTOR;
    case STEP_FIRST_STRIKE:
      return !s->phase->attack.haste&&fear_valid(s->fear)?SOLVE_OK:SOLVE_INVALID_DESCRIPTOR;
    case STEP_GAZE:{
      const FrontierKill *k=&s->phase->kill;
      return sides&&__builtin_isfinite(k->kill_fail)&&k->kill_fail>=0&&k->kill_fail<=1&&
        __builtin_isfinite(k->death_fail)&&k->death_fail>=0&&k->death_fail<=1&&
        k->doom_strength>=0&&k->kill_hp>0&&k->kill_kind>=0&&k->kill_kind<=2&&
        !s->phase->attack.haste?SOLVE_OK:SOLVE_INVALID_DESCRIPTOR;
    }
    case STEP_DIRECT:
      return s->cap[0]>=0&&s->cap[1]>=0?SOLVE_OK:SOLVE_INVALID_DESCRIPTOR;
    case STEP_EXCHANGE:
      return terminal&&fear_valid(s->fear)?SOLVE_OK:SOLVE_INVALID_DESCRIPTOR;
    case STEP_HEALING_EXCHANGE:
      for(int side=0;side<2;side++)
        if(s->strike[side]->heal.active<0||s->strike[side]->heal.active>1)
          return SOLVE_INVALID_DESCRIPTOR;
      return terminal&&fear_valid(s->fear)?SOLVE_OK:SOLVE_INVALID_DESCRIPTOR;
  }
  return SOLVE_INVALID_DESCRIPTOR;
}

// Runs the step `s` over the current bank's rows, polling the deadline every 32 rows. A step that
// builds a frontier builds it in the other bank and makes it current once its mass checks; a
// terminal pass writes the two means to s->mean, or on a card run its distributions to the card
// sink, which readies each row first (card_row). No partial result is published after a nonzero
// status.
static SolveStatus frontier_run(const FrontierStep *s){
  SolveStatus status=step_check(s);
  if(status)return status;
  int src=frontier.current,dst=1-src,builds=step_builds_frontier(s->kind);
  if(builds){if((status=frontier_begin(dst)))return status;}
  else s->mean[0]=s->mean[1]=0;
  double mass[2]={0,0};
  for(int n=0;n<frontier.row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return SOLVE_DEADLINE;
    const FrontierRow *row=&frontier.rows[src].at[n];
    if(frontier.card&&(status=card_row(row)))return status;
    switch(s->kind){
      case STEP_ATTACK:status=attack_row(s,row,src,dst);break;
      case STEP_AREA:status=area_row(s,row,src,dst);break;
      case STEP_FIRST_STRIKE:status=first_strike_row(s,row,src,dst);break;
      case STEP_GAZE:status=gaze_row(s,row,src,dst);break;
      case STEP_DIRECT:status=direct_row(s,row,mass);break;
      case STEP_EXCHANGE:status=exchange_row(s,row);break;
      case STEP_HEALING_EXCHANGE:status=healing_exchange_row(s,row);break;
    }
    if(status)return status;
  }
  if(builds)return frontier_finish(dst);
  if(s->kind==STEP_DIRECT)for(int side=0;side<2;side++)
    if(mass[side]<1-1e-9||mass[side]>1+1e-9)return SOLVE_INVALID_OUTCOME;
  return SOLVE_OK;
}
