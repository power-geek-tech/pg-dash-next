// Rooms: every floor and room this display may reach, with what's on. Tap a room to control it.
import {airvacRoomText} from '../core/airvac.js';
import {roomPlayersOn} from '../core/players.js';
import {icon} from './icons.js';
import {esc} from './html.js';
import {shownRooms} from '../core/quick.js';
import {itemBits, sectionAttr, settingsLink} from './arrange.js';
import {roomDeviceIds, roomLaundry} from './home.js';
import {isHidden} from '../core/arrange.js';
import {stripArea} from '../core/names.js';
import {countsAsLight} from '../core/model.js';
import {padColumns, isStacked} from '../core/pagelayout.js';
import {pageGrid} from './pagegrid.js';
import {airTip} from '../core/airing.js';
import {convertTemp} from '../core/units.js';

const ROOM_ICONS = [
  [/bed|nursery|guest/i, 'bed'], [/bath|powder|wc|shower/i, 'bath'], [/kitchen|pantry|dining/i, 'utensils'],
  [/living|family|den|lounge|great/i, 'sofa'], [/office|study/i, 'monitor'], [/garage|carport/i, 'garage'],
  [/play|game|theater|theatre|media/i, 'game'], [/closet|wardrobe|laundry|utility/i, 'closet'], [/stair|hall|landing/i, 'stairs'],
  [/yard|garden|patio|porch|deck|outside|outdoor|exterior|front|back/i, 'tree'], [/entry|foyer|mud/i, 'door'],
];
export function roomIcon(name) { return (ROOM_ICONS.find(([re]) => re.test(name)) || [null, 'home'])[1]; }

/**
 * Lights on / total and offline counts for a room as this display shows it (hidden devices don't count;
 * groups are counted through their members, or as one light when their bulbs are in no room, GitHub #80).
 */
export function roomCounts(ctx, R) {
  const {m, p} = ctx, shown = roomDeviceIds(ctx, R.id, true).map(id => m.entities[id]).filter(Boolean);   // every switch the room panel shows; hidden ones don't count
  const lights = shown.filter(e => e.kind === 'light' && countsAsLight(e)), switches = shown.filter(e => e.kind === 'switch');
  // Door and window contacts and garage doors in the room that are open now (offline ones are Security's to report).
  const opened = (m.openings || []).map(id => m.entities[id]).filter(e => e?.room === R.id && e.available && e.open && !isHidden(p, 'doors-out', e.id) && !isHidden(p, 'doors-in', e.id));
  const doors = opened.filter(e => e.where === 'outside' || e.where === 'inside');
  const garages = (R.covers || []).map(id => m.entities[id]).filter(e => e?.access && e.available && e.state !== 'closed');
  return {on: lights.filter(e => e.on).length, total: lights.filter(e => e.available).length, offline: lights.filter(e => !e.available).length,
    fansOn: shown.filter(e => e.kind === 'fan' && e.on).length, switchesOn: switches.filter(e => e.on).length,
    things: lights.length + shown.filter(e => e.kind === 'fan').length + switches.length,
    doorsOpen: doors.length, doorOut: doors.some(e => e.where === 'outside'), windowsOpen: opened.filter(e => e.where === 'window').length, garageOpen: garages.length,
    playing: roomPlayersOn(ctx.p, m, R.id).some(e => e.state === 'playing'),
    vacuum: airvacRoomText(shown),   // item 164: a vacuum out cleaning
    washing: roomLaundry(m, R).filter(a => a.phase === 'running'),   // GitHub #58: a running washer or dryer, whatever its Power switch says
    tip: ctx.p.airTips ? airTip(m, R, ctx.units?.temp) : null,   // item 123
    color: (p.roomsColor || []).includes(R.id)};   // GitHub #42: kept in color on this display
}

const several = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/**
 * What a room card says, in order: what's open (in Security's colors), lights, fans and switches on, Playing, offline. With
 * nothing on or open, "All off" for a room that has lights, fans or switches, and nothing for one that has none. At most
 * three parts: past that, what's open and the lights stay, and the rest becomes "+2 more". Each part also carries its icon
 * and count (item 145) for Settings → Rooms → Room line → Icons; `icons` keeps every part and leaves All off out.
 */
/** "Washer running", "Dryer running", "2 running" (GitHub #58). */
export const washingText = list => (list.length === 1 ? `${list[0].kind === 'dryer' ? 'Dryer' : 'Washer'} running` : `${list.length} running`);

export function roomLine(c, icons = false) {
  const open = [
    c.doorsOpen ? [c.doorOut ? 'bad' : 'warn', 'dooropen', c.doorsOpen, c.doorsOpen === 1 ? 'Door open' : `${c.doorsOpen} doors open`] : null,
    c.windowsOpen ? ['bad', 'window', c.windowsOpen, c.windowsOpen === 1 ? 'Window open' : `${c.windowsOpen} windows open`] : null,
    c.garageOpen ? ['bad', 'garage', c.garageOpen, c.garageOpen === 1 ? 'Garage open' : `${c.garageOpen} garage doors open`] : null,
  ].filter(Boolean).map(([tone, ic, n, text]) => ({tone, ic, n, text}));
  // An airing tip (item 123) comes right after what's open, and stays when the line is cut short.
  const first = [...open, ...(c.tip ? [{tone: 'tip', ic: c.tip.icon, text: c.tip.short}] : [])];
  const lights = c.on ? {ic: 'bulb', n: c.on, text: `${several(c.on, 'light')} on`} : null;
  const rest = [c.fansOn ? {ic: 'fan', n: c.fansOn, text: `${several(c.fansOn, 'fan')} on`} : null, c.switchesOn ? {ic: 'plug', n: c.switchesOn, text: `${several(c.switchesOn, 'switch', 'switches')} on`} : null,
    c.playing ? {ic: 'speaker', text: 'Playing'} : null, c.washing?.length ? {ic: c.washing[0].kind, n: c.washing.length > 1 ? c.washing.length : 0, text: washingText(c.washing)} : null, c.vacuum ? {ic: 'vacuum', text: c.vacuum} : null, c.offline ? {ic: 'alert', n: c.offline, text: `${c.offline} offline`} : null].filter(Boolean);
  let parts = [...first, ...[lights, ...rest].filter(Boolean)];
  if (icons) return parts;
  if (parts.length > 3) {
    const keep = [...first, ...(lights ? [lights] : [])].slice(0, 2);
    parts = [...keep, {text: `+${parts.length - keep.length} more`}];
  }
  if (!parts.some(x => x.tone !== 'tip') && c.things) parts = [...parts, {text: 'All off'}];
  return parts;
}

/** "12 min", "3 h", "2 d" since a time (219), and the short form "12m"; empty without one. */
export function openFor(now, since) {
  if (!since || !(now >= since)) return ['', ''];
  const m = Math.floor((now - since) / 6e4), [n, u] = m < 60 ? [Math.max(m, 1), 'min'] : m < 1440 ? [Math.floor(m / 60), 'h'] : [Math.floor(m / 1440), 'd'];
  return [`${n} ${u}`, `${n}${u[0]}`];
}
/** An opening's own name for the room line (its alias first), without the room's name or a trailing "sensor"; '' when that leaves nothing. */
function openName(e, R, p) {
  const n = stripArea(String(p?.aliases?.[e.id] || e.name || '').trim(), R.name).replace(/\s+(?:contact\s+)?(?:sensor|contact)$/i, '');
  return n && n.toLowerCase() !== String(R.name || '').trim().toLowerCase() ? n : '';
}
const SAFETY_WORDS = {smoke: ['Smoke', 'flame'], carbon_monoxide: ['CO', 'alert'], gas: ['Gas', 'alert'], moisture: ['Leak', 'droplet']};

/**
 * 219 (GitHub #77): a Room tile's status line, what in the room needs attention, most urgent first: a smoke, CO, gas or leak alarm
 * (red), doors, windows and garage doors open with how long (in Security's colors), a safety sensor that isn't answering (217's
 * rule), shades open (only with `shades`: Open items, since open shades are normal by day), heating or cooling running now, and
 * what's playing. Each part is {tone, ic, text, short, to}: `to` is where a tap goes (the tile's statusLine()). `closed` says whether the room has door or window sensors, for All closed.
 */
const COVER_WORDS = {'': ['Shade', 'shades', 'shade'], shutter: ['Shutter', 'shutters', 'shutter'], blind: ['Blind', 'blinds', 'blinds'], curtain: ['Curtain', 'curtains', 'drapes'], awning: ['Awning', 'awnings', 'covers']};
export function roomStatus(ctx, R, {shades = false} = {}) {
  const {m, p} = ctx, now = ctx.now || Date.now(), E = id => m.entities[id], out = [];
  const safety = (m.safety || []).map(E).filter(e => e?.room === R.id);
  for (const [cls, [word, ic]] of Object.entries(SAFETY_WORDS)) {
    const n = safety.filter(e => e.available && e.alarm && e.deviceClass === cls).length;
    if (n) out.push({tone: 'bad', ic, text: `${word} detected`, short: word, to: 'safety'});
  }
  const ways = (m.openings || []).map(E).filter(e => e?.room === R.id && !isHidden(p, 'doors-out', e.id) && !isHidden(p, 'doors-in', e.id));
  const garages = (R.covers || []).map(E).filter(e => e?.access);
  const opened = ways.filter(e => e.available && e.open), doors = opened.filter(e => e.where === 'outside' || e.where === 'inside');
  // One open says its own name (5.0.2, GitHub #77: a balcony door isn't "Door open", which reads as the front door); Small keeps
  // the short word when the name is long, so the time still fits.
  const group = (list, tone, ic, one, many, word, to) => {
    if (!list.length) return;
    const since = Math.min(...list.map(e => e.since || Infinity)), [t, s] = openFor(now, Number.isFinite(since) ? since : null);
    const own = list.length === 1 ? openName(list[0], R, p) : '';
    out.push({tone, ic, text: `${list.length === 1 ? (own ? `${own} open` : one) : `${list.length} ${many}`}${t ? ` · ${t}` : ''}`, short: `${list.length === 1 ? (own && own.length <= 10 ? own : word) : `${list.length} ${many.split(' ')[0]}`}${s ? ` · ${s}` : ''}`, to});
  };
  group(doors, doors.some(e => e.where === 'outside') ? 'bad' : 'warn', 'dooropen', 'Door open', 'doors open', 'Door', 'doors');
  group(opened.filter(e => e.where === 'window'), 'bad', 'window', 'Window open', 'windows open', 'Window', 'doors');
  group(garages.filter(e => e.available && e.state !== 'closed'), 'bad', 'garage', 'Garage open', 'garage doors open', 'Garage', 'security');
  const dark = safety.filter(e => !e.available && !isHidden(p, 'safety', e.id));
  if (dark.length) out.push({tone: 'warn', ic: 'alert', text: dark.length === 1 ? `${dark[0].deviceClass === 'moisture' ? 'Leak' : dark[0].deviceClass === 'smoke' ? 'Smoke' : 'Safety'} sensor offline` : `${dark.length} sensors offline`, short: 'Sensor offline', to: 'safety'});
  if (shades) {
    const up = (R.covers || []).map(E).filter(e => e && !e.access && e.available && ['open', 'opening'].includes(e.state));
    const pos = up.length === 1 && up[0].position != null && up[0].position < 100 ? `${Math.round(up[0].position)}% ` : '';
    // Named and drawn by their device class (GitHub #77): a shutter is a shutter, not a shade. Mixed kinds are shades.
    const kinds = new Set(up.map(e => COVER_WORDS[e.deviceClass] ? e.deviceClass : '')), [one, many, ic] = kinds.size === 1 ? COVER_WORDS[[...kinds][0]] || COVER_WORDS[''] : COVER_WORDS[''];
    if (up.length) out.push({tone: '', ic, text: up.length === 1 ? `${one} ${pos}open` : `${up.length} ${many} open`, short: up.length === 1 ? `${one}${pos ? ` ${pos.trim()}` : ''}` : `${up.length} ${many}`, to: 'shades'});
  }
  for (const e of (R.climate || []).map(E).filter(x => x?.available && x.activity)) {
    const heat = e.activity === 'heat', to = heat ? (e.mode === 'heat_cool' ? e.low : e.target) : (e.mode === 'heat_cool' ? e.high : e.target);
    const v = to == null ? null : Math.round(convertTemp(to, e.unit, e.show));
    out.push({tone: '', ic: heat ? 'flame' : 'snow', text: `${heat ? 'Heating' : 'Cooling'}${v != null ? ` to ${v}°` : ''}`, short: `${heat ? 'Heat' : 'Cool'}${v != null ? ` ${v}°` : ''}`});
    break;   // one thermostat says enough
  }
  const playing = roomPlayersOn(p, m, R.id).filter(e => e.state === 'playing');
  if (playing.length) out.push({tone: '', ic: 'speaker', text: playing.length === 1 ? `${playing[0].name} · playing` : `${playing.length} playing`, short: 'Playing', to: 'media'});
  out.closed = ways.length + garages.length > 0;
  return out;
}

/** The room line's HTML: words (with icons only on what's open and the tip, as before), or icons with their counts (item 145). */
export function roomLineHtml(c, icons = false) {
  const parts = roomLine(c, icons);
  if (icons) return parts.map(x => `<span class="rc-ic${x.tone ? ` rc-open ${x.tone}` : ''}" role="img" aria-label="${esc(x.text)}" title="${esc(x.text)}">${icon(x.ic)}${x.n ? `<i class="num">${x.n}</i>` : ''}</span>`).join('');
  return parts.map(x => (x.tone ? `<span class="rc-open ${x.tone}">${icon(x.ic)}${esc(x.text)}</span>` : `<span>${esc(x.text)}</span>`)).join('<i> · </i>');
}

const floorId = fid => `floor.${String(fid).replace(/[^\w-]/g, '_')}`;

/** Rooms' blocks: each floor. They start in one column across the page; floors dragged to another sit side by side. */
export function roomsBlocks({m, p, layout}) {
  const floors = shownRooms(p, m), ids = floors.map(([fid]) => floorId(fid)), kind = layout?.name;
  return {items: Object.fromEntries(floors.map(([fid, name]) => [floorId(fid), {name: name || 'Rooms', icon: 'stairs'}])), std: isStacked(kind) ? [ids] : padColumns([ids], kind === 'wide' ? 3 : 2)};
}

export function renderRooms(ctx) {
  const {m, p} = ctx;
  const floors = shownRooms(p, m);
  const all = floors.flatMap(([, , rs]) => rs.map(id => roomCounts(ctx, m.rooms[id])));
  const lit = all.filter(c => c.on).length, on = all.reduce((n, c) => n + c.on, 0);
  const floor = ([fid, fname, rs]) => {
    const counts = rs.map(id => roomCounts(ctx, m.rooms[id])), sec = `rooms:${fid}`;
    const temps = rs.map(id => m.rooms[id].temperature).filter(t => t != null);
    const fOn = counts.reduce((n, c) => n + c.on, 0);
    return `<div class="floor" data-key="floor-${esc(fid)}"><div class="floor-h"><h2>${esc(fname)}</h2><span>${fOn} on${temps.length > 1 ? ` · ${Math.round(Math.min(...temps))}–${Math.round(Math.max(...temps))}°` : ''}</span></div>
      <div class="rooms" data-tiles="${p.roomTiles}"${p.roomsGray ? ' data-gray' : ''} ${sectionAttr(sec)}>${rs.map((id, i) => roomCard(m.rooms[id], counts[i], itemBits(ctx, sec, `area.${id}`), roomTile(p, m.rooms[id]), ctx.hassUrl, (p.photoNames === false || p.roomsNoName.includes(id)), p.roomIcons === 'icons')).join('')}</div></div>`;
  };
  const own = pageGrid(ctx, 'rooms', roomsBlocks(ctx), 'floors', ids => ids.map(id => floor(floors.find(([fid]) => floorId(fid) === id))).join(''));
  return `<div class="view scroll" data-key="rooms">
    <div class="page-h"><h1>Rooms</h1><span class="sub">${!all.length ? '' : on ? `${on} light${on === 1 ? '' : 's'} on in ${lit} room${lit === 1 ? '' : 's'}` : 'All lights are off'}</span>
      ${on ? `<div class="end"><button class="chip" data-act="house-off">${icon('power')}All lights off</button></div>` : ''}</div>
    ${floors.length || !Object.keys(m.rooms).length ? '' : `<div class="empty">No rooms are on for this display. ${settingsLink('rooms', 'Rooms settings')}</div>`}${own || floors.map(floor).join('')}
  </div>`;
}

/**
 * Which tile a room gets on the Rooms page: 'large' (as before), 'short' (one row, about half as tall) or 'photo' (large, with
 * the room's Home Assistant photo). With photos on, a room without one gets the short tile.
 */
export function roomTile(p, R) {
  if (p.roomTiles === 'photos') return R.picture ? 'photo' : 'short';
  return p.roomTiles === 'short' ? 'short' : 'large';
}

/** A photo tile whose name this display hides (3.7.0, the room's hold menu): it comes back while moving tiles, and the tile keeps it for screen readers and as a hover label. */
export function roomNameShown(tile, noName, moving) { return tile !== 'photo' || !noName || moving; }

function roomCard(R, c, b, tile = 'large', hassUrl = u => u, noName = false, icons = false) {
  const named = roomNameShown(tile, noName, b.on);
  const bg = tile === 'photo' ? `<span class="rc-ph" style="background-image:url('${esc(hassUrl(R.picture))}')"></span>` : '';
  const line = roomLineHtml(c, icons);
  // GitHub #26: with Settings → Rooms → Gray when off, a photo room whose lights are all off shows its photo in gray (rooms with no lights stay in color;
  // GitHub #42: so does one this display keeps in color from its hold menu).
  return `<button class="rc ${c.on ? 'lit' : c.total && !c.color ? 'unlit' : ''}${tile === 'large' ? '' : ` ${tile}`}${b.cls}" ${b.on ? '' : `data-act="open-room" data-room="${esc(R.id)}"`}${named ? '' : ` aria-label="${esc(R.name)}" title="${esc(R.name)}"`} ${b.attrs} data-key="rc-${esc(R.id)}${b.on ? '-mv' : ''}">
    ${bg}${b.badge}<span class="row">${tile === 'photo' ? '' : `<span class="ric">${icon(roomIcon(R.name))}</span>`}${R.temperature != null ? `<span class="temp num">${Math.round(R.temperature)}°</span>` : ''}</span>
    ${named ? `<b>${esc(R.name)}</b>` : ''}${line ? `<small class="rc-line${icons ? ' icons' : ''}">${line}</small>` : ''}</button>`;
}
