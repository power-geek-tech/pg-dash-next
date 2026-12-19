// Regional formats: the units and clock this display shows, whatever Home Assistant uses (Settings → This Device).
// Readings are converted when they're read (model.js, weather, history). A thermostat keeps its own values, in Home Assistant's
// unit: they're converted only to be shown, and a new setpoint is converted back (actions.js) before it's sent.

export const TEMP_UNITS = ['auto', 'F', 'C'];
export const TIME_FORMATS = ['auto', '12', '24'];
export const MEASURES = ['auto', 'imperial', 'metric'];
/** Temperature steps (Settings → Climate & Weather): 'auto' follows each thermostat's own step. */
export const TEMP_STEPS = ['auto', 'whole', 'half'];

/** 'F' or 'C' from any way of writing it ("°F", "F", "°C"); null for anything else. */
export const tempUnit = u => { const m = /^°?\s*([FC])$/i.exec(String(u ?? '').trim()); return m ? m[1].toUpperCase() : null; };

/** A temperature from one unit to another. Unknown units and missing values come back as they were. */
export function convertTemp(v, from, to) {
  if (v == null || !Number.isFinite(+v) || !from || !to || from === to) return v;
  return to === 'C' ? (v - 32) * 5 / 9 : v * 9 / 5 + 32;
}

/**
 * What this display shows: {temp, chosen, ha, measure}. `temp` is the unit shown, `chosen` the one picked in Settings (null: it follows
 * Home Assistant, and weather keeps the unit its service uses) and `ha` the one Home Assistant works in ('F', 'C', or null when it doesn't say).
 * `measure` is null while it follows Home Assistant: wind, pressure, visibility and rain then keep the units they arrive in.
 */
export function displayUnits(p, config) {
  const ha = tempUnit(config?.unit_system?.temperature);
  const chosen = tempUnit(p?.unitTemp);
  return {ha, chosen, temp: chosen || ha, measure: ['imperial', 'metric'].includes(p?.unitMeasure) ? p.unitMeasure : null,
    step: ['whole', 'half'].includes(p?.tempStep) ? p.tempStep : null};
}

/** 24-hour time? This display's choice, else what Home Assistant (or, through it, the device) uses. */
export const shows24 = (p, auto) => (p?.timeFormat === '24' ? true : p?.timeFormat === '12' ? false : !!auto);

// Each measured quantity: the units it can arrive in, as how many of the base unit one is, and the unit shown for each system.
const QUANTITIES = {
  wind: {units: {'km/h': 1, 'm/s': 3.6, mph: 1.609344, 'ft/s': 1.09728}, imperial: 'mph', metric: 'km/h', keep: {imperial: ['mph', 'ft/s'], metric: ['km/h', 'm/s']}},
  pressure: {units: {hPa: 1, mbar: 1, kPa: 10, mmHg: 1.333224, inHg: 33.86389, psi: 68.94757}, imperial: 'inHg', metric: 'hPa', keep: {imperial: ['inHg', 'psi'], metric: ['hPa', 'mbar', 'kPa', 'mmHg']}},
  distance: {units: {km: 1, m: 0.001, mi: 1.609344, ft: 0.0003048}, imperial: 'mi', metric: 'km', keep: {imperial: ['mi', 'ft'], metric: ['km', 'm']}},
  rain: {units: {mm: 1, cm: 10, in: 25.4}, imperial: 'in', metric: 'mm', keep: {imperial: ['in'], metric: ['mm', 'cm']}},
};

/** {value, unit} in the chosen system. One already in it (m/s for metric) or in a unit not known here stays as it is. */
export function convertMeasure(value, unit, kind, measure) {
  const q = QUANTITIES[kind];
  if (!measure || !q || !q.units[unit] || q.keep[measure].includes(unit)) return {value, unit};
  const to = q[measure];
  return {value: value == null || !Number.isFinite(+value) ? value : value * q.units[unit] / q.units[to], unit: to};
}

const WEATHER_TEMPS = ['temperature', 'apparent_temperature', 'dew_point', 'templow'];
const WEATHER_MEASURES = [['wind_speed', 'wind_speed_unit', 'wind'], ['wind_gust_speed', 'wind_speed_unit', 'wind'], ['pressure', 'pressure_unit', 'pressure'],
  ['visibility', 'visibility_unit', 'distance'], ['precipitation', 'precipitation_unit', 'rain']];
/**
 * A weather entity's attributes, or one of its forecasts, in this display's units. A forecast has no units of its own:
 * it uses those of the entity it came from (`from`, the attributes as Home Assistant gives them).
 */
export function weatherIn(values, u, from = values) {
  if (!values || !u) return values;
  if (!u.chosen && !u.measure) return values;
  const out = {...values}, t = tempUnit(from.temperature_unit) || u.ha;
  for (const k of WEATHER_TEMPS) if (u.chosen && out[k] != null) out[k] = convertTemp(out[k], t, u.chosen);
  if (values.temperature_unit && u.chosen) out.temperature_unit = `°${u.chosen}`;
  for (const [k, unitKey, kind] of WEATHER_MEASURES) {
    const c = convertMeasure(values[k], from[unitKey], kind, u.measure);
    if (values[k] != null) out[k] = c.value;
    if (values[unitKey]) out[unitKey] = c.unit;
  }
  return out;
}

/**
 * The step a thermostat is shown and moved by, in the unit shown. `pick` (Temperature steps) is 'whole', 'half' or null. With none it's
 * the thermostat's own step, or 1 °F or 0.5 °C when the display converts. A pick is never finer than the thermostat accepts: Half
 * degrees on one that takes whole degrees stays at 1.
 */
export function climateGrid(e) {
  const same = !e.show || e.show === e.unit, pick = e.pick === 'whole' ? 1 : e.pick === 'half' ? 0.5 : null;
  if (!pick) return same ? e.step : e.show === 'C' ? 0.5 : 1;
  return same ? Math.max(pick, e.step) : pick;
}

/** Half degrees picked, but this thermostat only takes whole degrees (or coarser), so it keeps its own step. */
export const halfFallsBack = e => e?.pick === 'half' && (!e.show || e.show === e.unit) && e.step > 0.5;

/**
 * A thermostat as this display shows it: the same entity with its temperatures converted, setpoints to the step used in that unit
 * (1 °F or 0.5 °C, or the Temperature steps pick). Only for drawing; commands use the entity itself.
 */
export function shownClimate(e) {
  const same = !e?.show || e.show === e.unit;
  if (!e || (same && !e.pick)) return e;
  const to = same ? e.unit : e.show, step = climateGrid(e);
  const at = grid => v => (v == null ? v : Math.round(Math.round(convertTemp(v, e.unit, to) / grid) * grid * 1000) / 1000), set = at(step);
  return {...e, unit: to, step, current: e.current == null ? null : e.pick ? set(e.current) : Math.round(at(0.1)(e.current) * 10) / 10,
    target: set(e.target), low: set(e.low), high: set(e.high), min: set(e.min), max: set(e.max)};
}

/** Comfort marks in a unit: below `cool` a room is cold, above `warm` it's hot; the dial runs from `lo` to `hi`. */
export const tempMarks = unit => (unit === 'C' ? {cool: 18, warm: 23.5, lo: 13, hi: 29} : {cool: 64, warm: 74, lo: 55, hi: 85});
