// The Vehicles page: what each car reports, read from the entities of the devices vehicles.js decides are cars.
// Nothing here is per integration: entities are recognized by their domain, device class and name, so a Ford, a Kia or an EV all read the same.
// Only what the car provides is filled in; the page leaves out the rest.
import {arranged} from './arrange.js';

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
// Remote start's other controls (3.0, punch list 62): a separate Stop, an Extend, and what says whether it's running now.
const STOP_WORDS = /\b(remote |engine )?stop\b|\bstop engine\b/;
const EXTEND_WORDS = /\bextend/;
const RUN_SENSOR = /\bremote ?start (status|state)\b|\bengine (status|state|running)\b|\b(engine|ignition)\b/;
const NOT_RUN = /\b(check|light|warning|fault|oil|hours?|temp(erature)?|countdown|time|coolant|load|rpm)\b/;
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

// What can tell when the car last sent something: its readings, lock, location and climate.
const READING_DOMAINS = new Set(['sensor', 'binary_sensor', 'lock', 'device_tracker', 'climate']);

function readCar(dev, d, regs, states, alias) {
  const car = {id: dev, name: alias || d.name || 'Car', make: makeName(d.manufacturer), model: modelName(d.model), picture: null, ownPhoto: false,
    fuelLow: null, tireStatus: null, tireWarn: null,
    fuel: null, battery: null, range: null, odometer: null, charging: null, plugged: null, lock: null, climate: null, start: null, stop: null, extend: null, running: null, platform: null,
    where: null, open: [], tires: [], entities: [], minor: [], updated: 0, available: false};
  let pictureRank = 9, batteryWords = '';
  for (const r of regs) {
    const id = r.entity_id, s = states[id], a = s.attributes || {}, domain = id.split('.')[0], w = words(id, s), off = CAR_OFF.has(s.state);
    car.entities.push(id);
    if (r.entity_category || r.hidden) car.minor.push(id);   // diagnostic and config entities: kept out of the way in Details
    if (!off) car.available = true;
    car.platform ??= r.platform || null;
    // Without the car's own last-report sensor, the newest change among its readings stands in. Buttons (their state is when
    // they were last pressed), settings and diagnostic entities don't count: pressing Refresh mustn't make old fuel look fresh.
    const t = Date.parse(s.last_updated || s.last_changed);
    if (Number.isFinite(t) && t > car.updated && !off && READING_DOMAINS.has(domain) && !r.entity_category && !r.hidden) car.updated = t;
    // A photo: an image entity first, then the tracker's or any other entity's own picture.
    const pic = a.entity_picture, rank = domain === 'image' ? 0 : domain === 'device_tracker' ? 1 : 2;
    if (pic && rank < pictureRank && !off) { car.picture = pic; pictureRank = rank; }
    if (domain === 'lock' && !car.lock) car.lock = id;
    else if (domain === 'climate' && !car.climate) car.climate = id;
    else if (domain === 'device_tracker' && !car.where) car.where = id;
    else if (domain === 'button' && EXTEND_WORDS.test(w)) car.extend ??= id;   // a car's only Extend is its remote start's ("Extend time", "extendremotestart")
    else if (domain === 'button' && STOP_WORDS.test(w) && !NOT_START.test(w) && !/\bcharg/.test(w)) car.stop ??= id;
    else if ((domain === 'button' || domain === 'switch') && START_WORDS.test(w) && !NOT_START.test(w) && !car.start) car.start = id;
    else if ((domain === 'sensor' || domain === 'binary_sensor') && RUN_SENSOR.test(w) && !NOT_RUN.test(w) && !car.running && (domain === 'binary_sensor' || !a.unit_of_measurement)) car.running = id;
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
      else if (kind === 'updated' && a.device_class === 'timestamp') { const u = Date.parse(s.state); if (Number.isFinite(u)) car.lastReport = Math.max(car.lastReport || 0, u); }
    }
  }
  if (car.battery && !(car.charging || car.plugged || car.evRange || EV_WORDS.test(batteryWords))) car.battery = null;
  // An EV's range is its battery's; a hybrid has both and a total. The total wins, then the one that matches what's shown.
  car.range ??= car.battery && !car.fuel ? car.evRange : car.fuelRange || car.evRange;
  if (car.lastReport) car.updated = car.lastReport;
  car.reported = !!car.lastReport;   // false: `updated` is only the newest reading's change, so the page says "Last change"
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

/**
 * The Vehicles page's lock summary: "All locked" only when every car with a lock says locked. Otherwise the parts that
 * aren't: "1 unlocked", "1 jammed", "2 not confirmed" (not answering, or still locking). Empty when no car has a lock.
 */
export function carsLockSummary(cars, states) {
  const n = {locked: 0, unlocked: 0, jammed: 0, other: 0};
  for (const c of cars) if (c.lock) { const st = carLockState(states, c.lock); n[st in n ? st : 'other']++; }
  if (!n.unlocked && !n.jammed && !n.other) return n.locked ? 'All locked' : '';
  return [n.unlocked ? `${n.unlocked} unlocked` : '', n.jammed ? `${n.jammed} jammed` : '', n.other ? `${n.other} not confirmed` : ''].filter(Boolean).join(' · ');
}

/**
 * What the car's tire warning says: 'warn', 'ok', 'unknown' (a warning sensor or status that isn't answering, so OK can't
 * be claimed) or null (the car has neither).
 */
export function carTireAlert(car, states) {
  const srcs = [car.tireWarn, car.tireStatus].filter(Boolean).map(id => ({id, s: states[id]?.state}));
  if (!srcs.length) return null;
  const known = srcs.filter(x => x.s != null && !CAR_OFF.has(x.s));
  if (known.some(x => (x.id === car.tireWarn ? x.s === 'on' : !/^(normal|ok|off|false)$/i.test(x.s)))) return 'warn';
  return known.length === srcs.length ? 'ok' : 'unknown';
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

// Details: what owners look at, in this order. Each entry: [icon, words]. An entity takes the first it matches.
const KEY_READINGS = [
  ['fuel', /\bfuel\b.*\b(level|percent)\b|\bfuel\b$/], ['battery', /^(?!.*\b(12 ?v|aux|auxiliary|starter|fob|key)\b).*(\bbattery\b|\bstate of charge\b|\bsoc\b)/],
  ['gauge', /\brange\b|\bdistance to empty\b/], ['gauge', /\bodometer\b|\bmileage\b/], ['droplet', /\boil\b/],
  ['tire', /\b(tire|tyre)s?\b/], ['bolt', /\bcharg(e|ing)\b.*\b(power|rate|time|remaining|limit|target|current)\b|\b(time|minutes) to (full|charge)\b/],
  ['battery', /\b12 ?v\b|\baux(iliary)? battery\b|\bstarter battery\b/], ['thermo', /\b(outside|exterior|ambient|outdoor)\b.*\btemp/], ['thermo', /\b(cabin|interior|inside)\b.*\btemp/],
  ['thermo', /\bcoolant\b|\bengine temp/], ['door', /\b(door|window|trunk|tailgate|hood|bonnet|frunk|sunroof|liftgate)s?\b/], ['wrench', /\bservice\b|\bmaintenance\b|\bwasher fluid\b|\bbrake fluid\b/],
  ['gauge', /\bspeed\b/], ['pin', /\blocation\b|\baddress\b/],
];
// What nobody looks at day to day: kept under Show more, whatever its category says.
const MINOR_WORDS = /\b(firmware|software|update|version|ota|refresh|sync|request|api|debug|rssi|signal|wifi|vin|token|error|last (seen|update|updated|contact|refresh)|updated at|deep sleep|wake|data|status code|polling|interval|alarm count|identifier|serial)\b/;
// Controls an owner reaches for. The rest (refresh, update, force anything, selects and numbers) go under More controls.
const KEY_CONTROLS = /\b(lock|start|stop|ignition|engine|climate|defrost|defog|seat|steering|heat(ed|er|ing)?|horn|lights?|flash|hazard|charg(e|ing)|trunk|tailgate|frunk|window|vent|precondition)\b/;
const CONTROL_DOMAINS = new Set(['lock', 'switch', 'button', 'climate', 'select', 'number', 'cover', 'update', 'input_boolean']);

const readingRank = (id, states) => { const w = words(id, states[id]); const k = KEY_READINGS.findIndex(([, re]) => re.test(w)); return k; };

/** The icon a reading in Details gets. */
export function readingIcon(id, states) {
  const k = readingRank(id, states);
  if (k >= 0) return KEY_READINGS[k][0];
  return id.startsWith('device_tracker.') ? 'pin' : id.startsWith('binary_sensor.') ? 'check' : 'info';
}

/**
 * Details, sorted for people: `key` readings first (what owners look at, in KEY_READINGS' order), then `more` (everything else it
 * reports), and the controls split the same way: `controls` (everyday) and `extra` (refresh, update, settings).
 */
export function carDetailLists(car, states) {
  const minor = new Set(car.minor || []), key = [], more = [], controls = [], extra = [];
  for (const id of car.entities) {
    const d = id.split('.')[0], w = words(id, states[id]);
    const quiet = minor.has(id) || MINOR_WORDS.test(w) || d === 'update';
    if (CONTROL_DOMAINS.has(d)) ((!quiet && KEY_CONTROLS.test(w) && d !== 'select' && d !== 'number') || d === 'lock' || d === 'climate' ? controls : extra).push(id);
    else if (d === 'image') continue;
    else (!quiet && (readingRank(id, states) >= 0 || d === 'device_tracker') ? key : more).push(id);
  }
  const rank = id => { const k = readingRank(id, states); return k < 0 ? 99 : k; };
  const name = id => states[id]?.attributes?.friendly_name || id;
  key.sort((a, b) => rank(a) - rank(b) || name(a).localeCompare(name(b)));
  more.sort((a, b) => name(a).localeCompare(name(b)));
  const cOrder = id => ['lock', 'climate', 'switch', 'button', 'cover'].indexOf(id.split('.')[0]);
  controls.sort((a, b) => cOrder(a) - cOrder(b) || name(a).localeCompare(name(b)));
  extra.sort((a, b) => name(a).localeCompare(name(b)));
  return {key, more, controls, extra};
}

export const CAR_KEY_SHOWN = 6;   // key readings shown before Show more, unless this display chose otherwise

/** The sections a car's Details rows are arranged and hidden in, per display. */
export const carSections = car => ({read: `car-read:${car.id}`, ctl: `car-ctl:${car.id}`});

/**
 * Details as this display shows them: `main` and `rest` (behind Show more) for readings, `controls` and `extra` (behind More
 * controls), each in this display's order without hidden rows. Several tires are one row, held by `tireLead` (its first tire).
 * `p.carFold` moves a row: 'more' puts it behind its button, 'main' keeps it out from behind it.
 */
export function carDetailRows(car, states, p = {}) {
  const lists = carDetailLists(car, states), fold = p.carFold || {}, sec = carSections(car);
  let {key, more} = lists, tireLead = null;
  if (car.tires.length > 1) {
    const tires = new Set(car.tires);
    tireLead = car.tires.find(x => key.includes(x)) || car.tires.find(x => more.includes(x)) || null;
    key = key.filter(id => !tires.has(id) || id === tireLead); more = more.filter(id => !tires.has(id) || id === tireLead);
  }
  const split = (sect, firsts, others, cap) => {
    const shown = new Set(arranged(p, sect, [...firsts, ...others]));   // without hidden rows
    const lead = firsts.filter(id => shown.has(id) && fold[id] !== 'more').slice(0, cap);
    const top = new Set([...lead, ...[...firsts, ...others].filter(id => shown.has(id) && fold[id] === 'main')]);
    return [arranged(p, sect, [...firsts, ...others].filter(id => top.has(id))), arranged(p, sect, [...firsts, ...others].filter(id => shown.has(id) && !top.has(id)))];
  };
  const [main, rest] = split(sec.read, key, more, CAR_KEY_SHOWN), [controls, extra] = split(sec.ctl, lists.controls, lists.extra, Infinity);
  return {main, rest, controls, extra, tireLead};
}

// The standard parts of a car's card. Settings → Vehicles can leave any of them off every card (profile `carHide`); a car's own
// choices (profile `carCard`: {<device>: {off: [part], on: [part or entity id]}}) win over that, for that car only.
export const CAR_PARTS = ['energy', 'odometer', 'lock', 'climate', 'tires'];

/** Whether a standard part shows on this car's card: `key => boolean`. */
export function carPartShown(car, p = {}) {
  const own = p.carCard?.[car.id] || {}, all = new Set(p.carHide || []);
  return key => !(own.off || []).includes(key) && (!all.has(key) || (own.on || []).includes(key));
}

/** Readings added to this car's card from Details, in the order they were added. */
export const carCardAdded = (car, p = {}) => (p.carCard?.[car.id]?.on || []).filter(id => !CAR_PARTS.includes(id) && car.entities.includes(id));

/** The standard part of the card an entity already is (fuel, battery and range are 'energy'), or null. */
export function carPartOf(car, id) {
  if ([car.fuel, car.battery, car.range, car.fuelLow].includes(id)) return 'energy';
  if (id === car.odometer) return 'odometer';
  if (id === car.lock) return 'lock';
  if (id === car.climate) return 'climate';
  if (car.tires.includes(id) || id === car.tireStatus || id === car.tireWarn) return 'tires';
  return null;
}

/** Whether `what` (a part or an entity id) is on this car's card. */
export const onCarCard = (car, p, what) => (CAR_PARTS.includes(what) ? carPartShown(car, p)(what) : carCardAdded(car, p).includes(what));

/** Profile patch that puts `what` (a part or an entity id) on this car's card, or moves it to Details only. */
export function carCardPatch(car, p, what, show) {
  const own = p.carCard?.[car.id] || {}, part = CAR_PARTS.includes(what);
  let off = (own.off || []).filter(x => x !== what), on = (own.on || []).filter(x => x !== what);
  if (part && !show) off.push(what);
  if (show && (!part || (p.carHide || []).includes(what))) on.push(what);
  const next = {...(p.carCard || {})};
  if (off.length || on.length) next[car.id] = {...(off.length ? {off} : {}), ...(on.length ? {on} : {})}; else delete next[car.id];
  return {carCard: next};
}

/** Cleans `carCard` read from storage. */
export function cleanCarCard(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out = {}, ent = /^[a-z_]+\.[\w]+$/;
  for (const [dev, x] of Object.entries(v).slice(0, 40)) {
    if (!/^[\w-]+$/.test(dev) || !x || typeof x !== 'object') continue;
    const off = Array.isArray(x.off) ? [...new Set(x.off.filter(k => CAR_PARTS.includes(k)))] : [];
    const on = Array.isArray(x.on) ? [...new Set(x.on.filter(k => typeof k === 'string' && (CAR_PARTS.includes(k) || ent.test(k))))].slice(0, 12) : [];
    if (off.length || on.length) out[dev] = {...(off.length ? {off} : {}), ...(on.length ? {on} : {})};
  }
  return out;
}

/** Cleans `carFold` read from storage: entity id → 'more' or 'main'. */
export function cleanCarFold(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  return Object.fromEntries(Object.entries(v).filter(([k, x]) => /^[a-z_]+\.[\w]+$/.test(k) && (x === 'more' || x === 'main')).slice(0, 300));
}

/** The car's comfort switches and heaters, for its Climate popup: defrost, seats, steering wheel. */
export function carComfort(car, states) {
  return car.entities.filter(id => /^(switch|binary_sensor|select|input_boolean)\./.test(id) && /\b(defrost|defog|seat|steering|heat(ed|er|ing)?|vent(ilat|ed)?|cool(ed|ing)? seat|mirror)\b/.test(words(id, states[id])));
}

/** Outside and cabin temperatures, when the car reports them as sensors. */
export function carTemps(car, states) {
  const find = re => car.entities.find(id => id.startsWith('sensor.') && re.test(words(id, states[id])) && numOf(states[id]) != null) || null;
  return {outside: find(/\b(outside|exterior|ambient|outdoor)\b.*\btemp|\bair temp/), cabin: find(/\b(cabin|interior|inside)\b.*\btemp/)};
}

/** A tire's corner from its name, for the tire popup: 'fl', 'fr', 'rl', 'rr' or null (a spare, or one it can't tell). */
export function tireCorner(text) {
  const w = String(text).toLowerCase().replace(/[_.]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
  const front = /\b(front|fl|fr)\b|front ?(left|right)/.test(w) || /^(fl|fr)$/.test(w), rear = /\b(rear|back|rl|rr)\b|rear ?(left|right)/.test(w);
  const left = /\bleft\b|\b(fl|rl)\b|(front|rear)left/.test(w), right = /\bright\b|\b(fr|rr)\b|(front|rear)right/.test(w);
  if ((front || rear) && (left || right)) return `${front ? 'f' : 'r'}${left ? 'l' : 'r'}`;
  return null;
}

/** Each tire with its corner, value and unit: from tire sensors, or from a status sensor's attributes. */
export function carTires(car, states) {
  const out = car.tires.map(id => ({id, corner: tireCorner(words(id, states[id])), ...(carReading(states, id) || {})})).filter(t => typeof t.value === 'number');
  if (out.length) return out;
  const a = (car.tireStatus && states[car.tireStatus]?.attributes) || {};
  return Object.entries(a).filter(([k, v]) => !/placard|recommended|target/i.test(k) && typeof v === 'string' && /^\d+(\.\d+)? ?(psi|bar|kpa)$/i.test(v.trim()))
    .map(([k, v]) => { const [, n, u] = v.trim().match(/^(\d+(?:\.\d+)?) ?(\w+)$/); return {id: null, corner: tireCorner(k.replace(/([a-z])([A-Z])/g, '$1 $2')), value: +n, unit: u.toLowerCase() === 'kpa' ? 'kPa' : u.toLowerCase()}; });
}

/** The pressure under which a tire counts as low, in its unit. */
export const tireFloor = unit => (/kpa/i.test(unit) ? 190 : /bar/i.test(unit) ? 1.9 : 28);

/**
 * Integrations that start a car through an action rather than a button or switch (3.0, punch list 62): a climate start with a length
 * and a temperature, sent to the car's device. Only offered while Home Assistant has the action. Add one here as it's confirmed.
 */
export const CAR_ACTIONS = {
  kia_uvo: {start: 'start_climate', stop: 'stop_climate', min: [1, 30],   // Kia, Hyundai and Genesis (Kia UVO / Hyundai Bluelink)
    data: (dev, {min, temp}) => ({device_id: dev, duration: min, climate: true, temperature: temp, heating: '0', defrost: false})},
};

/**
 * How this car starts and stops, and whether it's running, from what its integration gave (never from names a person chose):
 * start {kind: switch|button|action, id}, stop the same or null, extend (a button) or null, running true/false/null (can't tell),
 * offline when the start control isn't answering.
 */
export function carControls(car, states, services = {}) {
  const act = CAR_ACTIONS[car.platform], via = act && services?.[car.platform]?.[act.start] ? act : null;
  const start = car.start ? {kind: car.start.startsWith('switch.') ? 'switch' : 'button', id: car.start} : via ? {kind: 'action', domain: car.platform, service: via.start} : null;
  if (!start) return null;
  const sw = start.kind === 'switch' && states[car.start];
  const stop = start.kind === 'switch' ? {kind: 'switch', id: car.start} : car.stop ? {kind: 'button', id: car.stop}
    : via && services[car.platform][via.stop] ? {kind: 'action', domain: car.platform, service: via.stop} : null;
  return {start, stop, extend: car.extend || null, running: carRunning(car, states), offline: start.kind !== 'action' ? !states[car.start] || states[car.start].state === 'unavailable' : !car.available, opts: start.kind === 'action' ? via : null, sw: !!sw};
}

/** Is it running now? A start switch that's on, a running sensor, or a remote start status that isn't idle; null when nothing says. */
export function carRunning(car, states) {
  if (car.start?.startsWith('switch.') && states[car.start] && states[car.start].state !== 'unavailable') return states[car.start].state === 'on';
  const s = car.running && states[car.running];
  if (!s || ['unknown', 'unavailable', ''].includes(s.state)) return null;
  if (car.running.startsWith('binary_sensor.')) return s.state === 'on';
  return !/^(inactive|off|false|0|stopped|not ?running|idle|none|ready|engine ?off|n\/a)$/i.test(String(s.state).trim());
}

/** The service call for a start or stop. `opts` is the length and temperature, for a car that starts through an action. */
export function carStartCall(ctl, what, car, opts = {}) {
  const c = what === 'stop' ? ctl.stop : ctl.start;
  if (!c) return null;
  if (c.kind === 'action') return {domain: c.domain, service: c.service, data: what === 'stop' ? {device_id: car.id} : CAR_ACTIONS[c.domain].data(car.id, opts)};
  return {domain: c.id.split('.')[0], service: c.kind === 'button' ? 'press' : what === 'stop' ? 'turn_off' : 'turn_on', data: {entity_id: c.id}};
}

/** The choices for an action start, kept per car on a display (profile `carStart`), in the house's temperature unit. */
export function carStartOpts(saved, act, unit) {
  const f = unit === '°F', [lo, hi] = act?.min || [1, 10];
  const min = Math.max(lo, Math.min(hi, Math.round(+saved?.min) || 10)), temp = +saved?.temp;
  return {min, temp: Number.isFinite(temp) && temp >= (f ? 60 : 16) && temp <= (f ? 85 : 30) ? temp : f ? 72 : 21, unit: f ? '°F' : '°C'};
}
