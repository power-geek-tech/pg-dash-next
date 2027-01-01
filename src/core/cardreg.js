// Every feature is a card (3.0): the one register Tiles is built from. The Add panel, its search, Home Page settings, the sizes a tile can
// take, its menus and the starting points all read this list, and there is no second list of cards anywhere. No DOM here: each kind's
// picture is drawn by TILE_VIEWS in src/ui/tiles.js, under the same id. test/tiles-cards.test.js fails the build when a page, a Home card or
// a device domain has no card, when a kind has no picture for one of its sizes, or when it names a popup or an action that doesn't exist.
import {hasService} from './profiles.js';
import {choresListId} from './family.js';
import {packTiles, tileClass} from './tiles.js';
import {homeSpace, spaceKey, roomOf} from './spaces.js';
import {shownGames} from './sports.js';
import {energyParts} from './energy.js';
import {haKey, haConfig, haCardName, haCardOf, homeHaCards} from './hacards.js';
import {RR, roomReadings} from './roomclimate.js';

/** The groups of the Add panel, in its order. */
export const CARD_KINDS = ['House', 'Weather & climate', 'Sensors', 'Lights, fans, shades', 'Scenes', 'Scripts', 'Automations', 'Helpers', 'Media Players', 'Cameras', 'Doors & security', 'Vehicles', 'Appliances & plugs', 'Rooms', 'People', 'Calendar & to-dos', 'Sports', 'Other'];

const ents = (m, f) => Object.values(m.entities).filter(f).sort((a, b) => a.name.localeCompare(b.name));
const one = (id, name, sub = '') => [{id, name, sub}];
const ofKind = k => e => e.kind === k;
const roomName = (m, e) => m.rooms[e?.room]?.name || '';
const thing = m => e => ({id: e.id, name: e.fullName || e.name, sub: roomName(m, e)});
/** What each helper is called, in the Add panel and its popup. */
export const HELPER_WORDS = {input_number: 'Number', input_select: 'Choice list', counter: 'Counter', input_text: 'Text', input_datetime: 'Date and time'};
const runnable = d => e => e.kind === 'action' && e.domain === d;
/** A scene, script or automation in the Add panel: its kind first in the line under it, so a search for the word finds it. */
const runItem = (m, what) => e => ({id: e.id, name: e.fullName || e.name, sub: [what, roomName(m, e)].filter(Boolean).join(' · ')});
const shade = e => e.kind === 'cover' && !e.access, gate = e => e.kind === 'cover' && !!e.access;

/**
 * Each kind of card. `sizes` are the sizes it can take (s 1×1, w 2×1, l 2×2), or a function of the item and ctx. `items(ctx)` gives one card
 * per real thing; `available(ctx)` leaves out what the house doesn't have and the pages this display switched off. `open` is the action its
 * tap runs (index.js `_act`), or 'toggle' for what acts at once; `menu` is the press-and-hold popup it opens (a sheet type in index.js).
 * `match(id)` says whether a card id on a screen is one of this kind's.
 */
export const CARD_REG = [
  {id: 'clock', name: 'Clock', icon: 'clock', sizes: 'swl', kind: 'House', open: 'clock-tools', menu: 'tile-card', match: id => id === 'clock', items: () => one('clock', 'Clock', 'Time, timers and what’s running')},
  {id: 'status', name: 'Around the house', icon: 'home', sizes: 'wl', kind: 'House', open: 'house-sheet', menu: 'tile-card', match: id => id === 'status', items: () => one('status', 'Around the house', 'What needs attention, lights on, what’s playing')},
  {id: 'sc', name: 'Favorites', icon: 'grid', sizes: 'wl', kind: 'House', open: 'tiles-open', menu: 'tile-card', match: id => id === 'sc', available: ({p}) => p.shortcuts.length > 0, items: () => one('sc', 'Shortcuts', 'Scripts, scenes and more')},
  {id: 'energy', name: 'Energy', icon: 'bolt', sizes: 'swl', kind: 'House', open: 'tiles-open', menu: 'tile-card', match: id => id === 'energy', available: ({p, energy, states}) => !!energyParts(p.energy ? p : {...p, energy: 'auto'}, energy?.rates, states), items: () => one('energy', 'Energy', 'Power now and the last six hours')},
  // Announcements (3.2.0): the saved speaker groups to pick from and Announce, for displays with HA-nnounce and the page on.
  {id: 'announce', name: 'Announcements', icon: 'megaphone', sizes: 'swl', kind: 'House', open: 'nav', page: 'announce', menu: 'tile-card', match: id => id === 'announce', available: ({p, annInstalled}) => !!annInstalled && hasService(p, 'announce'), items: () => one('announce', 'Announcements', 'Speaker groups and Announce')},
  {id: 'timers', name: 'Timers', icon: 'clock', sizes: 'sw', kind: 'House', open: 'timer-open', menu: 'tile-card', match: id => id === 'timers', items: () => one('timers', 'Timers', 'Start one with a tap')},
  {id: 'weather', name: 'Outside', icon: 'cloudsun', sizes: 'swl', kind: 'Weather & climate', open: 'weather', menu: 'source', match: id => id === 'weather', available: ({m}) => m.weather.length > 0, items: () => one('weather', 'Outside', 'Temperature, high and low')},
  {id: 'climate', name: 'Thermostat', icon: 'thermo', sizes: 'sw', kind: 'Weather & climate', open: 'tiles-open', menu: 'item', match: id => id.startsWith('climate.'), items: ({m}) => ents(m, ofKind('climate')).map(thing(m))},
  {id: 'reading', name: 'Room reading', icon: 'thermo', sizes: 'sw', kind: 'Weather & climate', open: 'tiles-open', menu: 'item', match: (id, m) => !!(m?.sensors?.[id] || m?.readings?.[id]),
    items: ({m}) => [...Object.values(m.sensors || {}).filter(s => !s.left), ...Object.values(m.readings || {})].map(s => ({id: s.id, name: s.name, sub: roomName(m, s)})).sort((a, b) => a.name.localeCompare(b.name))},
  // Any sensor (3.13.0, item 167): its value as Home Assistant reports it; a tap opens its popup in Home Assistant, with its history.
  // After Room reading, so a room's temperature or humidity sensor stays a Room reading.
  {id: 'sensor', name: 'Sensor', icon: 'gauge', sizes: 'sw', kind: 'Sensors', open: 'tiles-open', menu: 'tile-card', match: (id, m) => !m?.entities?.[id] && !!m?.sensorItem?.(id),
    items: ({m}) => (m.sensorList?.() || []).filter(s => !(m.entities[s.id] || m.sensors?.[s.id] || m.readings?.[s.id])).map(s => ({id: s.id, name: s.fullName, sub: [m.rooms[s.room]?.name, s.text].filter(Boolean).join(' · ')}))},
  // Room climate (3.7.0, item 109): one room's picture and its readings; its hold menu shows or hides each one on this display.
  {id: 'roomclimate', name: 'Room climate', icon: 'thermo', sizes: 'swl', kind: 'Weather & climate', open: 'tiles-open', menu: 'tile-card', match: id => id.startsWith(RR),
    items: ({m}) => Object.values(m.rooms).filter(r => roomReadings(m, r.id).length).sort((a, b) => a.name.localeCompare(b.name)).map(r => ({id: `${RR}${r.id}`, name: r.name, sub: `Room climate · ${roomReadings(m, r.id).map(x => x.name).join(', ')}`}))},
  {id: 'light', name: 'Light', icon: 'bulb', sizes: 'sw', kind: 'Lights, fans, shades', open: 'toggle', menu: 'light', match: id => id.startsWith('light.'), items: ({m}) => ents(m, ofKind('light')).map(thing(m))},
  {id: 'fan', name: 'Fan', icon: 'fan', sizes: 's', kind: 'Lights, fans, shades', open: 'toggle', menu: 'fan', match: (id, m) => m?.entities[id]?.kind === 'fan', items: ({m}) => ents(m, ofKind('fan')).map(thing(m))},
  {id: 'shade', name: 'Shade', icon: 'shade', sizes: 's', kind: 'Lights, fans, shades', open: 'toggle', menu: 'cover', match: (id, m) => !!m?.entities[id] && shade(m.entities[id]), items: ({m}) => ents(m, shade).map(thing(m))},
  {id: 'lights-on', name: 'Lights on', icon: 'bulb', sizes: 's', kind: 'Lights, fans, shades', open: 'tiles-open', menu: 'tile-card', match: id => id === 'lights-on', available: ({m}) => ents(m, ofKind('light')).length > 0, items: () => one('lights-on', 'Lights on', 'How many, and All off')},
  // A scene or script runs at a tap and draws its own icon large behind its name; an automation switches on or off at a tap (3.0).
  {id: 'scene', name: 'Scene', icon: 'sparkles', sizes: 'sw', kind: 'Scenes', open: 'run', menu: 'item', match: id => id.startsWith('scene.'), items: ({m}) => ents(m, runnable('scene')).map(runItem(m, 'Scene'))},
  {id: 'script', name: 'Script', icon: 'sparkle', sizes: 'sw', kind: 'Scripts', open: 'run', menu: 'item', match: id => id.startsWith('script.'), items: ({m}) => ents(m, runnable('script')).map(runItem(m, 'Script'))},
  {id: 'automation', name: 'Automation', icon: 'repeat', sizes: 's', kind: 'Automations', open: 'toggle', menu: 'item', match: id => id.startsWith('automation.'), items: ({m}) => ents(m, ofKind('automation')).map(runItem(m, 'Automation'))},
  // Helpers (3.0): a toggle switches and a button presses at a tap; a number, choice list, counter, text or date opens its popup.
  {id: 'helper-toggle', name: 'Toggle', icon: 'power', sizes: 's', kind: 'Helpers', open: 'toggle', menu: 'item', match: id => id.startsWith('input_boolean.'), items: ({m}) => ents(m, e => e.domain === 'input_boolean').map(runItem(m, 'Toggle helper'))},
  {id: 'helper-button', name: 'Button', icon: 'power', sizes: 's', kind: 'Helpers', open: 'run', menu: 'item', match: id => id.startsWith('input_button.'), items: ({m}) => ents(m, e => e.domain === 'input_button').map(runItem(m, 'Button helper'))},
  {id: 'helper', name: 'Number, list, counter, text or date', icon: 'gauge', sizes: 'sw', kind: 'Helpers', open: 'tiles-open', menu: 'item', match: (id, m) => m?.entities[id]?.kind === 'helper',
    items: ({m}) => ents(m, ofKind('helper')).map(e => runItem(m, `${HELPER_WORDS[e.domain]} helper`)(e))},
  {id: 'player', name: 'Media Player', icon: 'speaker', sizes: 'swl', kind: 'Media Players', open: 'player-open', menu: 'item', match: id => id.startsWith('media_player.'), items: ({m}) => m.players.map(id => m.entities[id]).filter(Boolean).map(thing(m))},
  {id: 'camera', name: 'Camera', icon: 'camera', sizes: 'swl', kind: 'Cameras', open: 'cam-open', menu: 'item', match: id => id.startsWith('camera.'), available: ({p}) => hasService(p, 'security'), items: ({m}) => m.cameras.map(id => m.entities[id]).filter(Boolean).map(thing(m))},
  {id: 'locks', name: 'Locks', icon: 'lock', sizes: 'sw', kind: 'Doors & security', open: 'tiles-open', menu: 'tile-card', match: id => id === 'locks', available: ({m}) => ents(m, ofKind('lock')).length > 0, items: () => one('locks', 'Locks', 'Every lock, worst first')},
  {id: 'lock', name: 'Lock', icon: 'lock', sizes: 's', kind: 'Doors & security', open: 'lock', menu: 'item', match: id => id.startsWith('lock.'), items: ({m}) => ents(m, ofKind('lock')).map(thing(m))},
  {id: 'gate', name: 'Garage door or gate', icon: 'garage', sizes: 's', kind: 'Doors & security', open: 'toggle', menu: 'item', match: (id, m) => !!m?.entities[id] && gate(m.entities[id]), items: ({m}) => ents(m, gate).map(thing(m))},
  {id: 'doors', name: 'Doors & windows', icon: 'door', sizes: 'sw', kind: 'Doors & security', open: 'tiles-open', menu: 'tile-card', match: id => id === 'doors', available: ({m}) => ents(m, ofKind('opening')).length > 0, items: () => one('doors', 'Doors & windows', 'Open ones first')},
  {id: 'opening', name: 'Door or window', icon: 'door', sizes: 's', kind: 'Doors & security', open: 'state-history', menu: 'item', match: (id, m) => m?.entities[id]?.kind === 'opening', items: ({m}) => ents(m, ofKind('opening')).map(thing(m))},
  {id: 'safety', name: 'Smoke & leaks', icon: 'droplet', sizes: 's', kind: 'Doors & security', open: 'tiles-open', menu: 'tile-card', match: id => id === 'safety', available: ({m}) => ents(m, ofKind('safety')).length > 0, items: () => one('safety', 'Smoke & leaks', 'Alarms first')},
  {id: 'alarm', name: 'Alarm', icon: 'shield', sizes: 'sw', kind: 'Doors & security', open: 'tiles-open', menu: 'item', match: id => id.startsWith('alarm_control_panel.'), items: ({m}) => ents(m, ofKind('alarm')).map(thing(m))},
  {id: 'car', name: 'Car', icon: 'car', sizes: 'swl', kind: 'Vehicles', open: 'tiles-open', menu: 'car-menu', match: id => id.startsWith('car.'), available: ({p}) => hasService(p, 'vehicles'), items: ({m}) => (m.cars || []).map(c => ({id: `car.${c.id}`, name: c.name, sub: [c.make, c.model].filter(Boolean).join(' ')}))},
  {id: 'appliance', name: 'Washer, dryer or dishwasher', icon: 'washer', sizes: 'sw', kind: 'Appliances & plugs', open: 'tiles-open', menu: 'tile-card', match: id => id.startsWith('wash.'), items: ({m}) => (m.laundry || []).map(a => ({id: `wash.${a.id}`, name: a.name, sub: a.label}))},
  // Item 164: a humidifier, dehumidifier or robot vacuum; a tap opens its popup.
  {id: 'airvac', name: 'Humidifier or vacuum', icon: 'droplet', sizes: 's', kind: 'Appliances & plugs', open: 'airvac', menu: 'item', match: (id, m) => ['humidifier', 'vacuum'].includes(m?.entities[id]?.kind), items: ({m}) => ents(m, e => e.kind === 'humidifier' || e.kind === 'vacuum').map(thing(m))},
  {id: 'switch', name: 'Switch or plug', icon: 'plug', sizes: 's', kind: 'Appliances & plugs', open: 'toggle', menu: 'item', match: (id, m) => m?.entities[id]?.kind === 'switch', items: ({m}) => ents(m, ofKind('switch')).map(thing(m))},
  {id: 'room', name: 'Room', icon: 'sofa', sizes: (id, ctx) => (id === homeRoomCard(ctx) ? 'wl' : 'sw'), kind: 'Rooms', open: 'open-room', menu: 'item', match: id => id.startsWith('area.') || id.startsWith('pg~'),
    items: ctx => { const s = homeSpace(ctx); return [...(s ? [{id: spaceKey(s), name: roomOf(ctx, spaceKey(s)).name, sub: 'Custom Home room'}] : []), ...Object.values(ctx.m.rooms).sort((a, b) => a.name.localeCompare(b.name)).map(r => ({id: `area.${r.id}`, name: r.name, sub: r.id === ctx.p.room ? 'Home room' : ''}))]; }},
  {id: 'people', name: 'Family', icon: 'people', sizes: 'swl', kind: 'People', open: 'tiles-open', menu: 'tile-card', match: id => id === 'people', available: ({m}) => m.people.length > 0, items: () => one('people', 'Family', 'Who’s home')},
  // Family on Home (3.2.0): Find rings a person's phone at a tap (Ring device), or one particular phone of theirs; chores is today's board.
  {id: 'find', name: 'Find a phone', icon: 'phone', sizes: 'sw', kind: 'People', open: 'ring-go', menu: 'tile-card', match: id => id.startsWith('find~'), available: ({m, ringFor}) => !!ringFor && m.people.length > 0,
    items: ({m, ringFor}) => m.people.flatMap(x => { const r = ringFor(x.id), first = x.name.split(' ')[0]; if (!r?.can || !r.list.length) return [];
      return [{id: `find~${x.id}`, name: `Find ${first}`, sub: `Rings ${r.pick?.name || 'their phone'}`}, ...(r.list.length > 1 ? r.list.map(d => ({id: `find~${x.id}~${d.service}`, name: `Ring ${d.name}`, sub: x.name})) : [])]; })},
  {id: 'chores', name: 'Today’s chores', icon: 'tasks', sizes: 'wl', kind: 'Calendar & to-dos', open: 'nav', page: 'tasks', menu: 'tile-card', match: id => id === 'chores', available: ({m, p}) => hasService(p, 'tasks') && !!choresListId(m, p), items: () => one('chores', 'Today’s chores', 'Who does what today, ticked off here')},
  {id: 'comings', name: 'Who came and went', icon: 'people', sizes: 'wl', kind: 'People', open: 'nav', page: 'tasks', menu: 'tile-card', match: id => id === 'comings', available: ({m}) => m.people.length > 0, items: () => one('comings', 'Who came and went', 'Arrivals and departures today')},
  {id: 'message', name: 'Message the family', icon: 'talk', sizes: 'wl', kind: 'People', open: 'nav', page: 'tasks', menu: 'tile-card', match: id => id === 'message', available: ({m, ringFor}) => !!ringFor && m.people.some(x => (r => r?.can && r.list.length)(ringFor(x.id))), items: () => one('message', 'Message the family', 'A note to their phones')},
  {id: 'today', name: 'Today for one person', icon: 'calendar', sizes: 'wl', kind: 'People', open: 'person', menu: 'tile-card', match: id => id.startsWith('today~'), items: ({m}) => m.people.map(x => ({id: `today~${x.id}`, name: `Today for ${x.name.split(' ')[0]}`, sub: 'Their events and chores'}))},
  {id: 'person', name: 'Person', icon: 'people', sizes: 'sw', kind: 'People', open: 'person', menu: 'item', match: id => id.startsWith('person.'), items: ({m}) => m.people.map(x => ({id: x.id, name: x.name, sub: x.label || ''}))},
  {id: 'agenda', name: 'Calendar', icon: 'calendar', sizes: 'swl', kind: 'Calendar & to-dos', open: 'tiles-open', menu: 'tile-card', match: id => id === 'agenda', available: ({m, p}) => hasService(p, 'calendar') && m.calendars.length > 0, items: () => one('agenda', 'Calendar', 'The next events')},
  {id: 'month', name: 'Month', icon: 'calendar', sizes: 'l', kind: 'Calendar & to-dos', open: 'nav', page: 'calendar', menu: 'tile-card', match: id => id === 'month', available: ({m, p}) => hasService(p, 'calendar') && m.calendars.length > 0, items: () => one('month', 'Month', 'This month, with its events')},
  {id: 'quickadd', name: 'Quick add to a list', icon: 'plus', sizes: 'wl', kind: 'Calendar & to-dos', open: 'nav', page: 'tasks', menu: 'tile-card', match: id => id.startsWith('add~'), available: ({p}) => hasService(p, 'tasks'), items: ({m}) => ents(m, e => e.kind === 'todo' && e.features & 1).map(e => ({id: `add~${e.id}`, name: `Add to ${e.fullName || e.name}`, sub: 'Type and add, in one step'}))},
  {id: 'todo', name: 'To-do list', icon: 'tasks', sizes: 'swl', kind: 'Calendar & to-dos', open: 'nav', page: 'tasks', menu: 'item', match: id => id.startsWith('todo.'), available: ({p}) => hasService(p, 'tasks'), items: ({m}) => ents(m, ofKind('todo')).map(thing(m))},
  {id: 'sports', name: 'All games', icon: 'trophy', sizes: 'sw', kind: 'Sports', open: 'team-open', menu: 'tile-card', match: id => id === 'sports', available: ({p, states, now}) => hasService(p, 'sports') && shownGames(states, p, now || new Date()).length > 0, items: () => one('sports', 'All games', 'Live scores first')},
  {id: 'team', name: 'Team', icon: 'trophy', sizes: 'sw', kind: 'Sports', open: 'team-open', menu: 'team-menu', match: id => id.startsWith('team:'), available: ({p}) => hasService(p, 'sports'),
    items: ({states, p, now}) => shownGames(states, p, now || new Date()).map(g => ({id: `team:${g.id}`, name: p.aliases?.[g.id] || (g.kind === 'show' ? g.team.name : g.team.name || g.team.abbr), sub: g.kind === 'show' ? 'Wrestling' : g.league || ''}))},
  // A Lovelace card the user wrote in YAML (3.1.0): its id is ha~<id>. A tap is the card's own; its menu has Edit (`open`). The Add
  // panel's *New Home Assistant card* isn't one of these: tileAddList() puts it first in Other.
  {id: 'hacard', name: 'Home Assistant card', icon: 'layout', sizes: 'swl', kind: 'Other', open: 'hacard-edit', menu: 'tile-card', match: id => id.startsWith('ha~'),
    items: ({p}) => homeHaCards(p).map(c => ({id: haKey(c.id), name: haCardName(c, haConfig(c.yaml).config), sub: 'Home Assistant card'}))},
];
/** Anything else that can be switched or read: name, state, a tap only where that's safe, and a hold for its menu. */
export const PLAIN_CARD = {id: 'plain', name: 'Device', icon: 'power', sizes: 's', kind: 'Appliances & plugs', open: 'state-history', menu: 'item', match: () => true, items: () => []};

/** The Home cards Classic has, and the Tiles card each becomes. Weather & climate is two cards here, Outside and a thermostat. */
export const HOME_CARD_TILES = {clock: 'clock', glance: 'weather', agenda: 'agenda', people: 'people', room: 'room', status: 'status', energy: 'energy', shades: 'shade', media: 'player', camera: 'camera', sports: 'sports', sc: 'sc', hacards: 'hacard', chores: 'chores', todo: 'todo'};
/** The pages, and the Tiles card that brings each to Home. */
export const PAGE_TILES = {home: 'clock', rooms: 'room', climate: 'climate', weather: 'weather', covers: 'shade', media: 'player', security: 'locks', calendar: 'agenda', tasks: 'todo', vehicles: 'car', sports: 'team', announce: 'player', alerts: 'status'};   // Announcements: the speakers' card, until it has a tile of its own

/** The kind a card id on a screen is: its register entry, the plain card for any other entity, or null for something unknown. */
export function cardOf(id, m) {
  return CARD_REG.find(c => c.match(id, m)) || (m?.entities?.[id] ? PLAIN_CARD : null);
}
export const cardById = id => CARD_REG.find(c => c.id === id) || (id === 'plain' ? PLAIN_CARD : null);
/** The sizes one card can take, as a string of s, w and l. */
export const cardSizes = (c, id, ctx) => (typeof c.sizes === 'function' ? c.sizes(id, ctx) : c.sizes);
export const kindShows = (c, ctx) => !c.available || !!c.available(ctx);

/** A kind that is one card (Clock, Family), not one per thing. */
export const isSingle = c => c !== PLAIN_CARD && c.items.length === 0;

/** Does the card still have something to draw? A saved one whose device or integration is gone is kept, and draws nothing. */
export function cardExists(id, ctx) {
  const c = cardOf(id, ctx.m);
  if (!c) return false;
  if (!kindShows(c, ctx)) return false;
  if (c.id === 'room') return id.startsWith('pg~') ? !!homeSpace(ctx) && spaceKey(homeSpace(ctx)) === id : !!ctx.m.rooms[id.slice(5)];
  if (c.id === 'car') return (ctx.m.cars || []).some(x => `car.${x.id}` === id);
  if (c.id === 'appliance') return (ctx.m.laundry || []).some(a => `wash.${a.id}` === id);
  if (c.id === 'team') return c.items(ctx).some(x => x.id === id);
  if (c.id === 'reading') return !!(ctx.m.sensors?.[id] || ctx.m.readings?.[id]);
  if (c.id === 'sensor') return !ctx.m.entities[id] && !!ctx.m.sensorItem?.(id);
  if (c.id === 'roomclimate') return roomReadings(ctx.m, id.slice(RR.length)).length > 0;
  if (c.id === 'person') return ctx.m.people.some(x => x.id === id);
  if (c.id === 'today') return ctx.m.people.some(x => `today~${x.id}` === id);
  if (c.id === 'quickadd') return !!ctx.m.entities[id.slice(4)];
  if (c.id === 'find') { const [, pid, svc] = id.split('~'), r = ctx.m.people.some(x => x.id === pid) && ctx.ringFor?.(pid); return !!r && (!svc || r.list.some(d => d.service === svc)); }
  if (c.id === 'hacard') return !!haCardOf(ctx.p, id);
  if (isSingle(c)) return true;
  return !!ctx.m.entities[id];
}

/** What the Add panel lists: each kind the house has, with its cards. */
export function addChoices(ctx) {
  return CARD_KINDS.map(kind => ({kind, cards: CARD_REG.filter(c => c.kind === kind && kindShows(c, ctx)).flatMap(c => c.items(ctx).map(x => ({...x, card: c.id, icon: c.icon, sizes: cardSizes(c, x.id, ctx)})))}))
    .filter(g => g.cards.length);
}

/** The Add panel's groups with *New Home Assistant card* first in Other (made then if this display has none yet). */
export function withHaNew(groups) {
  const add = {id: 'ha~new', name: 'New Home Assistant card', sub: 'Any Lovelace card, in YAML', card: 'hacard', icon: 'layout', sizes: 'swl'};
  const other = groups.find(g => g.kind === 'Other');
  return other ? groups.map(g => (g === other ? {...g, cards: [add, ...g.cards]} : g)) : [...groups, {kind: 'Other', cards: [add]}];
}

/** The id of the room card that's this display's Home room (a real room, or its Custom Home room). */
export function homeRoomCard(ctx) {
  if (ctx?.m?.rooms?.[ctx.p?.room]) return `area.${ctx.p.room}`;
  const s = ctx?.m && homeSpace(ctx);
  return s ? spaceKey(s) : null;
}

/**
 * The starting points, built from the real house: Main, then (with Three screens) the Home room's devices and the house. Each part names
 * what it wants; whatever the house lacks is left out, so a screen never fills with things that don't exist. Bigger classes start with
 * more. Nothing in a starting point is marked Always show, so an open door may borrow its last small place;
 * a card someone adds is.
 */
const STARTS = {
  s: [['Main', 'clock:l weather climate agenda:w player player2 sports people'], ['room', 'room:l devices:6 player:w'], ['House', 'camera:l car:w locks gate car2 camera2 lights-on people']],
  m: [['Main', 'clock:l weather climate agenda:w player player2 sports people camera:w lights-on locks'], ['room', 'room:l devices:6 player:w sc:w status:w'], ['House', 'camera:l car:l camera2:w car2:w locks gate energy:w']],
  l: [['Main', 'clock:l camera:l agenda:l player:w weather:w climate lights-on player2 sports people locks energy:w'], ['room', 'room:l player:l energy:l devices:6 climate player2 sc:w status:w'], ['House', 'camera:l camera2:l car:l locks lights-on gate camera3 car2:w energy:w doors todo:w']],
  xl: [['Main', 'clock:l camera:l agenda:l player:w weather:w climate lights-on player2 sports people locks room:l energy:w gate car todo:w status:w'], ['room', 'room:l player:l energy:l devices:6 climate player2 sc:w status:w agenda:w todo:w'], ['House', 'camera:l camera2:l camera3:l car:l car2:w energy:w todo:w locks lights-on gate alarm doors safety']],
};
const ONE = {s: 'clock:l weather climate agenda:w player player2 lights-on locks'};

export function startScreens(ctx, how, cls, grid) {
  const {m} = ctx, home = homeRoomCard(ctx), have = id => !!id && cardExists(id, ctx);
  const nth = (list, n) => list[n - 1] || null;
  const players = m.players.filter(id => m.entities[id]), cams = m.cameras.filter(id => m.entities[id]?.available), cars = (m.cars || []).map(c => `car.${c.id}`);
  const homeDevs = home ? roomDevices(ctx, home) : [];
  const want = (token, used) => {
    const [name, size = 's'] = token.split(':'), [, base, n] = name.match(/^([a-z-]+?)(\d*)$/), k = +n || 1;
    if (base === 'devices') return homeDevs.filter(id => !used.has(id)).slice(0, +size || 6).map(id => [id, 's']);
    const id = base === 'room' ? home : base === 'player' ? nth(players, k) : base === 'camera' ? nth(cams, k) : base === 'car' ? nth(cars, k)
      : base === 'climate' ? nth(ents(m, ofKind('climate')).map(e => e.id), k) : base === 'gate' ? nth(ents(m, gate).map(e => e.id), k)
      : base === 'alarm' ? nth(ents(m, ofKind('alarm')).map(e => e.id), k) : base === 'todo' ? nth(ents(m, ofKind('todo')).map(e => e.id), k) : base;
    return have(id) && !used.has(id) ? [[id, size]] : [];
  };
  const fill = tileClass(grid.cells);   // the recipe for the places this Tile size gives, so Standard and Compact start full
  const recipe = how === 'one' ? [['Main', ONE[fill] || STARTS[fill][0][1]]] : STARTS[fill] || STARTS.s;
  const out = [];
  for (const [i, [label, text]] of recipe.entries()) {
    if (label === 'room' && !home) continue;
    const used = new Set(), items = [];
    for (const t of text.split(' ')) for (const [id, size] of want(t, used)) {
      const c = cardOf(id, m), sz = cardSizes(c, id, ctx).includes(size) ? size : cardSizes(c, id, ctx)[0];
      if (grid && !packTiles([...items.map(x => [x.card, x.size]), [id, sz]], grid)) continue;
      used.add(id); items.push({card: id, size: sz});
    }
    if (items.length || !i) out.push({id: `s${out.length + 1}`, name: label === 'room' ? roomOf(ctx, home.startsWith('area.') ? home.slice(5) : home)?.name || 'Room' : label, items});
  }
  return out;
}

/** The Home room's lights, fans, shades and switches, as Classic's room card lists them (its order and hiding), for the room's screen. */
function roomDevices({m, p}, home) {
  const R = roomOf({m, p}, home.startsWith('area.') ? home.slice(5) : home);
  if (!R) return [];
  return [...(R.items || []), ...(R.lights || []), ...(R.fans || []), ...(R.covers || [])].filter((id, i, a) => m.entities[id] && a.indexOf(id) === i && !(m.entities[id].kind === 'cover' && m.entities[id].access));
}
