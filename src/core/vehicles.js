// Cars and other vehicles in Home Assistant. A car's thermostat, locks, doors and batteries aren't the house's, so the house lists leave them out.
// Decided for a whole device, in this order: what someone chose on this display, the integration it comes from, then what its sensors measure.
// When unsure it stays a house device: losing a real thermostat or lock is worse than showing a car.

// Integrations that are only ever for vehicles. Ones that also bring house devices (a home battery, a wall charger) are judged by their sensors instead.
const VEHICLE_PLATFORMS = new Set(['audiconnect', 'bmw_connected_drive', 'fordpass', 'jlrincontrol', 'kia_uvo', 'leapmotor', 'mazda', 'mbapi2020', 'mercedesmeapi',
  'myskoda', 'nissan_connect', 'nissan_leaf', 'nissan_leaf_obd_ble', 'onstar', 'onstar2mqtt', 'polestar_api', 'porscheconnect', 'renault', 'rivian', 'skodaconnect', 'starline', 'stellantis_vehicles',
  'subaru', 'toyota', 'toyota_na', 'uconnect', 'volkswagen_we_connect_id', 'volkswagencarnet', 'volvo', 'volvo_cars', 'volvooncall', 'vw_connect', 'cupra_connect', 'mg_saic', 'saic_mg', 'bluelink']);
// What only a road vehicle reports. One of these is needed, with a second sign of any kind, before an unknown device counts as one.
const ROAD_SIGNS = [/\bodometer\b|\bmileage\b/, /\b(tire|tyre)s?\b/];
const OTHER_SIGNS = [/\bfuel\b/, /\b(ignition|engine)\b/, /\b(trunk|bonnet|tailgate|frunk|windshield)\b/, /\b(ev battery|driving range|battery range|charge port|charging cable)\b/, /\bparking brake\b|\bgear (lever|position)\b/];
/** What a device can be set to by hand: a vehicle, or part of the house. */
export const VEHICLE_KINDS = ['car', 'house'];

/**
 * The devices that are vehicles, as a Set of device ids.
 * @param {Record<string, object>} states
 * @param {Array} entities  registry [{entity_id, device_id, platform}]. The answer is kept for as long as this list is the same one.
 * @param {Record<string, string>} [chosen]  device id → VEHICLE_KINDS, set by hand on this display
 */
export function vehicleDevices(states, entities = [], chosen = {}) {
  if (!foundVehicles.has(entities)) foundVehicles.set(entities, findVehicles(states, entities));
  const out = new Set(foundVehicles.get(entities));
  for (const [d, kind] of Object.entries(chosen)) { if (kind === 'car') out.add(d); else if (kind === 'house') out.delete(d); }
  return out;
}
const foundVehicles = new WeakMap();   // thousands of names to read, and it's asked on every update

function findVehicles(states, entities) {
  const out = new Set(), signs = new Map();
  for (const r of entities) {
    const id = r.entity_id;
    if (!r.device_id || out.has(r.device_id)) continue;
    if (VEHICLE_PLATFORMS.has(r.platform)) { out.add(r.device_id); continue; }
    const text = `${id.split('.')[1]} ${states[id]?.attributes?.friendly_name || ''}`.toLowerCase().replace(/[_.]/g, ' ');
    let s = signs.get(r.device_id);
    const mark = k => { if (!s) signs.set(r.device_id, s = new Set()); s.add(k); };
    ROAD_SIGNS.forEach((re, i) => { if (re.test(text)) mark(`road${i}`); });
    OTHER_SIGNS.forEach((re, i) => { if (re.test(text)) mark(`other${i}`); });
    if (id.startsWith('device_tracker.')) mark('where');
  }
  for (const [d, s] of signs) if (s.size > 1 && [...s].some(k => k.startsWith('road'))) out.add(d);
  return out;
}
