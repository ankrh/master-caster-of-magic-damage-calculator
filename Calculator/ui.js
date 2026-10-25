// --- UI Layer ---
// The page's entry point: result rendering, the renderer of the page state, the one listener of
// the calculator's controls, and the boot (`bootCalculator`), whose call is the one top-level
// statement of the UI layer. index.html owns the file list and load order.

// --- Rendering ---

function formatPct(p) {
  return (p * 100).toFixed(1) + '%';
}

function renderDistPanel(container, title, dist, hp, numFigs, opts) {
  const showSkulls = opts && opts.showSkulls;
  const colHeader = (opts && opts.colHeader) || 'Damage';
  // firstFigRem: HP remaining on the lead figure (accounts for pre-existing damage)
  const firstFigRem = (opts && opts.firstFigRem) || hp;

  const offset = distributionOffset(dist);
  let maxD = dist.length - 1;
  while (maxD > 0 && dist[maxD] < 1e-10) maxD--;

  const expected = expectedDamage(dist);

  // The second moment, carried on the same element as the first and rounded the same way, so the
  // page publishes a spread wherever it publishes a mean. It is not drawn: `data-sd` adds no text
  // and no layout. `runTests` reads it off `panels[i]` — the very element it reads the mean's text
  // from — which is what makes the two numbers provably describe one panel of one render, and
  // `tools/preset_checks.js` computes it from the same `distributionStdDev`.
  const stdDev = distributionStdDev(dist);

  let peakProb = 0;
  for (let d = 0; d <= maxD; d++) {
    if ((dist[d] || 0) > peakProb) peakProb = dist[d];
  }

  // Precompute figure-kill thresholds
  const killThresholds = new Set();
  if (showSkulls && numFigs > 0 && hp > 0) {
    for (let i = 0; i < numFigs; i++) {
      const thresh = i === 0 ? firstFigRem : firstFigRem + i * hp;
      killThresholds.add(thresh);
    }
  }

  // Compute destruction chance (damage >= total remaining HP).
  // opts.pDestroy overrides with a pre-computed cumulative value (used by phase panels).
  // opts.showDestroy === false suppresses the line entirely: a rider panel plots one
  // contributor to its phase's total, and "destroyed" is a property of the total, stated once
  // by the phase panel above it.
  let destroyPct = '';
  if (opts && opts.showDestroy === false) {
    destroyPct = '';
  } else if (opts && opts.pDestroy != null) {
    destroyPct = `<br>${formatPct(opts.pDestroy)} destroyed`;
  } else if (numFigs > 0 && hp > 0) {
    const totalRemHP = firstFigRem + (numFigs - 1) * hp;
    let pDestroy = 0;
    for (let d = Math.max(0, totalRemHP - offset); d < dist.length; d++) pDestroy += dist[d] || 0;
    destroyPct = `<br>${formatPct(pDestroy)} destroyed`;
  }

  const barColor = (opts && opts.barColor) || 'var(--total)';

  let hpPct = '';
  if (numFigs > 0 && hp > 0) {
    const totalRemHP = firstFigRem + (numFigs - 1) * hp;
    hpPct = ` <span class="hp-pct">(${(expected / totalRemHP * 100).toFixed(1)}% HP)</span>`;
  }

  let html = `<div class="dist-header">${title}:<br><span class="avg" data-sd="${stdDev.toFixed(3)}">${expected.toFixed(3)}</span>${hpPct}${destroyPct}</div>`;
  html += '<div class="dist-scroll"><table class="dist-table">';
  html += `<thead><tr><th>${colHeader}</th><th style="text-align:right">Chance</th></tr></thead><tbody>`;

  for (let d = 0; d <= maxD; d++) {
    const p = dist[d] || 0;
    const barWidth = peakProb > 0 ? (p / peakProb) * 100 : 0;
    const isPeak = peakProb > 0 && Math.abs(p - peakProb) < 1e-15;

    const value = d + offset;
    let dmgLabel = '' + value;
    if (showSkulls && killThresholds.has(value)) {
      dmgLabel += ' ☠';
    }

    html += `<tr class="${isPeak ? 'peak' : ''}">`;
    html += `<td class="dmg-cell">${dmgLabel}</td>`;
    html += `<td class="chance-cell">`;
    html += `<span class="chance-bar" style="width:${barWidth}%;background:${barColor}"></span>`;
    html += `<span class="chance-text">${formatPct(p)}</span>`;
    html += `</td></tr>`;
  }

  html += '</tbody></table></div>';
  container.innerHTML = html;
  const scrollEl = container.querySelector('.dist-scroll');
  if (scrollEl) scrollEl.dataset.meanRow = String(Math.round(expected) - offset);
  settleDistScroll(container);
}

// A panel's scroll window, laid out: scrolled so the mean damage row is vertically centred, and a
// tab stop where it overflows. A panel rendered inside a collapsed rider band has no layout, so
// the band settles its panels again when it opens (`renderRiderPanels`).
function settleDistScroll(container) {
  const scrollEl = container.querySelector('.dist-scroll');
  const rows = scrollEl ? scrollEl.querySelectorAll('tbody tr') : [];
  const meanRow = scrollEl ? rows[Number(scrollEl.dataset.meanRow)] : null;
  if (scrollEl && meanRow) {
    const scrollRect = scrollEl.getBoundingClientRect();
    const rowRect = meanRow.getBoundingClientRect();
    scrollEl.scrollTop += rowRect.top - scrollRect.top - scrollEl.clientHeight / 2 + meanRow.offsetHeight / 2;
  }
  // A panel that scrolls opens centred on its mean, so bins above and below the window are
  // off-screen. Reachable by wheel or drag, but not by keyboard unless the container itself can
  // take focus (WCAG 2.1.1). Only a container that actually overflows becomes a tab stop, so a
  // panel whose whole distribution fits adds none; the label is the panel's own title, so a
  // screen reader announces which histogram the focus landed in.
  if (scrollEl) {
    const overflows = scrollEl.scrollHeight > scrollEl.clientHeight + 1;
    if (overflows) {
      scrollEl.tabIndex = 0;
      const heading = container.querySelector('.dist-header');
      scrollEl.setAttribute('aria-label', heading.textContent.replace(/\s+/g, ' ').trim());
    } else {
      scrollEl.removeAttribute('tabindex');
      scrollEl.removeAttribute('aria-label');
    }
  }
}

// --- Per-rider histograms ---
// One histogram per rider that contributes damage inside a combat phase, in that phase's row
// (`CLAUDE.md`, *Input/output contract*). The card (`dosNativeCardResult`, `dos_card.js`)
// emits `phase.riders` as `[{ key, side, quantity, dist }]`, `side` being `a` or `b`; this
// layer only labels and draws it, each panel by its rider's `panel` name
// (`DOS_NATIVE_CARD_RIDERS`, `dos_abi.js`).
//
// `melee` has no panel name: it is the base-roll slot in every phase, so its name is the row's
// own attack and comes from `phase.attackLabels[side]` — "Gaze" in a gaze row, "Thrown" in a
// Thrown row, "Counter-attack" for the counter half of a simultaneous row.

const RIDER_SIDE_NAMES = Object.freeze({ a: 'attacker', b: 'defender' });

// --- The chain a rider histogram shows on hover ---
//
// The card hands each rider the chain records the attack routines that produced its number
// logged, in the order they ran (`dosNativeRowChains`, `dos_card.js`). This layer only heads and
// formats them, with the formatters of the card's calculated values (`ui_card.js`): the changes
// by cause (`formatChainByCause`), and the write log one level down (`formatWriteChainTooltip`),
// so the two presentations cannot drift.
//
// A resistance chain is headed by the realm its roll named. One target has as many
// simultaneously valid effective resistances inside one attack as its attacker has active
// riders — Life for Dispel Evil / Exorcise, Nature for Stoning Touch, Death for Death Touch and
// Life Steal, Chaos for Destruction, and no realm at all for Poison — so without the realm the
// reader cannot tell which of them a chain answered.
const CHAIN_REALM_NAMES = Object.freeze({
  nature: 'Nature',
  sorcery: 'Sorcery',
  chaos: 'Chaos',
  life: 'Life',
  death: 'Death',
});

function riderChainHeading(record, subject) {
  if (record.quantity === 'defense') return `Effective Defense (${subject})`;
  if (record.quantity !== 'resistance') {
    throw new Error(`renderRiderPanels: chain record names quantity `
      + `${JSON.stringify(record.quantity)}; expected resistance or defense.`);
  }
  // The Poison loop passes realm 0, so no realm-conditional term of the query reaches it. That
  // is a different figure from any of the named realms and says so.
  if (record.realm === null) {
    return `Effective Resistance (${subject}), realm-less roll`;
  }
  const realm = CHAIN_REALM_NAMES[record.realm];
  if (!realm) {
    throw new Error(`renderRiderPanels: chain record names realm `
      + `${JSON.stringify(record.realm)}; expected one of `
      + `${Object.keys(CHAIN_REALM_NAMES).join(', ')}, or null.`);
  }
  return `Effective Resistance (${subject}) vs ${realm}`;
}

// A rider whose roll is made but cannot succeed still draws, with all its mass at 0
// (`CLAUDE.md`, *Input/output contract*), and it shows the same chain any other rider does:
// the chain is what makes the zero readable, since it is the figure the roll had to beat.
// Returns the tooltip's changes by cause as `text` and its write log as `log`; a slot with no
// chain has no log.
function riderChainTooltip(title, chains, subject) {
  if (!(chains || []).length) {
    // Blood Sucker deals a flat amount after the per-figure loop and a Doom slot is not scored
    // against Defense, so neither has a figure to explain. Stated rather than left blank: an
    // empty hover reads as a defect.
    return { text: [title, 'This slot is scored against neither an effective resistance nor an '
      + 'effective defense.'].join('\n\n'), log: null };
  }
  const view = format => [title, ...chains.map(record =>
    riderChainHeading(record, subject) + '\n' + format(record.chain))].join('\n\n');
  return { text: view(formatChainByCause), log: view(formatWriteChainTooltip) };
}

// A rider key with no display name, or a `melee` slot in a row that named no attack, is a
// resolver/UI mismatch rather than a value the reader can interpret, so it halts naming the
// offending key (`CLAUDE.md`, *Architecture*, the fail-loud rule).
function riderDisplayName(row, rider) {
  if (rider.key !== 'melee') {
    const entry = DOS_NATIVE_CARD_RIDERS.find(({ key }) => key === rider.key);
    if (!entry || !entry.panel) {
      throw new Error(`renderRiderPanels: no display name for rider key ${JSON.stringify(rider.key)} `
        + `in row ${JSON.stringify(row.label)}. Expected one of `
        + `${DOS_NATIVE_CARD_RIDERS.filter(({ panel }) => panel).map(({ key }) => key)
          .join(', ')}, or melee.`);
    }
    return entry.panel;
  }
  const named = row.attackLabels && row.attackLabels[rider.side];
  if (!named) {
    throw new Error(`renderRiderPanels: row ${JSON.stringify(row.label)} carries a melee base-roll `
      + `slot on side ${JSON.stringify(rider.side)} but its attackLabels names no attack for that `
      + 'side. The card states one attack name per side that rolls '
      + '(dosNativeCardRowLabels, Calculator/dos_card.js).');
  }
  return named;
}

// The lead figure's remaining HP, which is what makes the figure-kill ticks land on the real
// thresholds when the target started the exchange already damaged. `remHP`, `perFig` and `figs`
// are the side's (`result.sides`); figures killed is read off the HP axis rather than emitted as a
// second quantity (`CLAUDE.md`, *Input/output contract*).
function leadFigureRemainingHp(remHP, perFig, figs) {
  if (!(figs > 0) || !(perFig > 0)) return perFig;
  const lead = remHP - (figs - 1) * perFig;
  return lead > 0 && lead <= perFig ? lead : perFig;
}

// R5, as the reader sees it: a rider whose gate is false for this matchup is not in `riders` and
// draws nothing; a rider that is gated on but cannot land is in `riders` and draws with all its
// mass at 0. Nothing here may hide an all-zero panel — that would make "immune" and "absent"
// indistinguishable.
// A damage histogram belongs under the unit whose HP it is about, the same way the two phase
// panels above it do — the left column is the attacker, the right the defender. `rider.side` is
// already that unit (the phase's target for damage, its source for a healing rider), so the
// band is two columns rather than one wrapping run, and a side with no riders still holds its
// column so the other stays under its own unit. `sides` is the result's (`result.sides`).
// The band opens and closes under its caption, closed until the reader opens it; it stays open
// for its phase kind (`openRiderBands`) across the renders that follow.
function renderRiderPanels(container, row, riders, sides) {
  if (!riders || !riders.length) return;

  const band = document.createElement('details');
  band.className = 'breakdown-rider-band';
  band.open = openRiderBands.has(row.kind);
  container.appendChild(band);
  band.addEventListener('toggle', () => {
    if (band.open) {
      openRiderBands.add(row.kind);
      for (const panel of band.querySelectorAll('.rider-panel')) settleDistScroll(panel);
    } else {
      openRiderBands.delete(row.kind);
    }
  });

  const caption = document.createElement('summary');
  caption.className = 'breakdown-rider-caption';
  caption.textContent = `Components (${riders.length})`;
  band.appendChild(caption);

  const columns = document.createElement('div');
  columns.className = 'breakdown-rider-columns';
  band.appendChild(columns);

  const sideColumns = {};
  for (const side of ['a', 'b']) {
    const column = document.createElement('div');
    column.className = 'breakdown-rider-column';
    columns.appendChild(column);
    sideColumns[side] = column;
  }

  const riderChains = [];
  for (const rider of riders) {
    const panel = document.createElement('div');
    panel.className = 'dist-panel rider-panel';
    // The effective-resistance / effective-defense hover chain hangs on these three attributes
    // plus the `.rider-name` span in the header renderDistPanel writes.
    panel.dataset.riderKey = rider.key;
    panel.dataset.riderSide = rider.side;
    panel.dataset.riderQuantity = rider.quantity;

    const name = riderDisplayName(row, rider);
    const target = RIDER_SIDE_NAMES[rider.side];
    if (!target) {
      throw new Error(`renderRiderPanels: rider ${JSON.stringify(rider.key)} names side `
        + `${JSON.stringify(rider.side)}; expected a or b.`);
    }
    sideColumns[rider.side].appendChild(panel);
    // The panel's column states the side it is about, so the title names the rider alone.
    const title = `<span class="rider-name">${name}</span>`;
    // Hung on the name span rather than the panel so the hover target is the rider's own label
    // and not the whole histogram, which already scrolls and takes focus.
    // The chain's subject is the unit the rolls were made against, which is not the panel's
    // own column for Life Steal's healing.
    const chainSubject = RIDER_SIDE_NAMES[rider.chainSubject] || target;
    riderChains.push({ panel,
      ...riderChainTooltip(`${name} → ${target}`, rider.chains, chainSubject) });

    if (rider.quantity === 'sourceHp') {
      // Off the shared target-HP axis: this is the signed HP change on the unit that dealt
      // the rider, so it carries no figure-kill ticks and no target HP denominator.
      renderDistPanel(panel, title, rider.dist, 0, 0,
        { barColor: 'var(--up)', colHeader: 'HP change' });
      continue;
    }
    if (rider.quantity !== 'targetHp') {
      throw new Error(`renderRiderPanels: rider ${JSON.stringify(rider.key)} names quantity `
        + `${JSON.stringify(rider.quantity)}; expected targetHp or sourceHp.`);
    }
    const { remainingHp, hitsPerFigure, figures } = sides[rider.side];
    renderDistPanel(panel, title, rider.dist, hitsPerFigure, figures, {
      barColor: 'var(--part)',
      showSkulls: true,
      showDestroy: false,
      firstFigRem: leadFigureRemainingHp(remainingHp, hitsPerFigure, figures),
    });
  }

  // `renderDistPanel` writes the header, so the name span exists only now. A panel whose header
  // was rendered without one is a contract break between the two functions, not a rider with
  // nothing to say, so it halts.
  for (const { panel, text, log } of riderChains) {
    const nameSpan = panel.querySelector('.dist-header .rider-name');
    if (!nameSpan) {
      throw new Error('renderRiderPanels: a rider panel header carries no .rider-name span to '
        + 'hang its chain on. renderDistPanel is expected to render the supplied title markup.');
    }
    nameSpan.dataset.tooltip = text;
    if (log) nameSpan.dataset.tooltipLog = log;
    nameSpan.tabIndex = 0;
  }
}

// The phase kinds whose rider band the reader has opened (`renderRiderPanels`). View state, not
// calculator state: it is not saved.
const openRiderBands = new Set();

// The phase rows of the card result `result` (`dosNativeCardResult`, `dos_card.js`), each label
// numbered by its place in the click.
function renderBreakdownGrid(result) {
  const { phases, sides } = result;
  const grid = document.getElementById('breakdownGrid');
  grid.innerHTML = '';
  if (phases.length === 1 && phases[0].kind === 'ranged') {
    renderRangedRiderGrid(grid, phases[0], sides);
    return;
  }
  // A single-phase breakdown is suppressed because its two panels repeat the totals above it,
  // unless the row carries a rider histogram, which has no other home in the page (`CLAUDE.md`,
  // *Input/output contract*). `melee` is the base-roll slot every row has, so it is not what makes
  // a row worth drawing on its own.
  const carriesRider = phases.some(
    phase => (phase.riders || []).some(rider => rider.key !== 'melee'));
  if (phases.length <= 1 && !carriesRider) return;

  const breakdownOpts = { barColor: 'var(--part)' };

  const heading = document.createElement('div');
  heading.className = 'breakdown-heading';
  heading.textContent = 'Phase breakdown';
  grid.appendChild(heading);

  for (let i = 0; i < phases.length; i++) {
    const phase = phases[i];

    const row = document.createElement('div');
    row.className = 'breakdown-phase-row' + (i === 0 ? ' first-phase' : '');
    grid.appendChild(row);

    const label = document.createElement('div');
    label.className = 'breakdown-phase-label';
    label.textContent = `Phase ${i + 1}: ${phase.label}`;
    row.appendChild(label);

    const panels = document.createElement('div');
    panels.className = 'breakdown-phase-panels';
    row.appendChild(panels);

    const panelA = document.createElement('div');
    panelA.className = 'dist-panel';
    panels.appendChild(panelA);

    const panelB = document.createElement('div');
    panelB.className = 'dist-panel';
    panels.appendChild(panelB);

    if (DOS_CARD_FEAR_PHASES.includes(phase.kind)) {
      // A feared row removes attacking figures and writes to no damage bucket, so it carries no
      // `riders` key at all; its own two panels are the whole story. Each plots the figures
      // removed from that side's strike: the failed rolls, capped by the figures still standing
      // (the strike's `Cur_Figures - Feared_Figures`, 131:0x99939).
      const fearOpts = { barColor: 'var(--fear)', colHeader: 'Figures' };
      renderDistPanel(panelA, 'Attacker figures removed from its strike', phase.sides.a.dist, 0, 0,
        fearOpts);
      renderDistPanel(panelB, 'Defender figures removed from its strike', phase.sides.b.dist, 0, 0,
        fearOpts);
    } else {
      // The lead figure's remaining HP is what the "% HP" denominator and the figure-kill ticks
      // are measured against, on the phase panels and the rider panels beneath them alike.
      const sidePanel = (panel, title, k) => {
        const { remainingHp, hitsPerFigure, figures } = sides[k];
        renderDistPanel(panel, title, phase.sides[k].dist, hitsPerFigure, figures,
          { ...breakdownOpts, firstFigRem: leadFigureRemainingHp(remainingHp, hitsPerFigure, figures),
            pDestroy: phase.sides[k].destroyed });
      };
      sidePanel(panelA, 'Mean damage to attacker', 'a');
      sidePanel(panelB, 'Mean damage to defender', 'b');
      renderRiderPanels(row, phase, phase.riders, sides);
    }
  }
}

// The ranged volley `phase` is the click's one phase, so its two panels would repeat the totals
// above it; its riders are the only riders in that combat, so they get the breakdown grid to
// themselves rather than a phase row inside it.
function renderRangedRiderGrid(grid, phase, sides) {
  if (!phase.riders.length) return;

  const heading = document.createElement('div');
  heading.className = 'breakdown-heading';
  heading.textContent = 'Rider breakdown';
  grid.appendChild(heading);

  const row = document.createElement('div');
  row.className = 'breakdown-phase-row first-phase';
  grid.appendChild(row);

  renderRiderPanels(row, phase, phase.riders, sides);
}

// What the three damage categories are worth to a reader is their proportions, not their
// magnitudes: `Combatheal` subtracts Irrecoverable damage out of the healable total before it
// heals anything and never decrements it, and removes plain normal damage before undead
// damage (`Combat.DamageHandling.pas:78-93`). So the split says how much of a wound is
// permanent, how much is healed last, and how much is ordinary — which a surviving unit has
// and the raw magnitudes state badly, because the engine's accumulators are uncapped and a
// single Destruction success books 150 against a unit that can hold 40.
//
// The shares are a ratio of means over the accumulated categories, which are what the record
// holds. For a unit that survives they are also a share of the damage the panel above shows,
// because nothing was capped; the two diverge only on overkill.
// Rounded to one decimal independently, three shares of a third each print as 33.3 and the
// column reads 99.9%. The largest share absorbs the residue instead, so the three always show
// as a whole: it is the one least distorted by carrying it.
function combatDamageShares(values) {
  const keys = ['regularDamage', 'undeadDamage', 'irreversibleDamage'];
  const total = keys.reduce((sum, key) => sum + values[key], 0);
  if (total <= 0) return null;
  const rounded = {};
  for (const key of keys) rounded[key] = Math.round((values[key] / total) * 1000) / 10;
  const largest = keys.reduce((best, key) =>
    values[key] > values[best] ? key : best, keys[0]);
  rounded[largest] = Math.round(
    (100 - keys.filter(key => key !== largest)
      .reduce((sum, key) => sum + rounded[key], 0)) * 10) / 10;
  return rounded;
}

// The panel also carries the four category quantities as *numbers*, in data attributes, because
// the preset corpus asserts them and the visible rows state shares rather than magnitudes.
// Same reasoning as `data-sd` above: the numbers a runner compares come off the element the
// render wrote, so a mean and a spread provably describe one panel of one recalculation rather
// than a value left over from whatever the page last held. Nothing visible changes.
const COMBAT_CATEGORY_PANEL_ATTRIBUTES = [
  { metric: 'regularDamage', mean: 'reg', sd: 'sdReg' },
  { metric: 'undeadDamage', mean: 'und', sd: 'sdUnd' },
  { metric: 'irreversibleDamage', mean: 'irr', sd: 'sdIrr' },
  { metric: 'healedDamage', mean: 'heal', sd: 'sdHeal' },
];

function writeCombatCategoryAttributes(summary, prefix, dists) {
  if (!dists) {
    throw new Error(`writeCombatCategoryAttributes: the combat result's side ${prefix} carries no `
      + '`categories`. Every card result publishes them (`dosNativeCardResult`, '
      + '`Calculator/dos_card.js`); without them the corpus would compare four category '
      + 'expectations against NaN and pass.');
  }
  for (const attribute of COMBAT_CATEGORY_PANEL_ATTRIBUTES) {
    const dist = dists[attribute.metric];
    summary.dataset[attribute.mean] = expectedDamage(dist).toFixed(3);
    summary.dataset[attribute.sd] = distributionStdDev(dist).toFixed(3);
  }
}

// The post-combat damage composition of side `prefix`, from its category distributions `dists`
// (`result.sides[prefix].categories`).
function renderCombatStateSummary(container, prefix, dists, version) {
  const values = Object.fromEntries(['regularDamage', 'undeadDamage', 'irreversibleDamage']
    .map(key => [key, expectedDamage(dists[key])]));
  const modern = isModernVersion(version);
  const categoryLabel = modern ? 'Irrecoverable' : 'Irreversible';
  const previous = container.querySelector('#' + prefix + 'CombatStateSummary');
  if (previous) previous.remove();
  const summary = document.createElement('div');
  summary.id = prefix + 'CombatStateSummary';
  summary.className = 'combat-state-summary';
  const shares = combatDamageShares(values);
  // With no damage standing on the record after the attack there is no composition to state, so
  // each type reads "none" rather than a 0% that would read as a measurement.
  const share = key => `<strong data-metric="${key}">`
    + `${shares ? `${shares[key].toFixed(1)}%` : 'none'}</strong>`;
  const rows = `
    <div><span>Regular</span>${share('regularDamage')}</div>
    <div><span>Undeath</span>${share('undeadDamage')}</div>
    <div><span>${categoryLabel}</span>${share('irreversibleDamage')}</div>`;
  summary.innerHTML = `
    <div class="combat-state-heading">Post-combat damage by type</div>${rows}`;
  writeCombatCategoryAttributes(summary, prefix, dists);
  container.appendChild(summary);
}

// --- The page ---
// The renderer of the page state and its card (`renderPage`), the one listener of the
// calculator's controls, and the boot.

// The results area and the results strip when the card `card` (`dosNativeCard`, `dos_card.js`) is
// not computed: the inputs the port does not execute yet (`unsupported`), and beside them the
// invalid matchup its preparation states, a unit with no hit points left (`invalid`); no
// distribution. An invalid matchup has no attack whatever else is not computed yet, so the strip
// names it.
function renderUnsupportedClick({ invalid, unsupported }) {
  let message = '';
  if (invalid.length) {
    message += '<div class="unsupported-click"><strong>Invalid matchup:</strong> '
      + escHtmlAttr(invalid.map(statement => statement.reason).join('; '))
      + '. Lower Damage Taken to calculate the attack.</div>';
  }
  if (unsupported.length) {
    message += '<div class="unsupported-click"><strong>Not computed yet.</strong> '
      + 'The calculator does not support these inputs yet:<ul>'
      + unsupported.map(reason => `<li>${escHtmlAttr(reason)}</li>`).join('') + '</ul></div>';
  }
  for (const id of ['distA', 'distB']) {
    const panel = document.getElementById(id);
    if (panel) panel.innerHTML = '';
  }
  const grid = document.getElementById('breakdownGrid');
  if (grid) grid.innerHTML = message;
  renderResultsStrip(invalid.length ? 'invalid' : 'unsupported');
}

// The results area when the engine refuses the click (`refusal`), or the click or a unit's
// preparation reports the matchup invalid (`invalid`, dosInvalidMatchupMessage, `dos_sites.js`):
// the test that refused it, in plain words, which names which of the two it is. The totals above
// it are the refused attack's, no damage to either side.
function renderRefusedClick({ refusal, invalid }) {
  const grid = document.getElementById('breakdownGrid');
  if (grid) {
    const message = refusal ? refusal.message : dosInvalidMatchupMessage(invalid);
    grid.innerHTML = `<div class="unsupported-click">${escHtmlAttr(message)}</div>`;
  }
}

// The prepared stat views of the card `card` (`dosNativeCard`, `dos_card.js`), or null where
// either card is not prepared.
function pageCardStats(card) {
  return card.supported ? card : card.stats;
}

// The results strip's text for the outcome `outcome` of the rendered click: 'unsupported',
// 'invalid', 'refused', 'failed', 'calculating', or 'computed', where it states the two means as
// the totals panels published them.
function renderResultsStrip(outcome) {
  const strip = document.getElementById('resultsStrip');
  if (!strip) return;
  let summary;
  if (outcome === 'unsupported') {
    summary = '<span class="results-strip-note">Not computed yet</span>';
  } else if (outcome === 'invalid') {
    summary = '<span class="results-strip-note">Invalid matchup</span>';
  } else if (outcome === 'calculating') {
    summary = '<span class="results-strip-note">Calculating…</span>';
  } else if (outcome === 'failed') {
    summary = '<span class="results-strip-note">Calculation failed</span>';
  } else if (outcome === 'refused') {
    summary = '<span class="results-strip-note">Attack refused</span>';
  } else {
    const mean = id => {
      const avg = document.querySelector(`#${id} > .dist-header .avg`);
      return avg ? escHtmlAttr(avg.textContent) : '';
    };
    summary = '<span class="results-strip-lead">Mean damage</span>'
      + `<span>to attacker <strong>${mean('distA')}</strong></span>`
      + `<span>to defender <strong>${mean('distB')}</strong></span>`;
  }
  strip.innerHTML = `${summary}<span class="results-strip-jump">Results</span>`;
  strip.dataset.outcome = outcome;
}

// The results strip is always shown, and a click on it scrolls the results into view.
function initResultsStrip() {
  const strip = document.getElementById('resultsStrip');
  const results = document.querySelector('.results-area');
  if (!strip || !results) return;
  strip.title = 'Scroll to the results';
  strip.addEventListener('click', () => {
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    results.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  });
}

// The result panels' calculation state: `pending` while the page's card is computed in its
// worker (`commitPageState`, `ui_state.js`), when the panels still show the card they last
// rendered; `calculating` too once it has taken CARD_CALCULATING_DELAY_MS
// (`renderCardCalculating`), when they are greyed under a notice and take no pointer.
function setResultsCalculationState(pending, calculating) {
  const area = document.querySelector('.results-area');
  if (!area) return;
  area.classList.toggle('is-pending', pending);
  area.classList.toggle('is-calculating', calculating);
  area.setAttribute('aria-busy', String(pending));
}

function renderCardCalculating() {
  setResultsCalculationState(true, true);
  renderResultsStrip('calculating');
}

// The results area when the card's calculation fails: the error, and no distribution.
function renderFailedClick(message) {
  for (const id of ['distA', 'distB']) {
    const panel = document.getElementById(id);
    if (panel) panel.innerHTML = '';
  }
  const grid = document.getElementById('breakdownGrid');
  if (grid) {
    grid.innerHTML = '<div class="unsupported-click"><strong>The calculation failed.</strong> '
      + `${escHtmlAttr(message)}</div>`;
  }
}

// The results of the card `card` the page state `state` computes: each side's modified stats and
// their chains, the totals and the phase rows, or why the click is not computed. A pending card
// renders its stat views, and its result panels when its worker answers (`commitPageCard`,
// `ui_state.js`).
function renderResults(state, card) {
  setResultsCalculationState(!!card.pending, false);
  const stats = pageCardStats(card);
  if (!stats) {
    updateModifiedDisplay('a', null);
    updateModifiedDisplay('b', null);
    renderUnsupportedClick(card);
    return;
  }

  updateModifiedDisplay('a', stats.a);
  updateModifiedDisplay('b', stats.b);

  if (card.pending) return;
  if (card.failed) {
    renderFailedClick(card.failed);
    renderResultsStrip('failed');
    return;
  }
  if (!card.supported) {
    renderUnsupportedClick(card);
    return;
  }
  const { result } = card;

  // A side not prepared (a unit with no hit points left, `dosInvalidPreparationResult`,
  // `dos_card.js`) has no stat view and no lead figure.
  const firstFigRem = view => (!view ? undefined : view.hp > 0 && view.dmg % view.hp !== 0
    ? view.hp - (view.dmg % view.hp) : view.hp);
  const aFirstFigRem = firstFigRem(stats.a);
  const bFirstFigRem = firstFigRem(stats.b);

  const { a, b } = result.sides;
  renderBreakdownGrid(result);
  if (result.refusal || result.invalid.length) renderRefusedClick(result);
  renderDistPanel(document.getElementById('distA'), 'Mean damage to attacker', a.damage, a.hitsPerFigure, a.figures,
    { showSkulls: true, firstFigRem: aFirstFigRem, pDestroy: a.destroyed });
  renderDistPanel(document.getElementById('distB'), 'Mean damage to defender', b.damage, b.hitsPerFigure, b.figures,
    { showSkulls: true, firstFigRem: bFirstFigRem, pDestroy: b.destroyed });
  // A result whose click was not made states no post-combat categories, and has no summary.
  if (a.categories) renderCombatStateSummary(document.getElementById('distA'), 'a', a.categories,
    state.version);
  if (b.categories) renderCombatStateSummary(document.getElementById('distB'), 'b', b.categories,
    state.version);
  renderResultsStrip(result.invalid.length ? 'invalid' : result.refusal ? 'refused' : 'computed');
}

// The version the controls' option lists, labels and descriptions were last rendered for.
let renderedVersion = null;

// The controls showing the page state `state`: the version, the roster pickers, the globals frame, the matrix's
// name filters, each card and its lock styling, and the visibility of every control. A version's
// roster lists, labels and descriptions are rendered when the version changes.
function renderControls(state) {
  const versionChanged = state.version !== renderedVersion;
  document.getElementById('gameVersion').value = state.version;
  if (versionChanged) {
    const units = loadUnitDatabase(state.version);
    populateUnitDropdown('aUnit', units);
    populateUnitDropdown('bUnit', units);
    rebuildAbilityItemsForVersion(state.version);
    // A number field's range under the version (`fieldNumberRange`, `fields.js`).
    for (const field of GLOBAL_FIELDS.filter(row => row.type === 'num')) {
      document.getElementById(field.key).max = String(fieldNumberRange(field, state.version).max);
    }
    for (const field of CARD_FIELDS.filter(row => row.maxIn)) {
      for (const prefix of ['a', 'b']) {
        document.getElementById(prefix + field.control).max =
          String(fieldNumberRange(field, state.version).max);
      }
    }
  }
  writeGlobalsToControls(state.globals);
  writeMatrixNameFilters(state.matrixNameFilters);
  for (const prefix of ['a', 'b']) {
    document.getElementById(prefix + 'Unit').value = state.selections[prefix];
    writeCardStateToControls(prefix, state[prefix], `Page state, side ${prefix}`);
    refreshUnitLockDom(prefix, state);
    syncUnitDisplay(prefix);
  }
  if (versionChanged) {
    refreshControlLabels(state.version);
    refreshControlTooltips(state.version);
    renderedVersion = state.version;
    refreshPresetList();
  }
  updateTypeVisibility(state);
  updateAbilityVisibility();
}

// The matrix rows and version the property lists were last rendered for.
let renderedMatrix = null;
let renderedMatrixVersion = null;

// The no-effect marks `marks` (dosNoEffectMarks, `dos_prepare.js`; dosMatchupNoEffectJudgements,
// `dos_card.js`): each control's item, a card's ability item or a global's wrapper, carries a
// "no effect" mark, focusable, whose tooltip is the reason in plain words and its account; the
// control stays enabled and its own tooltip describes only the effect. A card the port does not
// prepare publishes no mark.
function renderNoEffectMarks(marks) {
  const removed = [...document.querySelectorAll('.no-effect-mark')];
  for (const mark of removed) mark.remove();
  for (const { side, control, message } of marks) {
    const item = side === null ? document.getElementById(control + 'Field')
      : document.getElementById(abilityControlId(side, { uiKey: control }))?.closest('.abil-item');
    if (!item) {
      throw new Error(`renderNoEffectMarks: control '${control}' on side ${side} has no item.`);
    }
    item.insertAdjacentHTML('beforeend', '<span class="no-effect-mark" tabindex="0" '
      + `data-tooltip="${escHtmlAttr(message)}">no effect</span>`);
    // A click on the mark reads it; it does not toggle the checkbox its item labels.
    item.lastElementChild.addEventListener('click', e => e.preventDefault());
  }
  // A removed mark's open tooltip closes.
  for (const mark of removed) refreshVisibleTooltipForElement(mark);
}

// The facts `granted` the cards have at the attack that their controls do not state
// (`dosGrantedAbilities`, `dos_card.js`): each control's row, an ability item or a DOS special
// block row, carries a "granted" mark, focusable, whose tooltip names the fact and its cause, and
// stays shown while its panel hides inactive rows (`abil-granted`). The control stays as it is.
function renderGrantedMarks(granted) {
  for (const mark of document.querySelectorAll('.granted-mark')) mark.remove();
  for (const row of document.querySelectorAll('.abil-granted')) row.classList.remove('abil-granted');
  const version = pageState.version;
  for (const fact of granted) {
    let row;
    let text;
    if (fact.kind === 'ability') {
      row = document.getElementById(abilityControlId(fact.side, { uiKey: fact.control }))
        ?.closest('.abil-item');
      const def = abilityUiDefs().find(entry => entry.uiKey === fact.control);
      text = `the unit has ${controlLabel(def, version)} at the attack`;
    } else if (fact.kind === 'specialFlag') {
      row = document.getElementById(`${fact.side}DosFlag_${fact.control}`)?.closest('.special-row');
      text = `the unit has ${dosSpecialFlagLabel(fact.control, version)} at the attack`;
    } else {
      row = document.getElementById(`${fact.side}DosSpecial`)?.closest('.special-row');
      text = `the unit's Special value is ${String(fact.value).replace('-', '−')} at the attack`;
    }
    if (!row) {
      throw new Error(`renderGrantedMarks: ${fact.kind} '${fact.control}' on side ${fact.side} `
        + 'has no row.');
    }
    const tip = fact.cause ? `Granted by ${fact.cause}: ${text}.`
      : `Granted: ${text}, though no control of the card states it.`;
    row.classList.add('abil-granted');
    row.insertAdjacentHTML('beforeend', '<span class="granted-mark" tabindex="0" '
      + `data-tooltip="${escHtmlAttr(tip)}">granted</span>`);
    // A click on the mark reads it; it does not toggle the checkbox its item labels.
    row.lastElementChild.addEventListener('click', e => e.preventDefault());
  }
}

// The whole page for the page state `state`, its card `card`, its no-effect marks `marks` and the
// facts its cards have that their controls do not state, `granted`.
function renderPage(state, card, marks, granted) {
  renderControls(state);
  renderNoEffectMarks(marks);
  renderGrantedMarks(granted);
  if (state.matrix !== renderedMatrix || state.version !== renderedMatrixVersion) {
    renderAllMatrixPropLists();
    renderedMatrix = state.matrix;
    renderedMatrixVersion = state.version;
  }
  renderResults(state, card);
}

// The transition an edit of the control `el` makes, as a thunk called once the edit is accepted,
// or null where `el` holds no part of the page state this listener handles. An edit of a
// card's control reads that whole side's controls (`collectCardState`, `ui_card.js`); an edit of
// the modern special block is first copied onto the ability control it mirrors.
function calculatorControlEdit(el) {
  const id = el.id;
  if (id === 'gameVersion') return () => pageStateSetVersion(pageState, el.value);
  if (id === 'aUnit' || id === 'bUnit') return () => pageStateSelectUnit(pageState, id[0], el.value);
  const global = GLOBAL_FIELDS.find(field => field.key === id);
  if (global) {
    return () => pageStateEditGlobals(pageState,
      { ...pageState.globals, [id]: global.type === 'bool' ? el.checked : el.value });
  }
  const panel = el.closest('#panelA, #panelB');
  if (!panel || id.endsWith('UnitSearch')) return null;
  const side = panel.id === 'panelA' ? 'a' : 'b';
  return () => {
    const modern = /^[ab]Modern_(\w+?)(_on)?$/.exec(id);
    if (modern) syncModernSpecialAbility(side, modern[1]);
    return pageStateEditCard(pageState, side, collectCardState(side));
  };
}

// The one listener of the calculator's controls, on the document in the capture phase so it also
// hears the non-bubbling `change` the unit picker dispatches. A discrete control is read on
// `change`; a number field on `input`, where an entry its range does not offer reaches no state
// and stands in the field until it is committed, and on `change`, where such an entry is refused
// and the field shows the state's value again.
function onCalculatorControl(event) {
  const el = event.target;
  if (!el.id) return;
  const edit = calculatorControlEdit(el);
  if (!edit) return;
  if (el.type === 'number') {
    const range = cardNumberRange(el);
    if (numberControlEntry(range, el.value) === null) {
      if (event.type === 'change') {
        renderControls(pageState);
        // An unticked numcheck's field holds no state value to show (`writeCardStateToControls`).
        if (numberControlEntry(range, el.value) === null) el.value = el.defaultValue;
        el.setCustomValidity(numberEntryPrompt(range));
        el.reportValidity();
      } else {
        el.setCustomValidity('');
      }
      return;
    }
    el.setCustomValidity('');
  } else if (event.type !== 'change') {
    return;
  }
  dispatchPageState(edit());
}

// The Test Cases drawer's list: one button per fixture, filtered to the selected version unless
// All versions is ticked, and by the search terms (`refreshPresetList`). A fixture whose inputs the
// port does not execute is marked pending (`markPresetPending`): one the page applied so, and,
// when the drawer opens, each listed fixture whose preparation the port does not execute
// (`presetPendingReasons`).
let refreshPresetList = () => {};

// The inputs the port does not execute for fixture `name`, read off its preparation as a fixture
// of its own (`presetToCardState`, `card_state.js`; `portPrepareCards`, `dos_prepare.js`), or null
// where it executes them and its version's click is ported; an invalid matchup is not pending. A
// click the engine module cannot resolve shows only once the fixture is applied.
function presetPendingReasons(name) {
  const preset = PRESETS[name];
  if (!dosClickSupported(preset.version)) return [DOS_CLICK_NOT_PORTED];
  const state = presetToCardState(name, preset);
  const stats = portPreparedStats(portPrepareCards(state.a, state.b, state.globals));
  return stats.supported || !stats.unsupported.length ? null : stats.unsupported;
}

// Generate preset buttons as a flat, filterable list
function buildPresetButtons() {
  const container = document.getElementById('presetButtons');
  const searchEl = document.getElementById('presetSearch');
  const allVersionsEl = document.getElementById('presetAllVersions');

  function makeButton(name) {
    const preset = PRESETS[name];
    const exp = preset.expected;
    const expLine = exp ? `${exp.dmgToA != null ? `E[A]=${exp.dmgToA.toFixed(3)}` : ''}${exp.dmgToA != null && exp.dmgToB != null ? ' ' : ''}${exp.dmgToB != null ? `E[B]=${exp.dmgToB.toFixed(3)}` : ''}` : '';
    const btn = document.createElement('button');
    btn.onclick = () => {
      applyPreset(name).then(card => {
        if (!card.supported && card.unsupported.length) markPresetPending(name, card.unsupported);
      }, () => {});
    };
    if (preset.summary) {
      btn.append(preset.summary);
      btn.dataset.tooltip = preset.desc;
    } else {
      const parts = preset.desc.split(/:\s*(.+)/);
      const sub = document.createElement('small');
      sub.textContent = parts[1] || '';
      btn.append(parts[0], document.createElement('br'), sub);
    }
    if (expLine) {
      const expected = document.createElement('small');
      expected.className = 'preset-expected';
      expected.textContent = expLine;
      btn.append(document.createElement('br'), expected);
    }
    return btn;
  }

  // Friendly tokens to append to the haystack for a given version id.
  function versionTokens(v) {
    if (!v) return '';
    const tokens = [v];
    if (isMoMVersion(v)) tokens.push('mom');
    if (isCoM1Version(v)) tokens.push('com', 'com1');
    if (isWarlordVersion(v)) tokens.push('com2', 'warlord');
    else if (isModernVersion(v)) tokens.push('com2');
    if (isMoMCPVersion(v)) tokens.push('cp', 'community patch');
    return tokens.join(' ');
  }

  // The labels of the abilities a preset side marks, in the preset's version, for active-ability
  // matching.
  function activeAbilityLabels(abil, version) {
    if (!abil || typeof abil !== 'object') return '';
    const out = [];
    for (const k of Object.keys(abil)) {
      const v = abil[k];
      if (!v || v === 'none') continue;
      const def = abilityDefByKey(k);
      const label = def ? controlLabel(def, version) : '';
      if (label) out.push(label);
    }
    return out.join(' ');
  }

  function combatStateTokens(preset) {
    const out = [];
    if (preset.rangedCheck) out.push('ranged');
    for (const side of ['a', 'b']) {
      const position = preset[side] && preset[side].cityPosition;
      if (position && position !== 'outside') out.push(side, 'city position', position);
    }
    if (preset.cityWalls && preset.cityWalls !== 'none') out.push('city walls', preset.cityWalls);
    if (preset.strategicDefender === 'a') out.push('overland defender attacker');
    if (preset.nodeAura && preset.nodeAura !== 'none') {
      out.push('node aura', preset.nodeAura);
    }
    if (preset.trueLight) out.push('true light');
    if (preset.darkness) out.push('darkness');
    return out.join(' ');
  }

  assertPresetCorpus(PRESETS, TEST_TREE);

  // Flat index of every preset reachable from TEST_TREE.
  const presetIndex = [];

  for (const group of TEST_TREE) {
    for (const sub of group.subs) {
      for (const key of sub.keys) {
        const preset = PRESETS[key];
        const btn = makeButton(key);
        const haystack = [
          key,
          preset.summary || '',
          preset.desc || '',
          group.name,
          sub.name,
          versionTokens(preset.version),
          activeAbilityLabels(preset.a && preset.a.abilities, preset.version),
          activeAbilityLabels(preset.b && preset.b.abilities, preset.version),
          combatStateTokens(preset),
        ].join(' ').toLowerCase();
        container.appendChild(btn);
        presetIndex.push({ key, button: btn, haystack, version: preset.version });
      }
    }
  }

  // A fixture marked pending, with its reasons on hover. Each fixture is marked once.
  const pendingMarked = new Set();
  function markPresetPending(name, reasons) {
    if (pendingMarked.has(name)) return;
    pendingMarked.add(name);
    const entry = presetIndex.find(item => item.key === name);
    if (!entry) return;
    const note = document.createElement('small');
    note.className = 'preset-pending-note';
    note.textContent = 'Pending: not computed yet';
    note.dataset.tooltip = reasons.join('\n');
    entry.button.classList.add('preset-pending');
    entry.button.append(document.createElement('br'), note);
  }

  // The listed fixtures' preparations, a few per task so the page stays responsive, each judged
  // once (`presetPendingReasons`). A fixture whose preparation halts is left unmarked: applying it
  // reports the error.
  const judged = new Set();
  let judging = null;
  function judgePending() {
    if (judging) return;
    const queue = presetIndex.filter(item => item.button.style.display !== 'none'
      && !judged.has(item.key));
    const step = () => {
      for (const item of queue.splice(0, 8)) {
        judged.add(item.key);
        let reasons = null;
        try { reasons = presetPendingReasons(item.key); } catch (err) { reasons = null; }
        if (reasons) markPresetPending(item.key, reasons);
      }
      judging = queue.length ? setTimeout(step, 0) : null;
    };
    judging = setTimeout(step, 0);
  }

  function applyFilter() {
    const q = searchEl.value.toLowerCase();
    const tokens = q.split(',').map(t => t.trim()).filter(Boolean);
    const version = pageState ? pageState.version : null;
    for (const { button, haystack, version: presetVersion } of presetIndex) {
      const visible = (allVersionsEl.checked || presetVersion === version)
        && tokens.every(t => haystack.includes(t));
      button.style.display = visible ? '' : 'none';
    }
    if (document.getElementById('presetsDrawer').classList.contains('open')) judgePending();
  }

  searchEl.addEventListener('input', applyFilter);
  allVersionsEl.addEventListener('change', applyFilter);
  refreshPresetList = applyFilter;
}

// --- Shared tooltip presentation ---
function initTooltip() {
  const tip = document.getElementById('tt');
  tip.setAttribute('role', 'tooltip');
  let activeTooltip = null;

  // Propagate data-tooltip from each label of a card row to the inputs and selects that
  // follow it there, until the next label resets the current tooltip.
  document.querySelectorAll('.panel-fields .card-row').forEach(row => {
    let cur = null;
    for (const child of row.querySelectorAll('label, input, select')) {
      if (child.tagName === 'LABEL') {
        cur = child.dataset.tooltip || null;
      } else if (cur && !child.dataset.tooltip) {
        child.dataset.tooltip = cur;
      }
    }
  });

  // What an element has to say, and whether a point is inside a rect. Both the pointer walk and
  // the render path ask the first; the tooltip hit test and the combobox suppression ask the
  // second over different rects. One reader each, so a candidate one path accepts cannot be a
  // candidate the other silently drops.
  // A calculated output that also carries its write log (`data-tooltip-log`, `updateModifiedDisplay`)
  // shows the log while its view is switched to it (toggleTooltipView).
  function tooltipTextOf(el) {
    return el && el.dataset
      && (el.dataset.tooltipView === 'log' && el.dataset.tooltipLog
        ? el.dataset.tooltipLog : el.dataset.tooltip);
  }

  function tooltipElementFrom(el) {
    while (el && el !== document.documentElement) {
      if (tooltipTextOf(el)) return el;
      el = el.parentElement;
    }
    return null;
  }

  function rectContainsPoint(rect, x, y) {
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }

  function tooltipElementAtPoint(x, y) {
    const direct = document.elementFromPoint(x, y);
    const el = tooltipElementFrom(direct);
    if (el) return el;
    if (direct && direct.closest && direct.closest('.modal-overlay.is-open')) return null;

    // Disabled or pointer-locked form controls may not become the event target.
    // Fall back to geometry so their tooltips still work while they remain locked.
    // Only accept a candidate if nothing else (an overlay, drawer, etc.) is covering it.
    const tooltipEls = Array.from(document.querySelectorAll('[data-tooltip]'));
    for (let i = tooltipEls.length - 1; i >= 0; i--) {
      const candidate = tooltipEls[i];
      const rect = candidate.getBoundingClientRect();
      if (rectContainsPoint(rect, x, y)) {
        // Accept when nothing is on top, or the resolved element is the candidate itself, a
        // descendant of it, or an ancestor of it. The ancestor case covers pointer-events:none
        // controls (a disabled control carrying a tooltip, `style.css`), where elementFromPoint
        // falls through to the enclosing grid.
        if (!direct || direct === candidate || candidate.contains(direct) || direct.contains(candidate)) return candidate;
      }
    }
    return null;
  }

  // Suppress the tooltip while a unit-combobox dropdown list is open. The list is
  // an absolutely-positioned <div> overlaying other tooltip-bearing controls, so
  // without this the tooltip would keep tracking whatever sits beneath the list.
  function isComboboxOpen(x, y) {
    const lists = document.querySelectorAll('.unit-dropdown-list');
    for (const list of lists) {
      if (list.style.display === 'none' || !list.offsetParent) continue;
      if (x === undefined) return true;
      if (rectContainsPoint(list.getBoundingClientRect(), x, y)) return true;
    }
    return false;
  }

  // Touch devices emit emulated mouse events after a tap; ignore mouse-driven
  // tooltip tracking briefly after any touch so long-press (below) owns the
  // tooltip there while real mice keep hover behavior on hybrid devices.
  let lastTouchAt = 0;

  // Remove only this controller's description; a control may have other accessible help.
  function describeAnchor(anchor, described) {
    const ids = new Set((anchor.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    if (described) ids.add(tip.id);
    else ids.delete(tip.id);
    if (ids.size) anchor.setAttribute('aria-describedby', Array.from(ids).join(' '));
    else anchor.removeAttribute('aria-describedby');
  }

  // Dismiss drops ownership, and returns a calculated output to its short view. Conceal keeps it
  // during a calculated output's temporary rewrite, so the same output can refresh its open chain
  // without another pointer or focus event.
  function hideTooltip() {
    tip.style.display = 'none';
    if (activeTooltip) {
      describeAnchor(activeTooltip.anchor, false);
      delete activeTooltip.el.dataset.tooltipView;
    }
    activeTooltip = null;
  }

  // A calculated output's two views: its changes by cause, and its write log. The switch is the
  // button the open tooltip carries (pointer or touch), a click on the output, or Enter or Space
  // while it has focus.
  function toggleTooltipView(el) {
    if (el.dataset.tooltipView === 'log') delete el.dataset.tooltipView;
    else el.dataset.tooltipView = 'log';
  }

  // Conceal: the owner is still under the pointer but currently has nothing to say. Keep it,
  // because a calculated output loses its trace transiently whenever the page is rendered
  // again (`renderPage`).
  // Dropping the owner there is permanent: with the pointer stationary no further mousemove
  // arrives, so no later refresh can re-show the overlay.
  function concealTooltip() {
    tip.style.display = 'none';
    if (activeTooltip) describeAnchor(activeTooltip.anchor, false);
  }

  function placeTooltip(left, top) {
    tip.style.left = Math.max(6, Math.min(left, window.innerWidth - tip.offsetWidth - 6)) + 'px';
    tip.style.top = Math.max(6, Math.min(top, window.innerHeight - tip.offsetHeight - 6)) + 'px';
  }

  function positionTooltipAtPointer(x, y) {
    const offX = 14, offY = 14;
    let left = x + offX;
    let top = y + offY;
    if (left + tip.offsetWidth > window.innerWidth) left = x - tip.offsetWidth - 6;
    if (top + tip.offsetHeight > window.innerHeight) top = y - tip.offsetHeight - 6;
    placeTooltip(left, top);
  }

  function positionTooltipAtElement(el) {
    const r = el.getBoundingClientRect();
    let x = Math.min(r.left, window.innerWidth - tip.offsetWidth - 6);
    let y = r.bottom + 8;
    if (y + tip.offsetHeight > window.innerHeight) y = Math.max(6, r.top - tip.offsetHeight - 8);
    placeTooltip(x, y);
  }

  // The owner's mode decides where the overlay stands and what moves it:
  // - 'hover': follows the pointer; leaving the element closes it.
  // - 'focus': keyboard focus on a control, anchored below it; hovering elsewhere replaces it.
  // - 'pinned': a calculated output clicked or keyboard-focused, or any tooltip pressed on. It
  //   stands still, at the point it was pinned relative to its element (`dx`, `dy`) or below the
  //   element, until a press elsewhere, Escape, or focus leaving its output closes it.
  // - 'touch': a long-press, anchored below the control until the next tap or scroll.
  function renderActiveTooltip() {
    const el = activeTooltip && activeTooltip.el;
    if (el && !el.isConnected) { hideTooltip(); return; }
    const text = tooltipTextOf(el);
    if (!text) { concealTooltip(); return; }
    tip.textContent = text;
    if (el.dataset.tooltipLog) {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'tt-toggle';
      toggle.tabIndex = -1;
      toggle.textContent = el.dataset.tooltipView === 'log' ? 'Show changes by cause'
        : 'Show write log';
      // Taking focus would move it off a focused output and close its tooltip.
      toggle.addEventListener('mousedown', e => e.preventDefault());
      toggle.addEventListener('click', () => {
        toggleTooltipView(el);
        renderActiveTooltip();
      });
      tip.append('\n', toggle);
    }
    tip.style.display = 'block';
    describeAnchor(activeTooltip.anchor, true);
    if (activeTooltip.mode === 'hover') {
      positionTooltipAtPointer(activeTooltip.x, activeTooltip.y);
    } else if (activeTooltip.mode === 'pinned' && activeTooltip.dx !== undefined) {
      const r = el.getBoundingClientRect();
      positionTooltipAtPointer(r.left + activeTooltip.dx, r.top + activeTooltip.dy);
    } else {
      positionTooltipAtElement(el);
    }
  }

  refreshVisibleTooltipForElement = el => {
    if (activeTooltip && activeTooltip.el === el) renderActiveTooltip();
  };

  function showTooltip(el, mode, point, anchor = el) {
    if (activeTooltip && activeTooltip.anchor !== anchor) {
      describeAnchor(activeTooltip.anchor, false);
    }
    activeTooltip = { el, anchor, mode, ...point };
    renderActiveTooltip();
  }

  // Pin at a pointer position, kept relative to the element so a scroll or re-render puts the
  // overlay back where it was pinned.
  function pinOffsetAt(el, x, y) {
    const r = el.getBoundingClientRect();
    return { dx: x - r.left, dy: y - r.top };
  }

  const isPinned = () => !!activeTooltip && activeTooltip.mode === 'pinned';

  // True from a mouse press until the browser has moved focus for it. A focus change the press
  // makes belongs to the press, which the mousedown and click handlers decide; only other focus
  // changes (the keyboard, the page) open or close a tooltip through focus.
  let pressFocusing = false;
  document.addEventListener('mousedown', e => {
    if (Date.now() - lastTouchAt < 800) return;
    pressFocusing = true;
    setTimeout(() => { pressFocusing = false; });
    if (!activeTooltip) return;
    if (tip.contains(e.target)) {
      // A press in the overlay (its button, its text, its scrollbar) pins it where it stands.
      if (activeTooltip.mode === 'hover') {
        Object.assign(activeTooltip, { mode: 'pinned' },
          pinOffsetAt(activeTooltip.el, activeTooltip.x, activeTooltip.y));
      }
      return;
    }
    // A press anywhere but the pinned tooltip and its element closes it.
    if (isPinned() && !activeTooltip.el.contains(e.target)) hideTooltip();
  }, true);

  document.addEventListener('mousemove', e => {
    if (Date.now() - lastTouchAt < 800 || isPinned()) return;
    // Keep a long chain in place while the reader moves into it to scroll.
    if (tip.contains(e.target)) return;
    if (isComboboxOpen(e.clientX, e.clientY)) { hideTooltip(); return; }
    const el = tooltipElementAtPoint(e.clientX, e.clientY);
    if (tooltipTextOf(el)) showTooltip(el, 'hover', { x: e.clientX, y: e.clientY });
    else hideTooltip();
  });
  document.addEventListener('mouseleave', () => {
    if (activeTooltip && activeTooltip.mode === 'hover') hideTooltip();
  });

  document.addEventListener('focusin', e => {
    if (Date.now() - lastTouchAt < 800 || pressFocusing || isComboboxOpen()) return;
    if (isPinned() && activeTooltip.anchor === e.target) return;
    const el = tooltipElementFrom(e.target);
    if (el) showTooltip(el, el.dataset.tooltipLog ? 'pinned' : 'focus', {}, e.target);
    else hideTooltip();
  });
  document.addEventListener('focusout', e => {
    if (pressFocusing || !activeTooltip || activeTooltip.anchor !== e.target) return;
    if (activeTooltip.mode === 'focus' || activeTooltip.mode === 'pinned') hideTooltip();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      clearTimeout(pressTimer);
      hideTooltip();
      return;
    }
    const el = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && el && el.dataset && el.dataset.tooltipLog
        && activeTooltip && activeTooltip.el === el) {
      e.preventDefault();
      toggleTooltipView(el);
      renderActiveTooltip();
    }
  });
  // A click on a calculated output pins its tooltip where the click was and switches its view; a
  // click on the output it is pinned to switches the view again. A tap's synthetic click is left
  // alone: a tap dismisses the tooltip, and the long-pressed tooltip's own button switches it.
  document.addEventListener('click', e => {
    if (Date.now() - lastTouchAt < 800 || tip.contains(e.target)) return;
    const el = e.target.closest && e.target.closest('[data-tooltip-log]');
    if (!el) return;
    toggleTooltipView(el);
    if (isPinned() && activeTooltip.el === el) renderActiveTooltip();
    else showTooltip(el, 'pinned', e.detail ? pinOffsetAt(el, e.clientX, e.clientY) : {});
  });

  // Touch: long-press (500ms, without moving) on a tooltip-bearing control
  // shows its tooltip anchored to the control; a plain tap keeps its normal
  // meaning (toggle/focus) and dismisses any visible tooltip, as does scrolling.
  let pressTimer = null;
  let pressShown = false;
  let touchInTooltip = false;
  document.addEventListener('touchstart', e => {
    lastTouchAt = Date.now();
    clearTimeout(pressTimer);
    pressShown = false;
    touchInTooltip = tip.contains(e.target);
    if (touchInTooltip) return;
    hideTooltip();
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (isComboboxOpen(t.clientX, t.clientY)) { hideTooltip(); return; }
    const el = tooltipElementAtPoint(t.clientX, t.clientY);
    if (el) {
      pressTimer = setTimeout(() => { pressShown = true; showTooltip(el, 'touch', {}); }, 500);
    }
  }, { passive: true });
  document.addEventListener('touchmove', () => {
    lastTouchAt = Date.now();
    clearTimeout(pressTimer);
    if (!touchInTooltip) hideTooltip();
  }, { passive: true });
  document.addEventListener('touchend', e => {
    lastTouchAt = Date.now();
    clearTimeout(pressTimer);
    // After a long-press, suppress the synthetic click so the control isn't
    // toggled, and leave the tooltip up until the next tap or scroll.
    if (touchInTooltip) return;
    if (pressShown && e.cancelable) e.preventDefault();
    else if (!pressShown) hideTooltip();
  }, { passive: false });
  document.addEventListener('touchcancel', () => {
    clearTimeout(pressTimer);
    if (!touchInTooltip) hideTooltip();
  }, { passive: true });
  document.addEventListener('scroll', e => {
    if (tip.contains(e.target)) return;
    if (activeTooltip && (activeTooltip.mode === 'focus' || isPinned())) renderActiveTooltip();
    else hideTooltip();
  }, true);
  window.addEventListener('resize', renderActiveTooltip);
}

// --- Presets Drawer ---
function initPresetsDrawer() {
  const drawer = document.getElementById('presetsDrawer');
  const toggle = document.getElementById('presetsToggle');
  const overlay = document.getElementById('presetsOverlay');

  function open() {
    drawer.classList.add('open');
    overlay.classList.add('active');
    toggle.setAttribute('aria-expanded', 'true');
    refreshPresetList();
  }
  function close() {
    drawer.classList.remove('open');
    overlay.classList.remove('active');
    toggle.setAttribute('aria-expanded', 'false');
  }

  toggle.addEventListener('click', () => {
    drawer.classList.contains('open') ? close() : open();
  });
  overlay.addEventListener('click', close);
}

// --- Boot ---

// The controls the page is built from: the globals frame, the card panels and their ability,
// hero and special-value blocks, the preset list, the tooltip and the drawers.
function buildCalculatorUi() {
  buildGlobalsFrame();
  for (const prefix of ['a', 'b']) {
    buildCardPanel(prefix);
    buildAbilitiesUI(prefix);
    buildHeroControls(prefix);
    buildModernSpecialCard(prefix);
    buildDosSpecialCard(prefix);
  }
  buildPresetButtons();
  initTooltip();
  initPresetsDrawer();
}

// The share button copies a link carrying the saved state (`collectState`, `ui_state.js`).
function copyShareLink() {
  const btn = document.getElementById('copyLinkBtn');
  // Build the share URL as a string and copy that — we deliberately don't touch
  // location.hash. Leaving our own address bar clean avoids a reload reverting to this
  // snapshot (the URL would otherwise win over the user's later localStorage edits) and
  // keeps the copy action from racing the hashchange importer.
  // Derive the base from location.href (minus any existing hash) rather than
  // origin + pathname: under file:// the origin is the literal string "null", which
  // would yield a broken "null/C:/...#s=..." link. href is correct for both http:// and
  // file://. Note: a file:// link only reopens on a machine with the same local path.
  const base = location.href.replace(/#.*$/, '');
  const url = base + '#s=' + lzEncode(JSON.stringify(collectState()));
  const original = btn.textContent;
  const flash = msg => {
    btn.textContent = msg;
    setTimeout(() => { btn.textContent = original; }, 1500);
  };
  // Fallback for non-secure contexts (e.g. file://) where navigator.clipboard is absent.
  const fallbackCopy = () => {
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url)
      .then(() => flash('Copied to clipboard!'))
      .catch(() => flash(fallbackCopy() ? 'Copied to clipboard!' : 'Copy failed'));
  } else {
    flash(fallbackCopy() ? 'Copied to clipboard!' : 'Copy failed');
  }
}

// The page's listeners: the one listener of the calculator's controls (`onCalculatorControl`),
// the buttons, the unit pickers, the matrix view and the share-link import.
function wireCalculatorEvents() {
  document.addEventListener('change', onCalculatorControl, true);
  document.addEventListener('input', onCalculatorControl, true);
  document.getElementById('swapBtn').addEventListener('click', swapAttackerDefender);
  document.getElementById('resetBtn').addEventListener('click', () => {
    try { localStorage.removeItem(PAGE_STATE_KEY); } catch (err) { /* ignore */ }
    resetCalculatorState();
    if (matrixCache) void renderMatrixSnapshot();
  });
  document.getElementById('copyLinkBtn').addEventListener('click', copyShareLink);
  // A #s= link pasted into an already-open tab is a same-document navigation: the browser
  // doesn't reload, so the boot never re-runs. The copy button never writes location.hash, so
  // every hashchange here is a genuine incoming navigation.
  window.addEventListener('hashchange', importHashStateLive);
  // Each panel's show-all toggles, which set the card view on both cards, and its focused ability
  // items, which stay visible while focused.
  document.addEventListener('click', e => {
    const btn = e.target.closest('.toggle-abil-btn');
    if (btn) toggleGroupInactive(btn.dataset.abilGroup);
  });
  document.querySelectorAll('.abil-item').forEach(item => {
    item.addEventListener('focusin', () => {
      item.classList.remove('abil-hidden');
    });
    item.addEventListener('focusout', () => {
      // Delay to allow click on another element within the same item
      setTimeout(() => updateAbilityVisibility(), 100);
    });
  });
  initUnitCombobox('a');
  initUnitCombobox('b');
  initMatrixModal();
  initMatrixPropCombobox('a');
  initMatrixPropCombobox('b');
  initMatrixPropCombobox('global');
  initResultsStrip();
}

// The page's start: once the engine modules are compiled (`dosEngineLoad`, `dos_module.js`), which
// preparation and the click run in and the matrix hands to its workers, the controls are built, the
// state the page loads with (`initialPageState`, `ui_state.js`) is committed, and the listeners are
// wired. The page is ready once its card is rendered (`calculatorReady`).
async function bootCalculator() {
  await dosEngineLoad();
  buildCalculatorUi();
  const rendered = commitPageState(initialPageState());
  wireCalculatorEvents();
  await rendered;
  window.calculatorReady = true;
}

bootCalculator();
