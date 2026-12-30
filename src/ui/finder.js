// Settings → Find a Device, and the panels that correct what PG Dash worked out by itself: a room's sensor, and what a door sensor is on.
import {icon, guessIcon} from './icons.js';
import {esc, menuIdLine, rowId, menuSwitch} from './html.js';
import {findDevices, browseGroups, whereIs, leftWords, PLACEABLE, SHORTCUTTABLE, kindName, CONTACT_WORDS, CONTACT_SECTIONS, findKinds, newDeviceCount, filterOn} from '../core/finder.js';
import {frequentDevices, USAGE_DAYS} from '../core/usage.js';
import {floorRooms} from '../core/quick.js';
import {reading} from './history.js';
import {roomIcon} from './rooms.js';

const shutX = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
const headOf = (ic, title, sub) => `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(ic)}</span><div><h2>${esc(title)}</h2><span>${esc(sub)}</span></div><span class="end">${shutX}</span></div>`;
const DOMAIN_ICONS = {light: 'bulb', switch: 'plug', cover: 'blinds', lock: 'lock', climate: 'thermo', media_player: 'speaker', camera: 'camera', sensor: 'gauge', binary_sensor: 'gauge', fan: 'fan', scene: 'sparkles', script: 'sparkle', weather: 'cloudsun', person: 'people', calendar: 'calendar', todo: 'tasks', button: 'power', input_button: 'power', input_boolean: 'power', alarm_control_panel: 'shield', vacuum: 'sparkles', update: 'download'};
const iconFor = (id, name) => DOMAIN_ICONS[id.split('.')[0]] || guessIcon({id, name});
// `say`: the second line is a sentence, so it wraps instead of being cut off.
const pickRow = (attrs, on, ic, name, sub, say = false, eid = '') => `<button class="pick ${on ? 'sel' : ''}${say ? ' say' : ''}" ${attrs} aria-pressed="${on}"><span class="ic">${icon(ic)}</span><span class="t"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${rowId(eid)}<span class="st">${on ? icon('check') : ''}</span></button>`;

/** The section of Settings: a search over everything Home Assistant has. */
export function findPage(ctx) {
  return `<section class="card" data-key="find-card"><p class="set-note">Find where a device is, or why it’s missing · add it to a room or Home · <b>searches all of Home Assistant</b> · changes nothing there</p>
      <label class="search find-box">${icon('search')}<input data-find-search type="search" placeholder="Device, room or entity ID" aria-label="Find a device" autocomplete="off" value="${esc(ctx.findQ || '')}"></label>
      <div class="find-list" data-find-list>${findList(ctx, ctx.findQ)}</div></section>`;
}

const PLURAL = {Switch: 'Switches', 'Media Player': 'Media Players', Person: 'People', 'Date or time': 'Dates & times', Weather: 'Weather', Text: 'Text'};
const kindsWord = k => PLURAL[k] || (k.endsWith('s') ? k : `${k}s`);

/** Filters (item 121): On only, New devices, then a chip per kind the house has, in one row that scrolls sideways. */
function findFilters(ctx) {
  const f = ctx.findF || {}, kinds = findKinds(ctx.find), fresh = newDeviceCount(ctx.find), on = new Set(f.kinds || []);
  const chip = (act, v, label, pressed, n = null) => `<button class="chip" data-act="${act}"${v ? ` data-v="${esc(v)}"` : ''} aria-pressed="${pressed}">${esc(label)}${n != null ? `<span class="n">${n}</span>` : ''}</button>`;
  return `<div class="find-filters" role="group" aria-label="Filter" data-key="find-filters">${chip('find-on', '', 'On only', !!f.on)}${chip('find-new', '', 'New devices', !!f.fresh, fresh)}<span class="find-fsep" aria-hidden="true"></span>${kinds.map(k => chip('find-kind', k.name, kindsWord(k.name), on.has(k.name), k.n)).join('')}${filterOn(f) ? `<button class="chip" data-act="find-fclear">${icon('x')}Clear</button>` : ''}</div>
    ${f.fresh ? `<div class="find-newnote"><small>Devices Home Assistant added ${ctx.p.findSeen ? 'since you last marked them seen on this display' : 'in the past 30 days'}. Helpers and other entities without a device aren’t dated, so they don’t show here.</small>${fresh ? '<button class="chip" data-act="find-seen">' + icon('check') + 'Mark all as seen</button>' : ''}</div>` : ''}`;
}

/** Rows shown at a time in an opened Browse group; Show more adds as many again. */
export const BROWSE_PAGE = 80;

/** Browse everything (GitHub #4): By room or By kind, each group folded until it's opened. `b`: {by, open, more, minor}. */
function browseList(ctx, b, row) {
  const {groups, skipped} = browseGroups(ctx.find, b.by, {minor: b.minor, f: ctx.findF});
  const seg = `<div class="seg find-by" role="group" aria-label="Browse">${[['room', 'By room'], ['kind', 'By kind']].map(([k, n]) => `<button data-act="find-browse" data-v="${k}" aria-pressed="${b.by === k}">${n}</button>`).join('')}<button data-act="find-browse" data-v="" aria-label="Stop browsing">${icon('x')}</button></div>`;
  const group = g => {
    const open = b.open === g.key, n = open ? (b.more || BROWSE_PAGE) : 0;
    const items = open ? g.ids.slice(0, n).map(id => { const s = ctx.find.states[id]; return {id, name: ctx.p.aliases?.[id] || String(s?.attributes?.friendly_name || id), kind: kindName(id.split('.')[0])}; }) : [];
    return `<div class="find-dev find-bg" data-key="fb-${esc(g.key)}"><button class="sect-t find-bh" data-act="find-bgroup" data-v="${esc(g.key)}" aria-expanded="${open}">${esc(g.name)}<span class="n">${g.ids.length}</span>${icon(open ? 'up' : 'down')}</button>
      ${open ? `<div class="players-pick">${items.map(row).join('')}</div>${g.ids.length > n ? `<button class="chip ph-all" data-act="find-bmore">Show ${Math.min(BROWSE_PAGE, g.ids.length - n)} more of ${g.ids.length - n}${icon('down')}</button>` : ''}` : ''}</div>`;
  };
  return `${seg}${groups.map(group).join('')}
    <button class="chip find-minor" data-act="find-bminor" aria-pressed="${!!b.minor}">${b.minor ? 'Hide settings and diagnostic entities' : `Show ${skipped} settings and diagnostic entities`}</button>`;
}

/**
 * Before anything is typed: what the house uses most that isn't on this display. When history has nothing to say (the recorder is off, or
 * nothing missing is used much), the controls that aren't on this display instead.
 */
export function findList(ctx, query) {
  const q = (query || '').trim(), usage = ctx.usage, sel = ctx.findSel;
  const row = i => { const w = whereIs(ctx.find, i.id); if (sel) return pickedRow(ctx, i, w, sel); return `<button class="pick find-row find-${w.state}" data-act="find-open" data-id="${esc(i.id)}" data-hold="${esc(i.id)}" data-sec="find" data-key="fd-${esc(i.id)}"><span class="ic">${icon(iconFor(i.id, i.name))}</span><span class="t"><span class="find-l1"><b>${esc(i.name)}</b>${rowId(i.id, ctx.p.showIds)}</span><small>${esc(i.kind)} · ${esc(w.text)}${i.uses ? ` · used ${i.uses} times in ${USAGE_DAYS} days` : ''}</small></span><span class="st">${icon(w.state === 'on' ? 'check' : w.state === 'no' ? 'info' : w.state === 'off' ? 'eyeoff' : 'plus')}</span></button>`; };
  const f = filterOn(ctx.findF) ? ctx.findF : null, tools = `${selectTools(sel)}${findFilters(ctx)}`;
  if (!q && ctx.findBrowse?.by) return `${tools}${browseList(ctx, ctx.findBrowse, row)}${selectBar(sel)}`;
  const browse = q ? '' : '<div class="seg find-by" role="group" aria-label="Browse everything"><button data-act="find-browse" data-v="room">Browse by room</button><button data-act="find-browse" data-v="kind">Browse by kind</button></div>';
  if (!q && !f && usage?.status === 'loading') return `${tools}<div class="empty" role="status">Checking what’s used most in your home…</div>`;
  const often = !q && !f && usage?.status === 'ok' ? frequentDevices(ctx.find, usage.uses) : [];
  const {groups, rows, total} = often.length ? {groups: often, rows: 0, total: 0} : findDevices(ctx.find, q, {f});
  if (!groups.length && f) return `${tools}${browse}<div class="empty">${f.fresh && !f.on && !f.kinds?.length && !q ? 'Nothing new since you last looked.' : `Nothing${q ? ` matching “${esc(q)}”` : ''} with these filters.`}</div>${selectBar(sel)}`;
  if (!groups.length) return `${tools}${browse}<div class="empty">${q ? `Nothing in Home Assistant matches “${esc(q)}”. If the device is new, check that it’s set up in Home Assistant first.` : 'Every light, fan, switch, shade, lock and thermostat is on this display. Search to see where something is.'}</div>`;
  return `${tools}${browse}${q ? '' : f ? `<div class="sect-t">${rows < total ? `${rows} of ${total}` : total} found</div>` : often.length ? '<div class="sect-t">Frequently Used</div><p class="set-note find-often">Used often, not on this display</p>' : '<div class="sect-t">Not on this display</div>'}${groups.map(g => `<div class="find-dev" data-key="fg-${esc(g.key)}">${g.items.length > 1 || g.name !== g.items[0].name ? `<div class="sect-t">${esc(g.name)}${g.room ? `<span class="n">${esc(g.room)}</span>` : ''}</div>` : ''}<div class="players-pick">${g.items.map(row).join('')}</div></div>`).join('')}
    ${total > rows ? `<p class="set-note">${total - rows} more. ${f && !q ? 'Search, or pick another filter, to narrow it down.' : 'Type a little more of the name to narrow it down.'}</p>` : ''}${selectBar(sel)}`;
}

/** Whether an entity can be picked to add to a room with others (GitHub #39). */
export const canPickMany = (find, id) => PLACEABLE.has(id.split('.')[0]) && whereIs(find, id).state !== 'no';

/** Select several (GitHub #39): the switch into it, or out of it, with a word on what it's for. */
function selectTools(sel) {
  return `<div class="find-seltools"><button class="chip" data-act="find-select" aria-pressed="${!!sel}">${icon(sel ? 'x' : 'check')}${sel ? 'Stop selecting' : 'Select several'}</button>${sel?.length ? `<button class="chip primary" data-act="place-open-many">${icon('grid')}Add ${sel.length} to a room</button>` : ''}${sel ? '<small>Tap each one to add, then choose their room. Search again to pick from other devices: what’s selected stays selected.</small>' : ''}</div>`;
}

/** The bar under the list while selecting: how many, and Add to a room. */
function selectBar(sel) {
  if (!sel) return '';
  const n = sel.length;
  return `<div class="find-selbar" data-key="find-selbar"><span>${n ? `${n} selected` : 'None selected'}</span>${n ? '<button class="chip" data-act="find-sel-clear">Clear</button>' : ''}<button class="btn primary" data-act="place-open-many" ${n ? '' : 'disabled'}>${icon('grid')}Add to a room</button></div>`;
}

/** A row while selecting: a tick box for what can go in a room, and the rest grayed out. */
function pickedRow(ctx, i, w, sel) {
  const ok = PLACEABLE.has(i.domain || i.id.split('.')[0]) && w.state !== 'no', on = ok && sel.includes(i.id);
  return `<button class="pick find-pick${on ? ' sel' : ''}${ok ? '' : ' find-cant'}" ${ok ? `data-act="find-pick" data-id="${esc(i.id)}" aria-pressed="${on}"` : 'disabled'} data-key="fp-${esc(i.id)}"><span class="ic">${icon(iconFor(i.id, i.name))}</span><span class="t"><b>${esc(i.name)}</b><small>${esc(i.kind)} · ${esc(ok ? w.text : 'Can’t go in a room')}</small></span>${rowId(i.id, ctx.p.showIds)}<span class="st">${on ? icon('check') : ''}</span></button>`;
}

/** One entity: where it is, why, and everything that can be done about it on this display. */
/** Held in Find a Device (item 191): the item's full entity ID, a tap copies it. */
/** Item 177: the bug report's preview, and Copy (the text is redacted already: core/bugreport.js). */
export function bugReportSheet(text) {
  return `${headOf('copy', 'Bug report details', 'Names, IDs and addresses taken out')}<pre class="bug-pre">${esc(text)}</pre>
    <div class="sheet-actions"><button class="btn primary" data-act="copy-id" data-v="${esc(text)}">${icon('copy')}Copy</button></div>
    <p class="set-note">Paste it into your report on GitHub. Nothing is sent from here.</p>`;
}

export function findIdSheet(ctx, id) {
  const name = ctx.find?.items?.find?.(i => i.id === id)?.name || ctx.m.entities[id]?.name || id;
  return `${headOf('copy', name, 'Entity ID')}
    <button class="menu-id find-fullid" data-act="copy-id" data-v="${esc(id)}" aria-label="Copy ${esc(id)}">${esc(id)}</button>
    <p class="set-note">Tap the ID to copy it.</p>`;
}

export function foundSheet(ctx, id) {
  const {m, p, find} = ctx, s = find.states[id];
  if (!s) return '';
  const w = whereIs(find, id), domain = id.split('.')[0], reg = find.registry.get(id) || {}, dev = (find.devices || []).find(d => d.id === reg.device_id), cls = s.attributes?.device_class;
  const area = (find.areas || []).find(a => a.area_id === (reg.area_id || dev?.area_id))?.name, name = p.aliases[id] || s.attributes?.friendly_name || id, byHand = Object.hasOwn(p.placed || {}, id);
  const row = (attrs, ic, label, sub) => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub || '')}</span></button>`, idA = `data-id="${esc(id)}"`;
  const known = !!(m.entities[id] || m.sensors?.[id] || m.readings?.[id]), can = w.state !== 'no', temp = domain === 'sensor' && ['temperature', 'humidity'].includes(cls);
  const acts = !can ? [] : [
    w.fix === 'unhide' ? row(`data-act="unhide-item" ${idA} data-sec="${esc(w.sec)}"`, 'check', 'Show it again', 'On this display') : '',
    w.fix === 'room' ? row('data-act="set-open" data-v="rooms"', 'grid', 'Turn it on in Settings → Rooms', 'On this display') : '',
    w.fix === 'page' ? row('data-act="set-open" data-v="navigation"', 'grid', 'Turn it on in Layout & Pages', 'On this display') : '',
    w.fix === 'security' || w.fix === 'calendar' ? row(`data-act="set-open" data-v="${w.fix}"`, 'settings', 'Open its settings', '') : '',
    domain === 'media_player' ? row('data-act="player-add-open"', 'plus', 'Choose Media Players', 'The full list') : '',
    temp ? row(`data-act="reading-rooms" ${idA} data-k="${cls}"`, cls === 'humidity' ? 'droplet' : 'thermo', `Use it for a room’s ${cls}`, 'Choose the room') : '',
    temp && cls === 'temperature' && p.inside !== id ? row(`data-act="source" data-k="inside" data-v="${esc(id)}"`, 'home', 'Use it for the Inside tile', 'On Home') : '',
    m.contacts?.some(c => c.id === id) ? row(`data-act="contact-open" ${idA}`, 'door', 'Change type', 'Outside door, window, inside door, or left out') : '',
    PLACEABLE.has(domain) ? row(`data-act="place-open" ${idA}`, 'grid', byHand || (w.state === 'on' && m.entities[id]?.room) ? 'Change its room' : 'Add to a room', byHand ? (m.rooms[p.placed[id]]?.name || 'No room') : 'On this display') : '',
    SHORTCUTTABLE.has(domain) ? menuSwitch('shortcut-toggle', 'sparkle', 'On Home’s favorites', 'On this display’s Home', p.shortcuts.includes(id), idA) : '',
    m.vehicles?.[id] ? row(`data-act="vehicle-set" ${idA} data-v="house"`, 'home', 'It’s part of the house', 'Not a car') : reg.device_id && (p.vehicleKinds?.[reg.device_id] === 'house' || ['climate', 'lock'].includes(domain)) ? row(`data-act="vehicle-set" ${idA} data-v="car"`, 'eyeoff', 'It’s part of a car', 'Leave it out of the house') : '',
    byHand ? row(`data-act="place-undo" ${idA}`, 'minus', 'Undo adding it', 'Back to automatic') : '',
    known ? row(`data-act="rename" ${idA}`, 'pencil', 'Rename', p.aliases[id] ? 'Renamed · this display only' : 'On this display only') : '',
  ].filter(Boolean);
  const facts = [['Entity ID', id], ['Kind', `${kindName(domain)}${cls ? ` (${String(cls).replace(/_/g, ' ')})` : ''}`], ...(dev?.name ? [['Device', dev.name]] : []), ['Room in Home Assistant', area || 'None'], ['State now', `${String(s.state).replace(/_/g, ' ').slice(0, 60)}${s.attributes?.unit_of_measurement && s.state !== 'unavailable' ? ` ${s.attributes.unit_of_measurement}` : ''}`]];
  return `${headOf(iconFor(id, name), name, w.text)}
    ${w.why ? `<p class="fix find-why">${esc(w.why)}</p>` : ''}
    <div class="actions-list">${acts.join('')}${row(`data-act="more" ${idA}`, 'settings', 'Open in Home Assistant', 'Its own controls')}</div>
    <div class="sect-t">Details</div><div class="kv">${facts.map(([k, v]) => `<span>${esc(k)}</span><b>${esc(v)}</b>`).join('')}</div>`;
}

/**
 * Which room an added device goes in, or which room's reading a sensor gives (`kind`). A move is on this display only; an admin can
 * also move it in Home Assistant (`s.ha`), which asks first (`s.ask`, the room) and, when its device has other entities, whether to move them too.
 * `move`: what the move would touch in Home Assistant ({device, others, own}), from `moveInfo()`.
 */
export function pickRoomSheet({m, p, admin = false, move = null}, {id, ids = null, kind = null, ha = false, ask = null, busy = false}) {
  if (ids) return pickRoomManySheet({m, p}, ids);
  const name = p.aliases[id] || m.entities[id]?.name || m.sensors?.[id]?.name || m.readings?.[id]?.name || id, now = kind ? null : p.placed?.[id] ?? m.entities[id]?.room;
  if (ask && !kind && m.rooms[ask]) return askMoveSheet(name, m.rooms[ask].name, move, busy);
  const row = r => pickRow(`data-act="${kind ? 'reading-set' : 'place'}" data-id="${esc(id)}" data-room="${esc(r)}" ${kind ? `data-k="${kind}"` : ''} data-key="pr-${esc(r)}"`, kind ? p.roomSensors?.[`${r}|${kind}`] === id : now === r, roomIcon(m.rooms[r].name), m.rooms[r].name, '');
  const floors = floorRooms(m);
  const where = kind ? '' : admin
    ? `<div class="actions-list place-ha">${menuSwitch('place-ha', 'home', 'Also move it in Home Assistant', 'Changes its room in Home Assistant itself, so every dashboard, automation and voice assistant that uses rooms sees the change', ha, `data-id="${esc(id)}"`)}</div>`
    : '<p class="set-note place-ha">Moving it in Home Assistant itself needs an administrator. Ask yours to do it.</p>';
  return `${headOf('grid', kind ? `Whose ${kind} is it?` : 'Which room?', `${name} · ${ha && !kind ? 'in Home Assistant too' : 'on this display only'}`)}${where}
    <div class="players-pick">${floors.length ? floors.map(([, title, rs]) => `<div class="sect-t">${esc(title)}</div>${rs.map(row).join('')}`).join('') : '<div class="empty">Home Assistant has no areas yet. Add some there first.</div>'}</div>`;
}

/** Which room several entities go in, at once (GitHub #39). On this display only: a move in Home Assistant is one at a time, after asking. */
function pickRoomManySheet({m, p}, ids) {
  const rooms = new Set(ids.map(i => p.placed?.[i] ?? m.entities[i]?.room ?? m.readings?.[i]?.room));
  const now = rooms.size === 1 ? [...rooms][0] : null, floors = floorRooms(m);
  const row = r => pickRow(`data-act="place" data-room="${esc(r)}" data-key="prm-${esc(r)}"`, now === r, roomIcon(m.rooms[r].name), m.rooms[r].name, '');
  return `${headOf('grid', 'Which room?', `${ids.length} selected · on this display only`)}
    <div class="players-pick">${floors.length ? floors.map(([, title, rs]) => `<div class="sect-t">${esc(title)}</div>${rs.map(row).join('')}`).join('') : '<div class="empty">Home Assistant has no areas yet. Add some there first.</div>'}</div>`;
}

/** What moving an entity in Home Assistant touches: its device, the device's other entities that take their room from it, and its own room if it has one. */
export function moveInfo(id, entities = [], devices = [], states = {}) {
  const reg = entities.find(e => e.entity_id === id), dev = reg?.device_id ? devices.find(d => d.id === reg.device_id) : null;
  const others = dev ? entities.filter(e => e.device_id === dev.id && e.entity_id !== id && !e.area_id).map(e => states[e.entity_id]?.attributes?.friendly_name || e.name || e.entity_id) : [];
  return {device: dev ? {id: dev.id, name: dev.name || dev.rawName || 'its device'} : null, others, own: reg?.area_id || null};
}

const nameList = (xs, max = 4) => (xs.length > max ? `${xs.slice(0, max).join(', ')} and ${xs.length - max} more` : xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0] || '');

/** The step before a move in Home Assistant: Cancel, or Move (the whole device, or just this one, when the device has others). */
function askMoveSheet(name, room, move, busy) {
  const others = move?.others || [], dis = busy ? 'disabled' : '';
  const btn = (v, label, cls = 'primary') => `<button class="btn ${cls}" data-act="place-ha-do" data-v="${v}" ${dis}>${esc(label)}</button>`;
  const single = move?.device && !move.own ? 'device' : 'entity';
  return `${headOf('home', 'Move it in Home Assistant?', `${name} → ${room}`)}
    <p class="set-note">This changes its room in Home Assistant itself, not just on this display. Every dashboard, automation and voice assistant that uses rooms will see the change.</p>
    ${others.length ? `<p class="set-note">It’s part of <b>${esc(move.device.name)}</b>, which also has ${others.length === 1 ? 'one other entity' : `${others.length} other entities`}: ${esc(nameList(others))}. Moving the whole device moves ${others.length === 1 ? 'it' : 'them'} too.</p>` : ''}
    <div class="sheet-actions" data-key="place-ha-ask"><button class="btn" data-act="place-ha-cancel" ${dis}>Cancel</button>${others.length ? `${btn('entity', 'Just this one', '')}${btn('device', 'The whole device')}` : btn(single, busy ? 'Moving…' : 'Move')}</div>`;
}

/** A room's temperature or humidity: automatic, or one sensor. Those left out say why. */
export function roomSensorSheet({m, p, units}, {room, kind = 'temperature'}) {
  const R = m.rooms[room];
  if (!R) return '';
  const key = `${room}|${kind}`, chosen = p.roomSensors?.[key], all = Object.values(m.sensors || {}).filter(s => s.kind === kind), lim = units?.ha || 'F';
  const aside = new Set(R.aside?.[kind] || []), auto = all.filter(s => s.room === room && !s.left && !aside.has(s.id)), here = all.filter(s => s.room === room), rest = all.filter(s => s.room !== room);
  const sub = s => [s.available ? reading(s.value, kind) : 'Offline', aside.has(s.id) ? 'left out: hidden on this display' : s.left && s.room === room ? `left out: ${leftWords(s.left, s, s.from || lim)}` : s.room !== room ? m.rooms[s.room]?.name || 'No room' : ''].filter(Boolean).join(' · ');
  const row = s => pickRow(`data-act="reading-set" data-id="${esc(s.id)}" data-room="${esc(room)}" data-k="${kind}" data-key="rse-${esc(s.id)}"`, s.id === chosen, kind === 'humidity' ? 'droplet' : 'thermo', s.room === room ? s.name : s.fullName || s.name, sub(s), (!!s.left || aside.has(s.id)) && s.room === room, p.showIds ? s.id : '');
  const byName = (a, b) => (a.fullName || a.name).localeCompare(b.fullName || b.name);
  const wx = (m.weather || []).filter(w => w[kind] != null).sort((a, b) => a.name.localeCompare(b.name));   // GitHub #44
  return `${headOf(kind === 'humidity' ? 'droplet' : 'thermo', R.name, `Where its ${kind} comes from on this display`)}
    <div class="seg" role="group" aria-label="Reading">${[['temperature', 'Temperature'], ['humidity', 'Humidity']].map(([k, n]) => `<button data-act="reading-open" data-room="${esc(room)}" data-k="${k}" aria-pressed="${k === kind}">${n}</button>`).join('')}</div>
    <div class="players-pick all">${pickRow(`data-act="reading-set" data-id="" data-room="${esc(room)}" data-k="${kind}"`, !chosen, 'sparkle', 'Automatic', auto.length > 1 ? `The middle one of ${auto.length} sensors` : auto.length ? auto[0].fullName || auto[0].name : 'No suitable sensor in this room')}
      ${pickRow(`data-act="reading-set" data-id="none" data-room="${esc(room)}" data-k="${kind}" data-key="rse-none"`, chosen === 'none', 'eyeoff', 'None', `No ${kind} for this room on this display`)}
      ${here.length ? `<div class="sect-t">In this room</div>${here.sort(byName).map(row).join('')}` : ''}${wx.length ? `<div class="sect-t">Weather</div>${wx.map(w => pickRow(`data-act="reading-set" data-id="${esc(w.id)}" data-room="${esc(room)}" data-k="${kind}" data-key="rse-${esc(w.id)}"`, w.id === chosen, 'cloud', w.name, `${reading(w[kind], kind)} · for a room outdoors`, false, p.showIds ? w.id : '')).join('')}` : ''}${rest.length ? `<div class="sect-t">Elsewhere</div>${rest.sort(byName).map(row).join('')}` : ''}</div>
    ${chosen && chosen.startsWith('weather.') && R.picked?.[kind] !== chosen ? '<p class="set-note">The weather chosen here has no reading now, so the room is automatic until it’s back.</p>' : ''}
    ${chosen && chosen !== 'none' && !chosen.startsWith('weather.') && !m.sensors[chosen] ? '<p class="set-note">The sensor chosen here isn’t in Home Assistant now, so the room is automatic until it’s back.</p>' : ''}`;
}

const guessWords = c => (c.labeled ? `${CONTACT_WORDS[c.labeled][0]}, from its label in Home Assistant` : `${c.guess ? CONTACT_WORDS[c.guess][0] : CONTACT_WORDS.none[0]}, judging by its name`);

/** What a door or window sensor is on. The guess comes from its name; a choice here replaces it on this display. */
export function contactSheet({m, p}, id) {
  const c = m.contacts?.find(x => x.id === id);
  if (!c) return '';
  const set = p.contactKinds?.[id] || '';
  return `${headOf('door', c.name, 'Which Security section it’s in, on this display')}
    <div class="players-pick">${pickRow(`data-act="contact-set" data-id="${esc(id)}" data-v=""`, !set, 'sparkle', 'Automatic', guessWords(c))}
      ${Object.entries(CONTACT_WORDS).map(([k, [name, note, ic]]) => pickRow(`data-act="contact-set" data-id="${esc(id)}" data-v="${k}"`, set === k, ic, name, `${k === 'none' ? '' : `In ${CONTACT_SECTIONS[k]} · `}${note}`, true)).join('')}</div>
    <p class="set-note">To set it for every display, give the sensor a label in Home Assistant named Outside door, Inside door, Window or Not a door. A choice here still wins on this display.</p>${p.showIds ? menuIdLine(id) : ''}`;
}

// Washers and dryers by hand (item 166): which sensors one uses, on this display. `info` from the card: {name, guess, sensors}
// (guess: what PG Dash finds by itself, or null; sensors: [{id, name, state}]).
const sensorSub = s => (s.state == null ? 'Not in Home Assistant now' : ['unavailable', 'unknown', ''].includes(s.state) ? 'Offline' : `Now: ${s.state}${s.unit ? ` ${s.unit}` : ''}`);

/** One washer or dryer: what it is, its status sensor and its time left, each Automatic or chosen here. */
export function laundrySheet({p}, id, info) {
  if (!info) return '';
  const pick = p.laundryPicks?.[id] || {}, g = info.guess, nameOf = sid => info.sensors.find(s => s.id === sid)?.name || sid;
  const row = (k, v, on, ic, name, sub, eid = '') => pickRow(`data-act="laundry-set" data-id="${esc(id)}" data-k="${k}" data-v="${esc(v)}" data-key="lp-${k}-${esc(v || 'auto')}"`, on, ic, name, sub, false, p.showIds ? eid : '');
  const kind = pick.kind || g?.kind || 'washer', gone = pick.status && !info.sensors.some(s => s.id === pick.status);
  const auto = what => (g ? `${what}, found by PG Dash` : 'PG Dash didn’t find one');
  return `${headOf(kind, info.name, 'Which sensors it uses, on this display')}
    <div class="players-pick all">
      <div class="sect-t">What it is</div>
      ${row('kind', '', !pick.kind, 'sparkle', 'Automatic', g ? `${g.kind === 'dryer' ? 'A dryer' : 'A washer'}, judging by it` : 'A washer, unless it says dryer')}
      ${row('kind', 'washer', pick.kind === 'washer', 'washer', 'Washer', '')}${row('kind', 'dryer', pick.kind === 'dryer', 'dryer', 'Dryer', '')}
      <div class="sect-t">Status</div>
      ${row('status', '', !pick.status, 'sparkle', 'Automatic', g ? auto(nameOf(g.status)) : 'PG Dash didn’t find one, so it’s not on the dashboard')}
      ${info.sensors.map(s => row('status', s.id, pick.status === s.id, 'gauge', s.name, sensorSub(s), s.id)).join('')}
      <div class="sect-t">Time left</div>
      ${row('time', '', !pick.time, 'sparkle', 'Automatic', g?.time ? auto(nameOf(g.time)) : 'None found')}
      ${row('time', 'none', pick.time === 'none', 'eyeoff', 'None', 'Shows what it’s doing, without when it’s done')}
      ${info.sensors.map(s => row('time', s.id, pick.time === s.id, 'clock', s.name, sensorSub(s), s.id)).join('')}
    </div>
    ${gone ? '<p class="set-note">The status sensor chosen here isn’t in Home Assistant now, so PG Dash goes by its own guess until it’s back.</p>' : ''}
    ${Object.keys(pick).length ? `<div class="sheet-actions"><button class="btn" data-act="laundry-reset" data-id="${esc(id)}">Use what PG Dash finds</button></div>` : ''}`;
}

/** The devices that could be a washer or dryer PG Dash missed, filtered by `q`. */
export function laundryAddList(list, q = '') {
  const w = q.trim().toLowerCase(), shown = w ? list.filter(d => d.name.toLowerCase().includes(w)) : list;
  return shown.length ? shown.map(d => pickRow(`data-act="laundry-open" data-id="${esc(d.id)}" data-key="la-${esc(d.id)}"`, false, 'washer', d.name, `${d.sensors.length} sensor${d.sensors.length === 1 ? '' : 's'}`, true)).join('')
    : `<div class="empty">${w ? 'No device by that name.' : 'No other device has a sensor that reports a status.'}</div>`;
}

/** Add a washer or dryer: pick its device, then its sensors. */
export function laundryAddSheet(list, s) {
  return `${headOf('plus', 'Add a washer or dryer', 'One PG Dash didn’t find by itself')}
    <p class="set-note">Devices with a sensor that reports words, as a washer’s status does · pick one, then its status sensor</p>
    <label class="search">${icon('search')}<input data-laundry-search type="search" placeholder="Device name" aria-label="Search devices" autocomplete="off" value="${esc(s.q || '')}"></label>
    <div class="players-pick" data-laundry-list>${laundryAddList(list, s.q)}</div>`;
}
