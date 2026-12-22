// Remote start and stop (3.0, punch list 62): only what a car's integration offers, found from what it gives; Stop and Extend while
// it runs; a car that starts through its integration's action asks how long and how warm; the start question carries the safety note.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {carList, carControls, carRunning, carStartCall, carStartOpts, CAR_ACTIONS} from '../src/core/cars.js';
import {carStartChips, carStartSheet, CAR_SAFETY} from '../src/ui/vehicles.js';

const st = (state, a = {}) => ({state, attributes: a, last_updated: '2027-01-05T10:00:00Z'});
function car(ents, platform = 'some_car') {
  const states = Object.fromEntries(Object.entries(ents).map(([id, [s, n, a]]) => [id, st(s, {friendly_name: n, ...a})]));
  const entities = Object.keys(states).map(id => ({entity_id: id, device_id: 'd1', platform}));
  return {c: carList({states, entities, devices: [{id: 'd1', name: 'Truck'}]}, new Set(['d1']))[0], states};
}

test('a start switch: Start, then Stop while it is on', () => {
  const {c, states} = car({'switch.truck_ignition': ['off', 'Truck Ignition'], 'lock.truck': ['locked', 'Truck Doors']});
  const k = carControls(c, states);
  assert.deepEqual([k.start.kind, k.stop.kind, k.running], ['switch', 'switch', false]);
  assert.deepEqual(carStartCall(k, 'start', c), {domain: 'switch', service: 'turn_on', data: {entity_id: 'switch.truck_ignition'}});
  assert.deepEqual(carStartCall(k, 'stop', c), {domain: 'switch', service: 'turn_off', data: {entity_id: 'switch.truck_ignition'}});
  states['switch.truck_ignition'].state = 'on';
  assert.match(carStartChips({states}, c).join(''), /car-stop.*Stop/);
});

test('buttons: a separate Stop and Extend, and a status sensor that says when it runs', () => {
  const {c, states} = car({'button.truck_remote_start': ['unknown', 'Truck Remote start'], 'button.truck_remote_stop': ['unknown', 'Truck Remote stop'],
    'button.truck_extend_remote_start': ['unknown', 'Truck Extend remote start'], 'sensor.truck_remote_start_status': ['Inactive', 'Truck Remote start status'],
    'sensor.truck_remote_start_countdown': ['0', 'Truck Remote start countdown'], 'button.truck_horn': ['unknown', 'Truck Horn and lights']});
  assert.deepEqual([c.start, c.stop, c.extend, c.running], ['button.truck_remote_start', 'button.truck_remote_stop', 'button.truck_extend_remote_start', 'sensor.truck_remote_start_status']);
  assert.equal(carRunning(c, states), false);
  assert.ok(!carStartChips({states}, c).join('').includes('Extend'), 'Extend only while it runs');
  states['sensor.truck_remote_start_status'].state = 'Active';
  const chips = carStartChips({states}, c).join('');
  assert.match(chips, /car-stop/);
  assert.match(chips, /car-extend/);
  assert.match(carStartChips({states, carPending: {d1: {what: 'stop'}}}, c).join(''), /Stopping…/);
});

test('names as integrations really give them: one word ids, Extend Time, a switch that says start', () => {
  const {c, states} = car({'switch.v1_ignition': ['off', 'RC: Start [RemoteControl]'], 'button.v1_extendremotestart': ['unavailable', 'RC: Extend Time'],
    'sensor.v1_remotestartstatus': ['Inactive', 'RC Remote Start'], 'sensor.v1_remotestartcountdown': ['0.0', 'RC Countdown', {unit_of_measurement: 'min'}]});
  assert.deepEqual([c.start, c.extend], ['switch.v1_ignition', 'button.v1_extendremotestart']);
  assert.equal(carControls(c, states).running, false, 'the switch says');
  states['switch.v1_ignition'].state = 'on';
  assert.ok(!carStartChips({states}, c).join('').includes('Extend'), 'an unavailable Extend isn’t offered');
});

test('nothing says whether it runs: Start and, where there is one, Stop; an offline car can’t be started', () => {
  const {c, states} = car({'button.truck_remote_start': ['unknown', 'Truck Remote start'], 'button.truck_remote_stop': ['unknown', 'Truck Remote stop']});
  assert.equal(carRunning(c, states), null);
  assert.match(carStartChips({states}, c).join(''), /car-start.*car-stop/s);
  states['button.truck_remote_start'].state = 'unavailable';
  assert.match(carStartChips({states}, c).join(''), /disabled title="The car isn’t answering"/);
  const only = car({'button.truck_start_engine': ['unknown', 'Truck Start engine']});
  assert.equal(carControls(only.c, only.states).stop, null, 'a start-only button gets no Stop');
});

test('an engine warning or oil reading is never taken for the engine running', () => {
  const {c} = car({'button.truck_remote_start': ['unknown', 'Truck Remote start'], 'binary_sensor.truck_check_engine': ['off', 'Truck Check engine light'], 'sensor.truck_engine_oil': ['80', 'Truck Engine oil life', {unit_of_measurement: '%'}]});
  assert.equal(c.running, null);
});

test('a car that starts through its integration’s action: only while Home Assistant has it, with a length and temperature', () => {
  const {c, states} = car({'lock.kia_doors': ['locked', 'Kia Doors'], 'binary_sensor.kia_engine': ['off', 'Kia Engine']}, 'kia_uvo');
  assert.equal(carControls(c, states, {}), null, 'no action, no Start');
  const services = {kia_uvo: {start_climate: {}, stop_climate: {}}}, k = carControls(c, states, services);
  assert.deepEqual([k.start.kind, k.stop.kind, k.running, !!k.opts], ['action', 'action', false, true]);
  const o = carStartOpts({min: 99, temp: 200}, CAR_ACTIONS.kia_uvo, '°F');
  assert.deepEqual(o, {min: 30, temp: 72, unit: '°F'});
  assert.deepEqual(carStartOpts(null, CAR_ACTIONS.kia_uvo, '°C'), {min: 10, temp: 21, unit: '°C'});
  assert.deepEqual(carStartCall(k, 'start', c, {min: 10, temp: 70}), {domain: 'kia_uvo', service: 'start_climate', data: {device_id: 'd1', duration: 10, climate: true, temperature: 70, heating: '0', defrost: false}});
  assert.deepEqual(carStartCall(k, 'stop', c), {domain: 'kia_uvo', service: 'stop_climate', data: {device_id: 'd1'}});
  const sheet = carStartSheet({m: {cars: [c]}, states, services, tempUnit: '°F'}, {type: 'car-start', car: 'd1', min: 10, temp: 72});
  assert.ok(sheet.includes(CAR_SAFETY));
  assert.match(sheet, /car-start-go/);
  assert.match(CAR_SAFETY, /never in a garage or enclosed space/);
});
