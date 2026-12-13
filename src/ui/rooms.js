// Rooms: every floor and room this display may reach, with what's on. Tap a room to control it.
import {roomPlayersOn} from '../core/players.js';
import {icon} from './icons.js';
import {esc} from './html.js';
import {shownRooms} from '../core/quick.js';
import {itemBits, sectionAttr, settingsLink} from './arrange.js';
import {roomDeviceIds} from './home.js';
import {padColumns, isStacked} from '../core/pagelayout.js';
import {pageGrid} from './pagegrid.js';

const ROOM_ICONS = [
  [/bed|nursery|guest/i, 'bed'], [/bath|powder|wc|shower/i, 'bath'], [/kitchen|pantry|dining/i, 'utensils'],
  [/living|family|den|lounge|great/i, 'sofa'], [/office|study/i, 'monitor'], [/garage|carport/i, 'garage'],
  [/play|game|theater|theatre|media/i, 'game'], [/closet|wardrobe|laundry|utility/i, 'closet'], [/stair|hall|landing/i, 'stairs'],
  [/yard|garden|patio|porch|deck|outside|outdoor|exterior|front|back/i, 'tree'], [/entry|foyer|mud/i, 'door'],
];
export function roomIcon(name) { return (ROOM_ICONS.find(([re]) => re.test(name)) || [null, 'home'])[1]; }

/**
 * Lights on / total and offline counts for a room as this display shows it (hidden devices don't count;
 * groups are counted through their members).
 */
export function roomCounts(ctx, R) {
  const {m} = ctx, shown = roomDeviceIds(ctx, R.id).map(id => m.entities[id]);
  const lights = shown.filter(e => e.kind === 'light' && !e.members);
  return {on: lights.filter(e => e.on).length, total: lights.filter(e => e.available).length, offline: lights.filter(e => !e.available).length,
    fansOn: shown.filter(e => e.kind === 'fan' && e.on).length, playing: roomPlayersOn(ctx.p, m, R.id).some(e => e.state === 'playing')};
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
      <div class="rooms" ${sectionAttr(sec)}>${rs.map((id, i) => roomCard(m.rooms[id], counts[i], itemBits(ctx, sec, `area.${id}`))).join('')}</div></div>`;
  };
  const own = pageGrid(ctx, 'rooms', roomsBlocks(ctx), 'floors', ids => ids.map(id => floor(floors.find(([fid]) => floorId(fid) === id))).join(''));
  return `<div class="view scroll" data-key="rooms">
    <div class="page-h"><h1>Rooms</h1><span class="sub">${!all.length ? '' : on ? `${on} light${on === 1 ? '' : 's'} on in ${lit} room${lit === 1 ? '' : 's'}` : 'All lights are off'}</span>
      ${on ? `<div class="end"><button class="chip" data-act="house-off">${icon('power')}All lights off</button></div>` : ''}</div>
    ${floors.length || !Object.keys(m.rooms).length ? '' : `<div class="empty">No rooms are on for this display. ${settingsLink('show', 'Pages &amp; Rooms')}</div>`}${own || floors.map(floor).join('')}
  </div>`;
}

function roomCard(R, c, b) {
  const what = c.total ? (c.on ? `${c.on} of ${c.total} light${c.total > 1 ? 's' : ''} on` : 'Lights off') : 'No lights';
  const extra = [c.fansOn ? `${c.fansOn} fan${c.fansOn > 1 ? 's' : ''} on` : '', c.playing ? 'Playing' : '', c.offline ? `${c.offline} offline` : ''].filter(Boolean);
  return `<button class="rc ${c.on ? 'lit' : ''}${b.cls}" ${b.on ? '' : `data-act="open-room" data-room="${esc(R.id)}"`} ${b.attrs} data-key="rc-${esc(R.id)}${b.on ? '-mv' : ''}">
    ${b.badge}<span class="row"><span class="ric">${icon(roomIcon(R.name))}</span>${R.temperature != null ? `<span class="temp num">${Math.round(R.temperature)}°</span>` : ''}</span>
    <b>${esc(R.name)}</b><small>${esc([what, ...extra].join(' · '))}</small></button>`;
}
