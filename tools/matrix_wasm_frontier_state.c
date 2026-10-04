// INSTRUMENT: native cell-state primitive port for the F629 WASM exact-frontier study.
#include <stdint.h>

// record damage[3], front damage, figures, extra hits, hits, pending[3].
static int64_t cell[10];
static int64_t applied[7];

static int64_t word(int64_t value) {
  uint16_t bits = (uint16_t)value;
  return (int16_t)bits;
}

__attribute__((export_name("cell_set")))
void cell_set(int32_t index, int64_t value) {
  if (index >= 0 && index < 10) cell[index] = value;
}

__attribute__((export_name("cell_get")))
int64_t cell_get(int32_t index) {
  return index >= 0 && index < 10 ? cell[index] : 0;
}

__attribute__((export_name("applied_get")))
int64_t applied_get(int32_t index) {
  return index >= 0 && index < 7 ? applied[index] : 0;
}

// The three category additions narrow separately at the attack's word stores.
__attribute__((export_name("cell_book")))
void cell_book(int64_t normal, int64_t undead, int64_t irreversible) {
  cell[7] = word(cell[7] + normal);
  cell[8] = word(cell[8] + undead);
  cell[9] = word(cell[9] + irreversible);
}

// 0 succeeds; 1 reaches the native signed division by zero.
__attribute__((export_name("cell_apply")))
int32_t cell_apply(void) {
  for (int i = 0; i < 7; i++) applied[i] = cell[i];
  int64_t total = word(word(word(cell[7] + cell[8]) + cell[9]));
  if (total <= 0 || cell[4] <= 0) return 0;
  for (int i = 0; i < 3; i++) {
    int64_t sum_word = word(cell[i] + cell[7+i]);
    applied[i] = sum_word > 200 ? 200 : (uint8_t)(cell[i] + cell[7+i]);
  }
  total = word(total + cell[3]);
  if (total > 0) {
    if (cell[6] == 0) return 1;
    int64_t killed = total / cell[6];
    if (killed > cell[4]) killed = cell[4];
    applied[4] = (int8_t)(cell[4] - killed);
    applied[3] = total % cell[6];
  }
  if (applied[4] <= 0) applied[4] = 0;
  return 0;
}

// 0 succeeds; 1 reaches the native signed division by zero.
__attribute__((export_name("cell_first_figures")))
int32_t cell_first_figures(void) {
  if (cell[6] == 0) return 1;
  int64_t lost = 0;
  for (int i = 7; i < 10; i++) lost = word(lost + cell[i] / cell[6]);
  applied[4] = word(cell[4] - lost);
  return 0;
}

// Life Steal calls Battle_Unit_Heal with temp_hits=1. This ports its direct
// category, figure restoration and surplus-HP stores. The constructor and
// battlefield recalculation continuation remain outside this primitive.
// 0 succeeds; 1 has invalid Max_Figures; 2 cannot restore through zero hits.
__attribute__((export_name("cell_heal_direct")))
int32_t cell_heal_direct(int64_t amount, int64_t max_figures, int64_t base_hits) {
  if(amount<0||max_figures<=0)return 1;
  int64_t regular=(uint8_t)cell[0]-amount;
  int64_t undead=(uint8_t)cell[1];
  if(regular<0){undead+=regular;regular=0;if(undead<0)undead=0;}
  cell[0]=(uint8_t)regular;
  cell[1]=(uint8_t)undead;
  cell[2]=(uint8_t)cell[2];
  int64_t top=0;
  cell[3]-=amount;
  if(cell[3]<0){
    top=cell[3];cell[3]=0;
    while(top<0&&max_figures>cell[4]){
      if(cell[6]<=0)return 2;
      cell[4]=(int8_t)(cell[4]+1);
      top+=cell[6];
    }
    if(top>0)cell[3]=top;
  }
  if(top<0)top=-top;
  if(max_figures<=top){
    cell[5]+=top/max_figures;
  }
  cell[6]=base_hits+cell[5];
  return 0;
}
