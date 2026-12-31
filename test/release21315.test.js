// 2.13.15: Move to another room from the press-and-hold menu (item 2). On this display by default; an admin can move it in Home Assistant too.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile, defaultProfile} from '../src/core/profiles.js';
import {menuSheet} from '../src/ui/sheets.js';
import {pickRoomSheet, moveInfo} from '../src/ui/finder.js';
import {isLockedAct} from '../src/core/lock.js';
import {menuAll} from './am-pages.js';

const st = name => ({state: 'on', attributes: {friendly_name: name}, last_changed: new Date().toISOString()});
const areas = [{area_id: 'kitchen', name: 'Kitchen'}, {area_id: 'office', name: 'Office'}];
const devices = [{id: 'plug', name: 'Smart Plug', area_id: 'kitchen'}];
const entities = [
  {entity_id: 'switch.kettle', device_id: 'plug', area_id: null}, {entity_id: 'sensor.plug_power', device_id: 'plug', area_id: null},
  {entity_id: 'sensor.plug_signal', device_id: 'plug', area_id: 'office'}, {entity_id: 'light.lamp', device_id: null, area_id: 'kitchen'},
];
const states = {'switch.kettle': st('Kettle'), 'sensor.plug_power': st('Plug Power'), 'sensor.plug_signal': st('Plug Signal'), 'light.lamp': st('Lamp')};
const m = buildModel({areas, devices, entities, states});
const p = normalizeProfile(defaultProfile('d'));
const ctx = {m, p, issues: [], now: new Date(), arrange: null, hassUrl: u => u};

test('the press-and-hold menu offers Move to another room for a device that can be in a room', () => {
  assert.match(menuAll(ctx, {id: 'light.lamp', section: 'room:kitchen', haName: 'Lamp'}), /data-act="place-open"[^>]*>[\s\S]*?Move to another room[\s\S]*?Now in Kitchen/);
  assert.doesNotMatch(menuAll(ctx, {id: 'area.kitchen', haName: 'Kitchen'}), /place-open/);
  assert.doesNotMatch(menuAll({...ctx, p: {...p, locked: true}}, {id: 'light.lamp', section: 'room:kitchen', haName: 'Lamp'}), /place-open/);
});

test('admins get the Home Assistant switch; everyone else a quiet line instead', () => {
  const admin = pickRoomSheet({...ctx, admin: true}, {id: 'light.lamp'});
  assert.match(admin, /data-act="place-ha"[^>]*role="switch" aria-checked="false"[\s\S]*Also move it in Home Assistant/);
  assert.match(admin, /on this display only/);
  assert.match(pickRoomSheet({...ctx, admin: true}, {id: 'light.lamp', ha: true}), /in Home Assistant too[\s\S]*aria-checked="true"/);
  const user = pickRoomSheet(ctx, {id: 'light.lamp'});
  assert.doesNotMatch(user, /data-act="place-ha"/);
  assert.match(user, /needs an administrator\. Ask yours to do it/);
  assert.doesNotMatch(pickRoomSheet({...ctx, admin: true}, {id: 'sensor.x', kind: 'temperature'}), /data-act="place-ha"/, 'not when choosing a room’s reading');
});

test('moveInfo finds the device and only the entities that take their room from it', () => {
  assert.deepEqual(moveInfo('switch.kettle', entities, devices, states), {device: {id: 'plug', name: 'Smart Plug'}, others: ['Plug Power'], own: null});
  assert.deepEqual(moveInfo('light.lamp', entities, devices, states), {device: null, others: [], own: 'kitchen'});
});

test('asking first: whole device or just this one when the device has others, else one Move', () => {
  const both = pickRoomSheet({...ctx, admin: true, move: moveInfo('switch.kettle', entities, devices, states)}, {id: 'switch.kettle', ha: true, ask: 'office'});
  assert.match(both, /Move it in Home Assistant\?/);
  assert.match(both, /Smart Plug[\s\S]*one other entity: Plug Power/);
  assert.match(both, /data-act="place-ha-cancel"[\s\S]*data-v="entity"[^>]*>Just this one[\s\S]*data-v="device"[^>]*>The whole device/);
  const one = pickRoomSheet({...ctx, admin: true, move: moveInfo('light.lamp', entities, devices, states)}, {id: 'light.lamp', ha: true, ask: 'office'});
  assert.match(one, /data-v="entity"[^>]*>Move</);
  assert.doesNotMatch(one, /whole device/);
  const alone = {device: {id: 'plug', name: 'Smart Plug'}, others: [], own: null};
  assert.match(pickRoomSheet({...ctx, admin: true, move: alone}, {id: 'switch.kettle', ha: true, ask: 'office'}), /data-v="device"[^>]*>Move</, 'the only entity of its device moves with it');
});

test('the new actions are held back by Interface lock', () => {
  for (const a of ['place-open', 'place', 'place-ha', 'place-ha-cancel', 'place-ha-do']) assert.ok(isLockedAct(a), a);
});
