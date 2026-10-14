// The colour scheme: the viewer's preference, not calculator state (CLAUDE.md, Input/output
// contract). It is stored under its own key, apart from the page state, so a share link does not
// carry it and Reset keeps it. Loaded in the document head so the stored scheme is on the root
// before the first paint; the picker in the version bar is filled once the body exists.
//
// Each id names a `:root[data-scheme]` block in `style.css`, the only place the colours are
// written.
const COLOUR_SCHEMES = Object.freeze([
  { id: 'parchment', label: 'Parchment' },
  { id: 'vellum', label: 'Vellum' },
  { id: 'sage', label: 'Sage' },
  { id: 'dawn', label: 'Dawn' },
  { id: 'stone', label: 'Stone and bronze' },
  { id: 'spellbook', label: 'Spellbook' },
  { id: 'slate', label: 'Slate' },
  { id: 'navy', label: 'Navy' },
  { id: 'twilight', label: 'Twilight' },
  { id: 'grove', label: 'Grove' },
  { id: 'contrast', label: 'High contrast' },
]);

// The scheme a viewer without a stored choice sees.
const DEFAULT_COLOUR_SCHEME = 'parchment';

const COLOUR_SCHEME_KEY = 'colourScheme_v1';

function isColourScheme(id) {
  return COLOUR_SCHEMES.some(scheme => scheme.id === id);
}

// The stored scheme, or the default. A stored scheme this build no longer offers is discarded.
function storedColourScheme() {
  let stored = null;
  try { stored = localStorage.getItem(COLOUR_SCHEME_KEY); } catch (err) { return DEFAULT_COLOUR_SCHEME; }
  if (stored === null) return DEFAULT_COLOUR_SCHEME;
  if (isColourScheme(stored)) return stored;
  try { localStorage.removeItem(COLOUR_SCHEME_KEY); } catch (err) { /* ignore */ }
  return DEFAULT_COLOUR_SCHEME;
}

function applyColourScheme(id) {
  if (!isColourScheme(id)) throw new Error(`applyColourScheme: no colour scheme ${JSON.stringify(id)}`);
  document.documentElement.dataset.scheme = id;
}

function initColourSchemePicker() {
  const select = document.getElementById('colourScheme');
  if (!select) throw new Error('initColourSchemePicker: no #colourScheme select in the page');
  for (const scheme of COLOUR_SCHEMES) select.add(new Option(scheme.label, scheme.id));
  select.value = document.documentElement.dataset.scheme;
  select.addEventListener('change', () => {
    applyColourScheme(select.value);
    try { localStorage.setItem(COLOUR_SCHEME_KEY, select.value); } catch (err) { /* ignore */ }
  });
  // A scheme id with no block in style.css would leave every colour unset.
  const root = document.documentElement;
  const current = root.dataset.scheme;
  for (const scheme of COLOUR_SCHEMES) {
    root.dataset.scheme = scheme.id;
    if (!getComputedStyle(root).getPropertyValue('--panel').trim()) {
      throw new Error(`initColourSchemePicker: style.css defines no colours for the scheme `
        + `${JSON.stringify(scheme.id)}`);
    }
  }
  root.dataset.scheme = current;
}

if (typeof document !== 'undefined' && document.documentElement) {
  applyColourScheme(storedColourScheme());
  document.addEventListener('DOMContentLoaded', initColourSchemePicker);
}
