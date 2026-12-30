// Section 7: Home weather, people and Calendar. A person's ring follows Home / Away while their phone reports,
// turns red (photo grayed) only on a confirmed offline signal, and gray when availability can't be told;
// the expanded forecast renders from the weather entity and its forecasts; calendars switch off per display.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {personStatus, phoneTracker} from '../src/core/people.js';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile} from '../src/core/profiles.js';
import {weatherSheet, tempCurve, compassPoint} from '../src/ui/weather.js';
import {personSheet} from '../src/ui/person.js';
import {avatar} from '../src/ui/home.js';
import {allSettings} from './settings-pages.js';

const NOW = Date.parse('2026-03-02T15:00:00Z');
const ago = mins => new Date(NOW - mins * 60000).toISOString();
const st = (state, attributes = {}, mins = 5) => ({state, attributes, last_updated: ago(mins), last_changed: ago(mins)});

// A fictional family: Robin (Android), Sky (iPhone), Kit (a tablet that hasn't reported), plus a service account.
function house(over = {}) {
  const states = {
    'person.robin': st('home', {friendly_name: 'Robin', device_trackers: ['device_tracker.robin_phone', 'device_tracker.robin_watch'], source: 'device_tracker.robin_phone', latitude: 40.1, longitude: -75.2, gps_accuracy: 12}),
    'device_tracker.robin_phone': st('home', {source_type: 'gps', friendly_name: "Robin's Phone"}),
    'device_tracker.robin_watch': st('unknown', {source_type: 'gps'}),
    'sensor.robin_phone_battery_level': st('64', {device_class: 'battery', unit_of_measurement: '%'}),
    'sensor.robin_phone_battery_state': st('discharging'),
    'sensor.robin_phone_last_update_trigger': st('android.intent.action.BATTERY_LOW'),
    'person.sky': st('not_home', {friendly_name: 'Sky', device_trackers: ['device_tracker.sky_iphone'], source: 'device_tracker.sky_iphone', latitude: 40.3, longitude: -75.0}),
    'device_tracker.sky_iphone': st('not_home', {source_type: 'gps', friendly_name: "Sky's iPhone"}),
    'sensor.sky_iphone_battery_level': st('80', {device_class: 'battery', unit_of_measurement: '%'}),
    'person.kit': st('unknown', {friendly_name: 'Kit', device_trackers: ['device_tracker.kit_tablet']}),
    'device_tracker.kit_tablet': st('unknown', {source_type: 'gps'}),
    'person.service': st('unknown', {friendly_name: 'service'}),
    ...over,
  };
  const entities = [
    ['device_tracker.robin_phone', 'd-robin'], ['sensor.robin_phone_battery_level', 'd-robin', 'diagnostic'], ['sensor.robin_phone_battery_state', 'd-robin', 'diagnostic'],
    ['sensor.robin_phone_last_update_trigger', 'd-robin', 'diagnostic'], ['device_tracker.robin_watch', 'd-watch'],
    ['device_tracker.sky_iphone', 'd-sky'], ['sensor.sky_iphone_battery_level', 'd-sky', 'diagnostic'],
  ].map(([entity_id, device_id, entity_category]) => ({entity_id, device_id, platform: 'mobile_app', entity_category: entity_category || null}));
  return {states, entities, registry: new Map(entities.map(e => [e.entity_id, e]))};
}
const status = (id, over) => { const h = house(over); return personStatus(id, h.states, h.registry, NOW); };

test('phone reporting normally: green at Home, blue Away, full-color photo', () => {
  const r = status('person.robin');
  assert.equal(r.ring, 'home'); assert.equal(r.phone.status, 'online'); assert.equal(r.phone.battery, 64);
  assert.equal(r.label, 'Home');
  assert.deepEqual(r.location, {lat: 40.1, lon: -75.2, accuracy: 12});
  const s = status('person.sky');
  assert.equal(s.ring, 'away'); assert.equal(s.where, 'Away');
  assert.equal(status('person.sky', {'person.sky': st('work', {device_trackers: ['device_tracker.sky_iphone'], source: 'device_tracker.sky_iphone'}), 'zone.work': st('0', {friendly_name: 'Office'})}).where, 'Office');
});

test('the phone that counts is the one HA is using, not a watch with no state', () => {
  const h = house();
  assert.equal(phoneTracker(h.states['person.robin'], h.states, h.registry), 'device_tracker.robin_phone');
});

test('confirmed offline overrides a retained Home or Away', () => {
  // Android says it is shutting down.
  let r = status('person.robin', {'sensor.robin_phone_last_update_trigger': st('android.intent.action.ACTION_SHUTDOWN')});
  assert.equal(r.ring, 'offline'); assert.equal(r.where, 'Home'); assert.match(r.phone.reason, /last update said it was shutting down/);
  assert.equal(r.label, 'Home · phone offline');
  // The tracker itself is unavailable.
  r = status('person.sky', {'device_tracker.sky_iphone': st('unavailable')});
  assert.equal(r.ring, 'offline');
  // The battery is empty and it isn't charging.
  r = status('person.robin', {'sensor.robin_phone_battery_level': st('0', {device_class: 'battery', unit_of_measurement: '%'})});
  assert.equal(r.ring, 'offline'); assert.match(r.phone.reason, /may have run out.*0%/);
  // Nearly empty and silent for over an hour: ran out.
  r = status('person.robin', {'sensor.robin_phone_battery_level': st('2', {device_class: 'battery', unit_of_measurement: '%'}, 90)});
  assert.equal(r.ring, 'offline');
});

test('normal reporting gaps and low batteries are not offline', () => {
  // 2 % but heard from 10 minutes ago.
  assert.equal(status('person.robin', {'sensor.robin_phone_battery_level': st('2', {device_class: 'battery', unit_of_measurement: '%'}, 10)}).ring, 'home');
  // Empty battery but on the charger.
  assert.equal(status('person.robin', {'sensor.robin_phone_battery_level': st('0', {device_class: 'battery', unit_of_measurement: '%'}), 'sensor.robin_phone_battery_state': st('charging')}).ring, 'home');
  // Quiet for six hours (iOS background limits): still Away, not offline.
  const quiet = Object.fromEntries(Object.entries(house().states).filter(([k]) => k.startsWith('device_tracker.sky') || k.startsWith('sensor.sky')).map(([k, v]) => [k, {...v, last_updated: ago(360)}]));
  assert.equal(status('person.sky', quiet).ring, 'away');
});

test('unknown availability is told apart from offline', () => {
  const kit = status('person.kit');
  assert.equal(kit.ring, 'unknown'); assert.equal(kit.phone.status, 'unknown'); assert.equal(kit.label, 'Location unknown');
  const none = status('person.kit', {'person.kit': st('home', {friendly_name: 'Kit'})});   // no tracker at all
  assert.equal(none.ring, 'unknown'); assert.match(none.phone.reason, /No phone linked/); assert.equal(none.label, 'Home · phone status unknown');
  // Silent for over a day while off the charger: unknown, not offline.
  const silent = Object.fromEntries(Object.entries(house().states).filter(([k]) => /sky/.test(k) && !k.startsWith('person')).map(([k, v]) => [k, {...v, last_updated: ago(26 * 60)}]));
  const s = status('person.sky', silent);
  assert.equal(s.ring, 'unknown'); assert.equal(s.where, 'Away'); assert.equal(s.label, 'Away · phone status unknown');
});

test('ring and photo recover when the phone reports again', () => {
  const off = status('person.robin', {'sensor.robin_phone_last_update_trigger': st('android.intent.action.ACTION_SHUTDOWN')});
  assert.equal(off.ring, 'offline');
  const back = status('person.robin', {'sensor.robin_phone_last_update_trigger': st('android.intent.action.BOOT_COMPLETED', {}, 1)});
  assert.equal(back.ring, 'home');
  const html = h => avatar(h, u => u, 'person');
  assert.match(html(off), /ring-offline/); assert.match(html(back), /ring-home/); assert.doesNotMatch(html(back), /ring-offline/);
  assert.match(html(off), /aria-label="Robin: Home · phone offline"/);
});

test('people in the model: statuses attached, service accounts left out', () => {
  const h = house();
  const m = buildModel({states: h.states, entities: h.entities}, {now: NOW});
  assert.deepEqual(m.people.map(p => `${p.name}:${p.ring}`), ['Kit:unknown', 'Robin:home', 'Sky:away']);
});

test('person panel: map placeholder with a location, a clear message without one', () => {
  const h = house();
  const m = buildModel({states: h.states, entities: h.entities}, {now: NOW});
  const ctx = {m, now: new Date(NOW), use24: false, hassUrl: u => u};
  const robin = personSheet(ctx, 'person.robin');
  assert.match(robin, /class="pmap" data-key="pmap-person.robin" data-keep data-map="person.robin"/);
  assert.match(robin, /Reporting normally · 64%/);
  const kit = personSheet(ctx, 'person.kit');
  assert.doesNotMatch(kit, /data-map=/); assert.match(kit, /No location to show/); assert.match(kit, /hasn’t reported a location/);
  assert.match(personSheet(ctx, 'person.robin', 'failed'), /couldn’t load/);
});

const wx = {
  'weather.home': {state: 'partlycloudy', attributes: {friendly_name: 'Home', supported_features: 3, temperature: 52.4, temperature_unit: '°F', humidity: 56, dew_point: 37, pressure: 30.04, pressure_unit: 'inHg',
    wind_speed: 10.94, wind_speed_unit: 'mph', wind_bearing: 290, uv_index: 1.5, cloud_coverage: 40, attribution: 'Fictional Weather Co.'}},
  'sun.sun': {state: 'above_horizon', attributes: {next_rising: '2026-03-03T11:30:00Z', next_setting: '2026-03-02T23:10:00Z'}},
};
const forecast = {
  daily: [0, 1, 2, 3, 4, 5, 6].map(i => ({datetime: new Date(NOW + i * 864e5).toISOString(), condition: i % 2 ? 'rainy' : 'sunny', temperature: 60 + i, templow: 40 + i, precipitation_probability: i % 2 ? 70 : 0})),
  hourly: Array.from({length: 30}, (_, i) => ({datetime: new Date(NOW + (i - 1) * 3600e3).toISOString(), condition: 'cloudy', temperature: 50 + (i % 6), precipitation: i === 3 ? 0.12 : 0})),
};

test('expanded forecast: now, 24 hours and the coming days', () => {
  const html = weatherSheet({states: wx, now: new Date(NOW), use24: false, forecast}, 'weather.home');
  assert.match(html, /<div class="wt num">52°<\/div>/);
  assert.match(html, /H 60° · L 40°/);
  assert.match(html, /W \(290°\)/);
  assert.match(html, /30\.04 inHg/);
  assert.equal((html.match(/class="hr( now)?"/g) || []).length, 24);
  assert.equal((html.match(/class="wday"/g) || []).length, 7);
  assert.match(html, /Today/); assert.match(html, /Tomorrow/); assert.match(html, /70%/);
  assert.match(html, /Fictional Weather Co\./);
  assert.match(html, /<svg class="wcurve"/);
  const waiting = weatherSheet({states: wx, now: new Date(NOW), use24: false, forecast: {}}, 'weather.home');
  assert.match(waiting, /Waiting for the forecast/);
});

test('forecast helpers', () => {
  assert.equal(compassPoint(0), 'N'); assert.equal(compassPoint(290), 'W'); assert.equal(compassPoint(359), 'N'); assert.equal(compassPoint(null), '');
  assert.equal(tempCurve([50]), '');
  assert.match(tempCurve([50, 52, null, 49]), /M32\.0 /);
});

test('calendars switch off per display and survive a reload', () => {
  const p = normalizeProfile({id: 'd1', calendarsOff: ['calendar.school', 'calendar.school', 'not-a-calendar', 7]});
  assert.deepEqual(p.calendarsOff, ['calendar.school']);
  const reloaded = normalizeProfile(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(reloaded.calendarsOff, ['calendar.school']);
  assert.deepEqual(normalizeProfile({id: 'd2'}).calendarsOff, []);
  const m = buildModel({states: {'calendar.school': {state: 'off', attributes: {friendly_name: 'School'}}, 'calendar.family': {state: 'off', attributes: {friendly_name: 'Family'}}}});
  const html = allSettings({m, p, layout: {name: 'wide', width: 1280, height: 800}, household: {hidden: []}, states: {}, synced: true, version: 't', browser: null});
  assert.match(html, /<b>Calendars<\/b><span class="pgs-val">1 of 2</);
  assert.match(html, /data-act="toggle-cal" data-v="calendar.school" role="switch" aria-checked="false"/);
  assert.match(html, /data-act="toggle-cal" data-v="calendar.family" role="switch" aria-checked="true"/);
});

test('weather source: hourly forecasts first, a thermostat’s own weather last', () => {
  const m = buildModel({
    states: {
      'climate.hall': {state: 'heat', attributes: {friendly_name: 'Hall'}},
      'weather.hall': {state: 'sunny', attributes: {friendly_name: 'Hall', supported_features: 1}},
      'weather.forecast_home': {state: 'sunny', attributes: {friendly_name: 'Forecast', supported_features: 3}},
    },
    entities: [{entity_id: 'climate.hall', device_id: 'd-t'}, {entity_id: 'weather.hall', device_id: 'd-t'}, {entity_id: 'weather.forecast_home', device_id: 'd-w'}],
  });
  assert.deepEqual(m.weather.map(w => w.id), ['weather.forecast_home', 'weather.hall']);
  assert.equal(m.weather[1].thermostat, true);
  const daily = weatherSheet({states: {'weather.x': {state: 'sunny', attributes: {supported_features: 1, temperature: 50}}}, now: new Date(NOW), use24: false, forecast: {}}, 'weather.x');
  assert.doesNotMatch(daily, /Next 24 hours/); assert.match(daily, /Next days/);
});

test('a Last update trigger enabled after the registry loaded is still found by its standard name', () => {
  const h = house({'sensor.sky_iphone_last_update_trigger': st('android.intent.action.ACTION_SHUTDOWN')});   // not in the registry
  const r = personStatus('person.sky', h.states, h.registry, NOW);
  assert.equal(r.ring, 'offline'); assert.equal(r.phone.shutdownSignal, true);
  assert.equal(status('person.sky').phone.shutdownSignal, false);
  const m = buildModel({states: house().states, entities: house().entities}, {now: NOW});
  const ctx = {m, now: new Date(NOW), use24: false, hassUrl: u => u};
  assert.match(personSheet(ctx, 'person.sky'), /Last update trigger/);
  assert.doesNotMatch(personSheet(ctx, 'person.robin'), /class="phint"/);
});
