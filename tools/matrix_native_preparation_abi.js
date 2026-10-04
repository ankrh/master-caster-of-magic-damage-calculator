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
    const output = await page.evaluate(({ setting, mode, includeSchema }) => {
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

      // Record field paths are a candidate numeric ABI. It is generated from the prepared
      // records, not a maintained second copy of DOS_LAYOUTS. Non-numeric paths are reported
      // so a native port must account for them explicitly before adopting this transport.
      const numeric = new Map(), other = new Map();
      function walk(value, prefix) {
        if (value === null || value === undefined) return;
        if (typeof value === 'number' || typeof value === 'boolean') {
          const number = Number(value);
          if (!Number.isSafeInteger(number)) throw Error(prefix + ' cannot be an exact integer ABI value');
          numeric.set(prefix, number);
        } else if (Array.isArray(value) || ArrayBuffer.isView(value)) {
          for (let i = 0; i < value.length; i++) walk(value[i], `${prefix}[${i}]`);
        } else if (typeof value === 'object') {
          for (const key of Object.keys(value).sort()) walk(value[key], `${prefix}.${key}`);
        } else other.set(prefix, String(value));
      }
      function project(prepared) {
        numeric.clear(); other.clear();
        for (const key of ['battle', 'unit', 'row']) walk(prepared[key], key);
        walk(prepared.entry?.battle, 'entry.battle');
        walk(prepared.entry?.unit, 'entry.unit');
        return { numeric: new Map(numeric), other: new Map(other) };
      }
      const fieldNames = new Set(), nonNumeric = new Map();
      const projected = { a: [], b: [] };
      let maxAbs = 0;
      for (const [side, rows] of [['a', aRows], ['b', bRows]]) for (const prepared of rows) {
        if (!prepared.supported) { projected[side].push(null); continue; }
        const data = project(prepared);
        projected[side].push(data.numeric);
        for (const [name, value] of data.numeric) {
          fieldNames.add(name);
          maxAbs = Math.max(maxAbs, Math.abs(value));
        }
        for (const [name, value] of data.other) {
          const entry = nonNumeric.get(name) || new Set();
          entry.add(value); nonNumeric.set(name, entry);
        }
      }
      const schema = [...fieldNames].sort();
      const missing = new Map();
      for (const [side, rows] of [['a', projected.a], ['b', projected.b]]) for (const row of rows) {
        if (!row) continue;
        for (const name of schema) if (!row.has(name)) missing.set(name, (missing.get(name) || 0) + 1);
      }
      // Float64 preserves every JavaScript safe integer; a packed native record can later
      // narrow fields by DOS layout width once the C consumer declares each one.
      const packed = side => projected[side].map(row => row && Float64Array.from(
        schema.map(name => row.get(name) ?? 0)));
      const arrays = { a: packed('a'), b: packed('b') };
      let roundTripErrors = 0, rowsPacked = 0;
      for (const side of ['a', 'b']) for (let i = 0; i < arrays[side].length; i++) {
        const array = arrays[side][i], row = projected[side][i];
        if (!array) continue;
        rowsPacked++;
        for (let k = 0; k < schema.length; k++) if (row.has(schema[k]) && array[k] !== row.get(schema[k])) {
          roundTripErrors++;
        }
      }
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
        'firstStrikeKillsBeforeCounter', 'firstStrikeCountIgnoresFrontFigureMoM131']) {
        const fixture = PRESETS[name];
        if (!fixture) throw Error('Missing targeted fixture ' + name);
        const cards = presetToCardState(name, structuredClone(fixture),
          { version: 'mom_1.31', origin: 'authored' });
        const prepared = portPrepareCards(cards.a, cards.b, cards.globals);
        const item = { name, preparation: [prepared.a.supported, prepared.b.supported] };
        if (prepared.a.supported && prepared.b.supported) {
          const left = project(prepared.a).numeric, right = project(prepared.b).numeric;
          item.numericFields = [left.size, right.size];
          item.extraPaths = [...new Set([...left.keys(), ...right.keys()])]
            .filter(name => !fieldNames.has(name));
          const pair = portResolvePrepared(prepared, { matrixMeans: true });
          item.supported = pair.supported;
          item.tag = pair.supported
            ? compileCompactFrontierPlan(pair.a, pair.b, 'mom_1.31').tag : null;
          item.reason = pair.supported ? pair.a.dos.refusal?.site || null : pair.unsupported;
        }
        targeted.push(item);
      }
      return { setting, mode, attackers: aRows.length, defenders: bRows.length,
        cells: aRows.length * bRows.length, supported, unsupported, tags,
        candidateAbi: { scalarFields: schema.length, bytesPerPreparedRow: schema.length * 8,
          rowsPacked, totalBytes: rowsPacked * schema.length * 8, maxAbs, roundTripErrors,
          projectedRoots: ['battle', 'unit', 'row', 'entry.battle', 'entry.unit'],
          excludedPreparedKeys: Object.keys(aRows.find(row => row.supported) || {}).filter(
            key => !['battle', 'unit', 'row', 'entry'].includes(key)),
          ...(includeSchema ? { schema } : {}),
          missingFields: [...missing].map(([name, count]) => ({ name, count })),
          nonNumericFields: [...nonNumeric].map(([name, values]) => ({ name, values: [...values].slice(0, 8) })) },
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
