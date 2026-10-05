// Packed-row boundary: the reader of the rows and context the JavaScript ABI packs.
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
__attribute__((export_name("abi_unit_get")))
int64_t abi_unit_get(int32_t pointer,int32_t index){return abi_read(pointer,index);}
__attribute__((export_name("abi_context_get")))
int64_t abi_context_get(int32_t pointer,int32_t index){return abi_read(pointer,index);}
