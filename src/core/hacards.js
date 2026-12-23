// Home Assistant cards on Home (3.1.0, item 83): a Lovelace card the user writes in YAML, from any integration or Marketplace project,
// shown on this display's Home. Each is {id, name, yaml} in the profile's `haCards`, kept as the text the user typed so their layout and
// comments survive an edit; it's read when the card is drawn. No DOM here: index.js `_mountHaCards()` makes the card with Home
// Assistant's own card helpers, as the live camera and the map already are.
import {readYaml} from './yaml.js';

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
