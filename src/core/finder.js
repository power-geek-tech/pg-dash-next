// Settings → Find a Device: every entity Home Assistant has, grouped by device, with where this display shows it or why it doesn't.
// Pure functions. Anything changed from here belongs to this display's profile; Home Assistant is never touched.
import {canReachRoom, hasService} from './profiles.js';
import {isHidden} from './arrange.js';
import {isOwnScreen, climateClass} from './model.js';
import {playerOn} from './players.js';
import {securityLists} from './quick.js';

/** What each kind of entity is called, and how soon it's listed within its device (controls first). */
const KIND_INFO = {light: ['Light', 0], switch: ['Switch', 1], fan: ['Fan', 1], cover: ['Cover', 1], lock: ['Lock', 1], climate: ['Thermostat', 1], media_player: ['Media Player', 1], camera: ['Camera', 2], alarm_control_panel: ['Alarm panel', 2],
  scene: ['Scene', 3], script: ['Script', 3], input_boolean: ['Toggle', 3], button: ['Button', 4], input_button: ['Button', 4], sensor: ['Sensor', 5], binary_sensor: ['Sensor', 5], weather: ['Weather', 5], person: ['Person', 5], calendar: ['Calendar', 5], todo: ['To-do list', 5],
  vacuum: ['Vacuum', 2], lawn_mower: ['Lawn mower', 2], humidifier: ['Humidifier', 2], water_heater: ['Water heater', 2], valve: ['Valve', 2], siren: ['Siren', 2], remote: ['Remote', 4], select: ['Choice list', 6], input_select: ['Choice list', 6], number: ['Number', 6], input_number: ['Number', 6],
  text: ['Text', 6], input_text: ['Text', 6], input_datetime: ['Date or time', 6], automation: ['Automation', 6], update: ['Update', 7], device_tracker: ['Tracker', 7], event: ['Event', 7], timer: ['Timer', 6], counter: ['Counter', 6]};
export const kindName = domain => KIND_INFO[domain]?.[0] || String(domain).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
/** Kinds that are a line in a room's panel when put there by hand: a reading, not a control (numbers since 3.6.0, GitHub #39). */
export const READING_KINDS = new Set(['sensor', 'binary_sensor', 'number', 'input_number']);
/** Kinds that can be put in a room by hand, as a tile or (readings) a line in the room's panel. */
/** A room's chips (scenes, and since item 193 scripts, buttons and toggle helpers): hidden and ordered in section `scenes:<room>`. */
export const CHIP_KINDS = new Set(['scene', 'script', 'button', 'input_button', 'input_boolean']);
export const PLACEABLE = new Set(['light', 'switch', 'fan', 'cover', 'humidifier', 'vacuum', ...CHIP_KINDS, ...READING_KINDS]);   // humidifiers and vacuums since item 164
/** Kinds that can be one of Home's shortcuts. */
export const SHORTCUTTABLE = new Set(['light', 'fan', 'switch', 'scene', 'script', 'input_boolean', 'button', 'input_button']);

const SUPPORTED = new Set([...PLACEABLE, ...SHORTCUTTABLE, 'lock', 'climate', 'media_player', 'camera', 'alarm_control_panel', 'weather', 'person', 'calendar', 'todo']);

/** What to do about a kind PG Dash has no controls for. Never promises a working one. */
function fallbackFor(domain) {
  if (domain === 'automation') return 'On a Tiles Home, an automation can be a card that switches it on or off: hold an empty space on Home and choose Add a card. To start its actions from here, put them in a Home Assistant script: scripts can be favorites on Home, or cards of their own.';
  if (domain === 'update') return 'Updates show on the Alerts page when one is ready. There’s nothing to add.';
  if (domain === 'device_tracker') return 'Trackers show through the person they belong to. Link it to a person in Home Assistant.';
  if (domain === 'remote') return 'PG Dash has no remote control buttons. A Home Assistant script can send its commands, and scripts can be favorites on Home.';
  return `PG Dash has no controls for this kind (${kindName(domain).toLowerCase()}). Home Assistant’s own page for it opens below. For one-tap actions, make a Home Assistant script that does them: scripts can be favorites on Home.`;
}

/** Why a temperature or humidity sensor isn't part of its room's reading, in words. `unit` is the one its limits are given in. */
export function leftWords(left, s = null, unit = 'F') {
  const range = s?.kind === 'humidity' ? '5–95%' : unit === 'C' ? '7–35°' : '45–95°';
  return {name: 'its name suggests an appliance, a device’s own temperature or the outdoors', range: `its reading is outside what a room can be (${range})`,
    room: 'it isn’t in a room in Home Assistant', car: 'it belongs to a car', hidden: 'Home Assistant hides it, or lists it as a setting or diagnostic'}[left] || '';
}

/**
 * Where an entity is on this display: {state, text, why, fix}. `state` is 'on' (shown), 'off' (could show, but something is switched off
 * or hidden), 'add' (can be added) or 'no' (PG Dash can't show it). `text` is the short status, `why` a sentence, and `fix` what puts
 * it right: 'place', 'shortcut', 'unhide', 'room', 'page', 'media', 'reading', or null.
 * @param {object} ctx  m (the model), p (the profile), states, registry (Map of entity id → registry entry), exclude (the card's own list)
 */
export function whereIs(ctx, id) {
  const {m, p, states, registry, exclude = []} = ctx, domain = id.split('.')[0], reg = registry.get(id) || {}, s = states[id];
  const roomName = r => m.rooms[r]?.name || 'a room', byHand = Object.hasOwn(p.placed || {}, id);
  const offline = s?.state === 'unavailable', on = (text, why = '') => ({state: 'on', text: offline ? `${text} · offline now` : text, why, fix: null});
  const off = (text, why, fix, extra) => ({state: 'off', text, why, fix, ...extra}), add = (text, why, fix) => ({state: 'add', text, why, fix});
  if (!s) return {state: 'no', text: 'Not in Home Assistant now', why: 'Home Assistant lists it but isn’t providing it. It may be disabled, or its integration may not have started.', fix: null};
  if (exclude.includes(id)) return {state: 'no', text: 'Left out by the card', why: 'It’s on the “exclude” list in this card’s own configuration, which whoever set up the dashboard can change.', fix: null};
  if (isOwnScreen(id, states, registry)) return {state: 'no', text: 'A display’s own screen', why: 'PG Dash never controls a wall display’s screen, so nobody can black out the dashboard they’re using.', fix: null};
  if (!SUPPORTED.has(domain)) return {state: 'no', text: 'No controls for this kind', why: fallbackFor(domain), fix: null};

  if (domain === 'media_player') {
    const shown = m.playerOf[id] || id, e = m.entities[shown];
    if (shown !== id && e) return add(`Part of ${e.name}`, 'Home Assistant has this speaker or TV more than once, so PG Dash shows it as one.', 'media');
    return e && playerOn(p, m, e) ? on(e.room ? `Media and ${roomName(e.room)}` : 'Media') : add('Not on this display', 'Media Players are chosen in Settings → Media.', 'media');
  }
  if (m.vehicles?.[id]) return add('Part of a car', 'PG Dash leaves a car’s controls and doors out of the house’s pages and alerts. If this isn’t a car, say so below.', 'house');
  const hiddenHa = reg.hidden ? 'It’s hidden in Home Assistant.' : reg.entity_category ? 'Home Assistant lists it as one of the device’s settings or diagnostics.' : '';
  const page = (k, label) => (hasService(p, k) ? null : off(`${label} is off`, `It’s on the ${label} page, which this display doesn’t show.`, 'page'));
  const listed = (sec, k, label) => page(k, label) || (isHidden(p, sec, id) ? off(`Hidden from ${label}`, 'It was hidden on this display.', 'unhide', {sec}) : on(label));
  const e = m.entities[id];

  if (READING_KINDS.has(domain)) {
    const line = m.readings?.[id], t = m.sensors?.[id];
    if (line) return isHidden(p, `room:${line.room}`, id) ? off(`Hidden from ${roomName(line.room)}`, 'It was hidden on this display.', 'unhide', {sec: `room:${line.room}`}) : on(`${roomName(line.room)} panel`);
    if (domain === 'number' || domain === 'input_number') return add('Not in a room', `${hiddenHa || 'PG Dash doesn’t show numbers by itself.'} You can add it to a room’s panel, where it shows its value. Tapping it there opens Home Assistant’s controls to change it.`, 'place');
    const picked = Object.entries(p.roomSensors || {}).find(([k, v]) => v === id && m.rooms[k.split('|')[0]]);
    if (picked) return on(`${roomName(picked[0].split('|')[0])}’s ${picked[0].split('|')[1]}`, 'Chosen by hand for that room.');
    if (p.inside === id) return on('Inside tile on Home');
    const c = m.contacts?.find(x => x.id === id);
    if (c) {
      if (e) return listed(e.where === 'inside' ? 'doors-in' : 'doors-out', 'security', 'Security');
      return c.kind ? add('Shown through its device', 'The device has another sensor for the same door or window, and Security shows that one. Say what this one is on to show it too.', 'contact') : add(c.set ? 'Set as not part of the house' : 'Left out of Security', c.set ? 'Someone chose that on this display.' : 'Its name suggests it isn’t a door or window of the house.', 'contact');
    }
    if (e?.kind === 'safety') return listed('safety', 'security', 'Security');
    if (t && !t.left) return canReachRoom(p, t.room) ? on(`Part of ${roomName(t.room)}’s ${t.kind}`) : off(`${roomName(t.room)} is off`, 'Its room isn’t one of this display’s rooms.', 'room');
    if (t || climateClass(id, s.attributes || {})) {
      const left = t?.left || 'hidden', unit = t?.from || 'F';
      return add('Not used for a room', `It’s left out because ${leftWords(left, t, unit)}. You can still choose it for a room, or add it to a room’s panel.`, 'reading');
    }
    return add('Not shown', `${hiddenHa || 'PG Dash doesn’t show this kind of sensor by itself.'} You can add it to a room’s panel, where it’s a reading, not a control.`, 'place');
  }
  if (!e) {
    const dup = Object.values(m.entities).find(x => x.duplicates?.includes(id));
    if (dup) return on(`Part of ${dup.name}`, 'It’s a second copy of the same device.');
    if (domain === 'person') return m.people.some(x => x.id === id) ? on('Family') : {state: 'no', text: 'No location', why: 'This person has no phone or tracker, so there’s nothing to show.', fix: null};
    if (domain === 'calendar') return page('calendar', 'Calendar') || ((p.calendarsOff || []).includes(id) ? off('Off on this display', 'Calendars are switched on in Settings → Calendar.', 'calendar') : on('Calendar'));
    if (domain === 'weather') return on('Weather choices', 'One weather service shows at a time. Choose it in Settings → Climate & Weather.');
    if (domain === 'camera') return {state: 'no', text: 'Left out of Security', why: 'It’s a display’s own camera or screen, a map, or a lower-quality copy of a camera that’s already there.', fix: null};
    if (PLACEABLE.has(domain)) return add('Not shown', `${hiddenHa || 'PG Dash left it out.'} You can add it to a room on this display.`, 'place');
    if (SHORTCUTTABLE.has(domain)) return add('Not shown', `${hiddenHa || 'PG Dash left it out.'} You can make it a favorite on Home.`, 'shortcut');
    return add('Not shown', hiddenHa || 'PG Dash left it out.', null);
  }
  const short = (p.shortcuts || []).includes(id);
  if (domain === 'lock' || (domain === 'cover' && securityLists(m).locks.includes(id) && !byHand)) return listed('locks', 'security', 'Security');
  if (domain === 'climate') return listed('thermostats', 'climate', 'Climate');
  if (domain === 'camera') return e.available ? listed('cameras', 'security', 'Security') : off('Offline', 'Security shows a camera only while it’s working.', null);
  if (domain === 'alarm_control_panel') return p.alarmPanel === id ? page('security', 'Security') || on('Security') : off('Not chosen', 'Choose the alarm panel in Settings → Security.', 'security');
  if (domain === 'todo') return listed('todos', 'tasks', 'Family');
  if (PLACEABLE.has(domain)) {
    const sec = CHIP_KINDS.has(domain) ? `scenes:${e.room}` : `room:${e.room}`, R = m.rooms[e.room];
    const inRoom = R && (R.lights.includes(id) || R.fans.includes(id) || R.switches.includes(id) || (R.appliances || []).includes(id) || R.scenes.includes(id) || (R.covers.includes(id) && (byHand || !e.access)));
    if (short && !inRoom) return on('Favorite on Home');
    if (!R) return add('No room', 'It isn’t in a room in Home Assistant, so no page shows it. Choose a room for it on this display.', 'place');
    if (!inRoom) return add('Left out', `${e.device && !e.own ? 'It looks like an option of another device rather than something to switch on and off.' : 'PG Dash left it out.'} You can add it to a room.`, 'place');
    if (isHidden(p, sec, id)) return off(`Hidden from ${R.name}`, 'It was hidden on this display.', 'unhide', {sec});
    if (!canReachRoom(p, e.room)) return short ? on('Favorite on Home') : off(`${R.name} is off`, 'Its room isn’t one of this display’s rooms.', 'room');
    if (e.room !== p.room && !hasService(p, 'rooms')) return short ? on('Favorite on Home') : off('Rooms is off', `It’s in ${R.name}, and this display doesn’t show the Rooms page.`, 'page');
    return on(`${R.name}${short ? ' and Home’s favorites' : ''}`);
  }
  return short ? on('Favorite on Home') : add('Not on this display', 'You can make it a favorite on Home.', 'shortcut');
}

const tidyWords = t => String(t).toLowerCase().replace(/[_.]/g, ' ');

/** How far back New devices looks on a display that has never marked them seen (item 121). */
export const FIND_NEW_DAYS = 30;
const ON_WORDS = {cover: ['open', 'opening', 'closing'], valve: ['open', 'opening', 'closing'], media_player: ['on', 'playing', 'buffering'], lock: ['unlocked', 'unlocking', 'open', 'opening'], vacuum: ['cleaning', 'returning'], lawn_mower: ['mowing', 'returning']};
const ON_PLAIN = new Set(['light', 'switch', 'fan', 'input_boolean', 'humidifier', 'siren', 'binary_sensor']);
/** On only: on, open, playing, unlocked, running, or a thermostat or water heater that isn't off. */
export function isOnNow(id, s) {
  const d = id.split('.')[0], st = s?.state;
  if (!st || st === 'unavailable' || st === 'unknown') return false;
  if (ON_PLAIN.has(d)) return st === 'on';
  if (d === 'climate' || d === 'water_heater') return st !== 'off';
  return !!ON_WORDS[d]?.includes(st);
}
/** Since when (seconds) a device counts as new on this display: when it was last marked seen, or FIND_NEW_DAYS ago. */
export const newSince = (p, now = Date.now()) => p?.findSeen || Math.floor(now / 1000) - FIND_NEW_DAYS * 86400;
/** Whether a filter is on: {kinds: [kind names], on, fresh}. */
export const filterOn = f => !!(f && (f.kinds?.length || f.on || f.fresh));

/**
 * The test each entity passes for Find a Device's filters (item 121). Kinds go by kindName, so Sensor covers both kinds of sensor.
 * New is known only for devices: Home Assistant dates each device it adds (devices from before 2024 have 0), not entities without one.
 */
export function findFilter(ctx, f) {
  if (!filterOn(f)) return null;
  const since = newSince(ctx.p, ctx.now), devs = f.fresh ? new Map((ctx.devices || []).map(d => [d.id, d])) : null, kinds = f.kinds?.length ? new Set(f.kinds) : null;
  return id => (!kinds || kinds.has(kindName(id.split('.')[0]))) && (!f.on || isOnNow(id, ctx.states[id]))
    && (!f.fresh || (devs.get(ctx.registry.get(id)?.device_id)?.created_at || 0) > since);
}

/**
 * The kinds this house has, for the filter chips: [{name, n}], controls first. Only kinds PG Dash shows (the rest are still found by
 * searching), so the row stays short; settings and diagnostic entities aren't counted.
 */
export function findKinds(ctx) {
  const n = new Map();
  for (const id of Object.keys(ctx.states)) {
    const reg = ctx.registry.get(id) || {}, d = id.split('.')[0];
    if (reg.entity_category || reg.hidden || !SUPPORTED.has(d)) continue;
    const k = kindName(d);
    if (!n.has(k)) n.set(k, {name: k, n: 0, rank: KIND_INFO[d]?.[1] ?? 8});
    n.get(k).n++;
  }
  return [...n.values()].sort((a, b) => a.rank - b.rank || b.n - a.n).map(({name, n}) => ({name, n}));
}

/** How many devices with something in Home Assistant now were added since this display last looked. */
export function newDeviceCount(ctx) {
  const since = newSince(ctx.p, ctx.now), fresh = new Set((ctx.devices || []).filter(d => (d.created_at || 0) > since).map(d => d.id)), seen = new Set();
  if (!fresh.size) return 0;
  for (const id of Object.keys(ctx.states)) { const d = ctx.registry.get(id)?.device_id; if (d && fresh.has(d)) seen.add(d); }
  return seen.size;
}

/**
 * Devices matching a search, each with its entities: [{key, name, room, items: [{id, name, domain, kind, minor}]}]. A match on the device's own
 * name (or its room, maker or model) brings all of its entities, controls first; otherwise only the entities that match.
 * With no query, the controls this display could show and doesn't, so what's missing is there without typing.
 */
export function findDevices(ctx, query, {limit = 60, f = null} = {}) {
  const {m, states, registry, devices} = ctx, words = tidyWords(query || '').split(/\s+/).filter(Boolean), pass = findFilter(ctx, f);
  const byId = new Map((devices || []).map(d => [d.id, d])), groups = new Map();
  for (const [id, s] of Object.entries(states)) {
    const reg = registry.get(id) || {}, dev = byId.get(reg.device_id), domain = id.split('.')[0], name = String(s.attributes?.friendly_name || id);
    const area = (ctx.areas || []).find(a => a.area_id === (reg.area_id || dev?.area_id))?.name || '', alias = ctx.p.aliases?.[id] || '';
    const own = tidyWords(`${name} ${alias} ${id} ${kindName(domain)} ${s.attributes?.device_class || ''}`), around = tidyWords(`${dev?.name || ''} ${dev?.manufacturer || ''} ${dev?.model || ''} ${area}`);
    const minor = !!(reg.entity_category || reg.hidden);
    if (pass && !pass(id)) continue;
    if (words.length) { if (!words.every(w => own.includes(w) || around.includes(w))) continue; }
    else if (pass) { if (minor) continue; }   // filtered with nothing typed: everything that matches, on this display or not
    else if (minor || m.vehicles?.[id] || !['light', 'switch', 'fan', 'cover', 'lock', 'climate'].includes(domain) || !['add', 'off'].includes(whereIs(ctx, id).state)) continue;
    const key = dev ? dev.id : id;
    if (!groups.has(key)) groups.set(key, {key, name: dev?.name || alias || name, room: area, items: []});
    groups.get(key).items.push({id, name: alias || name, domain, kind: kindName(domain), minor});
  }
  const rank = i => (i.minor ? 20 : 0) + (KIND_INFO[i.domain]?.[1] ?? 8);
  const list = [...groups.values()];
  for (const g of list) g.items.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  const q = words.join(' '), starts = g => (tidyWords(g.name).startsWith(q) ? 0 : 1);
  list.sort((a, b) => starts(a) - starts(b) || rank(a.items[0]) - rank(b.items[0]) || a.name.localeCompare(b.name));
  // Long lists stop at `limit` rows, and the rest are counted, so typing stays quick on a slow tablet.
  const out = [];
  let rows = 0, total = 0;
  for (const g of list) { total += g.items.length; if (rows < limit) { out.push({...g, items: g.items.slice(0, limit - rows)}); rows += Math.min(g.items.length, limit - rows); } }
  return {groups: out, rows, total};
}

/**
 * Browse everything without searching (GitHub #4, 3.0): every entity, by room or by kind, as [{key, name, ids}], largest kinds of
 * thing first within a group. Settings and diagnostic entities (entity_category or hidden) are left out unless `minor`;
 * `skipped` counts them. Only ids, so a home with thousands of entities stays quick; rows are drawn only for an opened group.
 */
export function browseGroups(ctx, by = 'room', {minor = false, f = null} = {}) {
  const {states, registry, devices} = ctx, pass = findFilter(ctx, f), byId = new Map((devices || []).map(d => [d.id, d])), areas = new Map((ctx.areas || []).map(a => [a.area_id, a.name]));
  const groups = new Map();
  let skipped = 0;
  for (const id of Object.keys(states)) {
    if (pass && !pass(id)) continue;
    const reg = registry.get(id) || {};
    if (!minor && (reg.entity_category || reg.hidden)) { skipped++; continue; }
    const domain = id.split('.')[0];
    const [key, name] = by === 'kind' ? [kindName(domain), kindName(domain)] : (k => [k || '~', areas.get(k) || 'No room'])(reg.area_id || byId.get(reg.device_id)?.area_id);
    if (!groups.has(key)) groups.set(key, {key, name, ids: []});
    groups.get(key).ids.push(id);
  }
  const label = id => String(ctx.p?.aliases?.[id] || states[id]?.attributes?.friendly_name || id);
  const rank = id => KIND_INFO[id.split('.')[0]]?.[1] ?? 8;
  const list = [...groups.values()].sort((a, b) => (a.key === '~') - (b.key === '~') || a.name.localeCompare(b.name));
  for (const g of list) g.ids.sort((a, b) => (by === 'kind' ? 0 : rank(a) - rank(b)) || label(a).localeCompare(label(b)));
  return {groups: list, skipped};
}

/** What a door or window sensor can be on, as people read it: [name, what it means here, icon]. */
/** The Security section each kind of contact is listed in, as its heading says. */
export const CONTACT_SECTIONS = {outside: 'Outside doors & windows', window: 'Outside doors & windows', inside: 'Inside doors', none: 'nothing (left out of Security)'};
export const CONTACT_WORDS = {outside: ['Outside door', 'A way into the house. It shows in red while it’s open, and raises an alert after 10 minutes.', 'door'], window: ['Window', 'Listed with the outside doors, with the same alert after 10 minutes open.', 'window'],
  inside: ['Inside door', 'Shows whether it’s open. Never an alert.', 'dooropen'], none: ['Not part of the house', 'A cabinet, a mailbox or a fridge. Left out of Security and alerts.', 'eyeoff']};

/** The door and window sensors to list in Settings → Security: one per door, and every one that was set by hand. */
export function contactList(m) {
  const shown = new Set(m.openings), seen = new Set(), out = [];
  const lead = c => (c.set ? 0 : shown.has(c.id) ? 1 : 2);
  for (const c of [...(m.contacts || [])].sort((a, b) => lead(a) - lead(b))) {
    const k = c.device ? `${c.device}` : c.id;
    if (!c.set && seen.has(k) && !shown.has(c.id)) continue;
    seen.add(k); out.push(c);
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
