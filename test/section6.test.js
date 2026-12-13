// Section 6: Climate. Rooms are grouped by Home Assistant floor (with a fallback for rooms with no floor),
// a room with only one valid measurement still shows, each reading names the sensors it came from, and a
// thermostat card is tinted only while its equipment is really heating or cooling.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildModel, hvacActivity} from '../src/core/model.js';
import {renderClimate, roomGroups} from '../src/ui/climate.js';

const s = (state, attributes = {}) => ({state, attributes});
const t = (v, extra = {}) => s(String(v), {device_class: 'temperature', unit_of_measurement: '°F', ...extra});
const h = (v, extra = {}) => s(String(v), {device_class: 'humidity', unit_of_measurement: '%', ...extra});
const tstat = (mode, attrs = {}) => s(mode, {friendly_name: 'Hall Thermostat', hvac_modes: ['heat_cool', 'heat', 'cool', 'off'],
  current_temperature: 68, target_temp_low: 67, target_temp_high: 72, temperature: null, ...attrs});

const house = (states, extraAreas = []) => ({
  floors: [{floor_id: 'second', name: '2nd Floor', level: 2}, {floor_id: 'first', name: '1st Floor', level: 1}],
  areas: [{area_id: 'hall', name: 'Hall', floor_id: 'first'}, {area_id: 'den', name: 'Den', floor_id: 'first'},
    {area_id: 'attic', name: 'Attic', floor_id: 'second'}, {area_id: 'bath', name: 'Bath', floor_id: 'second'},
    {area_id: 'shed', name: 'Shed'}, {area_id: 'kitchen', name: 'Kitchen', floor_id: 'first'}, ...extraAreas],
  entities: Object.keys(states).map(id => ({entity_id: id, area_id: id.split('.')[1].split('_')[0]})),
  states,
});

const rooms = {
  'sensor.hall_temp': t(70.2), 'sensor.hall_humidity': h(44),
  'sensor.den_temp': t(68),                                        // temperature only
  'sensor.attic_humidity': h(61),                                  // humidity only
  'sensor.bath_temp': t('unavailable'), 'sensor.bath_humidity': h('unavailable'),   // sensors offline
  'sensor.shed_temp': t(55),                                       // no floor
  'sensor.kitchen_fridge_temperature': t(34),                      // an appliance, never a room reading
  'climate.hall_thermostat': tstat('heat_cool', {hvac_action: 'idle'}),
};

test('rooms are grouped by floor in floor order, with "Other rooms" for rooms without one', () => {
  const g = roomGroups(buildModel(house(rooms)));
  assert.deepEqual(g.map(x => [x.name, x.rooms.map(r => r.name)]), [
    ['1st Floor', ['Den', 'Hall']], ['2nd Floor', ['Attic', 'Bath']], ['Other rooms', ['Shed']]]);
  // Kitchen has only a fridge sensor, so it isn't listed.
});

test('no floor headings when the house has no floors', () => {
  const ha = house(rooms); ha.floors = []; for (const a of ha.areas) delete a.floor_id;
  const g = roomGroups(buildModel(ha));
  assert.equal(g.length, 1); assert.equal(g[0].name, '');
  const html = renderClimate({m: buildModel(ha)});
  assert.doesNotMatch(html, /rt-floor/);
});

test('each reading names its sensors; a missing measurement leaves the other one showing', () => {
  const m = buildModel(house(rooms));
  assert.deepEqual(m.rooms.hall.sources, {temperature: ['sensor.hall_temp'], humidity: ['sensor.hall_humidity']});
  assert.equal(m.rooms.den.temperature, 68); assert.equal(m.rooms.den.humidity, null);
  assert.equal(m.rooms.attic.temperature, null); assert.equal(m.rooms.attic.humidity, 61);
  assert.deepEqual(m.rooms.bath.offline, {temperature: ['sensor.bath_temp'], humidity: ['sensor.bath_humidity']});
  assert.deepEqual(m.rooms.kitchen.sources.temperature, []);
  const html = renderClimate({m});
  assert.match(html, /Attic<small>61% humidity<\/small>/);
  assert.match(html, /class="rt off" data-hold="area.bath"[^>]*><div>Bath<small>Sensor offline/);
  assert.match(html, /Den<small>&nbsp;<\/small>.*68\.0°/s);
  assert.match(html, /<div class="rt-floor">1st Floor<\/div>.*<div class="rt-floor">2nd Floor<\/div>.*<div class="rt-floor">Other rooms<\/div>/s);
});

test('activity comes from hvac_action, not the selected mode', () => {
  assert.equal(hvacActivity('heat', {hvac_action: 'heating'}), 'heat');
  assert.equal(hvacActivity('heat_cool', {hvac_action: 'preheating'}), 'heat');
  assert.equal(hvacActivity('heat_cool', {hvac_action: 'cooling'}), 'cool');
  assert.equal(hvacActivity('heat', {hvac_action: 'idle'}), null);
  assert.equal(hvacActivity('cool', {hvac_action: 'fan'}), null);
  assert.equal(hvacActivity('heat', {}), null);                     // mode alone: unknown, not heating
  assert.equal(hvacActivity('off', {hvac_action: 'heating'}), null);
  assert.equal(hvacActivity('unavailable', {hvac_action: 'heating'}), null);
});

test('without hvac_action, an equipment signal that names the stage is used', () => {
  assert.equal(hvacActivity('heat_cool', {equipment_running: 'heatPump,fan'}), 'heat');
  assert.equal(hvacActivity('heat_cool', {equipment_running: 'auxHeat1'}), 'heat');
  assert.equal(hvacActivity('heat_cool', {equipment_running: 'compCool1,fan'}), 'cool');
  assert.equal(hvacActivity('heat_cool', {equipment_running: 'fan'}), null);
  assert.equal(hvacActivity('heat_cool', {equipment_running: ''}), null);
  // hvac_action wins when both are present.
  assert.equal(hvacActivity('heat_cool', {hvac_action: 'idle', equipment_running: 'heatPump'}), null);
});

test('the thermostat card is tinted only while heating or cooling', () => {
  const card = attrs => renderClimate({m: buildModel(house({'climate.hall_thermostat': tstat(attrs.mode || 'heat_cool', attrs)}))});
  assert.match(card({hvac_action: 'heating'}), /class="card tstat running-heat"/);
  assert.match(card({hvac_action: 'cooling'}), /class="card tstat running-cool"/);
  assert.match(card({hvac_action: 'idle'}), /class="card tstat"/);
  assert.match(card({mode: 'heat'}), /class="card tstat"/);
  assert.match(card({hvac_action: 'fan', equipment_running: 'fan'}), /class="card tstat"/);
  // Switched off on this display (optimistic) before Home Assistant reports the new action.
  const m = buildModel(house({'climate.hall_thermostat': tstat('heat_cool', {hvac_action: 'heating'})}));
  m.entities['climate.hall_thermostat'].mode = 'off';
  assert.match(renderClimate({m}), /class="card tstat"/);
});

test('each floor of the rooms list keeps this display\'s order and hidden rooms', () => {
  const m = buildModel(house(rooms));
  const p = {order: {'climate:first': ['area.hall', 'area.den']}, hidden: {'climate:second': ['area.bath']}};
  const g = roomGroups(m, p);
  assert.deepEqual(g.map(x => [x.section, x.rooms.map(r => r.name)]), [
    ['climate:first', ['Hall', 'Den']], ['climate:second', ['Attic']], ['climate:other', ['Shed']]]);
  // Hiding a room here leaves the Rooms page alone: its section is separate.
  assert.equal(p.hidden['rooms:second'], undefined);
  const html = renderClimate({m, p});
  assert.match(html, /<div class="rt-group" data-section="climate:first"><div class="rt" data-hold="area.hall" data-sec="climate:first"/);
  assert.doesNotMatch(html, /Bath/);
});

test('while a floor is being arranged its rows get a grip and a hide badge instead of the temperature', () => {
  const m = buildModel(house(rooms));
  const html = renderClimate({m, p: {}, arrange: 'climate:first'});
  assert.match(html, /class="rt wiggle by-grip" data-move="area.den"/);
  assert.match(html, /data-act="hide-item" data-sec="climate:first" data-id="area.hall"/);
  assert.doesNotMatch(html.split('climate:second')[0].split('climate:first')[1], /68\.0°/);
  // Other floors keep their normal rows.
  assert.match(html, /class="rt" data-hold="area.attic" data-sec="climate:second"/);
});

test('thermostats are held, moved, hidden and renamed like everything else', () => {
  const ids = ['climate.a', 'climate.b'], th = (id, name) => ({id, name, kind: 'climate', available: true, mode: 'heat', target: 70, current: 69, modes: ['heat', 'off'], fanModes: []});
  const house = {rooms: {}, floors: [], unassignedRooms: [], climates: ids, entities: {'climate.a': th(ids[0], 'Upstairs Thermostat'), 'climate.b': th(ids[1], 'My Thermostat')}};
  const page = (p, arrange = null) => renderClimate({m: house, p: {rooms: 'all', hidden: {}, order: {}, aliases: {}, ...p}, weather: null, arrange});
  assert.match(page({}), /data-section="thermostats"[\s\S]*data-hold="climate.a" data-sec="thermostats"[\s\S]*<h3>Upstairs<\/h3>/);
  assert.match(page({aliases: {'climate.b': 'My Thermostat'}}), /<h3>My Thermostat<\/h3>/, 'a chosen name shows as typed');
  const moving = page({order: {thermostats: ['climate.b', 'climate.a']}}, 'thermostats');
  assert.match(moving, /data-move="climate.b"[\s\S]*data-act="hide-item"[\s\S]*data-move="climate.a"/);
  assert.doesNotMatch(moving, /data-hold="climate/);
});
