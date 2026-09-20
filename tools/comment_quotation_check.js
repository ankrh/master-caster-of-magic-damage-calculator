'use strict';

// Checks quotations in calculator comments against `Reference docs/`, `Unit rosters/` and the
// project contract. Two T8 rounds in a row produced quotation errors in both
// directions, which is what this exists to stop:
//
//   * an invented quotation, attributed to a source that does not contain it; and
//   * a *false* accusation of one, from searching `Reference docs/` alone when the string was
//     in the version-matched helptext under `Unit rosters/`.
//
// A block is the same run of consecutive whole-line comments `comment_citation_census.js`
// defines, joined into one line first, so a quotation that wraps across comment lines is still
// tested whole. Four outcomes:
//
//   * EXACT  — found verbatim.
//   * REFLOW — found only after normalizing whitespace, or rendering HTML/Markdown. The
//     source wraps the sentence, or breaks it across `<span>`s or Markdown links. Genuine, but
//     prefer a shorter span that does not wrap; a reflowed quote is not what the reader will
//     find if they grep for it.
//   * MISSING — found neither way.
//   * PROSE — absent from the corpus and explicitly classified as non-source wording.
//
// `NON_SOURCE_QUOTES` records inspected labels, explanations, and deliberate wording that do
// not purport to quote a source. An unclassified MISSING fails the default command. Quotations
// shorter than `MIN` are skipped, since a short phrase matching everywhere carries no information.
//
// Usage:
//   node tools/comment_quotation_check.js                  every censused source
//   node tools/comment_quotation_check.js stats.js         one source
//   node tools/comment_quotation_check.js --all            include EXACT and classified prose

const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const ROOTS = ['Reference docs', 'Unit rosters'];
const CONTRACT = 'CLAUDE.md';
const MIN = 12;
const SOURCES = require('./comment_citation_census.js').SOURCES;
const NON_SOURCE_QUOTES = require('./comment_quotation_prose.json');
const nonSource = new Set(NON_SOURCE_QUOTES.map(({ file, quote }) => `${file}\0${quote}`));

const norm = (s) => s.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');
// The manuals are HTML and break sentences across `<span>` elements mid-clause, so a genuine
// quotation from one is never a literal substring of the file. Strip tags before the loose
// comparison; entity decoding is limited to the few that appear in quoted prose.
const detag = (s) => norm(s
  .replace(/<[^>]*>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;|&rsquo;/g, "'").replace(/&ldquo;|&rdquo;/g, '"'));
const rendered = (s) => norm(detag(s)
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  .replace(/\*/g, ''));

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function loadCorpus() {
  const corpus = [];
  for (const root of ROOTS) {
    const abs = path.join(repoRoot, root);
    if (!fs.existsSync(abs)) continue;
    for (const file of walk(abs)) {
      let text;
      try { text = fs.readFileSync(file, 'utf8'); } catch { continue; }
      const rel = path.relative(repoRoot, file).split(path.sep).join('/');
      corpus.push({ file: rel, text, norm: norm(text), detag: detag(text), rendered: rendered(text) });
    }
  }
  const contractText = fs.readFileSync(path.join(repoRoot, CONTRACT), 'utf8');
  corpus.push({ file: CONTRACT, text: contractText, norm: norm(contractText),
    detag: detag(contractText), rendered: rendered(contractText) });
  return corpus;
}

// The census's block definition, flattened: consecutive whole-line comments, `//` stripped.
function commentBlocks(file) {
  const lines = fs.readFileSync(path.join(repoRoot, 'Calculator', file), 'utf8').split(/\r?\n/);
  const blocks = [];
  let cur = null;
  let inBlockComment = false;
  const close = () => { if (cur) { blocks.push(cur); cur = null; } };
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    let isComment = false;
    if (inBlockComment) { isComment = true; if (t.includes('*/')) inBlockComment = false; }
    else if (t.startsWith('//')) isComment = true;
    else if (t.startsWith('/*')) { isComment = true; if (!t.includes('*/')) inBlockComment = true; }
    if (!isComment) { close(); continue; }
    if (!cur) cur = { start: i + 1, parts: [] };
    cur.parts.push(t.replace(/^(?:\/\/|\/\*|\*)\s?/, ''));
  }
  close();
  return blocks.map((b) => ({ start: b.start, text: b.parts.join(' ') }));
}

// Straight and typographic pairs alike; a lone apostrophe is not a quotation.
const QUOTED = /"([^"]+)"|\u201C([^\u201D]+)\u201D/g;

function quotations(file) {
  const found = [];
  for (const block of commentBlocks(file)) {
    QUOTED.lastIndex = 0;
    let m;
    while ((m = QUOTED.exec(block.text)) !== null) {
      const q = (m[1] || m[2]).trim();
      if (q.length >= MIN) found.push({ file, line: block.start, quote: q });
    }
  }
  return found;
}

function main() {
  const args = process.argv.slice(2);
  const showAll = args.includes('--all');
  const unsupported = args.filter((a) => a.startsWith('--') && a !== '--all');
  if (unsupported.length) throw new Error(`unknown option: ${unsupported.join(', ')}`);
  const only = args.filter((a) => !a.startsWith('--'));
  const unknown = only.filter((f) => !SOURCES.includes(f));
  if (unknown.length) throw new Error(`not a censused source: ${unknown.join(', ')}`);
  const files = only.length ? only : SOURCES;

  const corpus = loadCorpus();
  const tally = { EXACT: 0, REFLOW: 0, PROSE: 0, MISSING: 0 };
  const observedProse = new Set();
  for (const file of files) {
    for (const { line, quote } of quotations(file)) {
      const exact = corpus.find((c) => c.text.includes(quote));
      const loose = exact || corpus.find((c) => c.norm.includes(norm(quote)))
        || corpus.find((c) => c.detag.includes(detag(quote)))
        || corpus.find((c) => c.rendered.includes(rendered(quote)));
      const verdict = exact ? 'EXACT' : loose ? 'REFLOW'
        : nonSource.has(`${file}\0${quote}`) ? 'PROSE' : 'MISSING';
      if (verdict === 'PROSE') observedProse.add(`${file}\0${quote}`);
      tally[verdict]++;
      if ((verdict === 'EXACT' || verdict === 'PROSE') && !showAll) continue;
      console.log(`${verdict.padEnd(7)} ${file}:${line}  "${quote.slice(0, 88)}"`);
      if (loose) console.log(`        -> ${loose.file}`);
    }
  }
  console.log(`\n${corpus.length} source files searched under ${ROOTS.join(', ')} and ${CONTRACT}`);
  console.log(`${tally.EXACT} exact, ${tally.REFLOW} reflowed, ${tally.PROSE} prose, ${tally.MISSING} missing`);
  if (!only.length) {
    const stale = [...nonSource].filter(key => !observedProse.has(key));
    for (const key of stale) console.log(`STALE   ${key.replace('\0', ':')}  classified prose no longer missing`);
    if (stale.length) process.exitCode = 1;
  }
  if (tally.MISSING > 0) process.exitCode = 1;
}

if (require.main === module) main();
module.exports = { quotations, loadCorpus, commentBlocks };
