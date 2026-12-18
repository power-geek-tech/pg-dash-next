// 2.13.2: a thermostat always gets a real name, even when its room is stripped out of it or HA gives it none.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';

const s = (attributes = {}) => ({state: 'heat', attributes: {hvac_modes: ['heat', 'off'], ...attributes}});
const model = (states, entities, devices = []) => buildModel({
  areas: [{area_id: 'living', name: 'Living Room'}], devices, entities, states});
const nameOf = (m, id) => m.entities[id].name;

test('named for its room: keeps the full name', () => {
  const m = model({'climate.a': s({friendly_name: 'Living Room Thermostat'})}, [{entity_id: 'climate.a', area_id: 'living'}]);
  assert.equal(nameOf(m, 'climate.a'), 'Living Room Thermostat');
});
test('no friendly name: the device name', () => {
  const m = model({'climate.b': s()}, [{entity_id: 'climate.b', device_id: 'd1'}], [{id: 'd1', name: 'Hallway Nest'}]);
  assert.equal(nameOf(m, 'climate.b'), 'Hallway Nest');
});
test('no friendly name, no device: the entity id, readable', () => {
  const m = model({'climate.upstairs_zone': s()}, [{entity_id: 'climate.upstairs_zone'}]);
  assert.equal(nameOf(m, 'climate.upstairs_zone'), 'Upstairs Zone');
});
test('ordinary names are unchanged', () => {
  const m = model({'climate.c': s({friendly_name: 'Upstairs Thermostat'})}, [{entity_id: 'climate.c'}]);
  assert.equal(nameOf(m, 'climate.c'), 'Upstairs Thermostat');
});
