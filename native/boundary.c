// Packed-row boundary: the reader of the rows, context and field index tables the JavaScript ABI
// packs (Calculator/dos_matrix_native_abi.js).
// Part of the matrix module; included by native/matrix.c, not compiled alone.
extern unsigned char __heap_base;
__attribute__((export_name("abi_heap_base")))
int32_t abi_heap_base(void){return (int32_t)(uintptr_t)&__heap_base;}

// ABI v1: count, bitmap-word count, presence, negative and null bitmaps, value words.
// High 32 return bits: 0 absent, 1 unsigned, 2 invalid, 3 signed, 4 null.
// Low 32 bits carry the value. A negative bitmap bit makes those bits signed.
static int64_t abi_read(int32_t pointer,int32_t index){
  uint32_t memory_bytes=(uint32_t)__builtin_wasm_memory_size(0)*65536u;
  if(pointer<0||(pointer&3)||index<0||(uint32_t)pointer>memory_bytes-8u)
    return (int64_t)2<<32;
  const uint32_t *row=(const uint32_t *)(uintptr_t)pointer;
  uint32_t count=row[0],bitmap_words=row[1];
  if(count>65536u||bitmap_words!=(count+31u)/32u||(uint32_t)index>=count)
    return (int64_t)2<<32;
  uint32_t bytes=(2u+bitmap_words*3u+count)*4u;
  if(bytes>memory_bytes-(uint32_t)pointer)return (int64_t)2<<32;
  uint32_t word=(uint32_t)index>>5,mask=1u<<((uint32_t)index&31u);
  if(!(row[2u+word]&mask))return 0;
  if(row[2u+bitmap_words*2u+word]&mask)return (int64_t)4<<32;
  uint32_t bits=row[2u+bitmap_words*3u+(uint32_t)index];
  uint32_t negative=(row[2u+bitmap_words+word]&mask)?1u:0u;
  return ((int64_t)(1u|negative<<1)<<32)|bits;
}

// One field of a unit row through an index table: the table holds, per field, its index in
// the unit schema and in the shared context schema (-1 where absent). A field absent from the
// unit row is read from the context.
static int32_t abi_field(int32_t unit,int32_t context,const int32_t *indexes,int field){
  int32_t ui=indexes[2*field],ci=indexes[2*field+1];
  int64_t v=ui>=0?abi_read(unit,ui):0;
  if((v>>32)==0 && ci>=0)v=abi_read(context,ci);
  return (v>>32)==3?(int32_t)v:(v>>32)==1?(int32_t)(uint32_t)v:0;
}

// The packed input of one matrix: the shared context row and the three field index tables
// (dosNativeClickIndexTable, dosNativePlanIndexTable, dosNativeSpecialCallIndexTable).
typedef struct {
  int32_t context;
  const int32_t *click,*seed,*call;
} MatrixInput;
static int32_t click_read(const MatrixInput *in,int32_t unit,int field){
  return abi_field(unit,in->context,in->click,field);
}
static int32_t seed_read(const MatrixInput *in,int32_t unit,int field){
  return abi_field(unit,in->context,in->seed,field);
}
static int32_t call_read(const MatrixInput *in,int32_t unit,int field){
  return abi_field(unit,in->context,in->call,field);
}

// A combat grid square.
typedef struct { int32_t cgx,cgy; } Square;
