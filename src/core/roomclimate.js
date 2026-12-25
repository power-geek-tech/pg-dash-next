// Room climate (3.7.0, item 109): a Tiles card for one room's readings, its temperature, humidity, air quality and anything put in the
// room by hand. No DOM here. The card id is `rr~<area id>`; what it leaves out is the hide list `rr:<area id>` (per display, exported).
import {isHidden} from './arrange.js';
import {AIR_SHORT} from './model.js';

export const RR = 'rr~';
export const rrSection = area => `rr:${area}`;
/** The room's own temperature and humidity (the averaged reading) get these keys; anything else is its entity id. */
export const RR_TEMP = 'pg.temperature', RR_HUM = 'pg.humidity';

/**
 * Every reading the room has, in order: temperature, humidity, then its air-quality and by-hand readings (a sensor already counted
 * in the temperature or humidity is left out). Each is {key, name, kind, text, value, sensor}, `sensor` the id its history is drawn
 * from (or null). With `p`, only the ones this display shows.
 */
export function roomReadings(m, area, p = null) {
  const R = m?.rooms?.[area];
  if (!R) return [];
  const out = [], first = kind => [...(R.sources?.[kind] || []), ...(R.offline?.[kind] || [])].find(id => m.sensors?.[id]) || null;
  if (R.temperature != null) out.push({key: RR_TEMP, name: 'Temperature', kind: 'temperature', text: `${Math.round(R.temperature)}°`, value: R.temperature, sensor: first('temperature')});
  if (R.humidity != null) out.push({key: RR_HUM, name: 'Humidity', kind: 'humidity', text: `${Math.round(R.humidity)}%`, value: R.humidity, sensor: first('humidity')});
  const counted = new Set([...(R.sources?.temperature || []), ...(R.sources?.humidity || [])]);
  for (const id of R.readings || []) {
    const r = m.readings?.[id];
    if (!r || counted.has(id)) continue;
    out.push({key: id, name: AIR_SHORT[r.deviceClass] || r.name, kind: r.deviceClass === 'humidity' ? 'humidity' : r.deviceClass === 'temperature' ? 'temperature' : 'reading', text: r.text, value: null, sensor: m.sensors?.[id] ? id : null});
  }
  return p ? out.filter(x => !isHidden(p, rrSection(area), x.key)) : out;
}
