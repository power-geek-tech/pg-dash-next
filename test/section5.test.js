// Section 5: Security. Door lists keep their per-display order and hidden items, doors read clearly as open or
// closed with how long they've been open, the alarm panel is opt-in, and camera order picks the main view.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile, defaultProfile} from '../src/core/profiles.js';
import {cleanSections, arranged, hidePatch, orderPatch} from '../src/core/arrange.js';
import {renderSecurity, openingRow, ago} from '../src/ui/security.js';
import {menuSheet} from '../src/ui/sheets.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {allSettings} from './settings-pages.js';

const s = (state, attributes = {}, ago = 0) => ({state, attributes, last_changed: new Date(NOW - ago).toISOString()});
const NOW = Date.parse('2026-06-01T12:00:00Z');
const house = {
  areas: [{area_id: 'hall', name: 'Hall'}, {area_id: 'den', name: 'Den'}],
  entities: [],
  states: {
    'binary_sensor.front_door_contact': s('on', {friendly_name: 'Front Door Contact', device_class: 'door'}, 12 * 6e4),
    'binary_sensor.patio_door': s('off', {friendly_name: 'Patio Door', device_class: 'door'}),
    'binary_sensor.porch_door': s('unavailable', {friendly_name: 'Porch Door', device_class: 'door'}),
    'binary_sensor.den_door': s('on', {friendly_name: 'Den Door', device_class: 'door'}, 125 * 6e4),
    'binary_sensor.closet_door': s('off', {friendly_name: 'Closet Door', device_class: 'door'}),
    'alarm_control_panel.house': s('disarmed', {friendly_name: 'House Alarm', supported_features: 3}),
    'camera.yard': s('idle', {friendly_name: 'Yard', entity_picture: '/api/camera_proxy/camera.yard?token=a'}),
    'camera.drive': s('idle', {friendly_name: 'Drive', entity_picture: '/api/camera_proxy/camera.drive?token=b'}),
  },
};

const ctxFor = (p, extra = {}) => {
  const m = buildModel(house);
  return {m, p, issues: [], now: new Date(NOW), arrange: null, hassUrl: u => u, camTick: 1, ...extra};
};

test('door sections keep their order and hidden items when the profile is saved', () => {
  const p0 = defaultProfile('d');
  const p1 = {...p0, ...hidePatch(p0, 'doors-out', 'binary_sensor.patio_door', true)};
  const p2 = {...p1, ...orderPatch(p1, 'doors-in', ['binary_sensor.den_door', 'binary_sensor.closet_door'])};
  const saved = normalizeProfile(JSON.parse(JSON.stringify(p2)));
  assert.deepEqual(saved.hidden, {'doors-out': ['binary_sensor.patio_door'], 'home-cards': ['card.camera', 'card.chores', 'card.todo']}, 'a new display hides the camera card until one is chosen, and 3.2.0’s chores and to-do cards until added');
  assert.deepEqual(saved.order['doors-in'], ['binary_sensor.den_door', 'binary_sensor.closet_door']);
  assert.deepEqual(cleanSections({'home-media': ['media_player.x'], 'bad--': ['light.a'], 'room:kitchen': ['light.k']}),
    {'home-media': ['media_player.x'], 'room:kitchen': ['light.k']});
  assert.deepEqual(arranged(saved, 'doors-out', ['binary_sensor.front_door_contact', 'binary_sensor.patio_door']), ['binary_sensor.front_door_contact']);
});

test('open and closed doors look different and show how long they have been open', () => {
  const {m} = ctxFor(defaultProfile('d'));
  const b = {cls: '', attrs: '', badge: '', grip: '', on: false};
  const row = id => openingRow(m.entities[id], new Date(NOW), b);
  const front = row('binary_sensor.front_door_contact');
  assert.match(front, /opening open bad/);
  assert.match(front, /class="open-for"[^>]*>12 min</);
  assert.match(front, /<b>Front Door<\/b><span>Open</);
  const den = row('binary_sensor.den_door');
  assert.match(den, /opening open inside/);
  assert.doesNotMatch(den, /open bad/);
  assert.match(den, />2 h 5 min</);
  const patio = row('binary_sensor.patio_door');
  assert.match(patio, /opening ok/);
  assert.doesNotMatch(patio, /open-for/);
  assert.notEqual(front.match(/<svg[\s\S]*?<\/svg>/)[0], patio.match(/<svg[\s\S]*?<\/svg>/)[0], 'open and closed icons differ');
  const porch = row('binary_sensor.porch_door');
  assert.match(porch, /opening unknown bad/);
  assert.match(porch, /can’t confirm it’s closed/);
  assert.equal(ago(NOW - 30e3, NOW), 'just now');
  assert.equal(ago(NOW - 60 * 6e4, NOW), '1 h');
  assert.equal(ago(NOW - 3 * 1440 * 6e4, NOW), '3 d');
});

test('the alarm panel is hidden until this display chooses one', () => {
  const off = renderSecurity(ctxFor(defaultProfile('d')));
  assert.doesNotMatch(off, /alarmseg|Disarmed/);
  assert.match(off, /Outside doors/);
  assert.match(off, /class="cams"/);
  const p = normalizeProfile({...defaultProfile('d'), alarmPanel: 'alarm_control_panel.house'});
  const on = renderSecurity(ctxFor(p));
  assert.match(on, /alarmseg/);
  assert.match(on, /House Alarm · Disarmed/);
  assert.equal(normalizeProfile({alarmPanel: 'light.x'}).alarmPanel, null);
  // A panel this house doesn't have (another install's profile) shows nothing.
  assert.doesNotMatch(renderSecurity(ctxFor({...p, alarmPanel: 'alarm_control_panel.gone'})), /alarmseg/);
});

test('Settings offers the alarm panel only where an alarm entity can arm', () => {
  const args = p => ({m: buildModel(house), p, layout: {name: 'wide', width: 1280, height: 800}, household: {hidden: []}, states: house.states, synced: true, version: 't', browser: null});
  const html = allSettings(args(defaultProfile('d')));
  assert.match(html, /data-set="alarmPanel"/);
  assert.match(html, /<option value="" >Off|<option value="">Off/);
  const none = {...house, states: Object.fromEntries(Object.entries(house.states).filter(([k]) => !k.startsWith('alarm_control_panel.')))};
  const html2 = allSettings({...args(defaultProfile('d')), m: buildModel(none), states: none.states});
  assert.doesNotMatch(html2, /alarmPanel/);
});

test('camera order picks the main view, and survives a save', () => {
  const p0 = defaultProfile('d');
  const p = normalizeProfile({...p0, ...orderPatch(p0, 'cameras', ['camera.yard', 'camera.drive'])});
  const html = renderSecurity(ctxFor(p));
  assert.ok(html.indexOf('cam-camera.yard') < html.indexOf('cam-camera.drive'), 'Yard is the large first feed');
  const p2 = normalizeProfile({...p, ...orderPatch(p, 'cameras', ['camera.drive', 'camera.yard'])});
  const html2 = renderSecurity(ctxFor(p2));
  assert.ok(html2.indexOf('cam-camera.drive') < html2.indexOf('cam-camera.yard'));
});

test('an open garage shows once, by its full name, when its opener and contact sensor share a name', async () => {
  const {findIssues} = await import('../src/core/issues.js');
  const g = {
    // As the real opener is registered: in the Garage area, so its short name is just "Door".
    areas: [{area_id: 'garage', name: 'Garage'}], entities: [{entity_id: 'cover.opener_door', device_id: 'd-op', area_id: 'garage', name: 'Garage Door'}],
    devices: [{id: 'd-op', name: 'opener 86b3cb'}],
    states: {
      'cover.opener_door': s('open', {friendly_name: 'Garage Door', device_class: 'garage'}),
      'binary_sensor.garage_door_contact': s('on', {friendly_name: 'Garage Door Contact', device_class: 'garage_door'}, 20 * 6e4),
      'binary_sensor.back_door': s('on', {friendly_name: 'Back Door', device_class: 'door'}, 20 * 6e4),
    },
  };
  const gm = buildModel(g);
  assert.equal(gm.entities['cover.opener_door'].name, 'Door');
  const titles = findIssues(gm, {now: NOW}).map(i => i.title);
  assert.deepEqual(titles.sort(), ['Back Door open', 'Garage Door open']);
});


test('live view is saved per camera and offered in its hold menu', () => {
  const p = normalizeProfile({...defaultProfile('d'), liveCameras: ['camera.yard', 'light.bad']});
  assert.deepEqual(p.liveCameras, ['camera.yard']);
  const ctx = ctxFor(p), html = renderSecurity(ctx);
  assert.match(html, /data-camera-stream="camera.yard"/);
  assert.doesNotMatch(html, /data-camera-stream="camera.drive"/);
  // Since 2.13.9 (item 23) a switch: Live view, on or off.
  assert.match(menuSheet(ctx, {id: 'camera.yard', section: 'cameras', haName: 'Yard'}), /data-act="cam-live"[^>]*role="switch" aria-checked="true"/);
  assert.match(menuSheet(ctx, {id: 'camera.drive', section: 'cameras', haName: 'Drive'}), /data-act="cam-live"[^>]*role="switch" aria-checked="false"/);
  assert.deepEqual(readSettings(exportSettings(p)).file.settings.liveCameras, ['camera.yard']);
});
