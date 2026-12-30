// The expanded forecast that opens from Home's weather row: now (with wind, humidity, pressure and the sun),
// the next 24 hours on a temperature curve, and the coming days on a shared low–high scale.
// Everything comes from the connected weather entity's
// attributes and Home Assistant's forecast subscription (daily and hourly), plus sun.sun when present.
import {icon} from './icons.js';
import {esc} from './html.js';
import {timeText, usDate} from '../core/time.js';
import {weatherIn} from '../core/units.js';
import {weatherIcon, weatherLabel} from './home.js';
import {skyScene} from './wxsky.js';
import {settingsLink} from './arrange.js';
import {zDayKey, zHour} from '../core/zone.js';
import {weatherAlerts, alertsForDay, daySummary} from '../core/wxalerts.js';

const wxClose = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const wnum = v => (v == null || v === '' || !Number.isFinite(+v) ? null : +v);
const wdeg = v => (wnum(v) == null ? '–' : `${Math.round(+v)}°`);
function wfmt(v, unit, digits = 0) {
  if (wnum(v) == null) return '–';
  const s = (+v).toLocaleString('en-US', {maximumFractionDigits: digits, minimumFractionDigits: 0});
  return unit ? `${s} ${unit}` : s;
}
const pressureDigits = u => (/inhg/i.test(u || '') ? 2 : /psi/i.test(u || '') ? 1 : 0);
export function compassPoint(bearing) { return wnum(bearing) == null ? '' : COMPASS[Math.round(((+bearing % 360) + 360) % 360 / 45) % 8]; }

/** Rain for one forecast slot: the chance when given, else the amount, else nothing. */
function wetText(f, unit) {
  if (wnum(f.precipitation_probability) > 0) return `${Math.round(f.precipitation_probability)}%`;
  if (wnum(f.precipitation) > 0) return wfmt(f.precipitation, unit, 2);
  return '';
}

/** A curve through the hours' temperatures, one point per `step` px; returns the SVG and its width. */
export function tempCurve(temps, step = 64, h = 56) {
  const vals = temps.map(wnum), ok = vals.filter(v => v != null);
  if (ok.length < 2) return '';
  const min = Math.min(...ok), span = (Math.max(...ok) - min) || 1, w = temps.length * step;
  const pts = vals.map((t, i) => (t == null ? null : [i * step + step / 2, 8 + (1 - (t - min) / span) * (h - 16)])).filter(Boolean);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  return `<svg class="wcurve" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}"/>${pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6"/>`).join('')}</svg>`;
}

function wxDayName(d, i) {
  if (i === 0) return 'Today';
  if (i === 1) return 'Tomorrow';
  return usDate(d, {weekday: 'long'});
}

/**
 * The pieces the popup and the Weather page share. `forecast` is already in this display's units (index.js); the entity's own
 * attributes are converted here. Null when Home Assistant no longer has the entity.
 */
function wxParts({states, now, use24, forecast = {}, units = null}, id, {hours: nHours = 24, days: nDays = 7, curve = true} = {}) {
  const s = states[id];
  if (!s) return null;
  const a = weatherIn(s.attributes || {}, units), sf = +a.supported_features || 0;   // 1 daily, 2 hourly forecasts
  const sun = states['sun.sun'], night = sun ? sun.state === 'below_horizon' : zHour(now) < 7 || zHour(now) >= 19;
  const cond = s.state === 'sunny' && night ? 'clear-night' : s.state;
  const daily = (forecast.daily || []).slice(0, nDays);
  const hourly = (forecast.hourly || []).filter(h => Date.parse(h.datetime) + 3600e3 > +now).slice(0, nHours);
  const today = daily[0];
  const wind = wnum(a.wind_speed), bearing = wnum(a.wind_bearing), dir = compassPoint(bearing);
  const feels = wnum(a.apparent_temperature);

  const hero = (extra = '') => `<div class="wxbig">${skyScene(s.state, night)}
      <span class="wic">${icon(weatherIcon(cond))}</span>
      <div><div class="wt num">${wdeg(a.temperature)}</div>
      <div class="wc">${esc(weatherLabel(cond))}</div>
      <div class="wsub num">${today ? `H ${wdeg(today.temperature)} · L ${wdeg(today.templow)}` : ''}${feels != null ? `${today ? ' · ' : ''}Feels like ${wdeg(feels)}` : ''}</div>${extra}</div>
    </div>`;
  // The popup's one line of basics under the temperature: wind and humidity, when the source has them.
  const basics = [wind != null ? `Wind ${wfmt(wind, a.wind_speed_unit)}${dir ? ` ${dir}` : ''}` : '', wnum(a.humidity) != null ? `Humidity ${Math.round(a.humidity)}%` : ''].filter(Boolean).join(' · ');

  const wrow = (k, v) => (v && v !== '–' ? `<div><span>${esc(k)}</span><b class="num">${esc(v)}</b></div>` : '');
  const wtile = (ic, title, value, rows = '', extra = '') => `<div class="wstat"><span class="lbl">${icon(ic)}${esc(title)}</span>${extra}<b class="big num">${esc(value)}</b>${rows ? `<div class="rows">${rows}</div>` : ''}</div>`;
  const compass = bearing != null ? `<svg class="compass" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="22"/><path class="tick" d="M26 5v5M26 42v5M5 26h5M42 26h5"/><path class="needle" transform="rotate(${Math.round(bearing + 180)} 26 26)" d="M26 9l5 17h-10z"/></svg>` : '';
  const at = v => (Date.parse(v || '') ? timeText(new Date(v), use24) : '');
  const stats = `<div class="wstats">
    ${wtile('wind', 'Wind', wind != null ? wfmt(wind, a.wind_speed_unit) : '–', [dir ? wrow('From', `${dir} (${Math.round(bearing)}°)`) : '', wrow('Gusts', wnum(a.wind_gust_speed) != null ? wfmt(a.wind_gust_speed, a.wind_speed_unit) : '')].join(''), compass)}
    ${wtile('droplet', 'Humidity', wnum(a.humidity) != null ? `${Math.round(a.humidity)}%` : '–', wrow('Dew point', wnum(a.dew_point) != null ? wdeg(a.dew_point) : ''))}
    ${wtile('gauge', 'Pressure', wfmt(a.pressure, a.pressure_unit, pressureDigits(a.pressure_unit)),
      [wrow('Clouds', wnum(a.cloud_coverage) != null ? `${Math.round(a.cloud_coverage)}%` : ''), wrow('UV index', wfmt(a.uv_index, '', 1)), wrow('Visibility', wfmt(a.visibility, a.visibility_unit, 1))].join(''))}
    ${sun ? wtile(night ? 'moon' : 'sun', night ? 'Sunrise' : 'Sunset', at(night ? sun.attributes.next_rising : sun.attributes.next_setting) || '–',
      night ? wrow('Then sunset', at(sun.attributes.next_setting)) : wrow('Next sunrise', at(sun.attributes.next_rising))) : ''}
  </div>`;

  const wait = '<div class="empty">Waiting for the forecast from Home Assistant…</div>';
  const step = 64;
  const hourName = (d, i) => { const hr = zHour(d); return i === 0 ? 'Now' : use24 ? `${hr}:00` : `${hr % 12 || 12} ${hr < 12 ? 'AM' : 'PM'}`; };
  const hours = hourly.length ? `<div class="whours"><div class="track" style="width:${hourly.length * step}px">${curve ? tempCurve(hourly.map(h => h.temperature), step) : ''}
      <div class="hrow">${hourly.map((h, i) => `<div class="hr${i === 0 ? ' now' : ''}"><time>${hourName(new Date(h.datetime), i)}</time>${icon(weatherIcon(h.condition))}<b class="num">${wdeg(h.temperature)}</b><small class="num">${esc(wetText(h, a.precipitation_unit))}</small></div>`).join('')}</div></div></div>` : wait;

  let days = wait;
  if (daily.length) {
    const lows = daily.map(d => wnum(d.templow ?? d.temperature)).filter(v => v != null), highs = daily.map(d => wnum(d.temperature)).filter(v => v != null);
    const lo = Math.min(...lows, ...highs), hi = Math.max(...highs, ...lows), span = (hi - lo) || 1;
    days = `<div class="wdays">${daily.map((d, i) => {
      const l = wnum(d.templow ?? d.temperature) ?? lo, h = wnum(d.temperature) ?? l;
      return `<button class="wday" data-act="wx-day" data-id="${esc(id)}" data-v="${i}" aria-label="${esc(`${wxDayName(new Date(d.datetime), i)}: ${weatherLabel(d.condition)}, high ${wdeg(d.temperature)}, low ${wdeg(d.templow)} · details`)}"><b>${esc(wxDayName(new Date(d.datetime), i))}</b><span class="ic">${icon(weatherIcon(d.condition))}</span><span class="lab">${esc(weatherLabel(d.condition))}</span>
        <span class="wet num">${esc(wetText(d, a.precipitation_unit))}</span><span class="lo num">${wdeg(d.templow)}</span>
        <span class="range"><i style="left:${((l - lo) / span * 100).toFixed(1)}%;right:${(100 - (h - lo) / span * 100).toFixed(1)}%"></i></span><b class="hi num">${wdeg(d.temperature)}</b></button>`; }).join('')}</div>`;
  }
  const dateLine = usDate(now, {weekday: 'long', month: 'long', day: 'numeric'});
  const attribution = a.attribution ? `<p class="wattr">${esc(a.attribution)}</p>` : '';
  const noForecast = sf & 3 ? '' : '<div class="empty">This weather source has no forecast.</div>';
  return {a, sf, cond, hero, basics, stats, hours, days, hourly, daily, hourName, dateLine, attribution, noForecast};
}

/**
 * The next hours as one picture (the Weather page): the temperature as a filled line, the chance of rain as bars under it when the
 * source gives one, with the warmest and coolest marked and a time every few hours. Still: nothing in it moves.
 */
export function wxChart(hourly, hourName) {
  const temps = hourly.map(h => wnum(h.temperature)), ok = temps.filter(v => v != null);
  if (ok.length < 2) return '';
  const W = 600, H = 120, top = 14, bottom = 100, n = hourly.length, x = i => (i + .5) / n * W;
  const min = Math.min(...ok), max = Math.max(...ok), span = (max - min) || 1, y = t => top + (1 - (t - min) / span) * (bottom - top - 22);
  const pts = temps.map((t, i) => (t == null ? null : [x(i), y(t)])).filter(Boolean);
  const line = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join('');
  const area = `${line}L${pts[pts.length - 1][0].toFixed(1)} ${bottom}L${pts[0][0].toFixed(1)} ${bottom}Z`;
  const rain = hourly.map(h => wnum(h.precipitation_probability)), wet = rain.some(v => v > 0);
  const bw = W / n * .56, bars = wet ? rain.map((v, i) => (v > 0 ? `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${(bottom - v / 100 * 40).toFixed(1)}" width="${bw.toFixed(1)}" height="${(v / 100 * 40).toFixed(1)}" rx="2"/>` : '')).join('') : '';
  const hi = temps.indexOf(max), lo = temps.indexOf(min), pct = i => (x(i) / W * 100).toFixed(2);
  const mark = (i, cls) => `<span class="wcm ${cls} num" style="left:${pct(i)}%;top:${(y(temps[i]) / H * 100).toFixed(1)}%">${wdeg(temps[i])}</span>`;
  const every = n > 12 ? 6 : 3, ticks = hourly.map((h, i) => (i % every === 0 ? `<span style="left:${pct(i)}%">${esc(hourName(new Date(h.datetime), i))}</span>` : '')).join('');
  return `<div class="wchart"><div class="wchart-plot"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <g class="wc-rain">${bars}</g><path class="wc-area" d="${area}"/><path class="wc-line" d="${line}"/><path class="wc-base" d="M0 ${bottom}H${W}"/></svg>
      ${mark(hi, 'hi')}${lo !== hi ? mark(lo, 'lo') : ''}</div>
    <div class="wchart-x num">${ticks}</div>
    <div class="wchart-key"><span><i class="k-t"></i>Temperature</span>${wet ? '<span><i class="k-r"></i>Chance of rain</span>' : ''}</div></div>`;
}

/**
 * The popup from Home's weather: the basics now, the next 12 hours and the next 3 days. With the Weather page on, Show More opens it;
 * with that page off on this display, the popup keeps everything it always had.
 */
export function weatherSheet(ctx, id) {
  const full = !ctx.p?.services?.includes('weather'), w = wxParts(ctx, id, full ? {} : {hours: 12, days: 3});
  if (!w) return `<div class="sheet-h"><div><h2>Weather</h2><span>Not available</span></div><span class="end">${wxClose}</span></div>`;
  const {a, sf, daily} = w;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.16);color:var(--accent)">${icon(weatherIcon(w.cond))}</span>
      <div><h2>Weather</h2><span>${esc(a.friendly_name || id)} · ${esc(w.dateLine)}</span></div><span class="end">${wxClose}</span></div>
    <div class="wbody">
      ${full ? `<div class="wtopline">${w.hero()}${w.stats}</div>` : w.hero(w.basics ? `<div class="wsub num">${esc(w.basics)}</div>` : '')}
      ${sf & 2 ? `<div class="sect-t">Next ${full ? 24 : 12} hours</div>${w.hours}` : ''}
      ${sf & 1 ? `<div class="sect-t">Next ${daily.length > 1 ? `${daily.length} days` : 'days'}</div>${w.days}` : ''}
      ${w.noForecast}${w.attribution}
      <div class="sheet-actions"${full ? ' style="justify-content:flex-start"' : ''}>${full ? `<button class="btn" data-act="more" data-id="${esc(id)}">More in Home Assistant</button>`
        : `<button class="btn primary" data-act="nav" data-v="weather">${icon('cloudsun')}Show More</button>`}</div>
    </div>`;
}

const SEV_WORD = {extreme: 'Extreme', severe: 'Severe', moderate: 'Moderate', minor: 'Minor', unknown: ''};
function warnWhen(x, now, use24) {
  const at = t => { const d = new Date(t); return `${zDayKey(d) === zDayKey(new Date(now)) ? 'today' : usDate(d, {weekday: 'short'})} ${timeText(d, use24)}`; };
  if (x.start != null && x.start > now) return x.end != null ? `From ${at(x.start)} until ${at(x.end)}` : `From ${at(x.start)}`;
  return x.end != null ? `Until ${at(x.end)}` : 'In effect now';
}
const paras = t => t.split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');

/** The day's weather warnings (3.7.0, punch list 107): one row each, most severe first; a tap shows the full text. */
function warnList(list, open, now, use24) {
  if (!list.length) return '';
  return `<div class="wxd-warns">${list.map(x => {
    const on = open === x.key, sev = SEV_WORD[x.severity];
    return `<div class="wxd-warn sev-${x.severity}${on ? ' open' : ''}" data-key="warn-${esc(x.key)}">
      <button class="wxd-warn-h" data-act="wx-warn" data-v="${esc(x.key)}" aria-expanded="${on}">${icon('alert')}<span><b>${esc(x.event)}</b><small>${esc([sev, warnWhen(x, now, use24)].filter(Boolean).join(' · '))}</small></span>${icon(on ? 'up' : 'down')}</button>
      ${on ? `<div class="wxd-warn-b">${x.headline && x.headline !== x.event ? `<p><b>${esc(x.headline)}</b></p>` : ''}${paras(x.description)}
        ${x.instruction ? `<div class="sect-t">What to do</div>${paras(x.instruction)}` : ''}
        <p class="src">${esc(x.area ? `${x.area} · ` : '')}From ${esc(x.source)}${x.web && /^https?:\/\//i.test(x.web) ? ` · <a href="${esc(x.web)}" target="_blank" rel="noopener">Read more</a>` : ''}</p></div>` : ''}
    </div>`;
  }).join('')}</div>`;
}

/**
 * One day's forecast (3.1.0, GitHub #10), from a tap on it in the popup or on the Weather page: its sky, high and low, rain, wind,
 * humidity and UV where the source gives them, and its hours as a chart and a row when the hourly forecast reaches that day.
 * Its back arrow returns to the popup it came from.
 */
export function wxDaySheet(ctx, s) {
  const st = ctx.states[s.id], d = (ctx.forecast?.daily || [])[s.i];
  if (!st || !d) return '';
  const a = weatherIn(st.attributes || {}, ctx.units), day = new Date(d.datetime), use24 = ctx.use24;
  const key = zDayKey(day), name = wxDayName(day, s.i), date = usDate(day, {weekday: 'long', month: 'long', day: 'numeric'});
  const hours = (ctx.forecast?.hourly || []).filter(h => zDayKey(new Date(h.datetime)) === key && Date.parse(h.datetime) + 3600e3 > +ctx.now);
  const hourName = dt => { const hr = zHour(dt); return use24 ? `${hr}:00` : `${hr % 12 || 12} ${hr < 12 ? 'AM' : 'PM'}`; };
  const dir = compassPoint(d.wind_bearing);
  const facts = [
    ['droplet', 'Rain', [wnum(d.precipitation_probability) != null ? `${Math.round(d.precipitation_probability)}% chance` : '', wnum(d.precipitation) > 0 ? wfmt(d.precipitation, a.precipitation_unit, 2) : ''].filter(Boolean).join(' · ')],
    ['wind', 'Wind', wnum(d.wind_speed) != null ? `${wfmt(d.wind_speed, a.wind_speed_unit)}${dir ? ` from the ${dir}` : ''}${wnum(d.wind_gust_speed) != null ? ` · gusts ${wfmt(d.wind_gust_speed, a.wind_speed_unit)}` : ''}` : ''],
    ['droplet', 'Humidity', wnum(d.humidity) != null ? `${Math.round(d.humidity)}%` : ''],
    ['sun', 'UV index', wnum(d.uv_index) != null ? wfmt(d.uv_index, '', 1) : ''],
    ['cloud', 'Clouds', wnum(d.cloud_coverage) != null ? `${Math.round(d.cloud_coverage)}%` : ''],
    ['thermo', 'Feels like', wnum(d.apparent_temperature) != null ? wdeg(d.apparent_temperature) : ''],
  ].filter(f => f[2]);
  const summary = daySummary(hours, {use24, rest: s.i === 0}), warns = warnList(alertsForDay(weatherAlerts(ctx.states, +ctx.now), day, +ctx.now), s.open, +ctx.now, use24);
  const row = hours.length ? `<div class="whours"><div class="track" style="width:${hours.length * 64}px"><div class="hrow">${hours.map(h => `<div class="hr"><time>${hourName(new Date(h.datetime))}</time>${icon(weatherIcon(h.condition))}<b class="num">${wdeg(h.temperature)}</b><small class="num">${esc(wetText(h, a.precipitation_unit))}</small></div>`).join('')}</div></div></div>` : '';
  return `<div class="sheet-h">${s.back ? `<button class="iconbtn" data-act="close-sheet" aria-label="Back">${icon('back')}</button>` : `<span class="iconbtn" style="background:rgba(var(--glow),.16);color:var(--accent)">${icon(weatherIcon(d.condition))}</span>`}
      <div><h2>${esc(name)}</h2><span>${esc(s.i > 1 ? usDate(day, {month: 'long', day: 'numeric'}) : date)}</span></div><span class="end">${wxClose}</span></div>
    <div class="wbody wxd">
      <div class="wxd-top"><span class="wic">${icon(weatherIcon(d.condition))}</span><div><div class="wt num">${wdeg(d.temperature)}<small> / ${wdeg(d.templow)}</small></div><div class="wc">${esc(weatherLabel(d.condition))}</div></div></div>
      ${summary ? `<p class="wxd-sum">${esc(summary)}</p>` : ''}${warns}
      ${facts.length ? `<div class="wxd-facts">${facts.map(([ic, k, v]) => `<div>${icon(ic)}<span>${esc(k)}</span><b class="num">${esc(v)}</b></div>`).join('')}</div>` : ''}
      ${hours.length ? `<div class="sect-t">Hour by hour</div>${hours.length > 1 ? wxChart(hours, hourName) : ''}${row}`
        : `<p class="hint">${s.i === 0 ? 'The rest of today has no hourly forecast.' : 'The hourly forecast doesn’t reach this day yet.'}</p>`}
    </div>`;
}

/** The Weather page (3.1.0): the popup's full forecast with room to breathe, and the next day's hours as a chart. */
export function renderWeather(ctx) {
  const id = ctx.weather?.entity?.id, w = id ? wxParts(ctx, id, {curve: false}) : null;   // the chart above the hours draws their curve
  const head = sub => `<div class="page-h"><h1>Weather</h1>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</div>`;
  if (!w) return `<div class="view" data-key="weather">${head('')}<div class="empty">No weather service is chosen for this display. ${settingsLink('climate', 'Climate & Weather settings')}</div></div>`;
  const {a, sf, daily} = w, chart = sf & 2 ? wxChart(w.hourly, w.hourName) : '';
  const hoursCard = sf & 2 ? `<section class="card wx-card" data-key="wx-hours"><div class="card-h"><h3>Next 24 hours</h3></div>${chart}${w.hours}</section>` : '';
  const daysCard = sf & 1 ? `<section class="card wx-card" data-key="wx-days"><div class="card-h"><h3>Next ${daily.length > 1 ? `${daily.length} days` : 'days'}</h3></div>${w.days}</section>` : '';
  return `<div class="view wx-page" data-key="weather">${head(`${a.friendly_name || id} · ${w.dateLine}`)}
    <div class="wtopline wx-hold"${ctx.arrange ? '' : ' data-hold="tile.wx"'} data-key="wx-top">${w.hero()}${w.stats}</div>
    ${hoursCard || daysCard ? `<div class="wx-cols">${hoursCard}${daysCard}</div>` : w.noForecast}
    <div class="wx-foot">${w.attribution}<button class="btn" data-act="more" data-id="${esc(id)}">More in Home Assistant</button></div></div>`;
}
