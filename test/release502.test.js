// 5.0.2: the Timer popup remembers the last timer picked (#83); a Room tile's line says an opening's own name, and the list it opens
// puts the room's own first (#77); a tile moves by a tap on an empty spot in the tile menu's screen picture (#82).
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {idleHelpers, timerTarget, timerHelperPick} from '../src/core/timers.js';
import {displayName, stripArea} from '../src/core/names.js';
import {roomStatus} from '../src/ui/rooms.js';
import {tilePopSheet} from '../src/ui/tiles.js';
import {timerSheet} from '../src/ui/timers.js';

const timers = {
  'timer.kitchen': {state: 'idle', attributes: {friendly_name: 'Kitchen'}},
  'timer.pasta': {state: 'idle', attributes: {friendly_name: 'Pasta'}},
  'timer.yard_reset': {state: 'idle', attributes: {friendly_name: 'Yard reset'}},
};

test('#83: the Timer popup opens on the last timer picked on this display, while it is idle', () => {
  const helpers = idleHelpers(timers), target = timerTarget(null, timers, false);
  assert.equal(timerHelperPick(helpers, null, null, target).id, 'timer.kitchen', 'nothing remembered: as before');
  assert.equal(timerHelperPick(helpers, null, 'timer.pasta', target).id, 'timer.pasta');
  assert.equal(timerHelperPick(helpers, 'timer.yard_reset', 'timer.pasta', target).id, 'timer.yard_reset', 'picked in this popup wins');
  const busy = {...timers, 'timer.pasta': {state: 'active', attributes: {friendly_name: 'Pasta'}}};
  assert.equal(timerHelperPick(idleHelpers(busy), null, 'timer.pasta', timerTarget(null, busy, false)).id, 'timer.kitchen', 'a running one gives way');
  assert.equal(timerHelperPick(helpers, null, 'timer.gone', target).id, 'timer.kitchen', 'a removed one gives way');
  // A hidden helper picked by hand in Settings still opens (246's rule), named, and the list shows it too.
  const hidden = new Set(['timer.yard_reset']), t2 = timerTarget('timer.yard_reset', timers, false, hidden);
  assert.deepEqual(timerHelperPick(idleHelpers(timers, hidden), null, null, t2, timers), {id: 'timer.yard_reset', name: 'Yard reset'});
  const p = normalizeProfile({...defaultProfile('d'), timerLast: 'timer.pasta'});
  assert.equal(p.timerLast, 'timer.pasta');
  assert.equal(normalizeProfile({...defaultProfile('d'), timerLast: 'light.x'}).timerLast, null);
  assert.equal(defaultProfile('d').timerLast, null);
  const html = timerSheet({p, states: timers, timers: [], now: new Date()}, {type: 'timer'});
  assert.match(html, /<option value="timer\.pasta" selected>/);
  assert.match(html, /<h2>Timer<\/h2><span>Pasta<\/span>/);
});

test('#77: a separator beside a removed room name goes too', () => {
  assert.equal(stripArea('Σαλόνι | Μπαλκονόπορτα', 'Σαλόνι'), 'Μπαλκονόπορτα');
  assert.equal(stripArea('Living Room - Balcony door', 'Living Room'), 'Balcony door');
  assert.equal(stripArea('Balcony door: Living Room', 'Living Room'), 'Balcony door');
  assert.equal(displayName({friendly: 'Den Window', area: 'Den'}), 'Window', 'as before');
  assert.equal(stripArea('Wi-Fi Den', 'Den'), 'Wi-Fi', 'a dash inside a word stays');
});

const NOW = Date.UTC(2027, 0, 1, 20, 0), ago = m => new Date(NOW - m * 6e4).toISOString();
const s = (state, attributes, min = 5) => ({state, attributes, last_changed: ago(min)});
const areas = {
  'binary_sensor.salon_balcony': ['salon', s('on', {friendly_name: 'Σαλόνι | Μπαλκονόπορτα', device_class: 'opening'}, 1)],
  'binary_sensor.salon_terrace': ['salon', s('off', {friendly_name: 'Σαλόνι Terrace door contact sensor', device_class: 'door'})],
  'binary_sensor.wc_window': ['wc', s('on', {friendly_name: 'WC Window', device_class: 'window'}, 30)],
  'binary_sensor.kitchen_window': ['kitchen', s('on', {friendly_name: 'Kitchen Window', device_class: 'window'}, 20)],
};
const model = over => {
  const st = Object.fromEntries(Object.entries(areas).map(([id, [, v]]) => [id, over?.[id] || v]));
  return {st, m: buildModel({areas: [{area_id: 'salon', name: 'Σαλόνι'}, {area_id: 'wc', name: 'WC'}, {area_id: 'kitchen', name: 'Kitchen'}], states: st, config: {unit_system: {temperature: '°C'}},
    entities: Object.entries(areas).map(([entity_id, [area_id]]) => ({entity_id, area_id}))})};
};
const ctx = over => { const {st, m} = model(over); return {m, p: normalizeProfile(defaultProfile('d')), now: NOW, states: st, hassUrl: u => u, layout: {name: 'wide'}, events: []}; };

test('#77: one open opening says its own name; Small keeps the short word for a long name', () => {
  const c = ctx(), [line] = roomStatus(c, c.m.rooms.salon);
  assert.equal(line.text, 'Μπαλκονόπορτα open · 1 min');
  assert.equal(line.short, 'Door · 1m', 'too long for Small');
  const two = ctx({'binary_sensor.salon_terrace': s('on', {friendly_name: 'Σαλόνι Terrace door contact sensor', device_class: 'door'}, 3)});
  assert.equal(roomStatus(two, two.m.rooms.salon)[0].text, '2 doors open · 3 min', 'two: counted, as before');
  const terrace = ctx({'binary_sensor.salon_balcony': s('off', {friendly_name: 'Σαλόνι | Μπαλκονόπορτα', device_class: 'opening'}), 'binary_sensor.salon_terrace': s('on', {friendly_name: 'Σαλόνι Terrace door contact sensor', device_class: 'door'}, 3)});
  assert.deepEqual(roomStatus(terrace, terrace.m.rooms.salon)[0].text, 'Terrace door open · 3 min', '"contact sensor" left off');
  const wc = ctx(), [w] = roomStatus(wc, wc.m.rooms.wc);
  assert.equal(w.text, 'Window open · 30 min'); assert.equal(w.short, 'Window · 30m');
  const aliased = {...c, p: {...c.p, aliases: {'binary_sensor.salon_balcony': 'Balcony'}}};
  assert.equal(roomStatus(aliased, c.m.rooms.salon)[0].short, 'Balcony · 1m', 'an alias first');
});

test('#77: from a Room tile, the Doors & windows list puts This room first, then Elsewhere in the house', () => {
  const c = ctx();
  const plain = tilePopSheet(c, {type: 'tile-pop', id: 'doors'});
  assert.ok(!plain.includes('This room'), 'from the Doors tile: the house, as before');
  const room = tilePopSheet(c, {type: 'tile-pop', id: 'doors', room: 'salon'});
  const iThis = room.indexOf('This room'), iElse = room.indexOf('Elsewhere in the house');
  assert.ok(iThis > 0 && iElse > iThis);
  assert.ok(room.indexOf('binary_sensor.salon_balcony') > iThis && room.indexOf('binary_sensor.salon_balcony') < iElse);
  assert.ok(room.indexOf('binary_sensor.wc_window') > iElse && room.indexOf('binary_sensor.kitchen_window') > iElse);
  assert.match(room, /3 need attention/, 'the count is still the house’s');
  const none = tilePopSheet(c, {type: 'tile-pop', id: 'doors', room: 'nowhere'});
  assert.ok(!none.includes('This room'), 'a room with none of its own: the plain list');
});

import {tileMoveSpot} from '../src/core/tiles.js';
import {tileMoveSpots, tileGroup, tilesNow} from '../src/ui/tiles.js';
import {isLockedAct} from '../src/core/lock.js';
import {TILE_EDITS} from '../src/core/tileset.js';

test('#82: a tile moves to an empty place tapped in its menu’s picture, and nothing else moves', () => {
  const grid = {cols: 4, rows: 3}, tiles = [['a', 'l', false, [0, 0]], ['b', 's', false, [2, 0]], ['c', 'w', false, [0, 2]]];   // a: 2×2 at 0,0 · b at 2,0 · c: 2×1 at 0,2
  assert.deepEqual(tileMoveSpot(tiles, grid, 1, [3, 2]), [3, 2]);
  assert.equal(tileMoveSpot(tiles, grid, 1, [0, 0]), null, 'taken');
  assert.deepEqual(tileMoveSpot(tiles, grid, 2, [3, 1]), [2, 1], 'a Wide tile covering the far column starts one to the left');
  assert.deepEqual(tileMoveSpot(tiles, grid, 0, [3, 2]), [2, 1], 'a Large one fits where its own place frees up');
  assert.equal(tileMoveSpot([['a', 'l', false], ['b', 's', false], ['c', 's', false]], {cols: 3, rows: 2}, 0, [2, 1]), null, 'no room for it');
  assert.ok(isLockedAct('tile-move-cell'));
});

test('#82: the tile menu draws the move buttons, and the move keeps every other tile’s place', () => {
  const st = {'light.desk': {state: 'on', attributes: {friendly_name: 'Desk'}}, 'light.hall': {state: 'off', attributes: {friendly_name: 'Hall'}}};
  const m = buildModel({areas: [], states: st, config: {unit_system: {temperature: '°C'}}, entities: Object.keys(st).map(entity_id => ({entity_id}))});
  const tiles = {v: 1, sets: {l: [{id: 's1', name: 'Main', items: [{card: 'light.desk', size: 's'}, {card: 'light.hall', size: 's'}]}]}};
  const c = {m, p: normalizeProfile({...defaultProfile('d'), homeStyle: 'tiles', tiles}), now: Date.now(), states: st, hassUrl: u => u, layout: {name: 'wide', cols: 4, width: 1280, height: 800}, events: []};
  const now = tilesNow(c);
  const html = tileGroup(c, '0:0');
  assert.match(html, /data-act="tile-move-cell" data-v="0:0" data-z="\d+,\d+"/);
  assert.match(html, /Tap an empty place to move it there/);
  const last = [now.grid.cols - 1, now.grid.rows - 1], spots = tileMoveSpots(c, now, 0, 0, last);
  assert.deepEqual(spots[0], last);
  const after = TILE_EDITS.places(now.screens, {screen: 0, spots});
  assert.deepEqual(after[0].items.map(x => x.at), [last, spots[1]]);
  assert.deepEqual(spots[1], [1, 0], 'the other tile stays where it was drawn');
  assert.ok(!tileGroup({...c, p: {...c.p, locked: true}}, '0:0').includes('tile-move-cell'), 'not on a locked display');
});
