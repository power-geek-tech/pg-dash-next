// Home Assistant cards on Home (3.1.0, item 83): a Lovelace card the user writes in YAML, from any integration or Marketplace project,
// shown on this display's Home. Each is {id, name, yaml} in the profile's `haCards`, kept as the text the user typed so their layout and
// comments survive an edit; it's read when the card is drawn. No DOM here: index.js `_mountHaCards()` makes the card with Home
// Assistant's own card helpers, as the live camera and the map already are.
import {readYaml, writeYaml} from './yaml.js';

export const MAX_HA_CARDS = 12;
export const HA_YAML_MAX = 20000;
/** A Home Assistant card's id on a screen (Tiles) and in menus. */
export const haKey = id => `ha~${id}`;
export const haIdOf = key => (typeof key === 'string' && key.startsWith('ha~') ? key.slice(3) : null);

/** The saved list, cleaned: a short id, a name (may be empty) and the YAML text. */
export function cleanHaCards(v) {
  if (!Array.isArray(v)) return [];
  const seen = new Set();
  return v.filter(c => c && typeof c === 'object' && typeof c.id === 'string' && /^[a-z0-9]{1,12}$/.test(c.id) && typeof c.yaml === 'string' && !seen.has(c.id) && seen.add(c.id))
    .slice(0, MAX_HA_CARDS).map(c => ({id: c.id, name: typeof c.name === 'string' ? c.name.trim().slice(0, 60) : '', yaml: c.yaml.slice(0, HA_YAML_MAX)}));
}

export const haCardOf = (p, key) => (p.haCards || []).find(c => c.id === haIdOf(key)) || null;

/** A new id no card on this display has. */
export function newHaId(list, rnd = Math.random) {
  for (;;) { const id = `c${Math.floor(rnd() * 36 ** 5).toString(36)}`; if (!(list || []).some(c => c.id === id)) return id; }
}

/**
 * What a card's YAML says: {config} to draw, or {error, line}. A card needs a `type`; `custom:x` is the custom element x, anything else
 * Home Assistant's own hui-x-card.
 */
export function haConfig(yaml) {
  if (!String(yaml || '').trim()) return {error: 'Paste the card’s YAML here, starting with type:', line: null};
  const r = readYaml(yaml);
  if (r.error) return r;
  const v = r.value;
  if (typeof v === 'string' && /^[\w-]+:\S/.test(v)) return {error: 'A key needs a space after its colon, as in type: entities', line: 1};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {error: 'A card is a set of key: value lines, starting with type:', line: 1};
  if (typeof v.type !== 'string' || !v.type.trim()) return {error: 'Start with type:, the kind of card, such as type: custom:mushroom-light-card', line: null};
  if (v.type === 'custom:pg-dash-next') return {error: 'PG Dash can’t show itself inside itself', line: null};
  return {config: v};
}

/** The custom element a card's type needs, or null for one of Home Assistant's own (loaded with the frontend). */
export function haCustomTag(config) {
  const t = String(config?.type || '');
  return t.startsWith('custom:') ? t.slice(7).trim() : null;
}

/** The name to show for a card: the one given, else its title, else its type in words. */
export function haCardName(c, config) {
  if (c?.name) return c.name;
  if (typeof config?.title === 'string' && config.title.trim()) return config.title.trim().slice(0, 60);
  const t = (haCustomTag(config) || String(config?.type || 'card')).replace(/-card$/, '').replace(/[-_]+/g, ' ').trim();
  return t ? t[0].toUpperCase() + t.slice(1) : 'Home Assistant card';
}

/**
 * Home Assistant's theme variables, set from PG Dash's own on the card's host: they pass into the card's shadow DOM, so it takes the
 * display's colors. The card's own background goes, since it sits on a PG Dash card already.
 */
export const HA_THEME_VARS = [
  ['--ha-card-background', 'transparent'], ['--card-background-color', 'var(--glass-solid,#1b1f27)'], ['--ha-card-box-shadow', 'none'],
  ['--ha-card-border-width', '0'], ['--ha-card-border-radius', '14px'], ['--primary-text-color', 'var(--ink)'], ['--secondary-text-color', 'var(--ink2)'],
  ['--disabled-text-color', 'var(--ink3)'], ['--text-primary-color', '#fff'], ['--primary-color', 'var(--accent)'], ['--accent-color', 'var(--accent)'],
  ['--divider-color', 'var(--stroke)'], ['--secondary-background-color', 'var(--track)'], ['--primary-background-color', 'var(--glass-solid,#1b1f27)'],
  ['--state-icon-color', 'var(--ink2)'], ['--paper-item-icon-color', 'var(--ink2)'], ['--error-color', 'var(--bad)'], ['--warning-color', 'var(--warn)'],
  ['--success-color', 'var(--good)'], ['--info-color', 'var(--accent)'], ['--mdc-theme-primary', 'var(--accent)'],
].map(([k, v]) => `${k}:${v}`).join(';');

// Copy from a dashboard (3.1.0, item 86): the user's Lovelace dashboards, the cards on one, and a picked card's YAML for the editor.

/** `lovelace/dashboards/list`'s answer as the picker's list: the default dashboard (url_path null) first, then the rest by title. */
export function haDashboards(res) {
  const list = (Array.isArray(res) ? res : []).filter(d => d && typeof d.url_path === 'string' && d.url_path)
    .map(d => ({path: d.url_path, title: String(d.title || d.url_path), icon: d.icon || null, mode: d.mode || 'storage'}))
    .sort((a, b) => a.title.localeCompare(b.title));
  return [{path: null, title: 'Overview', icon: 'mdi:view-dashboard', mode: 'storage'}, ...list];
}

/** The `lovelace/config` message for a dashboard (no url_path for the default one). */
export const haDashMessage = path => ({type: 'lovelace/config', ...(path ? {url_path: path} : {}), force: false});

/** What a card is, in a line: its entity, or how many it has, or the card it holds. */
function haCardWhat(c) {
  if (typeof c.entity === 'string') return c.entity;
  if (Array.isArray(c.entities) && c.entities.length) return c.entities.length === 1 ? String(c.entities[0]?.entity || c.entities[0]) : `${c.entities.length} entities`;
  if (Array.isArray(c.cards)) return `${c.cards.length} card${c.cards.length === 1 ? '' : 's'} inside`;
  if (c.card && typeof c.card === 'object') return `holds a ${String(c.card.type || 'card').replace(/^custom:/, '')} card`;
  return '';
}

/**
 * A dashboard's cards, view by view: [{view, cards: [{n, name, type, what}]}], `n` the card's place in `all`, its config. Cards in
 * sections count as their view's. A dashboard Home Assistant makes itself (a strategy) has no cards to copy: {strategy: true}.
 * PG Dash's own card is left out, since it can't go inside itself.
 */
export function haDashCards(config) {
  if (!config || typeof config !== 'object') return {views: [], all: [], strategy: false};
  if (config.strategy) return {views: [], all: [], strategy: true};
  const all = [], views = [];
  (Array.isArray(config.views) ? config.views : []).forEach((v, i) => {
    if (!v || typeof v !== 'object') return;
    const own = [...(Array.isArray(v.cards) ? v.cards : []), ...(Array.isArray(v.sections) ? v.sections.flatMap(s => (Array.isArray(s?.cards) ? s.cards : [])) : [])];
    const cards = own.filter(c => c && typeof c === 'object' && typeof c.type === 'string' && c.type !== 'custom:pg-dash-next').map(c => {
      all.push(c);
      return {n: all.length - 1, name: haCardName({name: typeof c.name === 'string' ? c.name.trim().slice(0, 60) : ''}, c), type: c.type, what: haCardWhat(c)};
    });
    views.push({view: String(v.title || v.path || `View ${i + 1}`), strategy: !!v.strategy, cards});
  });
  return {views: views.filter(v => v.cards.length || v.strategy), all, strategy: false};
}

/** A copied card's YAML for the editor box. Section-only placement (grid_options, view_layout) stays: Home Assistant's own cards ignore it here. */
export const haCopyYaml = config => writeYaml(config).slice(0, HA_YAML_MAX);
