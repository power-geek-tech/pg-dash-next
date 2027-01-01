// Item 243: a Custom doorbell (a contact, motion sensor or button rings it, with its own camera), and Reolink's Visitor sensor.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {doorbells, customBellChoices, customBell, ringingBells, chosenBellCam, cleanDoorbell, bellCamera, rang} from '../src/core/doorbell.js';
import {planImport, exportSettings} from '../src/core/transfer.js';
import {normalizeProfile} from '../src/core/profiles.js';

const bs = (dc, name, state = 'off') => ({state, attributes: {friendly_name: name, ...(dc ? {device_class: dc} : {})}});
const states = {
  'binary_sensor.front_door': bs('door', 'Front Door'),
  'binary_sensor.porch_motion': bs('motion', 'Porch Motion'),
  'binary_sensor.hall_presence': bs('occupancy', 'Hall'),
  'binary_sensor.bell_input': bs(null, 'Bell Input'),
  'binary_sensor.leak': bs('moisture', 'Leak'),
  'binary_sensor.fw': bs(null, 'Firmware'),
  'event.bell_button': {state: 'unknown', attributes: {friendly_name: 'Bell Button', device_class: 'button', event_types: ['single_push']}},
  'event.ring': {state: 'unknown', attributes: {friendly_name: 'Ring', device_class: 'doorbell'}},
  'binary_sensor.reolink_visitor': bs(null, 'Reolink Visitor'),
};
const registry = new Map([
  ['binary_sensor.fw', {entity_id: 'binary_sensor.fw', entity_category: 'diagnostic'}],
  ['binary_sensor.reolink_visitor', {entity_id: 'binary_sensor.reolink_visitor', platform: 'reolink', translation_key: 'visitor', device_id: 'rd'}],
  ['binary_sensor.front_door', {entity_id: 'binary_sensor.front_door', area_id: 'porch'}],
]);

test('243: Reolink’s Visitor sensor is a doorbell; another unclassed Reolink sensor is not', () => {
  assert.deepEqual(doorbells(states, registry).map(b => b.id), ['binary_sensor.reolink_visitor', 'event.ring']);
  const other = new Map([['binary_sensor.reolink_visitor', {platform: 'reolink', translation_key: 'cry'}]]);
  assert.deepEqual(doorbells(states, other).map(b => b.id), ['event.ring']);
});

test('243: the custom doorbell’s choices: contacts, motion, buttons, other sensors; never diagnostics, other classes or doorbells', () => {
  const g = customBellChoices(states, registry);
  assert.deepEqual(g.map(x => [x.kind, x.items.map(i => i.id)]), [
    ['contact', ['binary_sensor.front_door']],
    ['motion', ['binary_sensor.hall_presence', 'binary_sensor.porch_motion']],
    ['button', ['event.bell_button']],
    ['other', ['binary_sensor.bell_input']],
  ]);
});

test('243: stored per display, cleaned, its camera dropped with it; rings with the smart doorbells', () => {
  assert.equal(cleanDoorbell({on: true, custom: 'light.x', customCam: 'camera.p'}).custom, undefined, 'only a sensor or an event');
  assert.deepEqual(Object.keys(cleanDoorbell({custom: null, customCam: 'camera.p'})), ['on', 'id', 'cam', 'secs', 'buttons'], 'nothing new stored until one is chosen');
  const set = cleanDoorbell({on: true, custom: 'binary_sensor.front_door', customCam: 'camera.p', cam: 'camera.bell'});
  assert.deepEqual(set, {on: true, id: null, cam: 'camera.bell', secs: 60, buttons: [], custom: 'binary_sensor.front_door', customCam: 'camera.p'});
  assert.deepEqual(customBell(set, states, registry), {id: 'binary_sensor.front_door', name: 'Front Door', device: null, area: 'porch', custom: true});
  assert.equal(customBell({...set, custom: 'binary_sensor.gone'}, states, registry), null);
  assert.deepEqual(ringingBells(set, states, registry).map(b => b.id), ['binary_sensor.reolink_visitor', 'event.ring', 'binary_sensor.front_door']);
  assert.deepEqual(ringingBells({...set, id: 'event.ring'}, states, registry).map(b => b.id), ['event.ring', 'binary_sensor.front_door'], 'one smart doorbell chosen: the custom one still rings');
  assert.deepEqual(ringingBells({...set, on: false}, states, registry), []);
  assert.deepEqual(ringingBells({on: true, custom: 'event.ring'}, states, registry).map(b => b.id), ['binary_sensor.reolink_visitor', 'event.ring'], 'no double');
});

test('243: each doorbell its own camera: the custom one’s choice, else found in its room', () => {
  const set = cleanDoorbell({on: true, custom: 'binary_sensor.front_door', cam: 'camera.bell'}), bell = customBell(set, states, registry);
  const cams = [{id: 'camera.bell', device: 'x', room: 'yard', available: true}, {id: 'camera.porch', device: 'y', room: 'porch', available: true}];
  assert.equal(chosenBellCam(set, bell), null, 'the smart doorbell’s camera isn’t the custom one’s');
  assert.equal(bellCamera(bell, cams, {chosen: chosenBellCam(set, bell)}), 'camera.porch');
  assert.equal(bellCamera(bell, cams, {chosen: chosenBellCam({...set, customCam: 'camera.bell'}, bell)}), 'camera.bell');
  assert.equal(chosenBellCam(set, {id: 'event.ring'}), 'camera.bell');
});

test('243: a contact or motion sensor rings when it turns on; a button on each press', () => {
  const on = id => ({...states, [id]: {...states[id], state: 'on'}});
  assert.equal(rang('binary_sensor.front_door', states, on('binary_sensor.front_door')), true);
  assert.equal(rang('binary_sensor.porch_motion', states, on('binary_sensor.porch_motion')), true);
  assert.equal(rang('binary_sensor.front_door', on('binary_sensor.front_door'), states), false, 'closing never rings');
  const now = Date.now(), press = {...states, 'event.bell_button': {state: new Date(now).toISOString(), attributes: {...states['event.bell_button'].attributes, event_type: 'single_push'}}};
  assert.equal(rang('event.bell_button', states, press, now), true);
});

test('243: a backup brings the custom doorbell along, and drops it when the sensor is gone', () => {
  const cur = normalizeProfile({id: 'd', name: 'Hall', doorbell: {on: true, custom: 'binary_sensor.front_door', customCam: 'camera.porch'}});
  const keep = planImport(JSON.parse(exportSettings(cur)), cur, {entity: () => true, area: () => true, device: () => true}, {keepName: true});
  assert.equal(keep.profile.doorbell.custom, 'binary_sensor.front_door');
  assert.equal(keep.profile.doorbell.customCam, 'camera.porch');
  const gone = planImport(JSON.parse(exportSettings(cur)), cur, {entity: id => id !== 'binary_sensor.front_door', area: () => true, device: () => true}, {keepName: true});
  assert.equal(gone.profile.doorbell.custom ?? null, null);
  assert.equal(gone.profile.doorbell.customCam ?? null, null);
  assert.ok(gone.gone.includes('binary_sensor.front_door'));
});

test('243: Settings → Security → Doorbell has a Custom doorbell group, and the ring uses it', () => {
  const set = readFileSync(new URL('../src/ui/settings.js', import.meta.url), 'utf8'), idx = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(set, /setCard\('Custom doorbell'/);
  assert.match(set, /data-bell="custom"/);
  assert.match(idx, /ringingBells\(set, after/);
});

test('243: anyone chooses the custom doorbell on an unlocked display; the Interface lock refuses a change', async () => {
  const {renderSettings} = await import('../src/ui/settings.js');
  const {buildModel} = await import('../src/core/model.js');
  const {defaultProfile} = await import('../src/core/profiles.js');
  const m = buildModel({areas: [{area_id: 'porch', name: 'Porch'}], entities: [], states: {}});
  const p = normalizeProfile({...defaultProfile('d1', 'porch'), doorbell: {on: true, custom: 'binary_sensor.front_door'}});
  const page = admin => renderSettings({m, p, layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states, registry, synced: true, version: '9.9.9', browser: null,
    find: {m, p, states, registry}, section: 'security', setSub: 'bell', plain: true, admin});
  assert.match(page(true), /data-bell="custom"/);
  assert.match(page(false), /data-bell="custom"/, 'not only administrators, until 181');
  const idx = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(idx, /t\.matches\('\[data-bell\]'\)\) \{[^\n]*\n\s*if \(this\._profile\.locked\)/, 'the change handler refuses it while locked');
});

test('243: with a smart doorbell found, Rings from’s empty choice says Automatic and names it; without one, None', async () => {
  const {renderSettings} = await import('../src/ui/settings.js');
  const {buildModel} = await import('../src/core/model.js');
  const {defaultProfile} = await import('../src/core/profiles.js');
  const m = buildModel({areas: [{area_id: 'porch', name: 'Porch'}], entities: [], states: {}});
  const p = normalizeProfile({...defaultProfile('d1', 'porch'), doorbell: {on: true}});
  const page = (st, reg) => renderSettings({m, p, layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: st, registry: reg, synced: true, version: '9.9.9', browser: null,
    find: {m, p, states: st, registry: reg}, section: 'security', setSub: 'bell', plain: true, admin: true});
  const first = html => html.match(/data-bell="custom"[^>]*><option value="" selected>([^<]*)</)?.[1];
  const one = {...states}; delete one['binary_sensor.reolink_visitor'];
  assert.equal(first(page(one, new Map())), 'Automatic (Ring)');
  assert.equal(first(page(states, registry)), 'Automatic (your doorbells)');
  const none = Object.fromEntries(Object.entries(one).filter(([id]) => id !== 'event.ring'));
  assert.equal(first(page(none, new Map())), 'None');
});
