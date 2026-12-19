// The expanded forecast that opens from Home's weather row: now (with wind, humidity, pressure and the sun),
// the next 24 hours on a temperature curve, and the coming days on a shared low–high scale.
// Everything comes from the connected weather entity's
// attributes and Home Assistant's forecast subscription (daily and hourly), plus sun.sun when present.
import {icon} from './icons.js';
import {esc} from './html.js';
import {timeText} from '../core/time.js';
import {weatherIn} from '../core/units.js';
import {weatherIcon, weatherLabel} from './home.js';
import {skyScene} from './wxsky.js';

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
  return d.toLocaleDateString('en-US', {weekday: 'long'});
}

/** `forecast` is already in this display's units (index.js); the entity's own attributes are converted here. */
export function weatherSheet({states, now, use24, forecast = {}, units = null, p = null}, id) {
  const s = states[id];
  if (!s) return `<div class="sheet-h"><div><h2>Weather</h2><span>Not available</span></div><span class="end">${wxClose}</span></div>`;
  const a = weatherIn(s.attributes || {}, units), sf = +a.supported_features || 0;   // 1 daily, 2 hourly forecasts
  const sun = states['sun.sun'], night = sun ? sun.state === 'below_horizon' : now.getHours() < 7 || now.getHours() >= 19;
  const cond = s.state === 'sunny' && night ? 'clear-night' : s.state;
  const daily = (forecast.daily || []).slice(0, 7);
  const hourly = (forecast.hourly || []).filter(h => Date.parse(h.datetime) + 3600e3 > +now).slice(0, 24);
  const today = daily[0];
  const wind = wnum(a.wind_speed), bearing = wnum(a.wind_bearing), dir = compassPoint(bearing);
  const feels = wnum(a.apparent_temperature);

  const hero = `<div class="wxbig">${p?.weatherFx ? skyScene(s.state, night) : ''}
      <span class="wic">${icon(weatherIcon(cond))}</span>
      <div><div class="wt num">${wdeg(a.temperature)}</div>
      <div class="wc">${esc(weatherLabel(cond))}</div>
      <div class="wsub num">${today ? `H ${wdeg(today.temperature)} · L ${wdeg(today.templow)}` : ''}${feels != null ? `${today ? ' · ' : ''}Feels like ${wdeg(feels)}` : ''}</div></div>
    </div>`;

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
  const hours = hourly.length ? `<div class="whours"><div class="track" style="width:${hourly.length * step}px">${tempCurve(hourly.map(h => h.temperature), step)}
      <div class="hrow">${hourly.map((h, i) => { const d = new Date(h.datetime), hr = d.getHours();
        return `<div class="hr${i === 0 ? ' now' : ''}"><time>${i === 0 ? 'Now' : use24 ? `${hr}:00` : `${hr % 12 || 12} ${hr < 12 ? 'AM' : 'PM'}`}</time>${icon(weatherIcon(h.condition))}<b class="num">${wdeg(h.temperature)}</b><small class="num">${esc(wetText(h, a.precipitation_unit))}</small></div>`; }).join('')}</div></div></div>` : wait;

  let days = wait;
  if (daily.length) {
    const lows = daily.map(d => wnum(d.templow ?? d.temperature)).filter(v => v != null), highs = daily.map(d => wnum(d.temperature)).filter(v => v != null);
    const lo = Math.min(...lows, ...highs), hi = Math.max(...highs, ...lows), span = (hi - lo) || 1;
    days = `<div class="wdays">${daily.map((d, i) => {
      const l = wnum(d.templow ?? d.temperature) ?? lo, h = wnum(d.temperature) ?? l;
      return `<div class="wday"><b>${esc(wxDayName(new Date(d.datetime), i))}</b><span class="ic">${icon(weatherIcon(d.condition))}</span><span class="lab">${esc(weatherLabel(d.condition))}</span>
        <span class="wet num">${esc(wetText(d, a.precipitation_unit))}</span><span class="lo num">${wdeg(d.templow)}</span>
        <span class="range"><i style="left:${((l - lo) / span * 100).toFixed(1)}%;right:${(100 - (h - lo) / span * 100).toFixed(1)}%"></i></span><b class="hi num">${wdeg(d.temperature)}</b></div>`; }).join('')}</div>`;
  }

  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.16);color:var(--accent)">${icon(weatherIcon(cond))}</span>
      <div><h2>Weather</h2><span>${esc(a.friendly_name || id)} · ${esc(now.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'}))}</span></div><span class="end">${wxClose}</span></div>
    <div class="wbody">
      <div class="wtopline">${hero}${stats}</div>
      ${sf & 2 ? `<div class="sect-t">Next 24 hours</div>${hours}` : ''}
      ${sf & 1 ? `<div class="sect-t">Next ${daily.length > 1 ? `${daily.length} days` : 'days'}</div>${days}` : ''}
      ${sf & 3 ? '' : '<div class="empty">This weather source has no forecast.</div>'}
      ${a.attribution ? `<p class="wattr">${esc(a.attribution)}</p>` : ''}
      <div class="sheet-actions" style="justify-content:flex-start"><button class="btn" data-act="more" data-id="${esc(id)}">More in Home Assistant</button></div>
    </div>`;
}
