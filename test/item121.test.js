// Item 121: Find a Device's filters: kinds, On only, and New devices (dated by Home Assistant's device registry).
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings} from '../src/core/transfer.js';
import {isLockedAct} from '../src/core/lock.js';
import {isOnNow, newSince, findFilter, findKinds, newDeviceCount, findDevices, browseGroups, FIND_NEW_DAYS} from '../src/core/finder.js';
import {findList} from '../src/ui/finder.js';

const NOW = Date.UTC(2026, 11, 26, 12), sec = NOW / 1000, DAY = 86400;
const st = (id, state, name) => [id, {entity_id: id, state, attributes: {friendly_name: name || id}}];
function find(p = {}) {
  const states = Object.fromEntries([st('light.desk', 'on', 'Desk Lamp'), st('light.hall', 'off', 'Hall'), st('switch.kettle', 'on', 'Kettle'), st('cover.blind', 'open', 'Blind'),
    st('lock.front', 'locked', 'Front Door'), st('climate.den', 'heat', 'Den'), st('media_player.tv', 'playing', 'TV'), st('sensor.plug_power', '4', 'Plug Power'), st('binary_sensor.door', 'off', 'Door'),
    st('input_boolean.guest', 'on', 'Guest'), st('switch.plug_led', 'on', 'Plug LED')]);
  const registry = new Map([['switch.kettle', {device_id: 'dnew'}], ['sensor.plug_power', {device_id: 'dnew'}], ['switch.plug_led', {device_id: 'dnew', entity_category: 'config'}], ['light.desk', {device_id: 'dold'}], ['light.hall', {device_id: 'dundated'}]]);
  const devices = [{id: 'dnew', name: 'Kettle Plug', created_at: sec - 2 * DAY}, {id: 'dold', name: 'Desk', created_at: sec - 90 * DAY}, {id: 'dundated', name: 'Hall', created_at: 0}, {id: 'dgone', name: 'Gone', created_at: sec - DAY}];
  return {m: {entities: {}, rooms: {}, vehicles: {}}, p: normalizeProfile({...defaultProfile('d'), ...p}), states, registry, devices, areas: [], now: NOW};
}

test('121: findSeen is off on new displays, kept only as a time, and stays on this display', () => {
  assert.equal(defaultProfile('d').findSeen, null);
  assert.equal(normalizeProfile({findSeen: 'soon'}).findSeen, null);
  assert.equal(normalizeProfile({findSeen: 1798000000}).findSeen, 1798000000);
  assert.equal(exportSettings ? JSON.stringify(exportSettings({...defaultProfile('d'), findSeen: 5}, {})).includes('findSeen') : false, false);
  assert.ok(isLockedAct('find-seen'));
  for (const a of ['find-on', 'find-new', 'find-kind', 'find-fclear']) assert.ok(!isLockedAct(a), a);
});

test('121: On only means on, open, playing, unlocked, or a thermostat not off', () => {
  const f = find();
  const on = Object.keys(f.states).filter(id => isOnNow(id, f.states[id]));
  assert.deepEqual(on.sort(), ['climate.den', 'cover.blind', 'input_boolean.guest', 'light.desk', 'media_player.tv', 'switch.kettle', 'switch.plug_led']);
  assert.equal(isOnNow('light.x', {state: 'unavailable'}), false);
  assert.equal(isOnNow('climate.x', {state: 'off'}), false);
  assert.equal(isOnNow('lock.x', {state: 'unlocked'}), true);
});

test('121: New is a device added after the mark, or in the past 30 days without one; undated devices never are', () => {
  assert.equal(newSince({}, NOW), sec - FIND_NEW_DAYS * DAY);
  assert.equal(newSince({findSeen: 123}, NOW), 123);
  const f = find(), pass = findFilter(f, {fresh: true});
  assert.ok(pass('switch.kettle') && pass('sensor.plug_power'));
  assert.ok(!pass('light.desk') && !pass('light.hall') && !pass('climate.den'), 'old, undated, and no device');
  assert.equal(newDeviceCount(f), 1, 'a dated device with nothing in Home Assistant now is not counted');
  assert.equal(newDeviceCount(find({findSeen: sec - DAY})), 0);
  assert.equal(findFilter(f, {kinds: []}), null, 'no filter, no test');
});

test('121: kind chips are the kinds the house has, controls first, settings left out', () => {
  const k = findKinds(find());
  assert.equal(k[0].name, 'Light'); assert.equal(k[0].n, 2);
  assert.equal(k.find(x => x.name === 'Switch').n, 1, 'the config LED is not counted');
  assert.equal(k.find(x => x.name === 'Sensor').n, 2, 'both kinds of sensor in one');
});

test('121: filters narrow the search, list everything with nothing typed, and apply to Browse', () => {
  const f = find(), ids = r => r.groups.flatMap(g => g.items.map(i => i.id)).sort();
  assert.deepEqual(ids(findDevices(f, '', {f: {kinds: ['Light'], on: true}})), ['light.desk']);
  assert.deepEqual(ids(findDevices(f, 'kettle', {f: {kinds: ['Switch']}})), ['switch.kettle', 'switch.plug_led'], 'a match on the device brings its settings too, as searching always has');
  assert.deepEqual(ids(findDevices(f, '', {f: {fresh: true}})), ['sensor.plug_power', 'switch.kettle']);
  const b = browseGroups(f, 'kind', {f: {on: true}});
  assert.deepEqual(b.groups.flatMap(g => g.ids).sort(), ['climate.den', 'cover.blind', 'input_boolean.guest', 'light.desk', 'media_player.tv', 'switch.kettle']);
});

test('121: the chips and the New note in the page', () => {
  const f = find(), ctx = {find: f, p: f.p, m: f.m, findF: null, usage: null};
  const plain = findList(ctx, '');
  assert.match(plain, /data-act="find-on"[^>]*aria-pressed="false"/);
  assert.match(plain, /data-act="find-new"[^>]*>New devices<span class="n">1<\/span>/);
  assert.match(plain, /data-v="Light"[^>]*>Lights<span class="n">2/);
  assert.match(plain, /Switches/);
  assert.ok(!plain.includes('find-fclear'));
  const fresh = findList({...ctx, findF: {kinds: [], fresh: true}}, '');
  assert.match(fresh, /in the past 30 days/);
  assert.match(fresh, /data-act="find-seen"/);
  assert.match(fresh, /data-act="find-fclear"/);
  assert.match(fresh, /Kettle/);
  const none = findList({...ctx, p: {...f.p, findSeen: sec}, find: find({findSeen: sec}), findF: {kinds: [], fresh: true}}, '');
  assert.match(none, /Nothing new since you last looked/);
  assert.ok(!none.includes('data-act="find-seen"'));
  const sel = findList({...ctx, findF: {kinds: ['Light'], on: false}, findSel: []}, '');
  assert.match(sel, /find-pick/, 'Select several works on a filtered list');
});

test('121: kinds PG Dash has no controls for get no chip, and the device registry keeps its dates', async () => {
  const f = find(); f.states['vacuum.robo'] = {state: 'docked', attributes: {}};
  assert.ok(!findKinds(f).some(k => k.name === 'Vacuum'));
  const {loadRegistries} = await import('../src/core/hass.js');
  const conn = {sendMessagePromise: async m => (m.type === 'config/device_registry/list' ? [{id: 'a', name: 'A', created_at: 1798000000.5}, {id: 'b', name: 'B'}] : [])};
  const reg = await loadRegistries(conn);
  assert.deepEqual(reg.devices.map(d => d.created_at), [1798000000.5, 0]);
});
