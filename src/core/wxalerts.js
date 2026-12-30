// A forecast day's summary in words, and the weather warnings for it (3.7.0, punch list 107).
// Home Assistant's weather entities have no text summary, so the summary is built from the day's hourly forecast. Warnings come
// from an alerts integration when the house has one: CAP Alerts (recommended), NWS Alerts or the built-in MeteoAlarm. Formats
// are pinned in test/wxalerts.test.js from CAP Alerts 0.9.1, NWS Alerts and MeteoAlarm's docs. Nothing found means nothing shown.
import {zDayKey, zHour} from './zone.js';

export const ALERT_PLATFORMS = ['cap_alerts', 'nws_alerts', 'meteoalarm'];
export const CAP_ALERTS_URL = 'https://github.com/seevee/cap_alerts';
export const CAP_ALERTS_HACS = 'https://my.home-assistant.io/redirect/hacs_repository/?owner=seevee&repository=cap_alerts&category=integration';
const WXA_SEV = ['extreme', 'severe', 'moderate', 'minor', 'unknown'];
const wxaSev = v => { const s = String(v || '').trim().toLowerCase(); return WXA_SEV.includes(s) ? s : 'unknown'; };
const wxaMs = v => { const t = v ? Date.parse(v) : NaN; return Number.isFinite(t) ? t : null; };
const wxaTxt = v => (v == null ? '' : String(v).trim());

/** True when the house has an alerts integration, even with no warning standing: a registry entity of one, or one's attributes. */
export function hasAlertSource(states = {}, registry = null) {
  if (registry) for (const e of registry.values ? registry.values() : registry) if (ALERT_PLATFORMS.includes(e?.platform)) return true;
  return Object.values(states).some(s => { const a = s?.attributes || {}; return a.incident_platform_version != null || Array.isArray(a.Alerts) || a.awareness_level != null; });
}

/**
 * The warnings standing now or coming, most severe first: [{key, source, severity, event, headline, description, instruction,
 * start, end, web, area}], times in ms (null when the source doesn't say). Ended, canceled and expired ones are left out, and
 * one warning read from two integrations is kept once.
 */
export function weatherAlerts(states = {}, now = Date.now()) {
  let list = WXA_READ.get(states);
  if (!list) WXA_READ.set(states, list = wxaRead(states));
  return list.filter(x => !(x.end != null && x.end <= now));
}
const WXA_READ = new WeakMap();   // one search of every entity per states object (docs/DEVELOPMENT.md, Principles)

function wxaRead(states) {
  const out = [];
  for (const [id, s] of Object.entries(states)) {
    const a = s?.attributes || {};
    if (a.incident_platform_version != null) {   // CAP Alerts: one sensor per alert, state = severity
      if (['cancel', 'expired'].includes(a.phase) || s.state === 'unavailable') continue;
      out.push({key: `${id}|${a.id || ''}`, source: 'CAP Alerts', severity: wxaSev(a.severity_normalized || s.state), event: wxaTxt(a.event) || wxaTxt(a.headline),
        headline: wxaTxt(a.headline), description: wxaTxt(a.description), instruction: wxaTxt(a.instruction),
        start: wxaMs(a.onset) ?? wxaMs(a.effective) ?? wxaMs(a.sent), end: wxaMs(a.ends) ?? wxaMs(a.expires), web: wxaTxt(a.web), area: wxaTxt(a.area_desc)});
    } else if (Array.isArray(a.Alerts)) {   // NWS Alerts: one sensor, a list
      a.Alerts.forEach((x, i) => x && out.push({key: `${id}|${x.ID || i}`, source: 'NWS Alerts', severity: wxaSev(x.Severity), event: wxaTxt(x.Event) || wxaTxt(x.Headline),
        headline: wxaTxt(x.Headline), description: wxaTxt(x.Description), instruction: wxaTxt(x.Instruction),
        start: wxaMs(x.Onset) ?? wxaMs(x.Sent), end: wxaMs(x.Ends) ?? wxaMs(x.Expires), web: wxaTxt(x.URL), area: wxaTxt(x.AreasAffected)}));
    } else if (a.awareness_level != null && id.startsWith('binary_sensor.')) {   // MeteoAlarm: on while the most severe one stands
      if (s.state !== 'on') continue;
      const level = String(a.awareness_level).split(';').map(t => t.trim());
      out.push({key: id, source: 'MeteoAlarm', severity: wxaSev(a.severity || level[2]), event: wxaTxt(a.event) || wxaTxt(a.headline),
        headline: wxaTxt(a.headline), description: wxaTxt(a.description), instruction: wxaTxt(a.instruction),
        start: wxaMs(a.onset) ?? wxaMs(a.effective), end: wxaMs(a.expires), web: '', area: ''});
    }
  }
  const seen = new Set(), rank = x => ['CAP Alerts', 'NWS Alerts', 'MeteoAlarm'].indexOf(x.source);
  return out.filter(x => x.event)
    .sort((x, y) => rank(x) - rank(y))
    .filter(x => { const k = `${x.event.toLowerCase()}|${x.start == null ? '' : Math.round(x.start / 36e5)}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((x, y) => WXA_SEV.indexOf(x.severity) - WXA_SEV.indexOf(y.severity) || (x.start ?? 0) - (y.start ?? 0));
}

const wxaDayNum = d => { const [y, m, n] = zDayKey(d).split('-').map(Number); return y * 1e4 + m * 100 + n; };

/** The warnings that touch the day of `day` (a Date), in the display's time zone. One with no start stands from now. */
export function alertsForDay(alerts, day, now = Date.now()) {
  const k = wxaDayNum(day);
  return (alerts || []).filter(x => wxaDayNum(new Date(x.start ?? now)) <= k && (x.end == null || wxaDayNum(new Date(x.end - 1)) >= k));
}

// Sky words, in order of what matters most when two tie for a part of the day.
const WXA_SKY = [['exceptional', 'severe weather'], ['hail', 'hail'], ['lightning-rainy', 'storms'], ['lightning', 'storms'], ['pouring', 'heavy rain'], ['snowy-rainy', 'sleet'],
  ['snowy', 'snow'], ['rainy', 'rain'], ['fog', 'fog'], ['windy-variant', 'windy'], ['windy', 'windy'], ['cloudy', 'cloudy'], ['partlycloudy', 'partly cloudy'],
  ['sunny', 'sunny'], ['clear-night', 'clear']];
const wxaRank = c => { const i = WXA_SKY.findIndex(s => s[0] === c); return i < 0 ? WXA_SKY.length : i; };
const wxaWord = c => WXA_SKY.find(s => s[0] === c)?.[1] || String(c || '').replace(/-/g, ' ');
const WXA_PARTS = [['overnight', 0], ['morning', 6], ['afternoon', 12], ['evening', 18]];
const wxaPartOf = hr => WXA_PARTS.reduce((p, x, i) => (hr >= x[1] ? i : p), 0);
function wxaPartsText(names) {
  const day = names.filter(n => n !== 'overnight'), words = day.length ? `in the ${day.length > 1 ? `${day.slice(0, -1).join(', ')} and ${day.at(-1)}` : day[0]}` : '';
  return names.includes('overnight') ? (words ? `overnight and ${words}` : 'overnight') : words;
}
const wxaHour = (hr, use24) => (use24 ? `${hr}:00` : `${hr % 12 || 12} ${hr < 12 ? 'AM' : 'PM'}`);

/**
 * A day in a sentence or two from its hours (each {datetime, condition, precipitation_probability}): the sky through the morning,
 * afternoon and evening, then when rain or snow is most likely. Empty with no hours. `rest`: the hours are only what's left of today.
 */
export function daySummary(hours, {use24 = false, rest = false} = {}) {
  const hs = (hours || []).filter(h => h && h.condition && !Number.isNaN(Date.parse(h.datetime)));
  if (!hs.length) return '';
  const counts = WXA_PARTS.map(() => new Map());
  for (const h of hs) { const m = counts[wxaPartOf(zHour(new Date(h.datetime)))]; m.set(h.condition, (m.get(h.condition) || 0) + 1); }
  const groups = [];
  counts.forEach((m, i) => {
    if (!m.size) return;
    const word = wxaWord([...m].sort((x, y) => y[1] - x[1] || wxaRank(x[0]) - wxaRank(y[0]))[0][0]), last = groups.at(-1);
    if (last && last.word === word && last.end === i - 1) { last.names.push(WXA_PARTS[i][0]); last.end = i; } else groups.push({word, names: [WXA_PARTS[i][0]], end: i});
  });
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  let text = groups.length === 1 && (rest || groups[0].names.length >= 3) ? `${cap(groups[0].word)} ${rest ? 'for the rest of the day' : 'all day'}.`
    : `${cap(groups.map(g => `${g.word} ${wxaPartsText(g.names)}`).join(', '))}.`;
  const wet = hs.filter(h => Number.isFinite(+h.precipitation_probability) && h.precipitation_probability !== '' && h.precipitation_probability != null)
    .reduce((b, h) => (+h.precipitation_probability > +(b?.precipitation_probability ?? -1) ? h : b), null);
  if (wet && +wet.precipitation_probability >= 40) {
    const what = /snow|hail/.test(wet.condition) ? 'Snow' : 'Rain';
    text += ` ${what} is most likely around ${wxaHour(zHour(new Date(wet.datetime)), use24)} (${Math.round(wet.precipitation_probability)}%).`;
  }
  return text;
}
