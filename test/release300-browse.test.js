import {test} from 'node:test';
import assert from 'node:assert/strict';
import {browseGroups} from '../src/core/finder.js';
import {findList} from '../src/ui/finder.js';

const st = (name) => ({state: 'on', attributes: {friendly_name: name}});
const find = {
  m: {entities: {}, rooms: {}, vehicles: {}}, p: {aliases: {'light.b': 'Bedside'}, shortcuts: [], placed: {}},
  states: {'light.a': st('Lamp'), 'light.b': st('B'), 'sensor.t': st('Temp'), 'switch.x': st('Fan plug'), 'sensor.diag': st('Signal')},
  registry: new Map([['light.a', {area_id: 'den'}], ['light.b', {device_id: 'd1'}], ['sensor.t', {area_id: 'den'}], ['sensor.diag', {area_id: 'den', entity_category: 'diagnostic'}]]),
  devices: [{id: 'd1', area_id: 'bed'}], areas: [{area_id: 'den', name: 'Den'}, {area_id: 'bed', name: 'Bedroom'}],
};

test('browse by room: rooms by name, No room last, controls before sensors, diagnostics counted not listed', () => {
  const {groups, skipped} = browseGroups(find, 'room');
  assert.deepEqual(groups.map(g => g.name), ['Bedroom', 'Den', 'No room']);
  assert.deepEqual(groups[1].ids, ['light.a', 'sensor.t']);
  assert.equal(skipped, 1);
  assert.ok(browseGroups(find, 'room', {minor: true}).groups[1].ids.includes('sensor.diag'));
});

test('browse by kind, and only an opened group draws rows', () => {
  assert.deepEqual(browseGroups(find, 'kind').groups.map(g => g.name), ['Light', 'Sensor', 'Switch']);
  const ctx = {find, p: find.p, m: find.m};
  const shut = findList({...ctx, findBrowse: {by: 'kind'}}, '');
  assert.match(shut, /data-act="find-bgroup" data-v="Light"/);
  assert.doesNotMatch(shut, /data-act="find-open"/);
  const open = findList({...ctx, findBrowse: {by: 'kind', open: 'Light'}}, '');
  assert.match(open, /Bedside/);
  assert.match(findList(ctx, ''), /Browse by room/);
  assert.doesNotMatch(findList(ctx, 'lamp'), /Browse by room/);
});
