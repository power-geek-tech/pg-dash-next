// Reads Home Assistant's registries over the frontend's existing websocket connection.
import {energyRates} from './energy.js';

/** Loads areas, floors, devices and entity display info. Missing APIs (older HA) degrade to empty lists. */
export async function loadRegistries(connection) {
  const ask = type => connection.sendMessagePromise({type}).catch(() => null);
  const [areas, floors, devices, display, labels, energy] = await Promise.all([
    ask('config/area_registry/list'), ask('config/floor_registry/list'),
    ask('config/device_registry/list'), ask('config/entity_registry/list_for_display'), ask('config/label_registry/list'),
    ask('energy/get_prefs'),   // for Home's Energy card; null where it's refused or the Energy integration is off
  ]);
  return {
    energy: energyRates(energy),
    areas: areas || [], floors: floors || [], labels: (labels || []).map(l => ({id: l.label_id, name: l.name || ''})),
    devices: (devices || []).map(d => ({id: d.id, name: d.name_by_user || d.name, rawName: d.name || null, area_id: d.area_id, manufacturer: d.manufacturer || null, model: d.model || null, entry_type: d.entry_type || null, created_at: +d.created_at || 0})),
    entities: fromDisplayRegistry(display),
  };
}

/** `list_for_display` uses short keys; this expands them. Categories 0/1 are config/diagnostic. */
export function fromDisplayRegistry(display) {
  if (!display?.entities) return [];
  const cats = display.entity_categories || {};
  return display.entities.map(e => ({
    entity_id: e.ei, device_id: e.di || null, area_id: e.ai || null, name: e.en || '',
    has_entity_name: !!e.hn, platform: e.pl || null, entity_category: e.ec != null ? (cats[e.ec] || 'other') : null, hidden: !!e.hb, labels: e.lb || [],
  }));
}
