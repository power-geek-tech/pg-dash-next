// 2.11: cars kept out of the house, a player showing another's volume, and hidden sensors leaving the room's reading.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {vehicleDevices} from '../src/core/vehicles.js';
import {findIssues} from '../src/core/issues.js';
import {findHealth} from '../src/core/health.js';
import {whereIs, findDevices} from '../src/core/finder.js';
import {canSuggest} from '../src/core/usage.js';
import {foundSheet, roomSensorSheet} from '../src/ui/finder.js';
import {volumePlayer, MP} from '../src/core/actions.js';
import {volumeRow, volumeFromSheet, volumeChoices, playerRow} from '../src/ui/player.js';
import {roomSensors, hiddenRoomSensors, defaultSensor} from '../src/core/history.js';
import {roomGroups} from '../src/ui/climate.js';
import {menuSheet} from '../src/ui/sheets.js';
import {isLockedAct} from '../src/core/lock.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';

const NOW = Date.parse('2026-12-13T12:00:00Z'), OLD = '2026-12-13T02:00:00Z';
/** [entity id, state, attributes, device, platform, registry extras] */
function home(rows, areas = [{area_id: 'garage', name: 'Garage'}, {area_id: 'den', name: 'Den'}]) {
  const states = {}, entities = [], devs = new Map();
  for (const [id, state, attributes = {}, device = null, platform = null, reg = {}] of rows) {
    states[id] = {entity_id: id, state, attributes: {friendly_name: id.split('.')[1].replace(/_/g, ' '), ...attributes}, last_changed: OLD};
    entities.push({entity_id: id, device_id: device, platform, entity_category: null, hidden: false, area_id: null, ...reg});
    if (device) devs.set(device, {id: device, name: device, area_id: reg.area || null});
  }
  return {states, entities, devices: [...devs.values()], areas, floors: []};
}
const HOUSE = [
  ['climate.hall', 'heat', {current_temperature: 70, temperature: 68}, 'stat', 'ecobee'],
  ['climate.window_unit', 'cool', {current_temperature: 74, temperature: 72}, 'ac', 'mqtt'],
  ['lock.front_door', 'locked', {}, 'frontlock', 'zwave_js'],
  ['sensor.front_door_battery', '90', {device_class: 'battery', unit_of_measurement: '%'}, 'frontlock', 'zwave_js'],
];
const KNOWN_CAR = [   // an integration that's only for cars, parked in the garage
  ['climate.wagon_climate_control', 'off', {temperature: 72}, 'wagon', 'kia_uvo', {area: 'garage'}],
  ['lock.wagon_door_lock', 'unlocked', {}, 'wagon', 'kia_uvo', {area: 'garage'}],
  ['binary_sensor.wagon_front_left_door', 'on', {device_class: 'door'}, 'wagon', 'kia_uvo', {area: 'garage'}],
  ['sensor.wagon_cabin_temperature', '61', {device_class: 'temperature', unit_of_measurement: '°F'}, 'wagon', 'kia_uvo', {area: 'garage'}],
  ['sensor.wagon_battery', '4', {device_class: 'battery', unit_of_measurement: '%'}, 'wagon', 'kia_uvo', {area: 'garage'}],
];
const OTHER_CAR = [   // an integration PG Dash doesn't know
  ['climate.roadster', 'off', {}, 'roadster', 'some_car_cloud'], ['lock.roadster', 'unavailable', {}, 'roadster', 'some_car_cloud'], ['cover.roadster_trunk', 'open', {device_class: 'door'}, 'roadster', 'some_car_cloud'],
  ['sensor.roadster_odometer', '1200', {}, 'roadster', 'some_car_cloud', {entity_category: 'diagnostic'}], ['sensor.roadster_tire_pressure', '34', {}, 'roadster', 'some_car_cloud'],
];
const ha = home([...HOUSE, ...KNOWN_CAR, ...OTHER_CAR]);

test('a car’s thermostat, locks and doors aren’t the house’s, whichever room it’s in', () => {
  const m = buildModel(ha, {now: NOW});
  assert.deepEqual([...m.climates].sort(), ['climate.hall', 'climate.window_unit']);
  assert.deepEqual(Object.values(m.entities).filter(e => e.kind === 'lock').map(e => e.id), ['lock.front_door']);
  assert.equal(m.openings.length, 0); assert.equal(m.contacts.length, 0);
  assert.deepEqual([m.rooms.garage.climate, m.rooms.garage.locks, m.rooms.garage.temperature], [[], [], null]);
  assert.equal(m.sensors['sensor.wagon_cabin_temperature'].left, 'car');
  assert.deepEqual(Object.keys(m.vehicles).sort(), ['binary_sensor.wagon_front_left_door', 'climate.roadster', 'climate.wagon_climate_control', 'cover.roadster_trunk', 'lock.roadster', 'lock.wagon_door_lock']);
  assert.deepEqual(findIssues(m, {now: NOW}), [], 'no unlocked, offline or open warnings from a car');
  assert.deepEqual(findHealth(ha, {now: NOW}), [], 'nor a low battery to replace');
});

test('a device is a car by its integration or by two car-only readings, never by one sign or a name', () => {
  const is = rows => [...vehicleDevices(home(rows).states, home(rows).entities)];
  assert.deepEqual(is([['lock.truck', 'locked', {friendly_name: 'Ford Truck Lock'}, 'x', 'zwave_js']]), [], 'a name');
  assert.deepEqual(is([['sensor.x_odometer', '1', {}, 'x', 'mqtt']]), [], 'one sign');
  assert.deepEqual(is([['sensor.gen_fuel_level', '1', {}, 'gen', 'mqtt'], ['sensor.gen_engine_status', 'off', {}, 'gen', 'mqtt']]), [], 'a generator');
  assert.deepEqual(is([['device_tracker.phone', 'home', {}, 'ph', 'mobile_app'], ['sensor.phone_battery', '50', {}, 'ph', 'mobile_app']]), [], 'a phone');
  assert.deepEqual(is([['sensor.x_mileage', '1', {}, 'x', 'mqtt'], ['sensor.x_fuel', '1', {}, 'x', 'mqtt']]), ['x']);
  assert.deepEqual(is([['sensor.x_odometer', '1', {}, null, 'template'], ['sensor.x_fuel', '1', {}, null, 'template']]), [], 'no device');
});

test('a choice by hand wins both ways, for the whole device', () => {
  const m = buildModel(ha, {now: NOW, vehicleKinds: {wagon: 'house', ac: 'car'}});
  assert.deepEqual([...m.climates].sort(), ['climate.hall', 'climate.wagon_climate_control']);
  assert.ok(m.entities['lock.wagon_door_lock']); assert.ok(m.vehicles['climate.window_unit']);
  assert.equal(findHealth(ha, {now: NOW, vehicleKinds: {wagon: 'house'}}).length, 1);
  const byHand = buildModel(ha, {now: NOW, placed: {'cover.roadster_trunk': 'garage'}});
  assert.ok(byHand.entities['cover.roadster_trunk'], 'one put in a room by hand shows there');
});

const finder = (p, m) => ({m, p, states: ha.states, registry: new Map(ha.entities.map(e => [e.entity_id, e])), devices: ha.devices, areas: ha.areas, exclude: []});
test('Find a Device says it’s part of a car, offers to change that, and doesn’t suggest it', () => {
  const p = defaultProfile('d', 'den'), m = buildModel(ha, {now: NOW}), find = finder(p, m), id = 'climate.wagon_climate_control';
  assert.equal(whereIs(find, id).text, 'Part of a car');
  assert.match(foundSheet({m, p, find}, id), /data-act="vehicle-set" data-id="climate\.wagon_climate_control" data-v="house"/);
  assert.match(foundSheet({m, p, find}, 'climate.hall'), /data-act="vehicle-set" data-id="climate\.hall" data-v="car"/);
  const listed = findDevices(find, '').groups.flatMap(g => g.items.map(i => i.id));
  assert.ok(!listed.some(x => m.vehicles[x])); assert.ok(findDevices(find, 'wagon').groups.length);
  assert.equal(canSuggest(find, 'lock.wagon_door_lock'), false);
});

// ── volume from another player ──
const tv = {device_class: 'tv', supported_features: MP.step | MP.mute | MP.play | MP.pause, friendly_name: 'Den TV'};
const media = (barState = 'on', bar = {}) => home([['media_player.den_tv', 'playing', tv, 'tv', 'androidtv_remote', {area_id: 'den'}],
  ['media_player.bar', barState, {supported_features: MP.volume | MP.mute, volume_level: 0.4, friendly_name: 'Sound Bar', ...bar}, 'bar', 'cast', {area_id: 'den'}],
  ['media_player.canvas', 'playing', {supported_features: MP.play, friendly_name: 'Canvas'}, 'cv', 'x', {area_id: 'den'}],
  ['media_player.shop', 'on', {supported_features: MP.volume, volume_level: 0.1, friendly_name: 'Shop Speaker'}, 'shop', 'x', {area_id: 'garage'}]]);
const from = {'media_player.den_tv': 'media_player.bar'};

test('a TV set to its sound bar’s volume shows and changes that one, by name', () => {
  const m = buildModel(media(), {volumeFrom: from}), e = m.entities['media_player.den_tv'];
  assert.equal(volumePlayer(m, e).id, 'media_player.bar');
  const row = volumeRow(e, {m, big: true});
  assert.match(row, /data-vol="media_player\.bar"/); assert.match(row, /data-act="mute" data-id="media_player\.bar"/);
  assert.match(row, /Sound Bar/); assert.match(row, /40%/); assert.doesNotMatch(row, /data-id="media_player\.den_tv"/);
  const card = playerRow(e, {m, hassUrl: x => x, now: new Date(NOW)});
  assert.match(card, /data-act="media" data-cmd="toggle" data-id="media_player\.den_tv"/, 'playback stays the TV’s'); assert.match(card, /data-vol="media_player\.bar"/);
});
test('it goes back to its own volume while the sound bar is off, offline or gone', () => {
  for (const s of ['off', 'standby', 'unavailable']) { const m = buildModel(media(s), {volumeFrom: from}); assert.match(volumeRow(m.entities['media_player.den_tv'], {m}), /data-act="vol-step" data-id="media_player\.den_tv"/, s); }
  const m = buildModel(media(), {volumeFrom: {'media_player.den_tv': 'media_player.gone', 'media_player.bar': 'media_player.bar'}});
  assert.equal(m.entities['media_player.den_tv'].volumeFrom, undefined); assert.equal(m.entities['media_player.bar'].volumeFrom, undefined);
});
test('any player can be given one, this room’s first, and a player with none of its own gets it', () => {
  const m = buildModel(media(), {volumeFrom: {'media_player.canvas': 'media_player.bar'}}), canvas = m.entities['media_player.canvas'];
  assert.match(volumeRow(canvas, {m}), /data-vol="media_player\.bar"/); assert.equal(volumeRow(canvas), '');
  assert.deepEqual(volumeChoices(m, m.entities['media_player.den_tv']).map(x => x.id), ['media_player.bar', 'media_player.shop']);
  const sheet = volumeFromSheet(m, canvas);
  assert.match(sheet, /In Den[\s\S]*Elsewhere[\s\S]*Shop Speaker/); assert.match(sheet, /It has no volume of its own/);
  assert.match(sheet, /data-v="media_player\.bar"[^>]*aria-pressed="true"/);
  const p = defaultProfile('d', 'den'), menu = q => menuSheet({m, p: q}, {id: 'media_player.canvas', section: 'players', haName: 'Canvas'});
  assert.match(menu(p), /data-act="volume-from-open"[\s\S]*Sound Bar/); assert.doesNotMatch(menu({...p, locked: true}), /volume-from-open/);
  for (const a of ['volume-from', 'volume-from-open', 'vehicle-set']) assert.ok(isLockedAct(a));
});

// ── a hidden sensor leaves the room's reading ──
const T = {device_class: 'temperature', unit_of_measurement: '°F'};
const temps = home([['sensor.den_a', '70', T, null, null, {area_id: 'den'}], ['sensor.den_b', '88', T, null, null, {area_id: 'den'}], ['sensor.den_h', '40', {device_class: 'humidity'}, null, null, {area_id: 'den'}]]);
const hide = ids => hiddenRoomSensors({hidden: {'sensors:den': ids, players: ['media_player.x']}});
test('hiding a sensor takes it out of the room’s reading, and showing it brings it back', () => {
  assert.deepEqual(hide(['sensor.den_a']), {den: ['sensor.den_a']});
  assert.equal(buildModel(temps).rooms.den.temperature, 70);
  const m = buildModel(temps, {hiddenSensors: hide(['sensor.den_a'])});
  assert.equal(m.rooms.den.temperature, 88); assert.equal(m.rooms.den.humidity, 40);
  assert.ok(roomSensors(m, 'den').some(s => s.id === 'sensor.den_a'), 'still there to be shown again');
  assert.equal(defaultSensor(m, 'den', 'temperature', {...defaultProfile('d'), hidden: {'sensors:den': ['sensor.den_a']}}), 'sensor.den_b');
  assert.match(roomSensorSheet({m, p: defaultProfile('d')}, {room: 'den'}), /left out: hidden on this display/);
});
test('hiding wins over an earlier choice, and a room with every sensor hidden keeps its row', () => {
  const m = buildModel(temps, {hiddenSensors: hide(['sensor.den_b']), roomSensors: {'den|temperature': 'sensor.den_b'}});
  assert.equal(m.rooms.den.temperature, 70); assert.equal(m.rooms.den.picked.temperature, undefined);
  const none = buildModel(temps, {hiddenSensors: hide(['sensor.den_a', 'sensor.den_b', 'sensor.den_h'])});
  assert.equal(none.rooms.den.temperature, null); assert.deepEqual(roomGroups(none, defaultProfile('d')).flatMap(g => g.rooms.map(r => r.id)), ['den']);
});

test('the new choices are cleaned, exported, and checked on import', () => {
  const p = normalizeProfile({...defaultProfile('d'), vehicleKinds: {wagon: 'car', x: 'boat'}, volumeFrom: {...from, 'media_player.a': 'light.b', 'media_player.c': 'media_player.c'}});
  assert.deepEqual([p.vehicleKinds, p.volumeFrom], [{wagon: 'car'}, from]);
  const {file} = readSettings(exportSettings(p)), has = ok => ({entity: () => ok, area: () => true, device: () => ok});
  assert.deepEqual(planImport(file, defaultProfile('e'), has(true)).profile.volumeFrom, from);
  assert.deepEqual([planImport(file, defaultProfile('e'), has(false)).profile.volumeFrom, planImport(file, defaultProfile('e'), has(false)).profile.vehicleKinds], [{}, {}]);
});
