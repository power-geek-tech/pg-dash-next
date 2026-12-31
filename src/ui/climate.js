// Climate: each thermostat as a dial with its setpoints and modes, and every room's temperature.
import {icon} from './icons.js';
import {arranged} from '../core/arrange.js';
import {canReachRoom} from '../core/profiles.js';
import {itemBits, sectionAttr, settingsLink} from './arrange.js';
import {dealBlocks, padColumns} from '../core/pagelayout.js';
import {pageGrid} from './pagegrid.js';
import {shownClimate, tempMarks, convertTemp} from '../core/units.js';
import {CLIMATE_SC_MAX} from '../core/profiles.js';
import {esc, entityIcon} from './html.js';
import {amSeg, amUnitSlider} from './actionmenu.js';
import {AIR_SHORT} from '../core/model.js';

const MODE_INFO = {heat_cool: ['Auto', 'sparkle'], auto: ['Auto', 'sparkle'], heat: ['Heat', 'flame'], cool: ['Cool', 'snow'],
  off: ['Off', 'power'], fan_only: ['Fan', 'fan'], dry: ['Dry', 'droplet']};
const ACTION_INFO = {heating: ['Heating', 'var(--heat)'], preheating: ['Preheating', 'var(--heat)'], cooling: ['Cooling', 'var(--cool)'], fan: ['Fan running', 'var(--ink2)'],
  idle: ['Idle', 'var(--ink2)'], drying: ['Drying', 'var(--ink2)'], off: ['Off', 'var(--ink3)']};
const tnum = v => (v == null ? '–' : Number.isInteger(v) ? String(v) : v.toFixed(1));
const isRange = e => e.mode === 'heat_cool' || e.mode === 'auto';

/** "Upstairs Thermostat" → "Upstairs"; a name given on this display shows as typed. */
const shortName = (e, alias) => alias || e.name.replace(/\s*thermostat$/i, '') || e.name;

const DIAL_A0 = 135, DIAL_SWEEP = 270;

/** The dial's scale, {min, max}, from its comfort marks and the values on it. A drag keeps the one it started with. */
export function dialFrame(e) {
  const marks = tempMarks(e.unit), vals = [e.current, e.low, e.high, e.target].filter(v => v != null);
  return {min: Math.min(marks.lo, ...vals.map(v => Math.floor(v - 3))), max: Math.max(marks.hi, ...vals.map(v => Math.ceil(v + 3)))};
}

/** The temperature at a point on the dial (x and y in its 300 × 300 drawing), on `frame`'s scale. The gap at the bottom goes to the nearer end. */
export function dialValue(x, y, frame) {
  let rel = ((Math.atan2(y - 150, x - 150) * 180 / Math.PI - DIAL_A0) % 360 + 360) % 360;
  if (rel > DIAL_SWEEP) rel = rel > DIAL_SWEEP + (360 - DIAL_SWEEP) / 2 ? 0 : DIAL_SWEEP;
  return frame.min + rel / DIAL_SWEEP * (frame.max - frame.min);
}

/**
 * The SVG dial: the track, the setpoint arc, and a dot for the room's current temperature. `frame` is a scale to keep (while dragging).
 * Each knob has a larger invisible circle around it to drag or focus (arrow keys step it).
 */
export function dial(e, frame = null) {
  const R = 118, cx = 150, cy = 150, a0 = DIAL_A0, sweep = DIAL_SWEEP;
  const {min, max} = frame || dialFrame(e);
  const ang = v => a0 + (Math.min(max, Math.max(min, v)) - min) / (max - min) * sweep;
  const pt = a => [cx + R * Math.cos(a * Math.PI / 180), cy + R * Math.sin(a * Math.PI / 180)];
  const arc = (s, t) => { const [x1, y1] = pt(s), [x2, y2] = pt(t); return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${R} ${R} 0 ${t - s > 180 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
  const ticks = Array.from({length: 61}, (_, i) => {
    const a = (a0 + i * sweep / 60) * Math.PI / 180, r1 = R - 22, r2 = R - (i % 5 ? 16 : 12);
    return `<line x1="${(cx + r1 * Math.cos(a)).toFixed(1)}" y1="${(cy + r1 * Math.sin(a)).toFixed(1)}" x2="${(cx + r2 * Math.cos(a)).toFixed(1)}" y2="${(cy + r2 * Math.sin(a)).toFixed(1)}" stroke="currentColor" stroke-opacity="${i % 5 ? .15 : .3}" stroke-width="1.5"/>`;
  }).join('');
  const on = e.available && e.mode !== 'off';
  const gid = `g-${e.id.replace(/\W/g, '')}`;
  let seg = '';
  if (on && isRange(e) && e.low != null && e.high != null) seg = `<path d="${arc(ang(e.low), ang(e.high))}" stroke="url(#${gid})" stroke-width="14" fill="none" stroke-linecap="round"/>`;
  else if (on && e.mode === 'heat' && e.target != null) seg = `<path d="${arc(a0, ang(e.target))}" stroke="var(--heat)" stroke-width="14" fill="none" stroke-linecap="round"/>`;
  else if (on && e.mode === 'cool' && e.target != null) seg = `<path d="${arc(ang(e.target), a0 + sweep)}" stroke="var(--cool)" stroke-width="14" fill="none" stroke-linecap="round"/>`;
  const knob = (v, col, which, label) => {
    if (v == null) return '';
    const [x, y] = pt(ang(v)), at = `cx="${x.toFixed(1)}" cy="${y.toFixed(1)}"`;
    return `<circle ${at} r="13" fill="var(--glass-solid)" stroke="${col}" stroke-width="4"/><circle class="knob" ${at} r="36" fill="transparent" data-knob="${which}" data-id="${esc(e.id)}" tabindex="0" role="slider" aria-label="${label}" aria-valuenow="${v}" aria-valuemin="${e.min}" aria-valuemax="${e.max}"/>`;
  };
  const knobs = !on ? '' : isRange(e) ? knob(e.low, 'var(--heat)', 'low', 'Heat to') + knob(e.high, 'var(--cool)', 'high', 'Cool to')
    : e.mode === 'heat' ? knob(e.target, 'var(--heat)', 'target', 'Heat to') : e.mode === 'cool' ? knob(e.target, 'var(--cool)', 'target', 'Cool to') : '';
  const cur = e.current != null ? pt(ang(e.current)) : null;
  const act = !e.available ? ['Offline', 'var(--ink3)'] : e.mode === 'off' ? ACTION_INFO.off
    : ACTION_INFO[e.action] || ACTION_INFO[{heat: 'heating', cool: 'cooling'}[e.activity]] || ['', 'var(--ink2)'];
  const lbl = !e.available ? 'Not responding' : isRange(e) ? `Keep ${tnum(e.low)}–${tnum(e.high)}°` : e.mode === 'heat' ? `Heat to ${tnum(e.target)}°`
    : e.mode === 'cool' ? `Cool to ${tnum(e.target)}°` : e.mode === 'off' ? offSetpoint(e) : (MODE_INFO[e.mode]?.[0] || e.mode);
  return `<div class="dial"><svg viewBox="0 0 300 300"><defs><linearGradient id="${gid}" x1="0" x2="1"><stop offset="0" stop-color="var(--heat)"/><stop offset="1" stop-color="var(--cool)"/></linearGradient></defs>
    <g style="color:var(--ink)">${ticks}</g><path d="${arc(a0, a0 + sweep)}" stroke="var(--track)" stroke-width="14" fill="none" stroke-linecap="round"/>
    ${seg}${knobs}${cur ? `<circle cx="${cur[0].toFixed(1)}" cy="${cur[1].toFixed(1)}" r="5" fill="var(--ink)"/>` : ''}</svg>
    <div class="center"><div class="act" style="color:${act[1]}">${act[0]}</div><div class="big num">${e.current != null ? `${tnum(e.current)}°` : '–'}</div><div class="lbl">${esc(lbl)}</div></div></div>`;
}

/**
 * `b` is itemBits(): hold the card (not its buttons) for the menu. `ui`: {wait (ids with a setpoint about to be sent), frame ({id, min, max}
 * of a dial being dragged), open (Phone and Mini: the modes and fan row are showing)}.
 */
/**
 * 4.1.0: a thermostat's controls in its Action Menu, as approved: its setpoint as a slider (Heat to and Cool to when it keeps a range),
 * its HVAC modes, then Fan & presets as a page of its own when it has either. A setpoint waits and sends as the card's − and + do.
 * Nothing while it's unavailable.
 */
export function amClimate(own) {
  const e = shownClimate(own);
  if (!own.available) return '';
  const unit = own.show || own.unit || '';
  const text = v => { const t = own.show && own.show !== own.unit ? convertTemp(v, own.unit, own.show) : v; return `${Number.isInteger(t) ? t : Math.round(t * 10) / 10}°${unit}`; };
  const sl = (w, label, tone) => (own[w] == null ? '' : amUnitSlider(own.id, label, {unit: 'temp', w, value: own[w], min: own.min, max: own.max, step: own.step || 1, text: text(own[w]), tone}));
  const pts = isRange(e) ? sl('low', 'Heat to', '255,140,90') + sl('high', 'Cool to', '110,170,255') : e.mode === 'heat' ? sl('target', 'Set temperature', '255,140,90') : e.mode === 'cool' ? sl('target', 'Set temperature', '110,170,255') : sl('target', 'Set temperature', '110,170,255');
  const modes = e.modes.filter(md => MODE_INFO[md]);
  return pts + (modes.length > 1 ? amSeg('HVAC mode', modes.map(md => ['hvac', `data-id="${esc(e.id)}" data-v="${md}"`, MODE_INFO[md][0], e.mode === md])) : '');
}

/** Whether a thermostat has a Fan & presets page, and what it shows on its row. */
export const amClimateFanValue = e => (e.fanModes.length > 1 || e.presetModes?.length ? amCap(e.preset && e.preset !== 'none' ? e.preset : e.fanMode || '') || ' ' : '');
const amCap = s => String(s || '').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());

/** The Fan & presets page: its fan modes and its preset modes, each a row of choices. */
export function amClimateFan(own) {
  const idA = `data-id="${esc(own.id)}"`;
  return (own.fanModes.length > 1 ? amSeg('Fan', own.fanModes.map(f => ['fanmode', `${idA} data-v="${esc(f)}"`, amCap(f), own.fanMode === f])) : '')
    + (own.presetModes?.length ? amSeg('Preset', own.presetModes.map(x => ['climpreset', `${idA} data-v="${esc(x)}"`, amCap(x), own.preset === x])) : '');
}

export function thermostatCard(own, b, alias, ui = {}) {
  const e = shownClimate(own);
  const sp = (which, label, cls) => `<div class="sp ${cls}"><button class="iconbtn sm" data-act="bump" data-id="${esc(e.id)}" data-w="${which}" data-d="-1" aria-label="Lower">${icon('minus')}</button>
    <div><span>${label}</span><b class="num">${tnum(e[which])}°</b></div><button class="iconbtn sm" data-act="bump" data-id="${esc(e.id)}" data-w="${which}" data-d="1" aria-label="Raise">${icon('plus')}</button></div>`;
  const pts = !e.available ? '' : isRange(e) ? sp('low', 'Heat', 'heat') + sp('high', 'Cool', 'cool')
    : e.mode === 'heat' ? sp('target', 'Heat to', 'heat') : e.mode === 'cool' ? sp('target', 'Cool to', 'cool')
    : e.mode === 'off' ? '<div class="sp" style="justify-content:center;color:var(--ink3);min-height:58px">Off</div>' : '';
  const modes = e.modes.filter(md => MODE_INFO[md]);
  // Tinted only while the equipment is really heating or cooling (hvac_action), never for the selected mode alone.
  const act = e.available && e.mode !== 'off' ? e.activity : null;
  const modeRow = e.available && modes.length ? `<div class="seg modes">${modes.map(md => `<button data-act="hvac" data-id="${esc(e.id)}" data-v="${md}" aria-pressed="${e.mode === md}">${icon(MODE_INFO[md][1])}${MODE_INFO[md][0]}</button>`).join('')}</div>` : '';
  const fanRow = e.available && e.fanModes.length > 1 && e.fanModes.length <= 4 ? `<div class="fanrow"><span>${icon('fan')}Fan</span><div class="seg">${e.fanModes.map(f => `<button data-act="fanmode" data-id="${esc(e.id)}" data-v="${esc(f)}" aria-pressed="${e.fanMode === f}">${esc(f[0].toUpperCase() + f.slice(1))}</button>`).join('')}</div></div>` : '';
  // Phone and Mini fold the modes and fan row behind More (styles.js); other layouts never show the button.
  const more = modeRow || fanRow ? `<button class="chip ts-more" data-act="climate-more" aria-expanded="${!!ui.open}"><span style="display:grid;transform:rotate(${ui.open ? -90 : 90}deg)">${icon('chev')}</span>${ui.open ? 'Less' : 'More'}</button>` : '';
  const frame = ui.frame?.id === e.id ? ui.frame : null;
  return `<section class="card tstat${act ? ` running-${act}` : ''}${ui.wait?.has(e.id) ? ' wait' : ''}${ui.open ? ' open' : ''}" ${b.attrs} data-key="ts-${esc(e.id)}">
    <div class="card-h"><h3>${esc(shortName(e, alias))}</h3><span class="sub">${e.humidity != null ? `${Math.round(e.humidity)}% humidity` : 'Thermostat'}</span>
      <span class="end"><button class="iconbtn sm" data-act="more" data-id="${esc(e.id)}" aria-label="More settings">${icon('settings')}</button></span></div>
    ${dial(e, frame)}
    <div class="setpts">${pts}</div>
    ${more}<div class="ts-fold">${modeRow}${fanRow}</div>
  </section>`;
}

/**
 * The rooms sidebar, grouped by Home Assistant floor (in floor order), then rooms with no floor under "Other rooms".
 * A room shows if it has a valid temperature or humidity; one whose sensors are all offline, or hidden here, shows as such.
 * Headings appear only when the house has floors. Each floor is an arrange section ("climate:<floor>", or
 * "climate:other"): name order until this display reorders it, minus the rooms it hides.
 */
export function roomGroups(m, p = {}) {
  const shown = r => r.temperature != null || r.humidity != null || r.offline?.temperature?.length || r.offline?.humidity?.length || r.aside?.temperature?.length || r.aside?.humidity?.length || r.air?.length;
  const byName = (a, b) => a.name.localeCompare(b.name);
  const pick = (sec, ids) => arranged(p, sec, ids.map(id => m.rooms[id]).filter(r => r && shown(r) && canReachRoom(p, r.id)).sort(byName).map(r => `area.${r.id}`))
    .map(a => m.rooms[a.slice(5)]);
  const groups = (m.floors || []).map(f => ({id: f.id, section: `climate:${f.id}`, name: f.name, rooms: pick(`climate:${f.id}`, f.rooms)}));
  const other = m.unassignedRooms || Object.keys(m.rooms).filter(id => !m.rooms[id].floor);
  groups.push({id: 'other', section: 'climate:other', name: groups.length ? 'Other rooms' : '', rooms: pick('climate:other', other)});
  const out = groups.filter(g => g.rooms.length);
  if (out.length === 1 && out[0].id === 'other') out[0].name = '';
  return out;
}

/** A room's air quality in a few words (3.1.2, GitHub #23): its first two sensors that are reporting, "CO₂ 620 ppm · PM2.5 8 µg/m³". */
export function airText(m, r) {
  return (r.air || []).map(id => m.sensors?.[id]).filter(s => s?.available).slice(0, 2)
    .map(s => `${AIR_SHORT[s.air] || ''} ${Math.round(s.value * 10) / 10}${s.unit ? ` ${s.unit}` : ''}`.trim()).join(' · ');
}

function roomRow(m, r, lo, hi, b, marks) {
  const hum = [r.humidity != null ? `${Math.round(r.humidity)}% humidity` : '', airText(m, r)].filter(Boolean).join(' · ');
  // A tap opens the room's sensor history (hold: the menu, which offers it too). Arranging: no tap action.
  const tap = b.on ? '' : ` data-act="sensor-history" data-room="${esc(r.id)}" role="button" aria-label="${esc(r.name)}: sensor history"`;
  const open = cls => `<div class="rt${cls}${b.cls}" ${b.attrs}${tap} data-key="rt-${esc(r.id)}${b.on ? '-mv' : ''}">${b.badge}`;
  const end = text => (b.on ? b.grip : `<b class="num">${text}</b>`);
  if (r.temperature == null) {
    // Humidity only, or a room whose sensors have all stopped reporting: no dot on the bar, no temperature.
    return `${open(hum ? '' : ' off')}<div>${esc(r.name)}<small>${esc(hum || (r.offline?.temperature?.length || r.offline?.humidity?.length ? 'Sensor offline' : 'Sensors hidden'))}</small></div><div class="bar"></div>${end('–')}</div>`;
  }
  const x = ((r.temperature - lo) / Math.max(1, hi - lo) * 100).toFixed(0);
  const col = r.temperature > marks.warm ? 'var(--heat)' : r.temperature < marks.cool ? 'var(--cool)' : 'var(--good)';
  return `${open('')}<div>${esc(r.name)}<small>${hum ? esc(hum) : '&nbsp;'}</small></div><div class="bar"><i style="--x:${x}%;--c:${col}"></i></div>${end(`${r.temperature.toFixed(1)}°`)}</div>`;
}

const shownThermostats = (m, p) => arranged(p || {}, 'thermostats', m.climates).map(id => m.entities[id]).filter(Boolean);

/** The Climate page's shortcuts (2.37.0): what Settings → Climate & Weather added, that Home Assistant still has. */
const climateShortcutIds = (m, p) => (p?.climateShortcuts || []).filter(id => m.entities[id]);

/** Climate's blocks: each thermostat, the rooms' temperatures, and the shortcuts under them. */
export function climateBlocks({m, p, layout}) {
  const ts = shownThermostats(m, p), ids = ts.map(t => t.id), side = [...(roomGroups(m, p).length ? ['card.rooms'] : []), ...(climateShortcutIds(m, p).length ? ['card.csc'] : [])];
  const items = {...Object.fromEntries(ts.map(t => [t.id, {name: shortName(t, p?.aliases?.[t.id]), icon: 'thermo', sec: 'thermostats', half: layout?.name !== 'phone'}])), 'card.rooms': {name: 'Rooms', icon: 'grid', px: 320}, 'card.csc': {name: 'Shortcuts', icon: 'grid', px: 320}};
  return {items, std: layout?.name === 'wide' ? padColumns([...dealBlocks(ids, Math.min(ids.length, 3)), ...(side.length ? [side] : [])], 3) : [[...ids, ...side]]};
}

/** The picker's title and count when it's choosing the Climate page's shortcuts. */
export function climatePicker({m, p}) {
  return {title: 'Climate favorites', note: `<b>${climateShortcutIds(m, p).length}</b> of up to ${CLIMATE_SC_MAX}`, source: 'climate'};
}

/** A small card of one-row buttons: a tap turns it on or off, or opens or closes a shade. Hold one to remove or move it. */
function climateShortcutsCard(ctx) {
  const ids = climateShortcutIds(ctx.m, ctx.p), edit = ctx.arrange === 'climate-sc';
  if (!ids.length) return '';
  return `<section class="card csc${edit ? ' editing' : ''}" data-key="csc"><div class="card-h"><h3>Favorites</h3>${edit ? '' : `<span class="end"><button class="iconbtn sm" data-act="climate-sc-add" title="Add a favorite" aria-label="Add a favorite">${icon('plus')}</button></span>`}</div>
    <div class="shortcuts csc-list" ${sectionAttr('climate-sc')}>${ids.map(id => climateShortcut(ctx, ctx.m.entities[id])).join('')}</div></section>`;
}

/** One shortcut: its short name, with its room under it, since the room's name is what's left off. */
function climateShortcut(ctx, e) {
  const b = itemBits(ctx, 'climate-sc', e.id), room = ctx.m.rooms[e.room]?.name || '', key = `csc-${esc(e.id)}`;
  const on = e.kind === 'cover' ? e.available && e.state !== 'closed' : e.on;
  const text = small => `<span class="ic">${entityIcon(e)}</span><span><b>${esc(e.name)}</b><small>${esc(small)}</small></span>`;
  if (b.on) return `<div class="sc${b.cls}" ${b.attrs} data-key="${key}-mv">${b.badge}${text(room)}</div>`;
  if (!e.available) return `<button class="sc unavail" ${b.attrs} data-key="${key}">${text('Offline')}</button>`;
  return `<button class="sc ${on ? (e.kind === 'light' ? 'on lit' : 'on') : ''}" data-act="run" ${b.attrs} data-id="${esc(e.id)}" data-key="${key}">${text(room)}</button>`;
}

export function renderClimate(ctx) {
  const {m, weather} = ctx;
  const ts = shownThermostats(m, ctx.p);
  const groups = roomGroups(m, ctx.p);
  const rooms = groups.flatMap(g => g.rooms);
  const out = weather?.entity?.temperature;
  const sub = [...ts.map(t => `${shortName(t, ctx.p?.aliases?.[t.id])} ${t.current != null ? `${tnum(shownClimate(t).current)}°` : '–'}`), out != null ? `Outside ${Math.round(out)}°` : ''].filter(Boolean).join(' · ');
  const temps = rooms.map(r => r.temperature).filter(v => v != null);
  const marks = tempMarks(ctx.units?.temp), lo = Math.floor(Math.min(...temps, marks.cool + 1)), hi = Math.ceil(Math.max(...temps, marks.warm + 1));
  const range = temps.length ? `${Math.round(Math.min(...temps))}°–${Math.round(Math.max(...temps))}°` : '';
  const scCard = climateShortcutsCard(ctx);
  const roomsCard = rooms.length ? `<section class="card scroll" style="padding-bottom:8px" data-key="roomtemps"><div class="card-h"><h3>Rooms</h3><span class="sub">${range}</span></div>
    <div class="roomtemps">${groups.map(g => `${g.name ? `<div class="rt-floor">${esc(g.name)}</div>` : ''}<div class="rt-group" ${sectionAttr(g.section)}>${g.rooms.map(r => roomRow(m, r, lo, hi, itemBits(ctx, g.section, `area.${r.id}`, {grip: true}), marks)).join('')}</div>`).join('')}</div></section>` : '';
  if (!ts.length && !rooms.length && !scCard) return `<div class="view" data-key="climate"><div class="page-h"><h1>Climate</h1></div><div class="empty">${m.climates.length ? `No thermostats or rooms are on for this display. ${settingsLink('rooms', 'Rooms settings')}` : 'No thermostats or temperature sensors found in Home Assistant.'}</div></div>`;
  const cols = `${ts.length ? `repeat(${Math.min(ts.length, 3)},minmax(0,1fr))` : ''}${roomsCard || scCard ? ' 320px' : ''}`;
  const ui = {...ctx.climateUi, open: !!ctx.p?.climateOpen};
  const tstat = t => thermostatCard(t, itemBits(ctx, 'thermostats', t.id), ctx.p?.aliases?.[t.id], ui);
  const own = pageGrid(ctx, 'climate', climateBlocks(ctx), 'climate', ids => ids.map(id => (id === 'card.rooms' ? roomsCard : id === 'card.csc' ? scCard : tstat(m.entities[id]))).join(''));
  return `<div class="view" data-key="climate"><div class="page-h"><h1>Climate</h1><span class="sub">${esc(sub)}</span></div>
    ${own || `<div class="climate" style="--cols:${cols}">${ts.map(tstat).join('')}${scCard ? `<div class="csc-side">${roomsCard}${scCard}</div>` : roomsCard}</div>`}</div>`;
}

/** Off, the dial still says what it's set to, when the thermostat keeps a setpoint while off (GitHub #23); many report none. */
export function offSetpoint(e) {
  if (e.low != null && e.high != null) return `Set to ${tnum(e.low)}–${tnum(e.high)}°`;
  return e.target != null ? `Set to ${tnum(e.target)}°` : 'System off';
}
