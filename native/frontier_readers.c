// Readers of the current frontier's rows and damage histograms.
// Part of the matrix module; included by native/matrix.c, not compiled alone.
__attribute__((export_name("frontier_count")))
int32_t frontier_count(void){return frontier_row_count[frontier_current];}
__attribute__((export_name("frontier_hist_count")))
int32_t frontier_hist_count_get(void){return frontier_hist_count[frontier_current];}
__attribute__((export_name("frontier_state_get")))
int64_t frontier_state_get(int32_t row,int32_t side,int32_t index){
  if(row<0||row>=frontier_row_count[frontier_current]||side<0||side>1||index<0||index>=10)return 0;
  return frontier_rows[frontier_current][row].side[side][index];
}
__attribute__((export_name("frontier_hist_head")))
int32_t frontier_hist_head(int32_t row,int32_t side){
  if(row<0||row>=frontier_row_count[frontier_current]||side<0||side>1)return 0;
  return frontier_rows[frontier_current][row].hist_head[side];
}
__attribute__((export_name("frontier_hist_next")))
int32_t frontier_hist_next(int32_t index){return index>0&&index<=frontier_hist_count[frontier_current]
  ?frontier_hist[frontier_current][index].next:0;}
__attribute__((export_name("frontier_hist_damage")))
int64_t frontier_hist_damage(int32_t index){return index>0&&index<=frontier_hist_count[frontier_current]
  ?frontier_hist[frontier_current][index].damage:0;}
__attribute__((export_name("frontier_hist_mass")))
double frontier_hist_mass(int32_t index){return index>0&&index<=frontier_hist_count[frontier_current]
  ?frontier_hist[frontier_current][index].mass:0;}
