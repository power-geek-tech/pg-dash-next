// 2.31.0: issue 11 (a phone user's list): Clock Mode's own icon and tap to close on a phone, the same phone at another address,
// the color button on phone shortcuts, and template sensors as a room's temperature and humidity.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildModel, climateClass} from '../src/core/model.js';
import {tapCloses, normalizeClock} from '../src/core/clock.js';
import {deviceMark, twinsOf, startSetup} from '../src/core/device.js';
import {normalizeProfile} from '../src/core/profiles.js';
import {renderSetup} from '../src/ui/setup.js';

const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('Clock Mode has its own icon on a phone, not the moon (which reads as dark mode)', () => {
  assert.doesNotMatch(src('ui/phone.js'), /icon\('moon'\)/);
  assert.match(src('ui/phone.js'), /data-act="clock"[^`]*icon\('clockmode'\)/);
});

test('a tap anywhere closes Clock Mode on a phone unless the display chose otherwise', () => {
  assert.equal(tapCloses(normalizeClock({}), true), true);
  assert.equal(tapCloses(normalizeClock({}), false), false);
  assert.equal(tapCloses(normalizeClock({tapClose: false}), true), false);
  assert.equal(tapCloses(normalizeClock({tapClose: true}), false), true);
});

test('the same phone at another address finds its display again, and asks first', () => {
  const scr = {width: 440, height: 956}, ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) Home Assistant/2026.12.1';
  const mark = deviceMark({ua, scr, dpr: 3});
  assert.equal(mark, deviceMark({ua: ua.replace('26_2', '26_3').replace('2026.12.1', '2026.12.4'), scr, dpr: 3}), 'an update keeps the mark');
  assert.notEqual(mark, deviceMark({ua, scr: {width: 390, height: 844}, dpr: 3}));
  assert.equal(deviceMark({ua, scr: {width: 0}}), null);
  const phone = normalizeProfile({id: 'display-a', name: 'Phone', os: 'ios', deviceType: 'phone', seen: mark, updatedAt: 5});
  const fresh = normalizeProfile({id: 'display-b'}), other = normalizeProfile({id: 'display-c', os: 'ios', deviceType: 'phone', seen: 'x'});
  const displays = {[phone.id]: phone, [fresh.id]: fresh, [other.id]: other};
  assert.deepEqual(twinsOf(displays, 'display-b', mark).map(p => p.id), ['display-a']);
  assert.deepEqual(twinsOf(displays, 'display-a', mark), [], 'never itself');
  assert.deepEqual(twinsOf(displays, 'display-b', null), []);
  const s = startSetup(fresh, {twins: twinsOf(displays, 'display-b', mark)});
  assert.deepEqual(s.twins, [{id: 'display-a', name: 'Phone'}]);
  const html = renderSetup(s, {m: buildModel({states: {}, areas: [], floors: []})});
  assert.match(html, /Is this the Phone\?/);
  assert.match(html, /data-act="setup-same" data-v="display-a"/);
  assert.match(html, /data-act="setup-same-no"/);
  assert.deepEqual(startSetup(phone, {edit: true, twins: [phone]}).twins, [], 'not when changing the device from Settings');
  assert.equal(normalizeProfile({id: 'x', seen: 5}).seen, null);
});

test('a light shortcut’s color button sits beside the name on a phone, not over it', () => {
  assert.match(src('ui/phone-styles.js'), /\.phone-home \.sc \.cbtn\{position:static;/);
});

test('template sensors without a device class, and weather helpers put in a room, count for the room', () => {
  assert.equal(climateClass('sensor.x', {unit_of_measurement: '°F'}), 'temperature');
  assert.equal(climateClass('sensor.den_humidity', {unit_of_measurement: '%'}), 'humidity');
  assert.equal(climateClass('sensor.den_battery', {unit_of_measurement: '%'}), null);
  assert.equal(climateClass('sensor.x', {device_class: 'power', unit_of_measurement: '°F'}), null);
  const ha = {
    areas: [{area_id: 'den', name: 'Den'}], floors: [], devices: [{id: 'd-wx', name: 'Weather station', area_id: 'den'}],
    entities: [
      {entity_id: 'sensor.den_weather_temperature', area_id: 'den'},
      {entity_id: 'sensor.den_weather_humidity', area_id: 'den'},
      {entity_id: 'sensor.outdoor_temperature', device_id: 'd-wx'},
    ],
    states: {
      'sensor.den_weather_temperature': {state: '70.5', attributes: {unit_of_measurement: '°F', friendly_name: 'Den Weather Temperature'}},
      'sensor.den_weather_humidity': {state: '41', attributes: {unit_of_measurement: '%', friendly_name: 'Den Weather Humidity'}},
      'sensor.outdoor_temperature': {state: '50', attributes: {device_class: 'temperature', unit_of_measurement: '°F', friendly_name: 'Outdoor Temperature'}},
    },
  };
  const m = buildModel(ha, {units: {temp: 'F', ha: 'F'}});
  assert.equal(m.rooms.den.temperature, 70.5);
  assert.equal(m.rooms.den.humidity, 41);
  assert.equal(m.sensors['sensor.outdoor_temperature'].left, 'name', 'a device’s outdoor reading still stays out');
});
