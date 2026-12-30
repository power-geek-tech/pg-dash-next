// 2.15.5: Security's doors move between sections from a clearer menu row, and Home Assistant labels can set it for every display
// (item 45); a phone's navigation can sit in a different place when it's turned sideways (item 6).
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel, labelKind} from '../src/core/model.js';
import {fromDisplayRegistry} from '../src/core/hass.js';
import {defaultProfile, normalizeProfile, dockOf, dockPair} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {menuSheet} from '../src/ui/sheets.js';
import {contactSheet} from '../src/ui/finder.js';
import {securityLists} from '../src/core/quick.js';
import {renderSettings} from '../src/ui/settings.js';

const st = (state, attributes = {}) => ({state, attributes, last_changed: '2026-12-19T08:00:00Z', last_updated: '2026-12-19T08:00:00Z'});
const house = (labels = {}) => ({areas: [{area_id: 'hall', name: 'Hall'}], labels: [{id: 'outside_door', name: 'Outside door'}, {id: 'x1', name: 'NOT A DOOR'}, {id: 'spook', name: 'Excluded from Spook'}],
  entities: ['binary_sensor.kit_door', 'binary_sensor.front_door', 'binary_sensor.shed_door'].map(id => ({entity_id: id, area_id: 'hall', labels: labels[id] || []})),
  states: {'binary_sensor.kit_door': st('off', {friendly_name: 'Kit’s Door', device_class: 'door'}), 'binary_sensor.front_door': st('off', {friendly_name: 'Front Door', device_class: 'door'}),
    'binary_sensor.shed_door': st('off', {friendly_name: 'Shed Door', device_class: 'door'})}});

test('item 45: a label in Home Assistant says what a door is on, by name and in any case', () => {
  const names = new Map([['a', 'Outside door'], ['b', 'inside-door'], ['c', 'Window'], ['d', 'Not a Door'], ['e', 'Garden']]);
  assert.equal(labelKind(['e', 'a'], names), 'outside');
  assert.equal(labelKind(['b'], names), 'inside');
  assert.equal(labelKind(['c'], names), 'window');
  assert.equal(labelKind(['d'], names), 'none');
  assert.equal(labelKind(['e'], names), null);
  assert.equal(labelKind(['outside_door'], new Map()), 'outside', 'a label id alone still reads');
  assert.equal(labelKind(undefined, names), null);
});

test('item 45: the display’s choice wins, then the label, then the name', () => {
  const lists = (labels, contactKinds) => securityLists(buildModel(house(labels), {contactKinds}));
  assert.deepEqual(lists({}).inside.sort(), ['binary_sensor.kit_door', 'binary_sensor.shed_door'], 'by name: only Front is outside');
  const l = {'binary_sensor.kit_door': ['outside_door'], 'binary_sensor.shed_door': ['x1', 'spook']};
  assert.deepEqual(lists(l).outside.sort(), ['binary_sensor.front_door', 'binary_sensor.kit_door']);
  assert.deepEqual(lists(l).inside, [], 'Not a door leaves the shed out');
  assert.deepEqual(lists(l, {'binary_sensor.kit_door': 'inside'}).inside, ['binary_sensor.kit_door'], 'this display’s choice wins');
  const m = buildModel(house(l));
  assert.equal(m.contacts.find(c => c.id === 'binary_sensor.kit_door').labeled, 'outside');
});

test('item 45: labels come from the display registry and the label registry', () => {
  const out = fromDisplayRegistry({entities: [{ei: 'binary_sensor.a', lb: ['outside_door']}, {ei: 'binary_sensor.b'}]});
  assert.deepEqual(out.map(e => e.labels), [['outside_door'], []]);
});

test('item 45: the menu says Change type and what it is now; the picker says where each choice puts it', () => {
  const m = buildModel(house({'binary_sensor.kit_door': ['outside_door']}));
  const p = defaultProfile('d', 'hall'), ctx = {m, p, now: new Date(), use24: false, layout: {name: 'wide'}};
  const menu = menuSheet(ctx, {type: 'item', id: 'binary_sensor.front_door', section: 'doors-out', haName: 'Front Door'});
  assert.match(menu, /Change type/);
  assert.match(menu, /Now: Outside door/);   // 3.1.1: Change type says what it is now
  assert.doesNotMatch(menu, /What is it on\?/);
  const pick = contactSheet(ctx, 'binary_sensor.kit_door');
  assert.match(pick, /Outside door, from its label in Home Assistant/);
  assert.match(pick, /In Inside doors · /);
  assert.match(pick, /give the sensor a label in Home Assistant named Outside door, Inside door, Window or Not a door/);
  assert.match(contactSheet(ctx, 'binary_sensor.shed_door'), /Inside door, judging by its name/);
});

test('item 6: a phone turned sideways keeps its upright place until landscape has its own', () => {
  const p = normalizeProfile({...defaultProfile('d'), layout: 'phone', dockPhone: 'bottom'});
  assert.equal(p.dockPhoneWide, null, 'updates change nothing');
  assert.equal(dockOf(p, 'phone', false), 'bottom');
  assert.equal(dockOf(p, 'phone', true), 'bottom');
  const q = {...p, dockPhoneWide: 'left'};
  assert.equal(dockOf(q, 'phone', true), 'left');
  assert.equal(dockOf(q, 'phone', false), 'bottom');
  assert.equal(dockOf({...q, dockWide: 'right'}, 'mini', true), 'right', 'landscape layouts keep their own');
  assert.equal(normalizeProfile({...p, dockPhoneWide: 'diagonal'}).dockPhoneWide, null);
});

test('item 6: Settings shows both navigation positions this display uses', () => {
  assert.deepEqual(dockPair({layout: 'phone'}, 'phone'), ['dockPhone', 'dockPhoneWide']);
  assert.deepEqual(dockPair({layout: 'auto', deviceType: 'phone'}, 'mini'), ['dockPhone', 'dockWide'], 'Auto: sideways is Mini');
  assert.deepEqual(dockPair({layout: 'auto'}, 'wide'), ['dock', 'dockWide']);
  const m = buildModel(house());
  const p = normalizeProfile({...defaultProfile('d'), layout: 'phone'});
  const html = renderDeep({m, p, now: new Date(), use24: false, section: 'navigation', layout: {name: 'phone', width: 844, height: 390, zoom: 1}, household: {}, states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, events: []});
  assert.match(html, /Dock position – Portrait/);
  assert.match(html, /Dock position – Landscape/);
  assert.match(html, /data-k="dockPhoneWide"/);
  assert.match(html, /as upright until you pick one/);
});

test('item 6: the landscape choice is exported and comes back', () => {
  const p = normalizeProfile({...defaultProfile('d'), dockPhoneWide: 'left'});
  const has = {entity: () => true, device: () => true, area: () => true};
  assert.equal(planImport(readSettings(exportSettings(p, {version: '2.15.5'})).file, normalizeProfile(defaultProfile('e')), has).profile.dockPhoneWide, 'left');
});
