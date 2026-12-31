// 2.6: Clock and Weather & climate are cards of their own everywhere, and each display chooses where the two tiles get their readings.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {normalizeHomeLayout, homeAreas} from '../src/core/homelayout.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {renderHome, sourceSheet, insideFor, homeCardName} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {SETTINGS_PAGES} from '../src/ui/settings.js';

const s = (state, attributes) => ({state, attributes});
const therm = (n, t) => s('heat', {friendly_name: `${n} Thermostat`, current_temperature: t, temperature: 70, hvac_modes: ['heat', 'off'], supported_features: 1});
const temp = (n, t) => s(String(t), {friendly_name: `${n} Temperature`, device_class: 'temperature', unit_of_measurement: '°F'});
const states = {'weather.one': s('sunny', {friendly_name: 'One', temperature: 52, supported_features: 3}), 'weather.two': s('cloudy', {friendly_name: 'Two', temperature: 49, supported_features: 1}),
  'climate.down': therm('Downstairs', 69), 'climate.up': therm('Upstairs', 66), 'sensor.den_temperature': temp('Den', 71), 'sensor.studio_temperature': s('unavailable', temp('Studio', 0).attributes), 'person.kit': s('home', {friendly_name: 'Kit'})};
const area = {'climate.down': 'den', 'climate.up': 'studio', 'sensor.den_temperature': 'den', 'sensor.studio_temperature': 'studio'};
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}, {area_id: 'studio', name: 'Attic'}], entities: Object.entries(area).map(([entity_id, area_id]) => ({entity_id, area_id})), states});
const ctx = (p = {}, name = 'wide', x = {}) => ({m, p: normalizeProfile({...defaultProfile('d'), room: 'den', ...p}), now: new Date(2026, 11, 13, 9, 0), use24: false, arrange: null, events: [], states, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u,
  layout: {name}, weather: {entity: m.weather[0], hi: 56, lo: 34}, kioskName: null, ...x});
const draw = (p, name, x) => (name === 'phone' ? renderPhoneHome : renderHome)(ctx(p, name, x));

test('both tiles on every layout, in a card of their own, held for their source', () => {
  for (const name of ['wide', 'portrait', 'compact', 'mini', 'phone']) {
    const h = draw({}, name);
    assert.match(h, /a-glance[\s\S]*data-act="weather"[^>]*data-hold="tile\.out"[\s\S]*52°[\s\S]*H 56° · L 34°[\s\S]*data-act="open-climate"[^>]*data-hold="tile\.in"[\s\S]*69°/, name);
    if (name !== 'phone') assert.doesNotMatch(h.match(/<section class="card hero[\s\S]*?<\/section>/)[0], /52°|69°/, `${name}: the clock card is only the clock`);
  }
  assert.deepEqual(['clock', 'glance'].map(id => homeCardName(ctx(), id)), ['Clock', 'Weather & climate']);
  assert.doesNotMatch(draw({hidden: {'home-cards': ['card.glance']}}, 'wide'), /a-glance/);
});

test('a layout saved before keeps the weather right below the clock', () => {
  assert.deepEqual(normalizeHomeLayout({wide: [['agenda', 'people'], ['room'], ['clock', 'status', 'sc']]}).wide, [['agenda', 'people'], ['room', 'media', 'chores', 'todo'], ['clock', 'glance', 'status', 'camera', 'shades', 'energy', 'sports', 'sc', 'hacards']]);
  assert.deepEqual(normalizeHomeLayout({wide: [['clock', 'agenda', 'people'], ['room'], ['status', 'sc']]}), {});
  assert.deepEqual(normalizeHomeLayout({phone: ['sc', 'glance', 'status', 'agenda', 'people']}).phone[1], 'glance');
  assert.equal(homeAreas(['clock', 'glance', 'sc', 'status']), '"clock glance" "sc sc" "status status"');
});

test('inside: a chosen thermostat or sensor; one that’s gone falls back to automatic', () => {
  const id = inside => insideFor(m, normalizeProfile({...defaultProfile('d'), room: 'den', inside})).id;
  assert.deepEqual([null, 'climate.up', 'sensor.den_temperature', 'climate.gone', 'sensor.gone'].map(id), ['climate.down', 'climate.up', 'sensor.den_temperature', 'climate.down', 'climate.down']);
  assert.match(draw({inside: 'sensor.den_temperature'}), /71°[\s\S]*<b class="num">Den</);
  assert.match(draw({inside: 'sensor.studio_temperature'}), /–°[\s\S]*Attic[\s\S]*Offline/);
});

test('the menus list every source and mark the one in use; Settings has the same choice', () => {
  // 4.1.0: the choices are a page of the Action Menu (Weather source, Inside source); the menu itself names the one in use.
  const out = sourceSheet(ctx({weather: 'weather.two'}), 'out', {sub: 'pick'}), inside = sourceSheet(ctx(), 'in', {sub: 'pick'});
  assert.match(sourceSheet(ctx({weather: 'weather.two'}), 'out'), /data-act="am-sub" data-v="pick"[\s\S]*?Weather source/);
  assert.match(sourceSheet(ctx(), 'in'), /home-arrange[\s\S]*card\.glance/);
  assert.match(out, /Automatic[\s\S]*data-v="weather\.one"[^>]*aria-pressed="false"[\s\S]*data-v="weather\.two"[^>]*aria-pressed="true"/);
  assert.match(inside, /data-v=""[^>]*aria-pressed="true"[\s\S]*Downstairs now[\s\S]*Thermostats[\s\S]*climate\.up[\s\S]*Temperature sensors[\s\S]*Attic[\s\S]*Den/);
  assert.doesNotMatch(sourceSheet(ctx({}, 'mini'), 'in'), /home-arrange|card\.glance/);
  const set = SETTINGS_PAGES.climate[2](ctx({weather: 'weather.two', inside: 'climate.up'}));
  assert.match(set, /data-set="inside"[\s\S]*value="climate\.up" selected[\s\S]*data-set="weather"[\s\S]*value="weather\.two" selected/);
});

test('the choices are checked and travel in an export, unless the new home doesn’t have them', () => {
  assert.deepEqual([normalizeProfile({...defaultProfile('a'), weather: 'light.x', inside: 4}).weather, normalizeProfile({...defaultProfile('a'), inside: 'light.x'}).inside], [null, null]);
  const file = readSettings(exportSettings(normalizeProfile({...defaultProfile('a'), weather: 'weather.two', inside: 'climate.up'}))).file;
  const to = entity => { const p = planImport(file, normalizeProfile(defaultProfile('b')), {entity, area: () => true, device: () => true}).profile; return [p.weather, p.inside]; };
  assert.deepEqual([to(() => true), to(id => id !== 'climate.up')], [['weather.two', 'climate.up'], ['weather.two', null]]);
});
