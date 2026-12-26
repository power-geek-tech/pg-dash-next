/**
 * Airing tips (item 123): one short, quiet line for a room whose air could do with a window open. Rules of thumb only, so a
 * display turns them on itself (profile `airTips`, off by default). Never a popup, a sound or an alert.
 *
 * In order, the first that holds:
 *  - stuffy: a CO₂ sensor (in ppm) at or above AIR_CO2 ppm;
 *  - warm: the room at or above AIR_WARM °C (79 °F) and outside at least AIR_COOLER °C (4 °F) cooler, from the weather;
 *  - humid: the room at or above AIR_HUMID % and the air outside holding less water than the room's, by AIR_DRIER g/m³.
 *    Relative humidity alone can't say that: cold air at 90 % holds less water than a warm room at 65 %.
 * Warm and humid need the weather's temperature (and humidity); without them only stuffy can show.
 */

export const AIR_CO2 = 1200;
export const AIR_HUMID = 65;
export const AIR_WARM = {C: 26, F: 79};
export const AIR_COOLER = {C: 2, F: 4};
export const AIR_DRIER = 1;

const toC = (v, unit) => (unit === 'F' ? (v - 32) * 5 / 9 : v);

/** Water held in the air, in g/m³, from a temperature in °C and relative humidity in %. Magnus formula; good from -30 to 50 °C. */
export function absHumidity(tC, rh) {
  if (!Number.isFinite(tC) || !Number.isFinite(rh)) return null;
  return 6.112 * Math.exp(17.67 * tC / (tC + 243.5)) * rh * 2.1674 / (273.15 + tC);
}

/** The room's highest CO₂ reading in ppm, from its air sensors that are online; null without one. */
export function roomCo2(m, R) {
  const v = (R?.air || []).map(id => m?.sensors?.[id]).filter(s => s?.available && s.air === 'carbon_dioxide' && /^ppm$/i.test(s.unit || '') && Number.isFinite(s.value)).map(s => s.value);
  return v.length ? Math.max(...v) : null;
}

/** Outside: the first weather entity's temperature (in the display's unit, as the model keeps it) and humidity. */
export function outsideAir(m) {
  const w = (m?.weather || []).find(x => !['unavailable', 'unknown'].includes(x.state));
  return w ? {temperature: Number.isFinite(w.temperature) ? w.temperature : null, humidity: Number.isFinite(w.humidity) ? w.humidity : null} : null;
}

/**
 * The tip for one room, or null. `unit` is the display's temperature unit ('C' or 'F'; the room's reading and the weather's
 * are both in it). {kind, icon, text (the popup's line), short (the room card's)}.
 */
export function airTip(m, R, unit) {
  if (!R) return null;
  const u = unit === 'F' ? 'F' : 'C', co2 = roomCo2(m, R);
  if (co2 != null && co2 >= AIR_CO2) return {kind: 'stuffy', icon: 'wind', text: `Stuffy (CO₂ ${Math.round(co2)} ppm): open a window`, short: 'Stuffy: air it'};
  const out = outsideAir(m), t = Number.isFinite(R.temperature) ? R.temperature : null;
  if (out?.temperature != null && t != null && t >= AIR_WARM[u] && out.temperature <= t - AIR_COOLER[u])
    return {kind: 'warm', icon: 'thermo', text: `Warm in here: it’s ${Math.round(out.temperature)}° outside, open a window`, short: 'Warm: air it'};
  const h = Number.isFinite(R.humidity) ? R.humidity : null;
  if (h != null && h >= AIR_HUMID && t != null && out?.temperature != null && out.humidity != null) {
    const inside = absHumidity(toC(t, u), h), outside = absHumidity(toC(out.temperature, u), out.humidity);
    if (inside != null && outside != null && outside <= inside - AIR_DRIER) return {kind: 'humid', icon: 'droplet', text: 'Humid: the air outside is drier, open a window', short: 'Humid: air it'};
  }
  return null;
}
