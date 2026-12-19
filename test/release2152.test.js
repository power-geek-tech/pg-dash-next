// 2.15.2: changes nobody can see wait, sensor readings wait a few seconds, registries reload on Home Assistant's events.
import test from 'node:test';
import assert from 'node:assert/strict';
import {changeUrgency, changeWait, entityUrgency, unlistedIds, CHANGE_NOW, CHANGE_SOON, CHANGE_LATER, SENSOR_WAIT_MS, REGISTRY_EVENTS} from '../src/core/churn.js';
import {readFileSync} from 'node:fs';

const st = v => ({state: String(v), attributes: {}});
const base = {
  'light.kitchen': st('on'), 'binary_sensor.front_door': st('off'), 'sensor.living_temp': st(70),
  'sensor.plug_signal': st(-60), 'binary_sensor.plug_update': st('off'), 'switch.screen': st('on'),
};
const unlisted = unlistedIds([
  {entity_id: 'sensor.plug_signal', entity_category: 'diagnostic'}, {entity_id: 'binary_sensor.plug_update', hidden: true},
  {entity_id: 'switch.screen', entity_category: 'config'}, {entity_id: 'light.kitchen'},
]);
const known = {unlisted, shown: id => ['light.kitchen', 'binary_sensor.front_door', 'sensor.living_temp', 'switch.screen'].includes(id)};
const after = patch => ({...base, ...patch});

test('the registry\'s hidden, config and diagnostic entities are unlisted', () => {
  assert.deepEqual([...unlisted].sort(), ['binary_sensor.plug_update', 'sensor.plug_signal', 'switch.screen']);
  assert.equal(unlistedIds(null).size, 0);
});

test('lights, doors and anything switched show at once; readings soon; unseen readings later', () => {
  assert.equal(changeUrgency(base, after({'light.kitchen': st('off')}), known), CHANGE_NOW);
  assert.equal(changeUrgency(base, after({'binary_sensor.front_door': st('on')}), known), CHANGE_NOW);
  assert.equal(changeUrgency(base, after({'switch.screen': st('off')}), known), CHANGE_NOW, 'a config switch (the screen, the microphone) still shows at once');
  assert.equal(changeUrgency(base, after({'sensor.living_temp': st(71)}), known), CHANGE_SOON);
  assert.equal(changeUrgency(base, after({'sensor.plug_signal': st(-61)}), known), CHANGE_LATER);
  assert.equal(changeUrgency(base, after({'binary_sensor.plug_update': st('on')}), known), CHANGE_LATER);
});

test('the most urgent change wins', () => {
  assert.equal(changeUrgency(base, after({'sensor.plug_signal': st(1), 'sensor.living_temp': st(2)}), known), CHANGE_SOON);
  assert.equal(changeUrgency(base, after({'sensor.plug_signal': st(1), 'light.kitchen': st('off')}), known), CHANGE_NOW);
});

test('an unlisted reading the model keeps anyway (placed or chosen by hand) isn\'t held back', () => {
  assert.equal(entityUrgency('sensor.plug_signal', unlisted, true), CHANGE_SOON);
  assert.equal(entityUrgency('sensor.plug_signal', unlisted, false), CHANGE_LATER);
});

test('entities added or removed, the first states and a non-state change show at once', () => {
  assert.equal(changeUrgency(base, after({'sensor.new_one': st(1)}), known), CHANGE_NOW);
  const fewer = {...base}; delete fewer['sensor.plug_signal'];
  assert.equal(changeUrgency(base, fewer, known), CHANGE_NOW);
  assert.equal(changeUrgency(undefined, base, known), CHANGE_NOW);
  assert.equal(changeUrgency(base, base, known), CHANGE_NOW, 'the same states: the theme or user changed');
});

test('nothing changed but a new states object waits for the regular redraw', () => {
  assert.equal(changeUrgency(base, {...base}, known), CHANGE_LATER);
});

test('waits: at most once a second, readings within 5 s, unseen ones not at all', () => {
  assert.equal(changeWait(CHANGE_NOW, 300, 1000), 700);
  assert.equal(changeWait(CHANGE_NOW, 5000, 1000), 0);
  assert.equal(changeWait(CHANGE_SOON, 1000, 1000), SENSOR_WAIT_MS - 1000);
  assert.equal(changeWait(CHANGE_SOON, 9000, 1000), 0);
  assert.equal(changeWait(CHANGE_LATER, 0, 1000), null);
});

test('registries reload on the four registry events', () => {
  assert.deepEqual(REGISTRY_EVENTS, ['area_registry_updated', 'floor_registry_updated', 'device_registry_updated', 'entity_registry_updated']);
});

test('a removed card stops its subscriptions and the pending rebuild', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  const gone = src.slice(src.indexOf('disconnectedCallback()'), src.indexOf('_watchRegistries() {'));
  for (const part of ['this._unwatch()', 'clearTimeout(this._pending)', 'this._unsubWx', 'this._todoSubs.clear()', 'this._regSubs']) assert.ok(gone.includes(part), part);
  assert.match(src, /if \(this\._model\) \{ this\._startTimers\(\); this\._watch\(\);/);
});
