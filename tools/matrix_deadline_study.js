// INSTRUMENT: compares full matrix deadlines; read by maintainers selecting the default deadline.
// node tools/matrix_deadline_study.js [comma-separated-ms=10,20,50,100] [repeats=1]
'use strict';
const {spawnSync} = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const limits = (process.argv[2] || '10,20,50,100').split(',').map(Number);
const repeats = Number(process.argv[3] || 1);
if (limits.some(n => !Number.isFinite(n) || n < 0) || !Number.isInteger(repeats) || repeats < 1) throw Error('Invalid study arguments');
const filename = path.join(os.tmpdir(), `matrix-deadlines-${Date.now()}.jsonl`);
console.log('Study log ' + filename);
for (let repeat = 0; repeat < repeats; repeat++) {
  const ordered = repeat % 2 ? [...limits].reverse() : limits;
  for (const deadline of ordered) for (const settings of ['default', 'haste']) {
    const run = spawnSync(process.execPath, [path.join(__dirname,'matrix_profile.js'), 'melee',settings,'cold'], {
      encoding:'utf8', windowsHide:true, maxBuffer:10*1024*1024,
      env:{...process.env,MATRIX_PROFILE_CELLS:'1',MATRIX_PROFILE_DEADLINE_MS:String(deadline)} });
    if (run.error || run.status !== 0) throw Error(run.error?.message || run.stdout + run.stderr);
    const file = /PROFILE file (.+)/.exec(run.stdout)?.[1].trim();
    if (!file) throw Error('Missing profile output');
    const profile = JSON.parse(fs.readFileSync(file)), r = profile.runs[0];
    if (r.incomplete || r.completedCells !== r.cellTimings.length) throw Error('Incomplete profile');
    const cancelled = r.cellTimings.filter(c => c.cancelled);
    const result = {repeat,deadline,settings,file,totalMs:r.totalMs,sampled:r.sampledCells,
      exactMs:r.workerResolveMs,sampleMs:r.workerSampleMs,
      maxAttemptMs:Math.max(...cancelled.map(c => c.resolveMs)),
      cancelled:cancelled.length,cells:r.completedCells};
    fs.appendFileSync(filename,JSON.stringify(result)+'\n');
    console.log(JSON.stringify(result));
  }
}
