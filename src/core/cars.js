// The Vehicles page: what each car reports, read from the entities of the devices vehicles.js decides are cars.
// Nothing here is per integration: entities are recognized by their domain, device class and name, so a Ford, a Kia or an EV all read the same.
// Only what the car provides is filled in; the page leaves out the rest.

const CAR_OFF = new Set(['unavailable', 'unknown']);
const words = (id, s) => `${id.split('.')[1]} ${s?.attributes?.friendly_name || ''}`.toLowerCase().replace(/[_.]/g, ' ');
const numOf = s => { const v = parseFloat(s?.state); return Number.isFinite(v) ? v : null; };
const unitOf = s => s?.attributes?.unit_of_measurement || '';
const isDistance = u => /^(mi|km|miles|kilometers)$/i.test(u);

// What each reading is, by its words. The first that matches an entity takes it, so the narrower ones come first.
const CAR_READINGS = [
  ['odometer', /\bodometer\b|\bmileage\b|\btotal distance\b/],
  ['tire', /\b(tire|tyre)s?\b.*\bpressure\b|\bpressure\b.*\b(tire|tyre)s?\b|\b(tire|tyre)\b/],
  ['evRange', /\b(ev|electric|battery)\b.*\brange\b|\brange\b.*\b(ev|electric|battery)\b/],
  ['fuelRange', /\b(fuel|gas|petrol)\b.*\brange\b|\brange\b.*\b(fuel|gas|petrol)\b/],
  ['range', /\brange\b|\bdistance to empty\b|\bremaining distance\b/],
  ['fuel', /\bfuel\b|\bgas tank\b|\bpetrol\b/],
  ['battery', /\b(ev )?battery\b|\bstate of charge\b|\bsoc\b|\bcharge level\b/],
  ['charging', /\bcharging\b|\bcharge (state|status)\b/],
  ['plug', /\bplug(ged)?\b|\bcharg(e|ing) (cable|port)\b/],
  ['updated', /\blast (update|updated|seen|contact|refresh)\b|\bupdated at\b/],
];
const START_WORDS = /\b(remote )?(engine )?start\b|\bignition\b|\bstart engine\b/;
// "Start hazard lights", "Start charging": not the engine.
const NOT_START = /\b(hazard|horn|lights?|flash|charg(e|ing)|update|refresh)\b/;
// A window or mirror heater isn't an open window.
const NOT_OPEN = /\b(heater|heated|heating|defrost|defog|lock(ed)?)\b/;
// What says a battery drives the car, not the 12-volt one an engine starts from.
const EV_WORDS = /\b(ev|hv|high voltage|traction|state of charge|soc)\b/;
const OPEN_CLASSES = new Set(['door', 'window', 'opening', 'garage_door']);

/**
 * The cars, each with what the page shows. Sorted by name.
 * @param {{states: object, entities: Array, devices: Array}} ha
 * @param {Set<string>} carIds  device ids that are cars (vehicleDevices)
 * @param {{exclude?: Set<string>, names?: Record<string,string>, photos?: Record<string,string>}} [opts]  ids left out of PG Dash, names given on this display (a car's own is keyed by its device: `device:<id>`),
 *   and photos uploaded in PG Dash, by device: they win over the integration's own
 */
export function carList(ha, carIds, {exclude = new Set(), names = {}, photos = {}} = {}) {
  if (!carIds.size) return [];
  const states = ha.states || {}, devices = new Map((ha.devices || []).map(d => [d.id, d]));
  const byCar = new Map([...carIds].map(d => [d, []]));
  for (const r of ha.entities || []) if (byCar.has(r.device_id) && states[r.entity_id] && !exclude.has(r.entity_id)) byCar.get(r.device_id).push(r);
  const out = [];
  for (const [dev, regs] of byCar) {
    if (!regs.length) continue;
    const d = devices.get(dev) || {};
    const car = readCar(dev, d, regs, states, names[`device:${dev}`]);
    if (photos[dev]) { car.picture = photos[dev]; car.ownPhoto = true; }
    out.push(car);
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

function readCar(dev, d, regs, states, alias) {
  const car = {id: dev, name: alias || d.name || 'Car', make: makeName(d.manufacturer), model: modelName(d.model), picture: null, ownPhoto: false,
    fuelLow: null, tireStatus: null, tireWarn: null,
    fuel: null, battery: null, range: null, odometer: null, charging: null, plugged: null, lock: null, climate: null, start: null,
    where: null, open: [], tires: [], entities: [], updated: 0, available: false};
  let pictureRank = 9, batteryWords = '';
  for (const r of regs) {
    const id = r.entity_id, s = states[id], a = s.attributes || {}, domain = id.split('.')[0], w = words(id, s), off = CAR_OFF.has(s.state);
    car.entities.push(id);
    if (!off) car.available = true;
    const t = Date.parse(s.last_updated || s.last_changed);
    if (Number.isFinite(t) && t > car.updated && !off) car.updated = t;
    // A photo: an image entity first, then the tracker's or any other entity's own picture.
    const pic = a.entity_picture, rank = domain === 'image' ? 0 : domain === 'device_tracker' ? 1 : 2;
    if (pic && rank < pictureRank && !off) { car.picture = pic; pictureRank = rank; }
    if (domain === 'lock' && !car.lock) car.lock = id;
    else if (domain === 'climate' && !car.climate) car.climate = id;
    else if (domain === 'device_tracker' && !car.where) car.where = id;
    else if ((domain === 'button' || domain === 'switch') && START_WORDS.test(w) && !NOT_START.test(w) && !car.start) car.start = id;
    else if (domain === 'binary_sensor') {
      if (a.device_class === 'battery_charging' || (/\bcharging\b/.test(w) && !a.device_class)) car.charging ??= id;
      else if (a.device_class === 'plug' || /\bplug(ged)?\b|\bcharg(e|ing) cable\b/.test(w)) car.plugged ??= id;
      else if (/\bfuel\b.*\blow\b|\blow fuel\b/.test(w)) car.fuelLow ??= id;
      else if (/\b(tire|tyre)s?\b/.test(w)) car.tireWarn ??= id;
      else if (NOT_OPEN.test(w) || (a.device_class && !OPEN_CLASSES.has(a.device_class))) continue;
      else if (OPEN_CLASSES.has(a.device_class) || /\b(door|window|trunk|tailgate|hood|bonnet|frunk|sunroof)s?\b/.test(w)) { if (s.state === 'on') car.open.push(id); }
    } else if (domain === 'sensor') {
      // Some integrations sum the doors or windows up in words ("Closed") and the tires in a status ("NORMAL_OPERATION").
      if (numOf(s) == null && !off && !a.device_class) {
        if (/\b(door|window)s?\b|\bdoor ?status\b|\bwindow ?position\b/.test(w) && !NOT_OPEN.test(w)) { if (!/closed|ok|normal/i.test(s.state)) car.open.push(id); continue; }
        if (/\b(tire|tyre)s?\b/.test(w)) { car.tireStatus ??= id; continue; }
      }
      const kind = CAR_READINGS.find(([k, re]) => re.test(w) && fits(k, s))?.[0];
      if (kind === 'tire') car.tires.push(id);
      else if (kind === 'evRange' || kind === 'fuelRange') car[kind] ??= id;
      else if (kind && kind !== 'updated') { if (kind === 'battery' && !car.battery) batteryWords = w; car[kind] ??= id; }
      else if (kind === 'updated' && a.device_class === 'timestamp') { const u = Date.parse(s.state); if (Number.isFinite(u)) car.lastReport = u; }
    }
  }
  if (car.battery && !(car.charging || car.plugged || car.evRange || EV_WORDS.test(batteryWords))) car.battery = null;
  // An EV's range is its battery's; a hybrid has both and a total. The total wins, then the one that matches what's shown.
  car.range ??= car.battery && !car.fuel ? car.evRange : car.fuelRange || car.evRange;
  if (car.lastReport) car.updated = car.lastReport;
  delete car.evRange; delete car.fuelRange; delete car.lastReport;
  return car;
}

// A reading counts only when its value can be what it says: a percent for levels, a distance for range and odometer.
function fits(kind, s) {
  const u = unitOf(s), a = s.attributes || {};
  // A key fob's or the 12-volt battery isn't what drives the car.
  if (kind === 'battery' && /\b(fob|key|12 ?v|aux|auxiliary|starter)\b/.test(words(s.entity_id || '.', s))) return false;
  if (kind === 'fuel' || kind === 'battery') return u === '%' || (kind === 'battery' && a.device_class === 'battery');
  if (kind === 'range' || kind === 'evRange' || kind === 'fuelRange' || kind === 'odometer') return isDistance(u) || a.device_class === 'distance';
  if (kind === 'tire') return a.device_class === 'pressure' || /^(psi|kpa|bar)$/i.test(u);
  if (kind === 'charging' || kind === 'plug') return !u;
  return true;
}

/** A reading as {value, unit} for the page: rounded, with its own unit. Null when it has none. */
export function carReading(states, id) {
  const s = id && states[id];
  if (!s || CAR_OFF.has(s.state)) return null;
  const v = numOf(s);
  if (v == null) return {value: s.state, unit: ''};
  const u = unitOf(s);
  return {value: v, text: Math.round(v).toLocaleString('en-US'), unit: u === 'miles' ? 'mi' : u === 'kilometers' ? 'km' : u};
}

/** Where the car is: Home, a zone's name, Away, or null. */
export function carWhere(states, id) {
  const s = id && states[id];
  if (!s || CAR_OFF.has(s.state)) return null;
  if (s.state === 'home') return 'Home';
  if (s.state === 'not_home') return 'Away';
  return states[`zone.${s.state}`]?.attributes?.friendly_name || s.state.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
}

/** The lock's state for the page: 'locked', 'unlocked', 'moving' (locking or unlocking), 'jammed' or 'unknown'. An unanswering lock is never locked. */
export function carLockState(states, id) {
  const s = id && states[id]?.state;
  if (s === 'locked' || s === 'unlocked' || s === 'jammed') return s;
  if (s === 'locking' || s === 'unlocking' || s === 'opening') return 'moving';
  return 'unknown';
}

/** "Ford Motor Company" → "Ford", "Kia USA" → "Kia". */
export function makeName(v) {
  return String(v || '').replace(/\s+(motor company|motor co\.?|motors?|usa|us|north america|america|corporation|corp\.?|inc\.?|llc|ag|gmbh|group)\b\.?/gi, '').trim();
}
/** "TELLURIDE" → "Telluride"; "F-150" and "EV9" stay as they are. */
export function modelName(v) {
  return String(v || '').split(' ').map(x => (/^[A-Z]{4,}$/.test(x) ? x[0] + x.slice(1).toLowerCase() : x)).join(' ').trim();
}

/** Tire pressures from a status sensor's attributes ("2.38 bar"), leaving out the placard values. */
export function tireAttrs(states, id) {
  const a = (id && states[id]?.attributes) || {};
  return Object.entries(a).filter(([k, v]) => !/placard|recommended|target/i.test(k) && typeof v === 'string' && /^\d+(\.\d+)? ?(psi|bar|kpa)$/i.test(v.trim()))
    .map(([, v]) => { const [, n, u] = v.trim().match(/^(\d+(?:\.\d+)?) ?(\w+)$/); return {value: +n, unit: u.toLowerCase() === 'kpa' ? 'kPa' : u.toLowerCase()}; });
}
