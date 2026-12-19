// First run after install: offer an admin a ready-made PG Dash dashboard at the top of their sidebar.
// Pure parts only; the prompt and the calls are in src/ui/firstrun.js.
export const BOARD_PATH = 'pg-dash';
export const BOARD_MARK_KEY = 'pg_dash_setup';   // frontend user data: {state: 'created' | 'dismissed' | 'existing', at}
export const SIDEBAR_KEY = 'sidebar';            // Home Assistant's own per-user sidebar order: {panelOrder, hiddenPanels}

// Any dashboard that already holds the card (or the pre-1.0 `custom:pg-dash`) means PG Dash is set up.
export function boardHasCard(config) {
  try { return JSON.stringify(config ?? {}).includes('"custom:pg-dash'); } catch { return false; }
}

// A URL path no dashboard uses yet: pg-dash, then pg-dash-2, pg-dash-3…
export function boardPath(dashboards) {
  const used = new Set((dashboards || []).map(d => d?.url_path));
  if (!used.has(BOARD_PATH)) return BOARD_PATH;
  for (let i = 2; ; i++) if (!used.has(`${BOARD_PATH}-${i}`)) return `${BOARD_PATH}-${i}`;
}

export function boardCreateMsg(path) {
  return {type: 'lovelace/dashboards/create', url_path: path, title: 'PG Dash', icon: 'mdi:tablet-dashboard', show_in_sidebar: true, require_admin: false, mode: 'storage'};
}

// The same view the README's manual steps give.
export function boardConfig() {
  return {views: [{title: 'Home', path: 'home', type: 'panel', cards: [{type: 'custom:pg-dash-next'}]}]};
}

// Puts `path` first and unhides it; every other panel keeps its place after it.
export function sidebarFirst(value, path) {
  const v = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const list = x => (Array.isArray(x) ? x : []).filter(p => typeof p === 'string' && p !== path);
  return {...v, panelOrder: [path, ...list(v.panelOrder)], hiddenPanels: list(v.hiddenPanels)};
}

// Ask once, only an admin, only where PG Dash isn't already in use.
export function boardOffer({admin, mark, cardSeen, displays, inUse}) {
  return !!admin && !mark && !cardSeen && !(displays > 0) && !inUse;
}
