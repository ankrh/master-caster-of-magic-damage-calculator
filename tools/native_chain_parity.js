// scaffolding — delete when F658 closes
//
// The click's value chains from the native module's trace (dosNativeClickChains,
// Calculator/dos_native.js) against the chains the JavaScript port publishes (dosAttackParameters,
// Calculator/dos_run.js), over every supported MoM 1.31 fixture: for each attack call made, its
// defense chain, its resistance chains in query order and its Immolation defense chain; the Wall
// of Fire call's defense chain; and the attacker's Cause Fear resistance chain. Each chain is
// compared whole: base, every entry's site, routine stack, call serials and values, and result.
// The JavaScript port also publishes a Cause Fear check of the defender on the attacker, which
// MoM 1.31's BU_AttackTarget never calls (131:0x996CA, 0x997FB, 0x998D6); those are counted.
// Run: node tools/native_chain_parity.js
'use strict';
const vm = require('vm');
const { loadPresetContext } = require('./calculator_sources');

const ctx = loadPresetContext();
const outcome = vm.runInContext(`(() => {
  const counts = { fixtures: 0, pending: 0, calls: 0, defense: 0, resistance: 0, immolation: 0,
    wallOfFire: 0, fear: 0, entries: 0, defenderFearJsOnly: 0 };
  const failures = [];
  const text = chain => JSON.stringify(chain === undefined ? null : chain);
  const presetVersions = presetVersionsFromTestTree(TEST_TREE);
  for (const [name, preset] of Object.entries(PRESETS)) {
    const state = presetToCardState(name, preset, { version: 'mom_1.31', presetVersions });
    if (state.globals.version !== 'mom_1.31') continue;
    const prepared = portPrepareCards(state.a, state.b, state.globals, { trace: true });
    const click = portResolvePrepared(prepared);
    if (!click.supported) { counts.pending++; continue; }
    counts.fixtures++;
    const js = click.run.parameters;
    const native = dosNativeClickChains(prepared.a, prepared.b);
    const differ = (what, x, y) => {
      for (const chain of [x].flat()) if (chain && chain.entries) counts.entries += chain.entries.length;
      if (text(x) !== text(y)) failures.push({ name, what, js: x, native: y });
    };
    for (const side of ['a', 'b']) {
      const keys = Object.keys(js[side].calls).filter(key => js[side].calls[key]);
      differ(side + ' calls', keys.sort(), Object.keys(native.calls[side]).sort());
      for (const key of keys) {
        const call = js[side].calls[key];
        const theirs = native.calls[side][key];
        if (!theirs) continue;
        counts.calls++;
        const defense = call.defenseChain ? call.defenseChain.chain : null;
        if (defense) counts.defense++;
        differ(side + '.' + key + ' defense', defense, theirs.defense);
        const rolls = [...(call.gazeKills || []), ...(call.riders || []),
          ...(call.poison ? [call.poison] : [])].map(roll => roll.chain.chain);
        counts.resistance += rolls.length;
        differ(side + '.' + key + ' resistance', rolls, theirs.resistance);
        const immolation = call.immolation && call.immolation.defenseChain
          ? call.immolation.defenseChain.chain : null;
        if (immolation) counts.immolation++;
        differ(side + '.' + key + ' immolation', immolation, theirs.immolation);
      }
    }
    const wall = js.a.wallOfFire && js.a.wallOfFire.defenseChain
      ? js.a.wallOfFire.defenseChain.chain : null;
    if (wall) counts.wallOfFire++;
    differ('wall of fire', wall, native.wallOfFire);
    const fear = js.a.fear && js.a.fear.roll ? js.a.fear.roll.chain.chain : null;
    if (fear) counts.fear++;
    differ('fear', fear, native.fear);
    if (js.b.fear && js.b.fear.roll) counts.defenderFearJsOnly++;
  }
  return { counts, failures };
})()`, ctx);

console.log(JSON.stringify(outcome.counts));
for (const failure of outcome.failures.slice(0, 20)) console.error(JSON.stringify(failure));
if (outcome.failures.length) {
  console.error(`native_chain_parity: ${outcome.failures.length} chain(s) differ.`);
  process.exit(1);
}
if (!outcome.counts.fixtures) {
  console.error('native_chain_parity: no fixture was compared.');
  process.exit(1);
}
console.log('native_chain_parity: every chain the JavaScript port publishes equals the native one.');
