// Vehicles: a card for each car, laid out like Climate's thermostat cards. The car's photo sits where the dial would,
// then its fuel or battery and range, the odometer and locks, and its controls. Details lists everything else it reports.
import {icon} from './icons.js';
import {esc, menuIdLine, menuSwitch} from './html.js';
import {agoText, timeText, usDate} from '../core/time.js';
import {carReading, carWhere, carLockState, carsLockSummary, carTireAlert, tireAttrs, carDetailRows, carSections, carPartShown, carCardAdded, carPartOf, onCarCard, CAR_PARTS, carComfort, carTemps, carTires, tireFloor, readingIcon} from '../core/cars.js';
import {arranged, hiddenIn} from '../core/arrange.js';
import {HISTORY_RANGES, rangeHours, summarize} from '../core/history.js';
import {itemBits, sectionAttr} from './arrange.js';
import {chartPaths, timeLabels} from './history.js';
import {closeX} from './sheets.js';
import {carControls, carStartOpts} from '../core/cars.js';
import {zDayKey} from '../core/zone.js';

// Each car's drawing gets its own color when there's no photo.
const CAR_TINTS = ['var(--accent)', 'var(--cool)', 'var(--good)', 'var(--heat)'];

/** A drawn car, side on, for one with no photo in Home Assistant. Gradients only: nothing blurred or blended, for slow tablets. */
export function carDrawing(i) {
  const g = `cg${i}`, tint = CAR_TINTS[i % CAR_TINTS.length];
  const wheel = x => `<circle cx="${x}" cy="128" r="27" fill="#0b0d12"/><circle cx="${x}" cy="128" r="17" fill="none" stroke="#b9c0cc" stroke-opacity=".7" stroke-width="5"/><circle cx="${x}" cy="128" r="5" fill="#b9c0cc" fill-opacity=".8"/>`;
  return `<svg class="car-draw" viewBox="0 0 420 175" aria-hidden="true">
    <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${tint}"/><stop offset="1" style="stop-color:${tint};stop-opacity:.55"/></linearGradient>
      <radialGradient id="${g}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="210" cy="156" rx="190" ry="14" fill="url(#${g}s)"/>
    <path d="M28 120c0-17 9-25 28-29l64-9 40-30c8-6 18-9 30-9h92c14 0 24 5 32 15l26 30 22 5c13 3 20 11 20 23v10c0 6-4 9-10 9H38c-6 0-10-3-10-9Z" fill="url(#${g})"/>
    <path d="M150 84l30-23c6-4 12-6 20-6h40v29Zm100 0V55h42c9 0 16 3 21 9l17 20Z" fill="#0b0d12" fill-opacity=".55"/>
    <path d="M28 112h356" stroke="#fff" stroke-opacity=".12" stroke-width="2"/><path d="M372 100h12M30 104h14" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>
    ${wheel(98)}${wheel(318)}</svg>`;
}

// What a card's stat tiles can be; Settings → Vehicles can leave any of them off (profile `carHide`).
export const CAR_STATS = [['odometer', 'Odometer'], ['lock', 'Locks & doors'], ['climate', 'Climate'], ['tires', 'Tires'], ['updated', 'Last updated']];

/** Fuel or battery: an icon, the level, a bar and the range. A hybrid shows both, with the range on the first. A tap opens its history. */
function energyRows(car, states, lowAt, hold = '') {
  const rows = [];
  const range = carReading(states, car.range);
  const charging = car.charging && states[car.charging]?.state === 'on', plugged = car.plugged && states[car.plugged]?.state === 'on';
  const rangeHtml = `<div class="car-range">${range ? `<b class="num">${esc(range.text || String(range.value))} ${esc(range.unit)}</b><span>Range</span>` : ''}</div>`;
  const row = (id, kind, withRange) => {
    const r = carReading(states, id);
    if (!r || typeof r.value !== 'number') return '';
    const pct = Math.max(0, Math.min(100, r.value)), low = pct < lowAt, ev = kind === 'battery';
    const label = ev ? (charging ? 'Charging' : plugged ? 'Plugged in' : 'Battery') : 'Fuel';
    const col = ev && charging ? 'var(--good)' : low ? 'var(--bad)' : 'var(--accent)';
    return `<button class="car-energy${low ? ' low' : ''}" data-act="car-hist" data-id="${esc(id)}" ${hold} data-key="ce-${kind}"><span class="car-ic"${ev && charging ? ' style="color:var(--good)"' : ''}>${icon(ev ? (charging ? 'bolt' : 'battery') : 'fuel')}</span>
      <div class="car-lvl"><b>${label}</b><span class="num">${Math.round(pct)}%</span></div>
      <div class="car-bar" role="img" aria-label="${label} ${Math.round(pct)}%"><i style="--x:${pct.toFixed(0)}%;--c:${col}"></i></div>
      ${withRange ? rangeHtml : '<div class="car-range"></div>'}</button>`;
  };
  if (car.fuel) rows.push(row(car.fuel, 'fuel', true));
  if (car.battery) rows.push(row(car.battery, 'battery', !car.fuel));
  const shown = rows.filter(Boolean);
  // No level, only a range (and perhaps a low-fuel warning): still worth its row.
  const low = car.fuelLow && states[car.fuelLow]?.state === 'on';
  if (!shown.length && (range || low)) shown.push(`<button class="car-energy no-bar${low ? ' low' : ''}" data-act="car-hist" data-id="${esc(car.range || car.fuelLow)}" ${hold} data-key="ce-range"><span class="car-ic"${low ? ' style="color:var(--bad)"' : ''}>${icon('fuel')}</span>
    <div class="car-lvl"><b>Fuel</b><span>${low ? 'Low · fill up soon' : 'OK'}</span></div><div></div>${rangeHtml}</button>`);
  return shown.join('');
}

/** What the locks and doors say. An unanswering lock is never shown as locked. */
function lockStat(car, states, names) {
  const act = car.lock ? `data-act="car-hist" data-id="${esc(car.lock)}"` : car.open.length ? `data-act="car-hist" data-id="${esc(car.open[0])}"` : '';
  if (car.open.length) {
    const what = car.open.map(id => names(id)).slice(0, 2).join(', ');
    return {ic: 'dooropen', title: 'Open', sub: `${what}${car.open.length > 2 ? ` +${car.open.length - 2}` : ''}`, tone: 'warn', act};
  }
  if (!car.lock) return null;
  const st = carLockState(states, car.lock);
  if (st === 'locked') return {ic: 'lock', title: 'Locked', sub: 'Doors are locked', tone: 'accent', act};
  if (st === 'unlocked') return {ic: 'unlock', title: 'Unlocked', sub: 'Doors are unlocked', tone: 'warn', act};
  if (st === 'moving') return {ic: 'lock', title: states[car.lock].state === 'unlocking' ? 'Unlocking…' : 'Locking…', sub: 'Waiting for the car', tone: '', act};
  if (st === 'jammed') return {ic: 'alert', title: 'Jammed', sub: 'The lock didn’t finish', tone: 'bad', act};
  return {ic: 'lock', title: 'Lock unknown', sub: 'The car isn’t answering', tone: 'dim', act};
}

function climateStat(car, states) {
  const s = car.climate && states[car.climate];
  if (!s) return null;
  const act = `data-act="car-climate-open" data-v="${esc(car.id)}"`;
  // Not answering: never "Climate off", since the car hasn't said so.
  if (['unavailable', 'unknown'].includes(s.state)) return {ic: 'thermo', title: 'Climate unknown', sub: 'The car isn’t answering', tone: 'dim', act};
  const a = s.attributes || {}, cur = a.current_temperature, on = s.state !== 'off';
  return {ic: on ? (s.state === 'cool' ? 'snow' : 'thermo') : 'thermo', title: on ? 'Climate on' : 'Climate off', sub: cur != null ? `Cabin ${Math.round(cur)}°` : a.temperature != null ? `Set to ${Math.round(a.temperature)}°` : on ? 'Running' : 'Off', tone: on ? 'accent' : '', act};
}

function tireStat(car, states) {
  let vals = car.tires.map(id => carReading(states, id)).filter(r => r && typeof r.value === 'number');
  if (!vals.length) vals = tireAttrs(states, car.tireStatus);
  const alert = carTireAlert(car, states), warn = alert === 'warn';
  const act = `data-act="car-tires" data-v="${esc(car.id)}"`;
  if (!vals.length) return alert ? {ic: 'tire', title: warn ? 'Tire low' : 'Tires', sub: warn ? 'Check the pressure' : alert === 'ok' ? 'Pressure OK' : 'Not reporting', tone: warn ? 'warn' : alert === 'ok' ? '' : 'dim', act} : null;
  const unit = vals[0].unit, lo = Math.min(...vals.map(r => r.value)), hi = Math.max(...vals.map(r => r.value));
  const fmt = v => (v < 10 ? v.toFixed(1) : String(Math.round(v)));
  const bad = warn || lo < tireFloor(unit);
  return {ic: 'tire', title: bad ? 'Tire low' : 'Tires', sub: `${lo === hi ? fmt(lo) : `${fmt(lo)}–${fmt(hi)}`} ${unit}`, tone: bad ? 'warn' : '', act};
}

const carModelLine = car => (car.model && car.make && !car.model.toLowerCase().startsWith(car.make.toLowerCase()) ? `${car.make} ${car.model}` : car.model || car.make);

/** A reading added to a car's card from Details: its icon, name and value, opening its history (or the map). */
function readingStat(ctx, car, id) {
  const st = ctx.states || {}, tracker = id.startsWith('device_tracker.'), d = id.split('.')[0];
  const tone = st[id]?.state === 'unavailable' ? 'dim' : d === 'binary_sensor' && st[id]?.state === 'on' && /door|window|opening|garage_door|problem|safety|lock/.test(st[id]?.attributes?.device_class || '') ? 'warn' : '';
  return {key: id, ic: readingIcon(id, st), title: tracker ? 'Location' : rowName(ctx, id, car), sub: stateText(st, id), tone,
    act: tracker ? `data-act="car-map" data-v="${esc(car.id)}"` : CONTROL_ROW.test(d) ? `data-act="car-info" data-id="${esc(id)}"` : `data-act="car-hist" data-id="${esc(id)}"`};
}

/** One car's card. `i` picks its drawing's color. Every part opens something; holding anywhere opens the car's menu. */
export function carCard(ctx, car, i) {
  const st = ctx.states || {}, p = ctx.p || {}, names = id => entityName(st, id, car), on = carPartShown(car, p);
  const where = carWhere(st, car.where);
  const model = carModelLine(car);
  const odo = carReading(st, car.odometer);
  // Each part holds for its own menu (Move to Details); added readings follow the standard ones, in the order they were added.
  const hold = key => (ctx.arrange === 'cars' ? '' : `data-hold="${esc(key)}" data-sec="car-card:${esc(car.id)}"`);
  const tiles = [
    on('odometer') && odo && {key: 'odometer', ic: 'gauge', title: 'Odometer', sub: `${odo.text || odo.value} ${odo.unit}`, tone: '', act: `data-act="car-hist" data-id="${esc(car.odometer)}"`},
    on('lock') && lockStat(car, st, names), on('climate') && climateStat(car, st), on('tires') && tireStat(car, st),
    ...carCardAdded(car, p).filter(id => st[id]).map(id => readingStat(ctx, car, id)),
  ].filter(Boolean);
  const tile = t => `<button class="car-stat ${t.tone ? `t-${t.tone}` : ''}" ${t.act || ''} ${hold(t.key)}><span class="car-ic">${icon(t.ic)}</span><div><b>${esc(t.title)}</b><span class="num">${esc(t.sub)}</span></div></button>`;
  const lock = car.lock && carLockState(st, car.lock);
  const climOn = car.climate && !['off', 'unavailable', 'unknown'].includes(st[car.climate]?.state);
  const btns = [
    car.lock && (lock === 'unlocked' || lock === 'jammed' || lock === 'unknown'
      ? `<button class="chip car-btn" data-act="car-lock" data-id="${esc(car.lock)}">${icon('lock')}Lock</button>`
      : `<button class="chip car-btn" data-act="car-unlock" data-id="${esc(car.lock)}" ${lock === 'moving' ? 'disabled' : ''}>${icon('unlock')}Unlock</button>`),
    ...carStartChips(ctx, car),
    car.climate && `<button class="chip car-btn${climOn ? ' on' : ''}" data-act="car-climate" data-id="${esc(car.climate)}" aria-pressed="${climOn}" ${['unavailable', 'unknown'].includes(st[car.climate]?.state) ? 'disabled' : ''}>${icon('thermo')}Climate</button>`,
    `<button class="chip car-btn" data-act="car-details" data-v="${esc(car.id)}">${icon('info')}Details</button>`,
  ].filter(Boolean);
  const photo = car.picture ? `<img class="car-pic" src="${esc(car.picture)}" alt="" loading="lazy" decoding="async">`
    : carDrawing(i) + (p.locked ? '' : `<label class="chip car-addpic">${icon('upload')}Add a photo<input type="file" accept="image/*" data-car-photo="${esc(car.id)}" hidden></label>`);
  const updated = !(p.carHide || []).includes('updated') && car.updated ? `${car.reported ? 'Updated' : 'Last change'} ${agoText(car.updated, ctx.now || new Date())}` : '';
  const b = itemBits(ctx, 'cars', `car.${car.id}`);   // saved as car.<device>, the shape stored sections keep
  return `<section class="card car${car.available ? '' : ' off'}${b.cls}" ${b.attrs} data-key="car-${esc(car.id)}${b.on ? '-mv' : ''}">${b.badge}
    <div class="car-h"><div><h3>${esc(car.name)}</h3>${model && model !== car.name ? `<span class="sub">${esc(model)}</span>` : ''}</div>
      ${where ? `<button class="car-where${where === 'Home' ? ' home' : ''}" data-act="car-map" data-v="${esc(car.id)}">${icon(where === 'Home' ? 'home' : 'pin')}${esc(where)}</button>` : ''}</div>
    <div class="car-photo" data-act="car-details" data-v="${esc(car.id)}">${photo}</div>
    ${car.available ? '' : '<div class="car-note">Not responding · showing what it last reported</div>'}
    ${on('energy') ? energyRows(car, st, p.carLow || 15, hold('energy')) : ''}
    ${tiles.length ? `<div class="car-stats" data-n="${tiles.length}">${tiles.map(tile).join('')}</div>` : ''}
    ${updated ? `<div class="car-upd">${esc(updated)}</div>` : ''}
    <div class="car-btns" data-n="${btns.length}">${btns.join('')}</div>
  </section>`;
}

/** An entity's name without its car's in front: "Family SUV Rear Left Tire" → "Rear Left Tire". */
function entityName(states, id, car) {
  const full = states[id]?.attributes?.friendly_name || id.split('.')[1].replace(/_/g, ' ');
  const cut = full.toLowerCase().startsWith(`${car.name.toLowerCase()} `) ? full.slice(car.name.length + 1) : full;
  return cut.charAt(0).toUpperCase() + cut.slice(1);
}

/** The cars this display shows, in its order (Settings → Vehicles, or Move from a car's menu). */
export function shownCars(m, p) {
  const cars = m.cars || [], by = new Map(cars.map(c => [c.id, c]));
  return arranged(p || {}, 'cars', cars.map(c => `car.${c.id}`)).map(id => by.get(id.slice(4)));
}

/**
 * Start, Stop and Extend for a car (3.0, punch list 62), only what its integration offers. While a command is on its way, its button
 * says so; when the car can't be reached, Start is grayed out.
 */
export function carStartChips(ctx, car) {
  const c = carControls(car, ctx.states || {}, ctx.services), pend = ctx.carPending?.[car.id];
  if (!c) return [];
  const v = `data-v="${esc(car.id)}"`;
  // A tap stops waiting (item 174): the buttons come back at once, without waiting the two minutes.
  if (pend) return [`<button class="chip car-btn on" data-act="car-wait-off" ${v} aria-label="${pend.what === 'stop' ? 'Stopping' : 'Starting'} ${esc(car.name)}. Tap to stop waiting" title="Tap to stop waiting">${icon('power')}${pend.what === 'stop' ? 'Stopping…' : 'Starting…'}</button>`];
  if (c.running && c.stop) return [`<button class="chip car-btn on" data-act="car-stop" ${v} aria-pressed="true">${icon('power')}Stop</button>`, c.extend && ctx.states?.[c.extend]?.state !== 'unavailable' ? `<button class="chip car-btn" data-act="car-extend" ${v}>${icon('plus')}Extend</button>` : ''].filter(Boolean);
  const start = `<button class="chip car-btn${c.running ? ' on' : ''}" data-act="car-start" ${v} ${c.offline ? 'disabled title="The car isn’t answering"' : ''}>${icon('power')}${c.running ? 'Running' : 'Start'}</button>`;
  return [start, c.running === null && c.stop && c.stop.kind !== 'switch' ? `<button class="chip car-btn" data-act="car-stop" ${v}>${icon('power')}Stop</button>` : ''].filter(Boolean);
}

/** Start for a car that starts through its integration's action: how long, and how warm or cool. Asks with the safety note. */
export function carStartSheet(ctx, s) {
  const car = (ctx.m.cars || []).find(x => x.id === s.car), c = car && carControls(car, ctx.states || {}, ctx.services);
  if (!c?.opts) return '';
  const o = carStartOpts({min: s.min, temp: s.temp}, c.opts, ctx.tempUnit), [lo, hi] = c.opts.min, step = o.unit === '°F' ? 1 : 0.5;
  const mins = [5, 10, 15].filter(n => n >= lo && n <= hi);
  return `<div class="sheet-h"><span class="iconbtn" style="background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)">${icon('power')}</span><div><h2>Start ${esc(car.name)}?</h2><span>${CAR_SAFETY}</span></div><span class="end">${closeX}</span></div>
    <div class="set-row"><div><b>Run for</b><span>The car may stop sooner on its own</span></div><div class="seg">${mins.map(n => `<button data-act="car-start-opt" data-k="min" data-v="${n}" aria-pressed="${o.min === n}">${n} min</button>`).join('')}</div></div>
    <div class="set-row"><div><b>Climate</b><span>Heat or cool to</span></div><div class="car-temp"><button class="chip" data-act="car-start-opt" data-k="temp" data-v="${o.temp - step}" aria-label="Cooler">−</button><b class="num">${o.temp}${o.unit}</b><button class="chip" data-act="car-start-opt" data-k="temp" data-v="${o.temp + step}" aria-label="Warmer">+</button></div></div>
    <div class="sheet-actions"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="car-start-go" data-v="${esc(car.id)}">${icon('power')}Start</button></div>`;
}
export const CAR_SAFETY = 'Only start a vehicle outdoors, never in a garage or enclosed space.';

export function renderVehicles(ctx) {
  const all = ctx.m.cars || [], st = ctx.states || {}, cars = shownCars(ctx.m, ctx.p);
  if (!all.length) return `<div class="view" data-key="vehicles"><div class="page-h"><h1>Vehicles</h1></div><div class="empty">No cars found in Home Assistant. A car shows here once its integration is set up, or once you mark a device as a car in Find a Device.</div></div>`;
  if (!cars.length) return `<div class="view" data-key="vehicles"><div class="page-h"><h1>Vehicles</h1></div><div class="empty">Every car is hidden on this display. <button class="chip" data-act="set-open" data-v="vehicles">${icon('settings')}Vehicle settings</button></div></div>`;
  const sub = [`${cars.length} ${cars.length === 1 ? 'vehicle' : 'vehicles'}`, carsLockSummary(cars, st)].filter(Boolean).join(' · ');
  return `<div class="view" data-key="vehicles"><div class="page-h"><h1>Vehicles</h1><span class="sub">${esc(sub)}</span></div>
    <div class="cars" data-n="${Math.min(cars.length, 3)}" ${sectionAttr('cars')}>${cars.map(c => carCard(ctx, c, all.indexOf(c))).join('')}</div></div>`;
}

const OPEN_WORDS = {door: ['Open', 'Closed'], window: ['Open', 'Closed'], opening: ['Open', 'Closed'], garage_door: ['Open', 'Closed'], lock: ['Unlocked', 'Locked'], plug: ['Plugged in', 'Unplugged'],
  battery_charging: ['Charging', 'Not charging'], problem: ['Problem', 'OK'], safety: ['Unsafe', 'Safe'], tamper: ['Tampered', 'OK'], running: ['Running', 'Off'], connectivity: ['Connected', 'Offline']};

/** A state in words: "Locked", "Open", "72%", "348 mi". `raw` is a state string from history, for the same entity. */
function stateText(states, id, raw) {
  const s = states[id];
  if (!s) return '';
  const state = raw ?? s.state;
  if (state === 'unavailable') return 'Not responding';
  if (state === 'unknown' || state === '') return '–';
  const d = id.split('.')[0], a = s.attributes || {};
  if (d === 'binary_sensor') return (OPEN_WORDS[a.device_class] || ['On', 'Off'])[state === 'on' ? 0 : 1];
  if (d === 'button') return raw == null ? '' : 'Pressed';
  if (d === 'switch' || d === 'input_boolean') return state === 'on' ? 'On' : 'Off';
  if (d === 'device_tracker') return raw == null ? carWhere(states, id) || state : state === 'home' ? 'Home' : state === 'not_home' ? 'Away' : state.replace(/_/g, ' ');
  if (a.device_class === 'timestamp') { const t = Date.parse(state); return Number.isFinite(t) ? agoText(t) : state; }
  const v = parseFloat(state), u = a.unit_of_measurement || '';
  if (Number.isFinite(v) && String(v) === String(state).trim()) return `${Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : +v.toFixed(1)}${u ? `${u === '%' ? '' : ' '}${u}` : ''}`;
  return String(state).replace(/_/g, ' ').toLowerCase().replace(/^./, c => c.toUpperCase());
}

const carById = (ctx, id) => (ctx.m.cars || []).find(c => c.id === id) || null;
const carHead = (car, title, sub, ic = 'car', pic = false) => `<div class="sheet-h">${pic && car.picture ? `<img class="car-thumb" src="${esc(car.picture)}" alt="">` : `<span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(ic)}</span>`}
  <div><h2>${esc(title)}</h2><span>${esc(sub)}</span></div><span class="end">${closeX}</span></div>`;

/** A row's name in Details: this display's own name for it, or the car's name for it without the car's name in front. */
const rowName = (ctx, id, car) => ctx.p?.aliases?.[id] || entityName(ctx.states || {}, id, car);

/** What a Details row carries to be held (its menu) or, while its list is being arranged, dragged by its grip and hidden. */
const rowBits = (ctx, car, id) => {
  const sec = carSections(car)[CONTROL_ROW.test(id.split('.')[0]) ? 'ctl' : 'read'];
  return itemBits(ctx, sec, id, {grip: true});
};
const CONTROL_ROW = /^(lock|switch|button|climate|select|number|cover|update|input_boolean)$/;
const rowTag = (b, cls, act, key, body) => (b.on
  ? `<div class="car-row${cls}${b.cls}" ${b.attrs} data-key="${key}">${b.badge}${body}${b.grip}</div>`
  : `<${act ? 'button' : 'div'} class="car-row${cls}" ${act} ${b.attrs} data-key="${key}">${body}</${act ? 'button' : 'div'}>`);

/** A reading in Details: its icon, name and value; a tap opens its history (or, for where it is, the map). */
function readingRow(ctx, car, id) {
  const st = ctx.states || {}, tracker = id.startsWith('device_tracker.'), b = rowBits(ctx, car, id);
  const act = tracker ? `data-act="car-map" data-v="${esc(car.id)}"` : `data-act="car-hist" data-id="${esc(id)}"`;
  const bad = st[id]?.state === 'unavailable', label = tracker && !ctx.p?.aliases?.[id] && entityName(st, id, car) === car.name ? 'Location' : rowName(ctx, id, car);
  return rowTag(b, '', act, `cr-${esc(id)}`, `<span class="car-ic">${icon(readingIcon(id, st))}</span><span class="nm">${esc(label)}</span><b class="num${bad ? ' dim' : ''}">${esc(stateText(st, id))}</b>${b.on ? '' : icon('chev')}`);
}

/** Several tires, as one row opening the view from above. Held, it's its first tire's row. */
function tiresRow(ctx, car, lead, t) {
  const b = rowBits(ctx, car, lead);
  return rowTag(b, '', `data-act="car-tires" data-v="${esc(car.id)}"`, 'cr-tires', `<span class="car-ic">${icon('tire')}</span><span class="nm">Tire pressure</span><b class="num">${esc(t ? t.sub : '')}</b>${b.on ? '' : icon('chev')}`);
}

/** A control in Details, working in place: a switch, a Press button, Lock or Unlock. Selects and numbers open Home Assistant's panel. */
function controlRow(ctx, car, id) {
  const st = ctx.states || {}, s = st[id], d = id.split('.')[0], name = esc(rowName(ctx, id, car)), off = !s || s.state === 'unavailable', b = rowBits(ctx, car, id);
  const ic = d === 'lock' ? 'lock' : d === 'climate' ? 'thermo' : id === car.start ? 'power' : d === 'update' ? 'download' : d === 'button' ? 'sparkle' : 'power';
  const lead = `<span class="car-ic">${icon(ic)}</span><span class="nm">${name}</span>`, key = `cc-${esc(id)}`;
  if (off) return rowTag(b, ' ctl', '', key, `${lead}<b class="num dim">Not responding</b>`);
  if (b.on) return rowTag(b, ' ctl', '', key, `${lead}<b class="num">${esc(d === 'button' ? '' : stateText(st, id))}</b>`);   // while arranging, nothing in it acts
  if (d === 'lock') {
    const ls = carLockState(st, id);
    return rowTag(b, ' ctl', '', key, `${lead}<b class="num">${esc(stateText(st, id))}</b>${ls === 'locked' ? `<button class="chip" data-act="car-unlock" data-id="${esc(id)}">Unlock</button>` : `<button class="chip" data-act="car-lock" data-id="${esc(id)}">Lock</button>`}`);
  }
  if (d === 'climate') return rowTag(b, '', `data-act="car-climate-open" data-v="${esc(car.id)}"`, key, `${lead}<b class="num">${s.state === 'off' ? 'Off' : 'On'}</b>${icon('chev')}`);
  if (id === car.start) return rowTag(b, ' ctl', '', key, `${lead}${carStartChips(ctx, car).join('')}`);
  if (d === 'switch' || d === 'input_boolean') {
    const on = s.state === 'on';
    return rowTag(b, ' ctl', `data-act="car-toggle" data-id="${esc(id)}" role="switch" aria-checked="${on}"`, key, `${lead}<span class="switch ${on ? 'on' : ''}"><i></i></span>`);
  }
  if (d === 'button') return rowTag(b, ' ctl', '', key, `${lead}<button class="chip" data-act="car-press" data-id="${esc(id)}">Press</button>`);
  return rowTag(b, '', `data-act="car-info" data-id="${esc(id)}"`, key, `${lead}<b class="num">${esc(d === 'update' ? (s.state === 'on' ? 'Update ready' : 'Up to date') : stateText(st, id))}</b>${icon('chev')}`);
}

/**
 * Details: the readings owners look at, each opening its history; everything else under Show more. The controls that work in
 * place, and the ones nobody touches day to day (refresh, update, settings) under More controls. Each row holds for its own
 * menu (carRowMenuSheet). `s`: {id, all, extra}.
 */
export function carDetailsSheet(ctx, sOrId) {
  const s = typeof sOrId === 'string' ? {id: sOrId} : sOrId, car = carById(ctx, s.id), st = ctx.states || {};
  if (!car) return '';
  const {main, rest, controls, extra, tireLead} = carDetailRows(car, st, ctx.p || {}), sec = carSections(car);
  const t = tireLead && tireStat(car, st);
  const rowOf = id => (id === tireLead ? tiresRow(ctx, car, id, t) : readingRow(ctx, car, id));
  // While a list is being arranged, all of it shows, each part in its own list.
  const all = s.all || ctx.arrange === sec.read, ext = s.extra || ctx.arrange === sec.ctl;
  const model = carModelLine(car), where = carWhere(st, car.where);
  const toggle = (act, open, n, what) => `<button class="car-more" data-act="${act}" aria-expanded="${!!open}">${open ? `Show fewer ${what}` : `Show ${n} more ${what}`}${icon('chev')}</button>`;
  const list = (sect, ids, draw) => (ids.length ? `<div class="car-list" ${sectionAttr(sect)}>${ids.map(draw).join('')}</div>` : '');
  const readings = main.length || rest.length ? `<div class="car-group"><h4>Readings</h4>${list(sec.read, main, rowOf)}${all ? list(sec.read, rest, rowOf) : ''}
    ${rest.length && ctx.arrange !== sec.read ? toggle('car-all', all, rest.length, rest.length === 1 ? 'reading' : 'readings') : ''}</div>` : '';
  const ctl = controls.length || extra.length ? `<div class="car-group"><h4>Controls</h4>${list(sec.ctl, controls, id => controlRow(ctx, car, id))}${ext ? list(sec.ctl, extra, id => controlRow(ctx, car, id)) : ''}
    ${extra.length && ctx.arrange !== sec.ctl ? toggle('car-extra', ext, extra.length, extra.length === 1 ? 'control' : 'controls') : ''}</div>` : '';
  const hidden = hiddenIn(ctx.p || {}, sec.read).length + hiddenIn(ctx.p || {}, sec.ctl).length;
  const photo = ctx.p?.locked ? '' : `<div class="car-group"><h4>Photo</h4><div class="car-photorow">${car.picture ? `<img src="${esc(car.picture)}" alt="">` : `<span class="car-ic">${icon('car')}</span>`}<div><b>${car.ownPhoto ? 'Uploaded in PG Dash' : car.picture ? 'From Home Assistant' : 'No photo yet'}</b><span>${car.ownPhoto ? 'Shown on every display' : car.picture ? 'The car’s own picture' : 'A drawing stands in for now'}</span></div>
      <span class="row-end"><label class="chip">${icon('upload')}${car.picture ? 'Change' : 'Upload'}<input type="file" accept="image/*" data-car-photo="${esc(car.id)}" hidden></label>${car.ownPhoto ? `<button class="chip ghost" data-act="car-photo-reset" data-v="${esc(car.id)}">Use the car’s own</button>` : ''}</span></div></div>`;
  const foot = ctx.p?.locked ? '' : `<div class="sheet-actions car-foot"><button class="btn" data-act="ha-page" data-path="/config/devices/device/${esc(car.id)}">${icon('settings')}Open in Home Assistant</button>${hidden ? `<button class="btn" data-act="car-hidden" data-v="${esc(car.id)}">${icon('eyeoff')}Hidden (${hidden})</button>` : ''}</div>`;
  return `${carHead(car, car.name, [model || 'Vehicle', where].filter(Boolean).join(' · '), 'car', true)}
    <div class="car-details">${readings}${ctl}${photo}</div>${foot}`;
}

/**
 * The press-and-hold menu for a row in Details: open it, then Rename, Move, Hide, and whether it waits behind Show more
 * (readings) or More controls. `s`: {id, car, sec, back, renaming}. Tire pressure (several tires) can't be renamed.
 */
export function carRowMenuSheet(ctx, s) {
  const car = carById(ctx, s.car), st = ctx.states || {}, p = ctx.p || {};
  if (!car || !car.entities.includes(s.id)) return '';
  const {rest, extra, tireLead} = carDetailRows(car, st, p), ctl = s.sec === carSections(car).ctl, tires = s.id === tireLead;
  const name = tires ? 'Tire pressure' : rowName(ctx, s.id, car), alias = p.aliases?.[s.id], ha = st[s.id]?.attributes?.friendly_name || s.id;
  const head = carHead(car, name, alias ? `Home Assistant name: ${ha}` : `${car.name}${stateText(st, s.id) && !ctl ? ` · ${stateText(st, s.id)}` : ''}`, tires ? 'tire' : ctl ? 'power' : readingIcon(s.id, st));
  if (s.renaming) {
    return `${head}<div class="sect-t">Name on this display</div>
      <div class="rename"><input class="field" data-alias-input value="${esc(name)}" maxlength="60" placeholder="${esc(ha)}" autocomplete="off">
        <button class="btn primary" data-act="alias-save" data-id="${esc(s.id)}">Save</button></div>
      <p class="hint">Only this display uses this name. Home Assistant isn’t changed.${alias ? ` <button class="linkbtn" data-act="alias-reset" data-id="${esc(s.id)}">Use “${esc(ha)}” again</button>` : ''}</p>`;
  }
  const row = (act, ic, label, sub, attrs = '') => `<button class="gn" data-act="${act}" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub || '')}</span></button>`;
  const d = s.id.split('.')[0], id = `data-id="${esc(s.id)}"`, v = `data-v="${esc(car.id)}"`;
  const open = tires ? row('car-tires', 'tire', 'Show the tires', 'All four, from above', v)
    : d === 'device_tracker' ? row('car-map', 'pin', 'Show on the map', carWhere(st, s.id) || 'Where it is', v)
    : ctl ? (d === 'climate' ? row('car-climate-open', 'thermo', 'Climate', 'Temperature, defrost and seats', v) : '')
    : row('car-hist', 'clock', 'Show history', 'What it reported over time', id);
  const own = [open, !tires && row('car-info', 'info', 'More in Home Assistant', 'Its own panel', id)].filter(Boolean);
  if (p.locked) return `${head}<div class="actions-list">${own.join('')}</div><p class="hint">${icon('lock')} Interface lock is on, so this can’t be renamed, moved or hidden. Turn it off in Settings.</p>`;
  const behind = (ctl ? extra : rest).includes(s.id), what = ctl ? 'More controls' : 'Show more';
  const part = tires ? 'tires' : carPartOf(car, s.id) || s.id, carded = onCarCard(car, p, part);
  return `${head}<div class="actions-list">${own.join('')}<div class="menu-gap"></div>
    ${menuSwitch('car-card', 'car', 'On the car’s card', carded ? 'Shows on the Vehicles page' : 'Only here in Details', carded, `data-id="${esc(part)}" data-v="${esc(car.id)}"`)}
    ${tires ? '' : row('car-row-rename', 'pencil', 'Rename', alias ? 'Alias set · this display only' : 'On this display only', id)}
    ${menuSwitch('car-fold', 'down', `Behind ${what}`, behind ? `Shows after a tap on ${what}` : `Shows without a tap on ${what}`, behind, `${id} data-sec="${esc(s.sec)}"`)}
    ${row('move', 'grip', 'Reorder', ctl ? 'In the controls' : 'In the readings', `data-sec="${esc(s.sec)}"`)}
    ${row('hide-item', 'eyeoff', 'Hide', 'From Details on this display', `data-sec="${esc(s.sec)}" ${id}`)}
  </div>${p.showIds ? menuIdLine(s.id) : ''}`;
}

/** The press-and-hold menu for a car's card, like a thermostat's: what the car can do, then Rename, Move, Hide and its settings. */
export function carMenuSheet(ctx, s) {
  const car = carById(ctx, s.id), st = ctx.states || {}, p = ctx.p || {};
  if (!car) return '';
  const alias = p.aliases?.[`device:${car.id}`];
  const head = carHead(car, car.name, alias ? `Home Assistant name: ${s.haName || car.id}` : carModelLine(car) || 'Vehicle', 'car', true);
  if (s.renaming) {
    return `${head}<div class="sect-t">Name on this display</div>
      <div class="rename"><input class="field" data-alias-input value="${esc(car.name)}" maxlength="60" placeholder="${esc(s.haName || '')}" autocomplete="off">
        <button class="btn primary" data-act="car-alias-save" data-v="${esc(car.id)}">Save</button></div>
      <p class="hint">Only this display uses this name. Home Assistant isn’t changed.${alias ? ` <button class="linkbtn" data-act="car-alias-reset" data-v="${esc(car.id)}">Use “${esc(s.haName || '')}” again</button>` : ''}</p>`;
  }
  const row = (act, ic, label, sub, attrs = '') => `<button class="gn" data-act="${act}" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub || '')}</span></button>`;
  const v = `data-v="${esc(car.id)}"`, asks = p.confirmSecurity === false ? '' : 'Asks first';
  const lock = car.lock && carLockState(st, car.lock), where = carWhere(st, car.where);
  const own = [
    car.lock && (lock === 'locked' || lock === 'moving' ? row('car-unlock', 'unlock', 'Unlock', asks, `data-id="${esc(car.lock)}"`) : row('car-lock', 'lock', 'Lock', '', `data-id="${esc(car.lock)}"`)),
    ...(c => (!c ? [] : c.running && c.stop ? [row('car-stop', 'power', 'Stop the engine', '', v)] : [row('car-start', 'power', 'Remote start', asks, v), ...(c.running === null && c.stop ? [row('car-stop', 'power', 'Stop the engine', '', v)] : [])]))(carControls(car, st, ctx.services)),
    car.climate && row('car-climate-open', 'thermo', 'Climate', 'Temperature, defrost and seats', v),
    car.where && row('car-map', 'pin', 'Show on the map', where || 'Where it is', v),
    car.tires.length > 0 && row('car-tires', 'tire', 'Tire pressure', car.tireWarn && ctx.states?.[car.tireWarn]?.state === 'on' ? 'Check the tires' : 'Each tire, from above', v),   // 4.1.0
    row('car-details', 'info', 'Details', 'Readings, history and controls', v),
    (car.lock || car.entities[0]) && row('car-info', 'home', 'Home Assistant details', 'Its own panel', `data-id="${esc(car.lock || car.entities[0])}"`),   // 4.1.0
  ].filter(Boolean);
  if (p.locked) return `${head}<div class="actions-list">${own.join('')}</div><p class="hint">${icon('lock')} Interface lock is on, so this can’t be renamed, moved or hidden. Turn it off in Settings.</p>`;
  const many = shownCars(ctx.m, p).length > 1;
  return `${head}<div class="actions-list">${own.join('')}<div class="menu-gap"></div>
    ${row('car-rename', 'pencil', 'Rename', alias ? 'Alias set · this display only' : 'On this display only', v)}
    <label class="gn"><input type="file" accept="image/*" data-car-photo="${esc(car.id)}" hidden><span class="st" style="background:var(--track)">${icon('upload')}</span>${car.picture ? 'Change photo' : 'Add a photo'}<span>On every display</span></label>
    ${many ? row('move', 'grip', 'Reorder', 'In the cars', 'data-sec="cars"') : ''}
    ${row('car-hide', 'eyeoff', 'Hide', 'From Vehicles on this display', v)}
    ${row('set-open', 'settings', 'Vehicle settings', 'What each card shows', 'data-v="vehicles"')}
  </div>${p.showIds ? menuIdLine(`device:${car.id}`) : ''}`;
}

const PART_NAMES = {energy: 'Fuel, battery and range', odometer: 'Odometer', lock: 'Locks & doors', climate: 'Climate', tires: 'Tires'};

/** The press-and-hold menu for one part of a car's card: open it, Move to Details, or the car's own menu. `s`: {id (a part or an entity id), car}. */
export function carPartMenuSheet(ctx, s) {
  const car = carById(ctx, s.car), st = ctx.states || {}, p = ctx.p || {}, part = CAR_PARTS.includes(s.id);
  if (!car || (!part && !car.entities.includes(s.id))) return '';
  const name = part ? PART_NAMES[s.id] : rowName(ctx, s.id, car), v = `data-v="${esc(car.id)}"`;
  const row = (act, ic, label, sub, attrs = '') => `<button class="gn" data-act="${act}" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub || '')}</span></button>`;
  const first = part ? {energy: car.fuel || car.battery || car.range || car.fuelLow, odometer: car.odometer, lock: car.lock || car.open[0]}[s.id] : s.id;
  const open = s.id === 'climate' ? row('car-climate-open', 'thermo', 'Climate', 'Temperature, defrost and seats', v)
    : s.id === 'tires' ? row('car-tires', 'tire', 'Show the tires', 'Each tire’s pressure', v)
    : s.id.startsWith('device_tracker.') ? row('car-map', 'pin', 'Show on the map', '', v)
    : first ? row('car-hist', 'clock', 'Show history', 'What it reported over time', `data-id="${esc(first)}"`) : '';
  const head = carHead(car, name, car.name, part ? {energy: 'fuel', odometer: 'gauge', lock: 'lock', climate: 'thermo', tires: 'tire'}[s.id] : readingIcon(s.id, st));
  const rest = p.locked ? '' : `<div class="menu-gap"></div>${row('car-card', 'info', 'Move to Details', 'Off the card', `data-id="${esc(s.id)}" ${v} data-show="0"`)}`;
  const ha = first && !s.id.startsWith('device_tracker.') ? row('car-info', 'home', 'Home Assistant details', 'Its own panel', `data-id="${esc(first)}"`) : '';   // 4.1.0
  return `${head}<div class="actions-list">${open}${ha}${rest}${row('car-menu', 'car', 'The car’s menu', '', v)}</div>${p.locked ? `<p class="hint">${icon('lock')} Interface lock is on, so the card can’t be changed. Turn it off in Settings.</p>` : ''}${p.showIds && !part ? menuIdLine(s.id) : ''}`;
}

/** Where the car is: Home Assistant's own map card, as a person's panel has. */
export function carMapSheet(ctx, s) {
  const car = carById(ctx, s.id), st = ctx.states || {};
  if (!car || !car.where) return '';
  const t = st[car.where], a = t?.attributes || {}, where = carWhere(st, car.where) || 'Unknown';
  const since = t?.last_changed ? new Date(t.last_changed) : null, now = ctx.now || new Date();
  const sinceTxt = since && Number.isFinite(+since) ? (zDayKey(since) === zDayKey(now) ? `since ${timeText(since, ctx.use24)}` : `since ${usDate(since, {weekday: 'short', month: 'short', day: 'numeric'})}`) : '';
  let map;
  if (a.latitude == null || a.longitude == null) map = `<div class="pmap-empty">${icon('pin')}<b>No location to show</b><span>${esc(car.name)} is ${where === 'Home' ? 'home' : where === 'Away' ? 'away' : `at ${esc(where)}`}, but Home Assistant has no GPS position for it.</span></div>`;
  else if (s.map === 'failed') map = `<div class="pmap-empty">${icon('pin')}<b>The map couldn’t load here</b><span>Open the car in Home Assistant to see the map.</span></div>`;
  else map = `<div class="pmap" data-key="cmap-${esc(car.id)}" data-keep data-map="${esc(car.where)}"></div>`;
  const facts = [a.gps_accuracy != null && ['Accuracy', `± ${Math.round(a.gps_accuracy)} m`], car.updated && [car.reported ? 'Last report' : 'Last change', agoText(car.updated, now)]].filter(Boolean);
  return `${carHead(car, car.name, `${where} ${sinceTxt}`.trim(), 'pin', true)}
    ${map}
    ${facts.length ? `<div class="car-facts">${facts.map(([k, v]) => `<div><span>${esc(k)}</span><b class="num">${esc(v)}</b></div>`).join('')}</div>` : ''}
    <div class="sheet-actions" style="justify-content:flex-start"><button class="btn" data-act="car-info" data-id="${esc(car.where)}">More in Home Assistant</button></div>`;
}

const HVAC_WORDS = {off: 'Off', heat: 'Heat', cool: 'Cool', heat_cool: 'Auto', auto: 'Auto', fan_only: 'Fan', dry: 'Dry'};

/** The car's climate: cabin and outside temperatures, the setpoint, its modes, and the defrosters, seat and wheel heaters it has. */
export function carClimateSheet(ctx, s) {
  const car = carById(ctx, s.id), st = ctx.states || {};
  if (!car || !car.climate || !st[car.climate]) return '';
  const c = st[car.climate], a = c.attributes || {}, on = !['off', 'unavailable', 'unknown'].includes(c.state), off = c.state === 'unavailable';
  const temps = carTemps(car, st), unit = a.temperature_unit || (st[temps.cabin]?.attributes?.unit_of_measurement) || '°';
  const deg = v => (v == null ? '–' : `${Math.round(v)}°`);
  const cabin = a.current_temperature ?? (temps.cabin ? parseFloat(st[temps.cabin].state) : null), outside = temps.outside ? parseFloat(st[temps.outside].state) : null;
  const target = a.temperature, step = a.target_temp_step || (/C/.test(unit) ? 0.5 : 1);
  const fig = (k, v, id) => `<${id ? `button data-act="car-hist" data-id="${esc(id)}"` : 'div'} class="car-fig"><span>${k}</span><b class="num">${v}</b></${id ? 'button' : 'div'}>`;
  const modes = (a.hvac_modes || []).filter(m => m !== 'off');
  const comfort = carComfort(car, st);
  const comfortRow = id => {
    const x = st[id], d = id.split('.')[0], nm = esc(entityName(st, id, car)), isOn = x?.state === 'on';
    if (d === 'switch' || d === 'input_boolean') return `<button class="car-row ctl" data-act="car-toggle" data-id="${esc(id)}" role="switch" aria-checked="${isOn}"><span class="car-ic">${icon('flame')}</span><span class="nm">${nm}</span><span class="switch ${isOn ? 'on' : ''}"><i></i></span></button>`;
    if (d === 'select') return `<button class="car-row" data-act="car-info" data-id="${esc(id)}"><span class="car-ic">${icon('flame')}</span><span class="nm">${nm}</span><b class="num">${esc(stateText(st, id))}</b>${icon('chev')}</button>`;
    return `<div class="car-row ctl"><span class="car-ic">${icon('flame')}</span><span class="nm">${nm}</span><b class="num${isOn ? ' on' : ''}">${isOn ? 'On' : 'Off'}</b></div>`;
  };
  return `${carHead(car, 'Climate', car.name, 'thermo')}
    ${off ? '<p class="hint">The car isn’t answering. These are the last values it reported.</p>' : ''}
    <div class="car-figs">${fig('Cabin', deg(cabin), temps.cabin)}${outside != null ? fig('Outside', deg(outside), temps.outside) : ''}</div>
    <div class="car-set${on ? ' on' : ''}">
      <button class="iconbtn" data-act="car-temp" data-id="${esc(car.climate)}" data-v="${-step}" aria-label="Lower" ${target == null || off ? 'disabled' : ''}>${icon('minus')}</button>
      <div><span>${on ? 'Set to' : 'Will run at'}</span><b class="num">${target == null ? '–' : `${+(+target).toFixed(1)}°`}</b></div>
      <button class="iconbtn" data-act="car-temp" data-id="${esc(car.climate)}" data-v="${step}" aria-label="Raise" ${target == null || off ? 'disabled' : ''}>${icon('plus')}</button>
    </div>
    ${modes.length > 1 ? `<div class="seg car-modes">${modes.map(m => `<button data-act="car-mode" data-id="${esc(car.climate)}" data-v="${esc(m)}" aria-pressed="${c.state === m}">${esc(HVAC_WORDS[m] || m)}</button>`).join('')}</div>` : ''}
    <button class="btn ${on ? '' : 'primary'} car-power" data-act="car-climate" data-id="${esc(car.climate)}" ${off ? 'disabled' : ''}>${icon('power')}${on ? 'Turn climate off' : 'Turn climate on'}</button>
    ${comfort.length ? `<div class="car-group"><h4>Comfort</h4><div class="car-list">${comfort.map(comfortRow).join('')}</div></div>` : ''}`;
}

/** The tires, seen from above: each corner's pressure, low ones in amber. A tap opens a tire's history. */
export function carTiresSheet(ctx, s) {
  const car = carById(ctx, s.id), st = ctx.states || {};
  if (!car) return '';
  const tires = carTires(car, st), unit = tires[0]?.unit || '', floor = tireFloor(unit);
  const fmt = v => (v < 10 ? v.toFixed(1) : String(Math.round(v)));
  const at = k => tires.find(t => t.corner === k);
  const cell = (k, label) => {
    const t = at(k);
    if (!t) return `<div class="tire-c t-${k} none"><span>${label}</span><b>–</b></div>`;
    const low = t.value < floor, tag = t.id ? 'button' : 'div';
    return `<${tag} class="tire-c t-${k}${low ? ' low' : ''}"${t.id ? ` data-act="car-hist" data-id="${esc(t.id)}"` : ''}><span>${label}</span><b class="num">${fmt(t.value)}<small>${esc(t.unit)}</small></b><em>${low ? 'Low' : 'OK'}</em></${tag}>`;
  };
  const others = tires.filter(t => !t.corner);
  const alert = carTireAlert(car, st), warn = alert === 'warn';
  const body = tires.length ? `<div class="tire-map">${cell('fl', 'Front left')}${cell('fr', 'Front right')}
      <svg class="tire-car" viewBox="0 0 120 220" aria-hidden="true"><rect x="18" y="8" width="84" height="204" rx="38" fill="var(--tile)" stroke="var(--stroke)" stroke-width="2"/><path d="M30 70q30-16 60 0v36H30zM32 150h56v26q-28 12-56 0z" fill="var(--track)"/>
        ${[[10, 40], [100, 40], [10, 150], [100, 150]].map(([x, y]) => `<rect x="${x}" y="${y}" width="10" height="32" rx="4" fill="var(--ink3)"/>`).join('')}</svg>
      ${cell('rl', 'Rear left')}${cell('rr', 'Rear right')}</div>
      ${others.length ? `<div class="car-list">${others.map(t => (t.id ? readingRow(ctx, car, t.id) : '')).join('')}</div>` : ''}
      <p class="hint">Low below ${fmt(floor)} ${esc(unit)}.${warn ? ' The car reports a tire warning.' : ''}</p>`
    : `<div class="hist-msg"><b>${warn ? 'The car reports a tire warning' : alert === 'ok' ? 'Pressure OK' : 'Tire warning not reporting'}</b><span>${alert === 'unknown' ? `${esc(car.name)}’s tire warning isn’t answering, so PG Dash can’t say the pressure is OK.` : `${esc(car.name)} doesn’t report each tire’s pressure, only whether one is low.`}</span></div>`;
  return `${carHead(car, 'Tires', car.name, 'tire')}${body}`;
}

/** "7:42 PM" today, "Tue 7:42 PM" earlier. */
function carWhen(t, now, use24) {
  const d = new Date(t);
  return `${zDayKey(d) === zDayKey(now) ? '' : `${usDate(d, {weekday: 'short'})} `}${timeText(d, use24)}`;
}

/**
 * A car reading's history. A number gets a line graph with low, high and average; anything else (a lock, a door, where it is) a list of its
 * changes, newest first. `s`: {id, range}; `data`: {status, points | rows, start, end}.
 */
export function carHistorySheet(ctx, s, data) {
  const st = ctx.states || {}, car = (ctx.m.cars || []).find(c => c.entities.includes(s.id));
  if (!car || !st[s.id]) return '';
  const unit = st[s.id].attributes?.unit_of_measurement || '', name = entityName(st, s.id, car), hours = rangeHours(s.range);
  const head = carHead(car, name, `${car.name} · History`, readingIcon(s.id, st));
  const ranges = `<div class="seg hist-range" role="group" aria-label="Time span">${HISTORY_RANGES.map(([id, label]) => `<button data-act="ch-range" data-v="${id}" aria-pressed="${id === (s.range || '24h')}">${label}</button>`).join('')}</div>`;
  const now = `<div class="car-now"><span>Now</span><b class="num">${esc(stateText(st, s.id))}</b></div>`;
  let body;
  if (!data || data.status === 'loading') body = '<div class="hist-msg"><span class="spin"></span>Loading history…</div>';
  else if (data.status === 'error') body = `<div class="hist-msg"><b>History isn’t available</b><span>Home Assistant didn’t return this reading’s history. The recorder may be off or set to skip it.</span><button class="btn" data-act="ch-retry">Try again</button></div>`;
  else if (data.points) {
    const g = chartPaths(data.points, data.start, data.end), sum = summarize(data.points, data.end);
    const fmt = v => `${Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : +v.toFixed(1)}${unit ? `${unit === '%' ? '' : ' '}${unit}` : ''}`;
    if (!g || !sum) body = `<div class="hist-msg"><b>Nothing recorded in the last ${esc(HISTORY_RANGES.find(r => r[2] === hours)[1])}</b><span>Home Assistant has no readings for ${esc(name)} in this time.</span></div>`;
    else {
      const grid = g.ticks.map(v => `M0 ${((g.hi - v) / (g.hi - g.lo) * 300).toFixed(1)}H1000`).join('');
      const ylab = g.ticks.map(v => `<span style="top:${((g.hi - v) / (g.hi - g.lo) * 100).toFixed(2)}%">${esc(Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}</span>`).join('');
      const xlab = timeLabels(data.start, data.end, hours, ctx.use24).map(([f, t]) => `<span style="left:${(f * 100).toFixed(2)}%">${esc(t)}</span>`).join('');
      body = `<div class="hstats">${[['Now', stateText(st, s.id)], ['Low', fmt(sum.low)], ['High', fmt(sum.high)], ['Average', fmt(sum.avg)]].map(([k, v]) => `<div class="hstat"><span>${k}</span><b class="num">${esc(v)}</b></div>`).join('')}</div>
        <div class="hchart" data-hc="${esc(`${s.id}|${s.range || '24h'}`)}" data-kind="u:${esc(unit)}" data-start="${data.start}" data-end="${data.end}" data-lo="${g.lo}" data-hi="${g.hi}">
          <div class="hc-y" aria-hidden="true">${ylab}</div>
          <div class="hc-plot"><svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
            <path d="${grid}" class="hc-grid" vector-effect="non-scaling-stroke"/><path d="${g.area}" class="hc-area"/><path d="${g.line}" class="hc-line" vector-effect="non-scaling-stroke"/></svg>
            <div class="hc-cur" hidden><i></i></div></div>
          <div class="hc-x" aria-hidden="true">${xlab}</div>
        </div>
        <p class="hc-read" aria-live="polite">Touch the graph to read a value.</p>`;
    }
  } else if (!data.rows.length) body = `${now}<div class="hist-msg"><b>No changes in the last ${esc(HISTORY_RANGES.find(r => r[2] === hours)[1])}</b><span>${esc(name)} stayed the same.</span></div>`;
  else {
    const n = new Date();
    const rows = data.rows.slice().reverse().slice(0, 60).map(r => `<div class="car-ev"><b>${esc(stateText(st, s.id, r.s))}</b><span>${esc(carWhen(r.t, n, ctx.use24))}${r.by ? ` · ${esc(r.by)}` : ''}</span></div>`).join('');
    body = `${now}<div class="car-evs">${rows}</div>`;
  }
  return `${head}<div class="hist-bar">${ranges}</div><div class="hist-body">${body}</div>${ctx.p?.showIds ? menuIdLine(s.id) : ''}`;
}

// Sizes only: every theme's colors come through the shared variables. Nothing here moves, blurs or blends.
export const VEHICLES_CSS = `
.car-temp{display:flex;align-items:center;gap:12px}.car-temp b{min-width:4.2ch;text-align:center;font-size:18px}
.cars{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;gap:var(--gap);max-height:calc(100% - 58px);overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:none;padding-bottom:12px}
.cars[data-n="2"]{grid-template-columns:repeat(2,minmax(0,1fr))}
.cars[data-n="1"]{grid-template-columns:minmax(0,520px)}
.cars>*{min-width:0}
.car{display:flex;flex-direction:column;gap:10px;padding:18px;position:relative}
.car :where(button:not(.chip)){font:inherit;color:inherit;text-align:left;background:none;border:0;padding:0;cursor:pointer}
.car-h{display:flex;align-items:flex-start;gap:10px}
.car-h>div{min-width:0}
.car-h h3{margin:0;font-size:20px;font-weight:650;letter-spacing:-.015em;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.car-h .sub{display:block;margin-top:2px;color:var(--ink2);font-size:13.5px;font-weight:500}
.car .car-where{margin-left:auto;flex:none;display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 11px;border-radius:14px;background:var(--tile);border:1px solid var(--stroke);font-size:12.5px;font-weight:550;color:var(--ink2)}
.car-where svg{width:14px;height:14px}
.car .car-where.home{color:var(--good)}
.car-photo{position:relative;height:clamp(96px,22vh,170px);cursor:pointer}
.car-pic,.car-draw{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain}
.car-draw{left:50%;max-width:360px;translate:-50% 0}
.car-addpic{position:absolute;right:0;top:0;height:30px;padding:0 11px;font-size:12px;gap:5px;z-index:2}
.car-addpic svg{width:14px;height:14px}
.car.off .car-photo{opacity:.45}
.car-note{font-size:12.5px;color:var(--warn)}
.car .car-energy{display:grid;grid-template-columns:auto 62px minmax(0,1fr) auto;align-items:center;gap:10px;width:100%;padding-bottom:10px;border-bottom:1px solid var(--stroke)}
.car-energy.no-bar{grid-template-columns:auto minmax(0,1fr) 0 auto}
.car-ic{width:36px;height:36px;flex:none;border-radius:11px;display:grid;place-items:center;background:var(--tile);border:1px solid var(--stroke);color:var(--ink2)}
.car-ic svg{width:18px;height:18px}
.car-lvl b,.car-stat b{display:block;font-size:13.5px;font-weight:600}
.car-lvl span{font-size:13px;color:var(--ink2)}
.car-energy.low .car-lvl span{color:var(--bad)}
.car-bar{height:8px;border-radius:4px;background:var(--track);overflow:hidden}
.car-bar i{display:block;height:100%;width:var(--x);background:var(--c);border-radius:inherit}
.car-range{text-align:right;white-space:nowrap}
.car-range b{display:block;font-size:15px;font-weight:600}
.car-range span{font-size:12px;color:var(--ink3)}
.car-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px}
.car .car-stat{display:flex;align-items:center;gap:10px;min-width:0}
.car-stat>div{min-width:0}
.car-stat b,.car-stat .num{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.car-stat .num{display:block;font-size:12.5px;color:var(--ink2)}
.car-stat.t-accent .car-ic{color:var(--accent)}
.car-stat.t-warn .car-ic{color:var(--warn);background:color-mix(in srgb,var(--warn) 14%,transparent)}
.car-stat.t-bad .car-ic{color:var(--bad);background:color-mix(in srgb,var(--bad) 14%,transparent)}
.car-stat.t-dim{opacity:.6}
.car-upd{font-size:12px;color:var(--ink3)}
.car-btns{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px;margin-top:auto}
/* GitHub #28: cars side by side are one height, their buttons on one line at the bottom. */
.pg:not([data-layout=phone]) .cars{align-items:stretch}
.car-btn{height:40px;justify-content:center;padding:0 6px;font-size:13px;gap:5px;min-width:0;overflow:hidden}
.car-btn svg{width:16px;height:16px;flex:none}
.car-btn.on{background:rgba(var(--glow),.18);border-color:transparent;color:var(--accent)}
.car-btn:disabled{opacity:.5}
.car-thumb{width:56px;height:40px;object-fit:contain;flex:none}
.car-photorow{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;background:var(--tile);border:1px solid var(--stroke)}
.car-photorow>img{width:76px;height:46px;object-fit:contain;flex:none}
.car-photorow>div{min-width:0;flex:1}
.car-photorow b{display:block;font-size:14px}
.car-photorow span{font-size:12.5px;color:var(--ink2)}
.car-photorow .row-end{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.car-details{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;max-height:62vh;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.car-group h4{margin:0 0 8px;font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3)}
.car-list{border-radius:16px;background:var(--tile);border:1px solid var(--stroke);overflow:hidden}
.car-row{position:relative;display:flex;align-items:center;gap:12px;width:100%;min-height:54px;padding:8px 14px;background:none;border:0;border-bottom:1px solid var(--stroke);font:inherit;font-size:14px;color:inherit;text-align:left;cursor:pointer}
.car-row:last-child{border-bottom:0}
.car-row .car-ic{width:32px;height:32px;border-radius:10px}
.car-row .car-ic svg{width:16px;height:16px}
.car-row .nm{flex:1;min-width:0;overflow-wrap:anywhere;line-height:1.25;font-weight:550}
.car-row b{flex:none;max-width:50%;color:var(--ink2);font-weight:550;text-align:right;overflow-wrap:anywhere;line-height:1.25}
.car-list+.car-list{margin-top:8px}
.car-row b.dim{color:var(--ink3)}
.car-row b.on{color:var(--accent)}
.car-row>svg{width:16px;height:16px;flex:none;color:var(--ink3)}
.car-row .chip{height:32px;padding:0 14px;font-size:13px}
.car-row.ctl{cursor:default}
.car-row[data-move] .rm{position:static;flex:none;margin-right:-4px}   /* inside the row: the list clips what hangs over its edge */
button.car-row.ctl{cursor:pointer}
.car-more{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;margin-top:6px;padding:8px;background:none;border:0;font:inherit;font-size:13px;font-weight:600;color:var(--accent);cursor:pointer}
.car-more svg{width:14px;height:14px;rotate:90deg}
.car-more[aria-expanded=true] svg{rotate:-90deg}
.car-foot{margin-top:14px;justify-content:flex-start}
.car-foot .btn svg{width:16px;height:16px;margin-right:6px}
.s-car-map .pmap{min-height:260px}
.car-facts{display:flex;gap:20px;margin-top:12px}
.car-facts span,.car-fig span,.car-set span,.car-now span{display:block;font-size:11px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--ink3)}
.car-facts b{font-size:15px;font-weight:600}
.car-figs{display:flex;gap:10px;margin-bottom:12px}
.car-fig{flex:1;padding:12px 14px;border-radius:16px;background:var(--tile);border:1px solid var(--stroke);font:inherit;color:inherit;text-align:left}
.car-fig b{display:block;font-size:28px;font-weight:600;letter-spacing:-.02em}
.car-set{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px;border-radius:20px;background:var(--tile);border:1px solid var(--stroke);margin-bottom:12px}
.car-set>div{text-align:center}
.car-set b{display:block;font-size:44px;font-weight:600;letter-spacing:-.03em;line-height:1.05}
.car-set.on b{color:var(--accent)}
.car-set .iconbtn{width:52px;height:52px;background:var(--track)}
.car-set .iconbtn:disabled{opacity:.4}
.car-modes{margin-bottom:12px}
.car-power{width:100%;justify-content:center;gap:8px;margin-bottom:16px}
.car-power svg{width:16px;height:16px}
.tire-map{max-width:560px;margin-inline:auto;display:grid;grid-template-columns:1fr 110px 1fr;grid-template-rows:1fr 1fr;gap:12px 16px;align-items:center;margin:6px 0 12px}
.tire-car{grid-column:2;grid-row:1/3;width:100%;height:auto}
.tire-c{padding:12px 14px;border-radius:16px;background:var(--tile);border:1px solid var(--stroke);font:inherit;color:inherit;text-align:left}
.tire-c.t-fl,.tire-c.t-rl{text-align:right}
.tire-c.t-fl{grid-area:1/1}.tire-c.t-fr{grid-area:1/3}.tire-c.t-rl{grid-area:2/1}.tire-c.t-rr{grid-area:2/3}
.tire-c span{display:block;font-size:11px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--ink3)}
.tire-c b{display:block;font-size:26px;font-weight:600;letter-spacing:-.02em}
.tire-c b small{font-size:.5em;color:var(--ink2);margin-left:3px}
.tire-c em{font-style:normal;font-size:12.5px;color:var(--good)}
.tire-c.low{border-color:color-mix(in srgb,var(--warn) 50%,transparent)}
.tire-c.low em,.tire-c.low b{color:var(--warn)}
.tire-c.none{opacity:.5}
.car-now{padding:12px 14px;border-radius:16px;background:var(--tile);border:1px solid var(--stroke);margin-bottom:10px}
.car-now b{font-size:22px;font-weight:600}
.car-evs{max-height:46vh;overflow-y:auto;border-radius:16px;background:var(--tile);border:1px solid var(--stroke)}
.car-ev{display:flex;justify-content:space-between;gap:12px;padding:11px 14px;border-bottom:1px solid var(--stroke);font-size:14px}
.car-ev:last-child{border-bottom:0}
.car-ev span{color:var(--ink2);font-size:13px;text-align:right}
.pg[data-layout=portrait] .cars[data-n="3"]{grid-template-columns:repeat(2,minmax(0,1fr))}
.pg:is([data-layout=compact],[data-layout=mini],[data-layout=tiny]) .car{padding:14px;gap:9px}
.pg:is([data-layout=compact],[data-layout=mini],[data-layout=tiny]) .car-h h3{font-size:18px}
.pg:is([data-layout=compact],[data-layout=mini],[data-layout=tiny]) .car-photo{height:clamp(80px,18vh,130px)}
.pg:is([data-layout=compact],[data-layout=mini],[data-layout=tiny]) .car-ic{width:32px;height:32px;border-radius:10px}
.pg:is([data-layout=compact],[data-layout=mini],[data-layout=tiny]) .car .car-energy{grid-template-columns:auto 58px minmax(0,1fr) auto}
.pg:is([data-layout=compact],[data-layout=mini],[data-layout=tiny]) .car-btn{height:36px;font-size:12.5px}
.pg:is([data-layout=mini],[data-layout=tiny]) .car-btn svg{display:none}
.pg[data-layout=phone] .cars{grid-template-columns:minmax(0,1fr);max-height:none;overflow:visible}
.pg[data-layout=phone] .car{padding:16px}
.pg[data-layout=phone] .car-photo{height:130px}
.pg[data-layout=phone] .car-btn svg{display:none}
.pg[data-layout=phone] .tire-map{grid-template-columns:1fr 70px 1fr;gap:10px}
`;
