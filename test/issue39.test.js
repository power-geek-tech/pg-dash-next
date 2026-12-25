// GitHub #39 (3.6.0): Find a Device can select several entities and add them to one room at once, and a number can be a room reading.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile} from '../src/core/profiles.js';
import {fromDisplayRegistry} from '../src/core/hass.js';
import {whereIs, PLACEABLE} from '../src/core/finder.js';
import {findList, pickRoomSheet} from '../src/ui/finder.js';
import {isLockedAct} from '../src/core/lock.js';
import {demoHouse} from '../demo/house.js';

const house = () => {
  const h = demoHouse(new Date(2026, 4, 12, 9, 41)), ents = fromDisplayRegistry(h.display);
  // A probe thermometer, as a Govee meat thermometer has: a temperature sensor and a number (its alarm setting) on one device in the kitchen.
  h.devices.push({id: 'dev_probe', name: 'Meat Probe', area_id: 'kitchen'});
  h.states['sensor.probe_1_core'] = {entity_id: 'sensor.probe_1_core', state: '142', attributes: {friendly_name: 'Probe 1 Core', device_class: 'temperature', unit_of_measurement: '°F'}};
  h.states['number.probe_1_ambient'] = {entity_id: 'number.probe_1_ambient', state: '225', attributes: {friendly_name: 'Probe 1 Ambient', unit_of_measurement: '°F', min: 32, max: 572, step: 1}};
  ents.push({entity_id: 'sensor.probe_1_core', device_id: 'dev_probe'}, {entity_id: 'number.probe_1_ambient', device_id: 'dev_probe', entity_category: 'config'});
  return {states: h.states, areas: h.areas, floors: h.floors, devices: h.devices, entities: ents};
};
const ha = house();
const ctxOf = (o = {}, sel = null) => {
  const p = normalizeProfile({id: 'c', ...o}), m = buildModel(ha, {placed: p.placed});
  const c = {m, p, states: ha.states, registry: new Map(ha.entities.map(e => [e.entity_id, e])), devices: ha.devices, areas: ha.areas, findSel: sel, usage: null};
  c.find = c; return c;
};

test('a number can be added to a room, and is then a line in its panel', () => {
  assert.ok(PLACEABLE.has('number') && PLACEABLE.has('input_number'));
  const before = whereIs(ctxOf(), 'number.probe_1_ambient');
  assert.equal(before.state, 'add');
  assert.equal(before.fix, 'place');
  const ctx = ctxOf({placed: {'number.probe_1_ambient': 'kitchen', 'sensor.probe_1_core': 'kitchen'}});
  assert.ok(ctx.m.rooms.kitchen.readings.includes('number.probe_1_ambient'), 'a setting entity, but added by hand');
  assert.match(ctx.m.readings['number.probe_1_ambient'].text, /225/);
  assert.equal(whereIs(ctx, 'number.probe_1_ambient').state, 'on');
  assert.equal(whereIs(ctx, 'sensor.probe_1_core').state, 'on');
});

test('Select several: tick boxes, a count, and one room for them all', () => {
  const off = findList(ctxOf(), 'probe');
  assert.match(off, /data-act="find-select" aria-pressed="false"/);
  assert.doesNotMatch(off, /find-selbar/);
  const none = findList(ctxOf({}, []), 'probe');
  assert.match(none, /None selected/);
  assert.match(none, /data-act="place-open-many" disabled/);
  const two = findList(ctxOf({}, ['sensor.probe_1_core', 'number.probe_1_ambient']), 'probe');
  assert.match(two, /2 selected/);
  assert.match(two, /Add 2 to a room/, 'also beside the search box, where a phone can reach it');
  assert.match(two, /class="pick find-pick sel"[^>]*data-id="number.probe_1_ambient"/);
  assert.doesNotMatch(two, /data-act="find-open"/, 'rows pick while selecting, rather than open');
  const sheet = pickRoomSheet(ctxOf(), {ids: ['sensor.probe_1_core', 'number.probe_1_ambient']});
  assert.match(sheet, /2 selected · on this display only/);
  assert.match(sheet, /data-act="place" data-room="kitchen"/);
  assert.doesNotMatch(sheet, /place-ha/, 'moving in Home Assistant stays one at a time');
});

test('the interface lock covers selecting and adding', () => {
  for (const a of ['find-select', 'find-pick', 'find-sel-clear', 'place-open-many']) assert.ok(isLockedAct(a), a);
});
