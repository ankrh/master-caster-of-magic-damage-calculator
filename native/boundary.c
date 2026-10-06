// Input boundary: the NativeUnit and NativeContext structs JavaScript packs
// (dosNativeTransport, Calculator/dos_matrix_native_abi.js) from its input base on. Their C
// declaration, native/matrix_input.h, is generated from the same field lists by
// tools/build_native.js.
// Part of the matrix module; included by native/matrix.c, not compiled alone.
#include "matrix_input.h"

extern unsigned char __heap_base;
__attribute__((export_name("native_input_base")))
int32_t native_input_base(void){return (int32_t)(uintptr_t)&__heap_base;}
__attribute__((export_name("native_input_layout")))
uint32_t native_input_layout(void){return NATIVE_INPUT_LAYOUT;}

// The struct of `size` bytes at `pointer`, or 0 where it does not lie aligned between the input
// base and the end of memory.
static const void *native_input_at(int32_t pointer,uint32_t size){
  uint32_t memory_bytes=(uint32_t)__builtin_wasm_memory_size(0)*65536u;
  uint32_t at=(uint32_t)pointer;
  if(at<(uint32_t)(uintptr_t)&__heap_base||(at&3u)||at>memory_bytes||size>memory_bytes-at)
    return 0;
  return (const void *)(uintptr_t)at;
}
