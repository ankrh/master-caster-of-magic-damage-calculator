// Build-only maintenance script. The shipped page loads the checked-in binary directly.
'use strict';
const fs=require('fs'),os=require('os'),path=require('path');
const {spawnSync}=require('child_process');
const compiler=process.env.WASM_CC;
if(!compiler)throw Error('Set WASM_CC to Zig or Clang with wasm32 support');
const root=path.resolve(__dirname,'..');
const source=path.join(__dirname,'matrix_wasm_frontier_state.c');
const target=path.join(root,'Calculator','combat_wasm_frontier.wasm');
// The linker embeds the output basename in the wasm name section.
const output=path.join(os.tmpdir(),'matrix-wasm-frontier-benchmark.wasm');
const zig=/^zig(?:\.exe)?$/i.test(path.basename(compiler));
const args=[...(zig?['cc']:[]),'-target','wasm32-freestanding','-O3',
  '-nostdlib','-Wl,--no-entry','-Wl,--export-memory',source,'-o',output];
const result=spawnSync(compiler,args,{encoding:'utf8',windowsHide:true});
if(result.error||result.status!==0)throw Error(result.error?.message||result.stderr);
const compiled=fs.readFileSync(output);
if(process.argv.includes('--check')){
  if(!fs.existsSync(target)||!compiled.equals(fs.readFileSync(target)))
    throw Error('Checked-in matrix WASM binary differs from the C source and compiler');
}else fs.writeFileSync(target,compiled);
console.log(JSON.stringify({target,bytes:compiled.length,check:process.argv.includes('--check'),
  compiler:compiler,args}));
