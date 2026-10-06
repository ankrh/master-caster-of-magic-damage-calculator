// Boundary: the module's interface header and its input region. JavaScript packs the NativeUnit
// and NativeContext structs (dosNativeInputImage, Calculator/dos_native.js) and copies them into
// the region native_input_reserve returns (dosNativeInputLoad). The header, native/dos_native.h,
// is generated from the JavaScript declarations by tools/build_native.js: the structs, the
// statuses, the engine constants and flag words the module reads, the admission's codes, the
// shared routines' record words and area, and the trace's vocabulary.
// Part of the engine module; included by native/engine.c, not compiled alone.
#include "dos_native.h"

__attribute__((export_name("native_input_layout")))
uint32_t native_input_layout(void){return NATIVE_INPUT_LAYOUT;}

// Grows linear memory to hold its first `end` bytes; 0 where it cannot.
static int memory_cover(uint64_t end){
  uint64_t available=(uint64_t)__builtin_wasm_memory_size(0)*65536;
  if(end<=available)return 1;
  if(end>UINT32_MAX)return 0;
  uint64_t pages=(end-available+65535)/65536;
  return __builtin_wasm_memory_grow(0,(uint32_t)pages)!=(__SIZE_TYPE__)-1;
}

// The input region, [input_start, input_end), from the heap base. The solver's arena follows it
// (native/arena.c).
extern unsigned char __heap_base;
static uint32_t input_start,input_end;

// Reserves `bytes` of input and returns where they start, or 0 where memory cannot hold them. A
// reservation replaces the one before it; dosNativeInputLoad makes one per load.
__attribute__((export_name("native_input_reserve")))
int32_t native_input_reserve(uint32_t bytes){
  uint64_t start=((uint64_t)(uintptr_t)&__heap_base+7)&~7ull;
  input_start=input_end=(uint32_t)start;
  if(!memory_cover(start+bytes))return 0;
  input_end=(uint32_t)(start+bytes);
  return (int32_t)start;
}

// The struct of `size` bytes at `pointer`, or 0 where it does not lie aligned in the input region.
static const void *native_input_at(int32_t pointer,uint32_t size){
  uint32_t at=(uint32_t)pointer;
  if(at<input_start||(at&3u)||at>input_end||size>input_end-at)return 0;
  return (const void *)(uintptr_t)at;
}
