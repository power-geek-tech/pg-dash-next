// Vehicles: a card for each car, laid out like Climate's thermostat cards. The car's photo sits where the dial would,
// then its fuel or battery and range, the odometer and locks, and its controls. Details lists everything else it reports.
import {icon} from './icons.js';
import {esc} from './html.js';
import {agoText} from '../core/time.js';
import {carReading, carWhere, carLockState, tireAttrs} from '../core/cars.js';

// Each car's drawing gets its own color when there's no photo.
const CAR_TINTS = ['var(--accent)', 'var(--cool)', 'var(--good)', 'var(--heat)'];
const LOW_LEVEL = 15;

/** A drawn car, side on, for one with no photo in Home Assistant. Gradients only: nothing blurred or blended, for slow tablets. */
function carDrawing(i) {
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

/** Fuel or battery: an icon, the level, a bar and the range. A hybrid shows both, with the range on the first. */
function energyRows(car, states) {
  const rows = [];
  const range = carReading(states, car.range);
  const charging = car.charging && states[car.charging]?.state === 'on', plugged = car.plugged && states[car.plugged]?.state === 'on';
  const row = (id, kind, withRange) => {
    const r = carReading(states, id);
    if (!r || typeof r.value !== 'number') return '';
    const pct = Math.max(0, Math.min(100, r.value)), low = pct < LOW_LEVEL, ev = kind === 'battery';
    const label = ev ? (charging ? 'Charging' : plugged ? 'Plugged in' : 'Battery') : 'Fuel';
    const col = ev && charging ? 'var(--good)' : low ? 'var(--bad)' : 'var(--accent)';
    return `<div class="car-energy${low ? ' low' : ''}" data-key="ce-${kind}"><span class="car-ic"${ev && charging ? ' style="color:var(--good)"' : ''}>${icon(ev ? (charging ? 'bolt' : 'battery') : 'fuel')}</span>
      <div class="car-lvl"><b>${label}</b><span class="num">${Math.round(pct)}%</span></div>
      <div class="car-bar" role="img" aria-label="${label} ${Math.round(pct)}%"><i style="--x:${pct.toFixed(0)}%;--c:${col}"></i></div>
      ${withRange && range ? `<div class="car-range"><b class="num">${esc(range.text || String(range.value))} ${esc(range.unit)}</b><span>Range</span></div>` : '<div class="car-range"></div>'}</div>`;
  };
  if (car.fuel) rows.push(row(car.fuel, 'fuel', true));
  if (car.battery) rows.push(row(car.battery, 'battery', !car.fuel));
  const shown = rows.filter(Boolean);
  // No level, only a range (and perhaps a low-fuel warning): still worth its row.
  const low = car.fuelLow && states[car.fuelLow]?.state === 'on';
  if (!shown.length && (range || low)) shown.push(`<div class="car-energy no-bar${low ? ' low' : ''}" data-key="ce-range"><span class="car-ic"${low ? ' style="color:var(--bad)"' : ''}>${icon('fuel')}</span>
    <div class="car-lvl"><b>Fuel</b><span>${low ? 'Low · fill up soon' : 'OK'}</span></div><div></div>
    ${range ? `<div class="car-range"><b class="num">${esc(range.text || String(range.value))} ${esc(range.unit)}</b><span>Range</span></div>` : '<div></div>'}</div>`);
  return shown.join('');
}

/** What the locks and doors say. An unanswering lock is never shown as locked. */
function lockStat(car, states, names) {
  if (car.open.length) {
    const what = car.open.map(id => names(id)).slice(0, 2).join(', ');
    return {ic: 'dooropen', title: 'Open', sub: `${what}${car.open.length > 2 ? ` +${car.open.length - 2}` : ''}`, tone: 'warn'};
  }
  if (!car.lock) return null;
  const st = carLockState(states, car.lock);
  if (st === 'locked') return {ic: 'lock', title: 'Locked', sub: 'Doors are locked', tone: 'accent'};
  if (st === 'unlocked') return {ic: 'unlock', title: 'Unlocked', sub: 'Doors are unlocked', tone: 'warn'};
  if (st === 'moving') return {ic: 'lock', title: states[car.lock].state === 'unlocking' ? 'Unlocking…' : 'Locking…', sub: 'Waiting for the car', tone: ''};
  if (st === 'jammed') return {ic: 'alert', title: 'Jammed', sub: 'The lock didn’t finish', tone: 'bad'};
  return {ic: 'lock', title: 'Lock unknown', sub: 'The car isn’t answering', tone: 'dim'};
}

function climateStat(car, states) {
  const s = car.climate && states[car.climate];
  if (!s) return null;
  const a = s.attributes || {}, cur = a.current_temperature, on = !['off', 'unavailable', 'unknown'].includes(s.state);
  return {ic: on ? (s.state === 'cool' ? 'snow' : 'thermo') : 'thermo', title: on ? 'Climate on' : 'Climate off', sub: cur != null ? `Cabin ${Math.round(cur)}°` : a.temperature != null ? `Set to ${Math.round(a.temperature)}°` : on ? 'Running' : 'Off', tone: on ? 'accent' : ''};
}

function tireStat(car, states) {
  let vals = car.tires.map(id => carReading(states, id)).filter(r => r && typeof r.value === 'number');
  if (!vals.length) vals = tireAttrs(states, car.tireStatus);
  const warn = (car.tireWarn && states[car.tireWarn]?.state === 'on') || (car.tireStatus && !/normal|ok|unknown|unavailable/i.test(states[car.tireStatus]?.state || 'ok'));
  if (!vals.length) return car.tireWarn || car.tireStatus ? {ic: 'tire', title: warn ? 'Tire low' : 'Tires', sub: warn ? 'Check the pressure' : 'Pressure OK', tone: warn ? 'warn' : ''} : null;
  const unit = vals[0].unit, lo = Math.min(...vals.map(r => r.value)), hi = Math.max(...vals.map(r => r.value));
  const floor = /kpa/i.test(unit) ? 190 : /bar/i.test(unit) ? 1.9 : 28;
  const fmt = v => (v < 10 ? v.toFixed(1) : String(Math.round(v)));
  const bad = warn || lo < floor;
  return {ic: 'tire', title: bad ? 'Tire low' : 'Tires', sub: `${lo === hi ? fmt(lo) : `${fmt(lo)}–${fmt(hi)}`} ${unit}`, tone: bad ? 'warn' : ''};
}

/** One car's card. `i` picks its drawing's color. */
function carCard(ctx, car, i) {
  const st = ctx.states || {}, names = id => entityName(st, id, car);
  const where = carWhere(st, car.where);
  const model = car.model && car.make && !car.model.toLowerCase().startsWith(car.make.toLowerCase()) ? `${car.make} ${car.model}` : car.model || car.make;
  const odo = carReading(st, car.odometer);
  const tiles = [
    odo && {ic: 'gauge', title: 'Odometer', sub: `${odo.text || odo.value} ${odo.unit}`, tone: ''},
    lockStat(car, st, names), climateStat(car, st), tireStat(car, st),
  ].filter(Boolean).slice(0, 4);
  const tile = t => `<div class="car-stat ${t.tone ? `t-${t.tone}` : ''}"><span class="car-ic">${icon(t.ic)}</span><div><b>${esc(t.title)}</b><span class="num">${esc(t.sub)}</span></div></div>`;
  const lock = car.lock && carLockState(st, car.lock);
  const startOn = car.start && car.start.startsWith('switch.') && st[car.start]?.state === 'on';
  const climOn = car.climate && !['off', 'unavailable', 'unknown'].includes(st[car.climate]?.state);
  const btns = [
    car.lock && (lock === 'unlocked' || lock === 'jammed' || lock === 'unknown'
      ? `<button class="chip car-btn" data-act="car-lock" data-id="${esc(car.lock)}">${icon('lock')}Lock</button>`
      : `<button class="chip car-btn" data-act="car-unlock" data-id="${esc(car.lock)}" ${lock === 'moving' ? 'disabled' : ''}>${icon('unlock')}Unlock</button>`),
    car.start && `<button class="chip car-btn${startOn ? ' on' : ''}" data-act="car-start" data-id="${esc(car.start)}" aria-pressed="${startOn}">${icon('power')}${startOn ? 'Stop' : 'Start'}</button>`,
    car.climate && `<button class="chip car-btn${climOn ? ' on' : ''}" data-act="car-climate" data-id="${esc(car.climate)}" aria-pressed="${climOn}">${icon('thermo')}Climate</button>`,
    `<button class="chip car-btn" data-act="car-details" data-v="${esc(car.id)}">${icon('info')}Details</button>`,
  ].filter(Boolean);
  const photo = car.picture ? `<img class="car-pic" src="${esc(car.picture)}" alt="" loading="lazy" decoding="async">`
    : carDrawing(i) + (ctx.p?.locked ? '' : `<label class="chip car-addpic">${icon('upload')}Add a photo<input type="file" accept="image/*" data-car-photo="${esc(car.id)}" hidden></label>`);
  const updated = car.updated ? `Updated ${agoText(car.updated, ctx.now || new Date())}` : '';
  return `<section class="card car${car.available ? '' : ' off'}" data-key="car-${esc(car.id)}">
    <div class="car-h"><div><h3>${esc(car.name)}</h3>${model && model !== car.name ? `<span class="sub">${esc(model)}</span>` : ''}</div>
      ${where ? `<span class="car-where${where === 'Home' ? ' home' : ''}">${icon(where === 'Home' ? 'home' : 'pin')}${esc(where)}</span>` : ''}</div>
    <div class="car-photo">${photo}</div>
    ${car.available ? '' : '<div class="car-note">Not responding · showing what it last reported</div>'}
    ${energyRows(car, st)}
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

export function renderVehicles(ctx) {
  const cars = ctx.m.cars || [], st = ctx.states || {};
  if (!cars.length) return `<div class="view" data-key="vehicles"><div class="page-h"><h1>Vehicles</h1></div><div class="empty">No cars found in Home Assistant. A car shows here once its integration is set up, or once you mark a device as a car in Find a Device.</div></div>`;
  const unlocked = cars.filter(c => c.lock && carLockState(st, c.lock) === 'unlocked').length;
  const sub = [`${cars.length} ${cars.length === 1 ? 'vehicle' : 'vehicles'}`, unlocked ? `${unlocked} unlocked` : cars.some(c => c.lock) ? 'All locked' : ''].filter(Boolean).join(' · ');
  return `<div class="view" data-key="vehicles"><div class="page-h"><h1>Vehicles</h1><span class="sub">${esc(sub)}</span></div>
    <div class="cars" data-n="${Math.min(cars.length, 3)}">${cars.map((c, i) => carCard(ctx, c, i)).join('')}</div></div>`;
}

const READ_FIRST = ['sensor', 'binary_sensor', 'device_tracker'];
const OPEN_WORDS = {door: ['Open', 'Closed'], window: ['Open', 'Closed'], opening: ['Open', 'Closed'], lock: ['Unlocked', 'Locked'], plug: ['Plugged in', 'Unplugged'],
  battery_charging: ['Charging', 'Not charging'], problem: ['Problem', 'OK'], safety: ['Unsafe', 'Safe'], tamper: ['Tampered', 'OK']};

function stateText(states, id) {
  const s = states[id];
  if (!s) return '';
  if (s.state === 'unavailable') return 'Not responding';
  if (s.state === 'unknown') return '–';
  const d = id.split('.')[0], a = s.attributes || {};
  if (d === 'binary_sensor') return (OPEN_WORDS[a.device_class] || ['On', 'Off'])[s.state === 'on' ? 0 : 1];
  if (d === 'button') return 'Press';
  if (d === 'device_tracker') return carWhere(states, id) || s.state;
  if (a.device_class === 'timestamp') { const t = Date.parse(s.state); return Number.isFinite(t) ? agoText(t) : s.state; }
  const v = parseFloat(s.state), u = a.unit_of_measurement || '';
  if (Number.isFinite(v) && String(v) === s.state.trim()) return `${Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : +v.toFixed(1)}${u ? `${u === '%' ? '' : ' '}${u}` : ''}`;
  return s.state.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
}

/** Details: everything the car reports, readings first, then its controls. A row opens Home Assistant's own panel for it. */
export function carDetailsSheet(ctx, carId) {
  const car = (ctx.m.cars || []).find(c => c.id === carId), st = ctx.states || {};
  if (!car) return '';
  const ids = [...car.entities].sort((a, b) => {
    const da = READ_FIRST.indexOf(a.split('.')[0]), db = READ_FIRST.indexOf(b.split('.')[0]);
    return (da < 0 ? 9 : da) - (db < 0 ? 9 : db) || entityName(st, a, car).localeCompare(entityName(st, b, car));
  });
  const reads = ids.filter(id => READ_FIRST.includes(id.split('.')[0])), ctrls = ids.filter(id => !READ_FIRST.includes(id.split('.')[0]));
  const row = id => `<button class="car-row" data-act="car-info" data-id="${esc(id)}"><span>${esc(entityName(st, id, car))}${ctx.p?.showIds ? `<small class="eid">${esc(id)}</small>` : ''}</span><b class="num">${esc(stateText(st, id))}</b></button>`;
  const group = (title, list) => (list.length ? `<div class="car-group"><h4>${title}</h4>${list.map(row).join('')}</div>` : '');
  const model = [car.make, car.model].filter(Boolean).join(' ');
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('car')}</span><div><h2>${esc(car.name)}</h2><span>${esc(model || 'Vehicle')} · ${car.entities.length} from Home Assistant</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    ${ctx.p?.locked ? '' : `<div class="car-photorow">${car.picture ? `<img src="${esc(car.picture)}" alt="">` : `<span class="car-ic">${icon('car')}</span>`}<div><b>Photo</b><span>${car.ownPhoto ? 'Uploaded in PG Dash · on every display' : car.picture ? 'From Home Assistant' : 'None from Home Assistant'}</span></div>
      <span class="row-end"><label class="chip">${icon('upload')}${car.picture ? 'Change' : 'Upload'}<input type="file" accept="image/*" data-car-photo="${esc(car.id)}" hidden></label>${car.ownPhoto ? `<button class="chip ghost" data-act="car-photo-reset" data-v="${esc(car.id)}">Use the car’s own</button>` : ''}</span></div>`}
    <div class="car-details">${group('Readings', reads)}${group('Controls', ctrls)}</div>`;
}

// Sizes only: every theme's colors come through the shared variables. Nothing here moves.
export const VEHICLES_CSS = `
.cars{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;gap:var(--gap);max-height:calc(100% - 58px);overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:none;padding-bottom:12px}
.cars[data-n="2"]{grid-template-columns:repeat(2,minmax(0,1fr))}
.cars[data-n="1"]{grid-template-columns:minmax(0,520px)}
.cars>*{min-width:0}
.car{display:flex;flex-direction:column;gap:10px;padding:18px}
.car-h{display:flex;align-items:flex-start;gap:10px}
.car-h>div{min-width:0}
.car-h h3{margin:0;font-size:20px;font-weight:650;letter-spacing:-.015em;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.car-h .sub{display:block;margin-top:2px;color:var(--ink2);font-size:13.5px;font-weight:500}
.car-where{margin-left:auto;flex:none;display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 11px;border-radius:14px;background:var(--tile);border:1px solid var(--stroke);font-size:12.5px;font-weight:550;color:var(--ink2)}
.car-where svg{width:14px;height:14px}
.car-where.home{color:var(--good)}
.car-photo{position:relative;height:clamp(96px,22vh,170px)}
.car-pic,.car-draw{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain}
.car-draw{left:50%;max-width:360px;translate:-50% 0}
.car-addpic{position:absolute;right:0;bottom:0;height:30px;padding:0 11px;font-size:12px;gap:5px}
.car-addpic svg{width:14px;height:14px}
.car.off .car-photo{opacity:.45}
.car-note{font-size:12.5px;color:var(--warn)}
.car-energy{display:grid;grid-template-columns:auto 62px minmax(0,1fr) auto;align-items:center;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--stroke)}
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
.car-stat{display:flex;align-items:center;gap:10px;min-width:0}
.car-stat>div{min-width:0}
.car-stat .num{display:block;font-size:12.5px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.car-stat.t-accent .car-ic{color:var(--accent)}
.car-stat.t-warn .car-ic{color:var(--warn);background:color-mix(in srgb,var(--warn) 14%,transparent)}
.car-stat.t-bad .car-ic{color:var(--bad);background:color-mix(in srgb,var(--bad) 14%,transparent)}
.car-stat.t-dim{opacity:.6}
.car-upd{font-size:12px;color:var(--ink3)}
.car-btns{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px}
.car-btn{height:40px;justify-content:center;padding:0 6px;font-size:13px;gap:5px;min-width:0;overflow:hidden}
.car-btn svg{width:16px;height:16px;flex:none}
.car-btn.on{background:rgba(var(--glow),.18);border-color:transparent;color:var(--accent)}
.car-btn:disabled{opacity:.5}
.car-photorow{display:flex;align-items:center;gap:12px;margin-bottom:14px;padding:10px 12px;border-radius:14px;background:var(--tile);border:1px solid var(--stroke)}
.car-photorow>img{width:76px;height:46px;object-fit:contain;flex:none}
.car-photorow>div{min-width:0;flex:1}
.car-photorow b{display:block;font-size:14px}
.car-photorow span{font-size:12.5px;color:var(--ink2)}
.car-photorow .row-end{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.car-details{display:grid;gap:16px;max-height:56vh;overflow-y:auto;overscroll-behavior:contain}
.car-group h4{margin:0 0 8px;font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--ink3)}
.car-row{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;margin-bottom:6px;padding:10px 14px;border-radius:12px;background:var(--tile);border:1px solid var(--stroke);font-size:14px;text-align:left}
.car-row>span{min-width:0}
.car-row b{color:var(--ink2);font-weight:550;white-space:nowrap}
.car-row .eid{display:block;color:var(--ink3);font-size:11.5px}
.pg[data-layout=portrait] .cars[data-n="3"]{grid-template-columns:repeat(2,minmax(0,1fr))}
.pg:is([data-layout=compact],[data-layout=mini],[data-layout=tiny]) .car{padding:14px;gap:8px}
.pg:is([data-layout=compact],[data-layout=mini],[data-layout=tiny]) .car-h h3{font-size:18px}
.pg:is([data-layout=compact],[data-layout=mini],[data-layout=tiny]) .car-photo{height:clamp(80px,18vh,130px)}
.pg:is([data-layout=compact],[data-layout=mini],[data-layout=tiny]) .car-ic{width:32px;height:32px;border-radius:10px}
.pg:is([data-layout=compact],[data-layout=mini],[data-layout=tiny]) .car-btn{height:36px;font-size:12.5px}
.pg:is([data-layout=mini],[data-layout=tiny]) .car-btn svg{display:none}
.pg[data-layout=phone] .cars{grid-template-columns:minmax(0,1fr);max-height:none;overflow:visible}
.pg[data-layout=phone] .car{padding:16px}
.pg[data-layout=phone] .car-photo{height:130px}
.pg[data-layout=phone] .car-btn svg{display:none}
`;
