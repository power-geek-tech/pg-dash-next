// How soon a change in Home Assistant has to show. Rebuilding the model reads every entity, so on a large home a slow tablet
// spends tens of milliseconds on it: changes nobody can see wait for the regular redraw, and plain sensor readings for a few seconds.

/** Shows within a second: anything someone switches, opens, locks or watches move. */
export const CHANGE_NOW = 0;
/** A sensor reading: within SENSOR_WAIT_MS. */
export const CHANGE_SOON = 1;
/** A diagnostic or hidden reading PG Dash doesn't show: the next regular redraw (every 15 s) rebuilds. */
export const CHANGE_LATER = 2;
export const SENSOR_WAIT_MS = 5000;

/**
 * The ids Home Assistant keeps out of the way (hidden, or a config or diagnostic entity), from the entity registry.
 * @param {Array<{entity_id:string, hidden?:boolean, entity_category?:string|null}>} entities
 */
export function unlistedIds(entities) {
  return new Set((entities || []).filter(e => e.hidden || e.entity_category).map(e => e.entity_id));
}

/** One changed entity's urgency. `shown`: the model has it (so some page can show it). */
export function entityUrgency(id, unlisted, shown) {
  const domain = id.slice(0, id.indexOf('.'));
  if (domain !== 'sensor' && domain !== 'binary_sensor') return CHANGE_NOW;
  if (unlisted.has(id) && !shown) return CHANGE_LATER;
  return domain === 'sensor' ? CHANGE_SOON : CHANGE_NOW;   // doors, windows and motion show at once
}

/**
 * The most urgent change between two `hass.states`. The same object (Home Assistant's theme or user changed) and any entity
 * added or removed count as now.
 * @param {Record<string, object>|undefined} before
 * @param {Record<string, object>} after
 * @param {{unlisted: Set<string>, shown: (id:string) => boolean}} known
 */
export function changeUrgency(before, after, {unlisted, shown}) {
  if (!before || before === after) return CHANGE_NOW;
  let level = CHANGE_LATER, count = 0;
  for (const id in after) {
    count++;
    const was = before[id];
    if (was === after[id]) continue;
    if (!was) return CHANGE_NOW;
    level = Math.min(level, entityUrgency(id, unlisted, shown(id)));
    if (level === CHANGE_NOW) return CHANGE_NOW;
  }
  if (count !== Object.keys(before).length) return CHANGE_NOW;   // one went away
  return level;
}

/** How long after the last rebuild a change of this urgency rebuilds again; null waits for the regular redraw. */
export function changeWait(level, sinceLast, soonest) {
  if (level === CHANGE_LATER) return null;
  return Math.max(0, (level === CHANGE_SOON ? SENSOR_WAIT_MS : soonest) - sinceLast);
}

/** Home Assistant's events for registry changes: rooms, floors, devices and entities added, renamed or moved. */
export const REGISTRY_EVENTS = ['area_registry_updated', 'floor_registry_updated', 'device_registry_updated', 'entity_registry_updated'];
/** After a registry event, wait for the burst to end (adding a device changes several entries). */
export const REGISTRY_SETTLE_MS = 10000;
/** Read the registries again this often even without events, in case one was missed while the connection was down. */
export const REGISTRY_FALLBACK_MS = 6 * 3600e3;
