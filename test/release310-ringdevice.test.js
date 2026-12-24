// 3.1.0 item 84: Ring device on a person's popup, through the Home Assistant app, repeated by one HA script.
import test from 'node:test';
import assert from 'node:assert/strict';
import {personRingDevices, allRingDevices, ringDefault, canRing, ringScriptReady, ringScriptOld, ringScript, ringCall, ringPhase, ringTag, RING_V, RING_MAX_S} from '../src/core/ringdevice.js';
import {alarmPlaces} from '../src/core/alarms.js';
import {defaultProfile, normalizeProfile, normalizeHousehold} from '../src/core/profiles.js';
import {isLockedAct} from '../src/core/lock.js';
import {ringBlock} from '../src/ui/person.js';

const states = {
  'person.sam': {state: 'home', attributes: {friendly_name: 'Sam', user_id: 'u_sam', device_trackers: ['device_tracker.old_tablet', 'device_tracker.pixel', 'device_tracker.router_sam'], source: 'device_tracker.pixel'}},
  'person.ava': {state: 'home', attributes: {friendly_name: 'Ava', user_id: 'u_ava', device_trackers: ['device_tracker.avas_iphone']}},
  'person.kim': {state: 'home', attributes: {friendly_name: 'Kim', device_trackers: ['device_tracker.router_kim']}},
};
const registry = new Map([
  ['device_tracker.pixel', {platform: 'mobile_app', device_id: 'd1'}], ['device_tracker.old_tablet', {platform: 'mobile_app', device_id: 'd2'}],
  ['device_tracker.router_sam', {platform: 'unifi'}], ['device_tracker.router_kim', {platform: 'unifi'}],
  ['device_tracker.avas_iphone', {platform: 'mobile_app', device_id: 'd3'}],
]);
// d1 renamed in HA: its service keeps the original name. d2's name matches no service: found by the tracker's object id.
const devices = [{id: 'd1', name: 'Pixel 8', name_by_user: 'Sam’s Phone', manufacturer: 'Google'}, {id: 'd2', name: 'SM-X200', manufacturer: 'Samsung'}, {id: 'd3', name: 'Ava’s iPhone', manufacturer: 'Apple', model: 'iPhone15,2'}];
const services = {notify: {mobile_app_pixel_8: {}, mobile_app_old_tablet: {}, mobile_app_avas_iphone: {}, mobile_app_spare: {}, notify: {}}};
const env = {states, registry, devices, services};

test('a person’s phones come from their app trackers, the one HA uses first, by the device’s original name', () => {
  const sam = personRingDevices('person.sam', env);
  assert.deepEqual(sam.map(d => [d.service, d.name, d.platform]), [['mobile_app_pixel_8', 'Sam’s Phone', 'android'], ['mobile_app_old_tablet', 'SM-X200', 'android']]);
  assert.deepEqual(personRingDevices('person.ava', env).map(d => [d.service, d.platform]), [['mobile_app_avas_iphone', 'ios']]);
  assert.deepEqual(personRingDevices('person.kim', env), [], 'a router tracker is no phone');
  assert.deepEqual(personRingDevices('person.sam', {...env, services: {notify: {}}}), [], 'no service, nothing to ring');
  assert.deepEqual(allRingDevices(services, devices).map(d => d.service), ['mobile_app_avas_iphone', 'mobile_app_old_tablet', 'mobile_app_pixel_8', 'mobile_app_spare']);
});

test('the default is this login’s choice while it’s still there', () => {
  const sam = personRingDevices('person.sam', env);
  assert.equal(ringDefault(sam, 'mobile_app_old_tablet').service, 'mobile_app_old_tablet');
  assert.equal(ringDefault(sam, 'mobile_app_gone').service, 'mobile_app_pixel_8');
  assert.equal(ringDefault([], null), null);
  assert.deepEqual(normalizeHousehold({ringDevice: {'person.sam': 'mobile_app_old_tablet', 'person.x': 'light.y', 'nope': 'mobile_app_a'}}).ringDevice, {'person.sam': 'mobile_app_old_tablet'});
  assert.deepEqual(normalizeHousehold(null).ringDevice, {});
});

test('admins ring anyone; others only themselves, unless an admin opened this display up', () => {
  assert.equal(canRing({admin: true}, 'u_ava'), true);
  assert.equal(canRing({userId: 'u_sam'}, 'u_sam'), true);
  assert.equal(canRing({userId: 'u_sam'}, 'u_ava'), false);
  assert.equal(canRing({userId: 'u_house'}, null), false, 'a shared login matches nobody');
  assert.equal(canRing({userId: 'u_house', anyone: true}, 'u_ava'), true);
  assert.equal(defaultProfile('d').ringAnyone, false);
  assert.equal(normalizeProfile({...defaultProfile('d'), ringAnyone: 'yes'}, 'd').ringAnyone, false);
  for (const a of ['ring-anyone', 'ring-setup']) assert.equal(isLockedAct(a), true);
  for (const a of ['ring-go', 'ring-stop']) assert.equal(isLockedAct(a), false);
});

test('the script only rings notify.mobile_app_*, repeats every 30 s, and stops on Found it, a swipe, Stop or 10 minutes', () => {
  const s = ringScript(), text = JSON.stringify(s);
  assert.equal(s.mode, 'parallel');
  assert.equal(s.variables.pg_dash_v, RING_V);
  assert.match(s.sequence[0].value_template, /match\('mobile_app_\[a-z0-9_\]\+\$'\)/);
  assert.match(text, /"svc":"notify\.\{\{ service \}\}"/);
  assert.match(text, new RegExp(`now\\(\\)\\.timestamp\\(\\) \\+ ${RING_MAX_S}`));
  const loop = s.sequence.find(x => x.repeat).repeat;
  assert.deepEqual(loop.sequence[1].wait_for_trigger.map(t => t.event_type), ['mobile_app_notification_action', 'mobile_app_notification_cleared', 'pg_dash_ring_stop']);
  assert.deepEqual(loop.sequence[1].timeout, {seconds: 30});
  assert.match(text, /"media_stream":"alarm_stream_max"/);
  assert.match(text, /"channel":"alarm_stream"/);
  assert.match(text, /"critical":1/);
  assert.match(text, /command_stop_tts/);
  assert.match(text, /clear_notification/);
  // Every action the script takes is that one notify service, or its stop event.
  const acts = [...text.matchAll(/"action":"([^"]+)"/g)].map(x => x[1]).filter(x => !x.startsWith('PG_DASH_FOUND'));
  assert.deepEqual([...new Set(acts)], ['{{ svc }}']);
  assert.equal(ringScriptOld({variables: {pg_dash_v: RING_V}}), false);
  assert.equal(ringScriptOld({variables: {}}), true);
  assert.equal(ringScriptReady({'script.pg_dash_find_device': {state: 'off'}}), true);
  assert.equal(ringScriptReady({}), false);
});

test('a ring call and how it’s going', () => {
  const dev = {service: 'mobile_app_pixel_8', platform: 'android'};
  assert.deepEqual(ringCall(dev, 'Sam'), ['script', 'turn_on', {entity_id: 'script.pg_dash_find_device', variables: {service: 'mobile_app_pixel_8', platform: 'android', who: 'Sam', tag: ringTag('mobile_app_pixel_8'), action: 'ring'}}]);
  assert.equal(ringCall({service: 'mobile_app_x', platform: 'ios'}, 'x'.repeat(99), 'stop')[2].who.length, 40);
  const on = {'script.pg_dash_find_device': {state: 'on'}}, off = {'script.pg_dash_find_device': {state: 'off'}}, t = 1e9;
  assert.equal(ringPhase({}, 'mobile_app_x', on, t), null);
  assert.equal(ringPhase({mobile_app_x: {at: t - 60e3}}, 'mobile_app_x', on, t), 'ringing');
  assert.equal(ringPhase({mobile_app_x: {at: t - 2e3}}, 'mobile_app_x', off, t), 'ringing', 'the script turns on a moment later');
  assert.equal(ringPhase({mobile_app_x: {at: t - 60e3}}, 'mobile_app_x', off, t), 'ended', 'found, swiped or stopped elsewhere');
  assert.equal(ringPhase({mobile_app_x: {at: t - RING_MAX_S * 1000}}, 'mobile_app_x', on, t), 'timeout');
  assert.equal(ringPhase({mobile_app_x: {at: t, stopped: true}}, 'mobile_app_x', on, t), 'ended');
});

test('the popup’s Ring device: nothing when not allowed, set up, pick, ring, stop', () => {
  const x = {id: 'person.mia', name: 'Mia Rivera'}, phone = {service: 'mobile_app_mias_phone', name: 'Mia’s Phone', platform: 'android'}, tab = {service: 'mobile_app_mias_tablet', name: 'Mia’s Tablet', platform: 'android'};
  const base = {can: true, admin: false, own: true, list: [phone], pick: phone, ready: true, phase: null};
  assert.equal(ringBlock(x, {...base, can: false}), '');
  assert.match(ringBlock(x, {...base, ready: false}), /An administrator needs to set up/);
  assert.match(ringBlock(x, {...base, ready: false, admin: true}), /data-act="ring-setup"/);
  assert.match(ringBlock(x, {...base, list: [], pick: null}), /No phone with the Home Assistant app is in Mia’s <i>Track device<\/i> list/);
  const one = ringBlock(x, base);
  assert.match(one, /data-act="ring-go" data-id="person.mia"/);
  assert.match(one, /full volume, even on silent/);
  assert.doesNotMatch(one, /ring-pick/, 'one phone: no chooser');
  assert.match(ringBlock(x, {...base, list: [phone, tab]}), /data-act="ring-pick"[^>]*data-v="mobile_app_mias_phone" aria-pressed="true"/);
  assert.match(ringBlock(x, {...base, pick: {...phone, platform: 'ios'}}), /Critical Alerts/);
  const going = ringBlock(x, {...base, phase: 'ringing'});
  assert.match(going, /Now ringing Mia’s Phone/);
  assert.match(going, /data-act="ring-stop"/);
  assert.match(ringBlock(x, {...base, phase: 'timeout'}), /Stopped after 10 minutes[\s\S]*Ring again/);
  assert.match(ringBlock(x, {...base, own: false, list: [phone, tab], pick: null}), /pick the one to ring[\s\S]*ring-pick/);
});

test('alarms name a renamed phone by its new name (matched on the original)', () => {
  const p = alarmPlaces({states: {}, services: {notify: {mobile_app_pixel_8: {}}}}, [{name: 'Pixel 8', name_by_user: 'Sam’s Phone'}]);
  assert.deepEqual(p.phones, [{id: 'mobile_app_pixel_8', name: 'Sam’s Phone'}]);
});
