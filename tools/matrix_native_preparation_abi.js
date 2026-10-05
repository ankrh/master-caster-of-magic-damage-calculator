// INSTRUMENT: developers read this candidate numeric preparation ABI and query/plan census before porting MoM 1.31 matchup work to WASM.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const setting = process.argv[2] || 'default';
const mode = process.argv[3] || 'melee';
const includeSchema = process.argv.includes('--schema');
if (!['default', 'haste', 'mixed'].includes(setting) || !['melee', 'ranged'].includes(mode)) {
  throw Error('Usage: node tools/matrix_native_preparation_abi.js [default|haste|mixed] [melee|ranged]');
}

async function main() {
  const server = http.createServer((request, response) => {
    const url = request.url.split('?')[0];
    const filename = path.resolve(root, '.' + decodeURIComponent(url === '/' ? '/index.html' : url));
    if (!filename.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
    fs.readFile(filename, (error, data) => {
      if (error) { response.writeHead(404).end(); return; }
      response.setHeader('Content-Type', filename.endsWith('.js') ? 'application/javascript'
        : filename.endsWith('.css') ? 'text/css' : filename.endsWith('.wasm') ? 'application/wasm' : 'text/html');
      response.end(data);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    const output = await page.evaluate(async ({ setting, mode, includeSchema }) => {
      document.getElementById('gameVersion').value = 'mom_1.31';
      document.getElementById('gameVersion').dispatchEvent(new Event('change'));
      ensureMatrixPropertyStateLoaded();
      if (mode === 'ranged') {
        matrixPropertyState.global = matrixPropertyState.global.filter(row => row.key !== 'rangedDist');
        matrixPropertyState.global.push({ key: 'rangedDist', enabled: true, value: 2 });
      }
      const effects = setting === 'mixed'
        ? { a: ['haste', 'flameBlade'], b: ['bless', 'stoneSkin'] }
        : { a: setting === 'default' ? [] : [setting], b: setting === 'default' ? [] : [setting] };
      for (const side of ['a', 'b']) for (const key of effects[side]) {
        const def = abilityUiDefs().find(d => d.source === 'enchantment' && d.key === key);
        if (!def) throw Error('Unknown matrix mark ' + key);
        matrixPropertyState[side].push({ key: def.uiKey, enabled: true, value: true });
      }
      const selectedA = selectedMatrixUnitRow('a');
      const selectedB = selectedMatrixUnitRow('b');
      const attackerCandidates = [...predefinedMatrixUnitRows('a', matrixEnchantmentRows('a')), selectedA];
      const defenders = [...predefinedMatrixUnitRows('b', matrixEnchantmentRows('b')), selectedB];
      const globals = matrixGlobalsForSide('a', mode, 'mom_1.31');
      const context = dosCreatePreparationContext(selectedA.state, selectedB.state, globals);
      const prepare = (rows, side) => rows.map(row => dosPrepareUnit(row.state, side, context));
      const aCandidates = prepare(attackerCandidates, 'a');
      const bRows = prepare(defenders, 'b');
      const aRows = mode === 'ranged' ? aCandidates.filter((prepared, index) =>
        attackerCandidates[index] === selectedA || !prepared.supported
        || (dosConventionalRangedType(prepared.battle.ranged_type) && prepared.battle.ranged > 0))
        : aCandidates;

      const instantiateStart = performance.now();
      const module = await WebAssembly.instantiate(
        await (await fetch('Calculator/combat_wasm_frontier.wasm')).arrayBuffer(),
        { env: { frontier_clock_now: () => performance.now() } });
      const instantiateMs = performance.now() - instantiateStart;
      const wasm = module.instance.exports;
      const packingStart = performance.now();
      const transport = dosNativeAbiTransport(aRows, bRows, context, wasm);
      const packingMs = performance.now() - packingStart;
      const schema = transport.unitSchema, contextSchema = transport.contextSchema;
      const projected = { a: aRows.map(dosNativeAbiUnitValues),
        b: bRows.map(dosNativeAbiUnitValues) };
      const contextValues = dosNativeAbiSharedValues(projected, context);
      let pointer = wasm.abi_heap_base() + transport.bytes;
      let roundTripErrors = 0, rowsPacked = 0;
      const verify = (values, names, getter, at) => {
        const packed = dosNativeAbiPack(names, values);
        for (let k = 0; k < names.length; k++) {
          const expected = values.has(names[k]) ? values.get(names[k]) : undefined;
          const js = dosNativeAbiRead(packed, k);
          const native = getter(at, k);
          const flags = Number(native >> 32n);
          if (flags === 2) throw Error('Native ABI rejected ' + names[k]);
          const low = Number(BigInt.asUintN(32, native));
          const actual = flags === 0 ? undefined : flags === 4 ? null
            : flags === 3 ? low | 0 : low;
          if (expected !== js || expected !== actual) roundTripErrors++;
        }
      };
      verify(contextValues, contextSchema, wasm.abi_context_get, transport.contextPointer);
      for (const side of ['a', 'b']) for (let i = 0; i < projected[side].length; i++) {
        const values = projected[side][i];
        if (!values) continue;
        rowsPacked++;
        verify(values, schema, wasm.abi_unit_get, transport.unitPointers[side][i]);
      }
      if (roundTripErrors) throw Error('Native ABI value mismatch: ' + roundTripErrors);
      const matrixBytes = transport.bytes;
      const matrixMemoryBytes = wasm.memory.buffer.byteLength;
      const t0 = performance.now();
      const tags = {}, reasons = new Map();
      let queryMs = 0, planMs = 0, supported = 0, unsupported = 0;
      for (const a of aRows) for (const b of bRows) {
        const q0 = performance.now();
        const pair = portResolvePrepared({ a, b }, { matrixMeans: true });
        queryMs += performance.now() - q0;
        if (!pair.supported) {
          unsupported++;
          for (const reason of pair.unsupported) reasons.set(reason, (reasons.get(reason) || 0) + 1);
          continue;
        }
        supported++;
        const p0 = performance.now();
        const plan = compileCompactFrontierPlan(pair.a, pair.b, 'mom_1.31');
        planMs += performance.now() - p0;
        tags[plan.tag] = (tags[plan.tag] || 0) + 1;
        if (pair.a.dos.refusal) {
          const reason = pair.a.dos.refusal.site || pair.a.dos.refusal.test;
          reasons.set(reason, (reasons.get(reason) || 0) + 1);
        }
      }
      const targeted = [];
      for (const name of ['stoningGazeBasic', 'lifeStealBasic',
        'firstStrikeKillsBeforeCounter', 'firstStrikeCountIgnoresFrontFigureMoM131',
        'heroismCustomAttackerMoM131', 'casterCustomMagicRangedMoM131',
        'cityWallGateMelee131', 'hiddenWallCrusher131', 'navalCityRefused131',
        'invisibleRangedRefusedMoM131', 'wallOfFireLifeStealHealMoM131']) {
        const fixture = PRESETS[name];
        if (!fixture) throw Error('Missing targeted fixture ' + name);
        const cards = presetToCardState(name, structuredClone(fixture),
          { version: 'mom_1.31', origin: 'authored' });
        const prepared = portPrepareCards(cards.a, cards.b, cards.globals);
        const item = { name, preparation: [prepared.a.supported, prepared.b.supported] };
        if (prepared.a.supported && prepared.b.supported) {
          const left = dosNativeAbiUnitValues(prepared.a), right = dosNativeAbiUnitValues(prepared.b);
          const targetedContext = dosNativeAbiSharedValues({ a: [left], b: [right] },
            prepared.a.context);
          item.numericFields = [left.size, right.size];
          item.extraPaths = [...new Set([...left.keys(), ...right.keys()])]
            .filter(name => !schema.includes(name));
          item.extraContextPaths = [...targetedContext.keys()]
            .filter(name => !contextSchema.includes(name));
          const targetedSchema = dosNativeAbiSchema([left, right]);
          const targetedContextSchema = dosNativeAbiSchema([targetedContext]);
          const verifyTarget = (values, names, getter) => {
            const at = pointer;
            pointer = dosNativeAbiWriteWasm(wasm, dosNativeAbiPack(names, values), pointer);
            verify(values, names, getter, at);
          };
          verifyTarget(left, targetedSchema, wasm.abi_unit_get);
          verifyTarget(right, targetedSchema, wasm.abi_unit_get);
          verifyTarget(targetedContext, targetedContextSchema, wasm.abi_context_get);
          const pair = portResolvePrepared(prepared, { matrixMeans: true });
          item.supported = pair.supported;
          item.tag = pair.supported
            ? compileCompactFrontierPlan(pair.a, pair.b, 'mom_1.31').tag : null;
          item.reason = pair.supported ? pair.a.dos.refusal?.site || null : pair.unsupported;
        }
        targeted.push(item);
      }
      if (roundTripErrors) throw Error('Native ABI targeted value mismatch: ' + roundTripErrors);
      return { setting, mode, attackers: aRows.length, defenders: bRows.length,
        cells: aRows.length * bRows.length, supported, unsupported, tags,
        candidateAbi: { version: DOS_NATIVE_ABI_VERSION, scalarFields: schema.length,
          contextFields: contextSchema.length, bytesPerPreparedRow:
            dosNativeAbiPack(schema, projected.a.find(Boolean)).byteLength,
          rowsPacked, totalBytes: matrixBytes, roundTripErrors, packingMs,
          instantiateMs, wasmMemoryBytes: matrixMemoryBytes,
          sharedBattlefieldFields: contextSchema.filter(name =>
            name.startsWith('frame.battlefield.')).length,
          ...(includeSchema ? { schema, contextSchema } : {}) },
        timing: { elapsedMs: performance.now() - t0, queryMs, planMs,
          queryUsPerCell: queryMs * 1000 / (aRows.length * bRows.length),
          planUsPerSupportedCell: supported ? planMs * 1000 / supported : null },
        reasons: [...reasons].sort((a, b) => b[1] - a[1]).slice(0, 12), targeted };
    }, { setting, mode, includeSchema });
    console.log(JSON.stringify(output, null, 2));
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
