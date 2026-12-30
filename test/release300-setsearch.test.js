// Follow-up 14: Settings is an overview with a page per section. Every setting still has a home, and Back goes section → overview → Default Page.
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {ha as house} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {resolveLayout} from '../src/core/layout.js';
import {renderSettings, settingsIndex, searchSettings} from '../src/ui/settings.js';

const states = {...house.states, 'sensor.meter_power': {state: '900', attributes: {friendly_name: 'Meter', device_class: 'power', unit_of_measurement: 'W'}}, 'calendar.family': {state: 'off', attributes: {friendly_name: 'Family'}}, 'todo.chores': {state: '1', attributes: {friendly_name: 'Chores'}},
  'person.sam': {state: 'home', attributes: {friendly_name: 'Sam'}}, 'sensor.den_next_alarm': {state: 'unavailable', attributes: {device_class: 'timestamp'}}, 'timer.egg': {state: 'idle', attributes: {friendly_name: 'Egg'}}, 'input_text.tablet_page': {state: '', attributes: {friendly_name: 'Tablet page'}},
  'binary_sensor.kitchen_back_door': {state: 'off', attributes: {friendly_name: 'Back Door', device_class: 'door'}},
  'alarm_control_panel.home': {state: 'disarmed', attributes: {friendly_name: 'Alarm', supported_features: 3}}};
const m = buildModel({...house, states});
const phone = {width: 412, height: 915}, tablet = {width: 1280, height: 800}, portrait = {width: 640, height: 1024}, echo = {width: 788, height: 394};
const page = (section, size = phone, patch = {}, ctx = {}) => renderDeep({m, p: normalizeProfile({...defaultProfile('d', 'kitchen'), os: 'android', deviceType: 'tablet', deviceSize: 'medium', ...patch}), section,
  layout: resolveLayout(size), household: {hidden: []}, states, synced: true, version: '9.9.9', browser: null, kiosk: true, find: {m, p: normalizeProfile({...defaultProfile('d', 'kitchen'), ...patch}), states, registry: new Map(house.entities.map(e => [e.entity_id, e])), devices: house.devices, areas: house.areas}, ...ctx});
const ctxOf = (patch = {}) => { const p = normalizeProfile({...defaultProfile('d', 'kitchen'), os: 'android', deviceType: 'tablet', deviceSize: 'medium', ...patch});
  return {m, p, layout: resolveLayout(phone), household: {hidden: []}, states, synced: true, version: '9.9.9', browser: null, kiosk: true, find: {m, p, states, registry: new Map(house.entities.map(e => [e.entity_id, e])), devices: house.devices, areas: house.areas}}; };

test('Settings search finds settings by name and note, and sections by name (GitHub #14)', () => {
  const ctx = ctxOf(), idx = settingsIndex(ctx);
  assert.ok(idx.length > 60, `indexed ${idx.length}`);
  const burn = searchSettings(idx, 'burn-in', ctx.p);
  assert.equal(burn[0].sec, 'clock');
  assert.equal(burn[0].label, 'Reduce burn-in');
  assert.equal(searchSettings(idx, 'clock mode', ctx.p)[0].top, true);
  assert.deepEqual(searchSettings(idx, '', ctx.p), []);
  assert.deepEqual(searchSettings(idx, 'zzqx', ctx.p), []);
});

test('the overview has the search box; a query swaps the groups for results', () => {
  assert.match(page(null), /data-set-search/);
  const html = renderDeep({...ctxOf(), section: null, setQ: 'time size'});
  assert.match(html, /data-set-groups hidden/);
  assert.match(html, /data-act="set-find" data-v="clock" data-sub="look" data-label="Time size"/);
});
