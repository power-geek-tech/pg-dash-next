// 3.1.0, GitHub #10: a tap on a forecast day opens that day's details; a TV or streaming box with a remote gets a remote pad.
import test from 'node:test';
import assert from 'node:assert/strict';
import {remoteIndex, remoteFor, remoteCall, REMOTE_PLATFORMS} from '../src/core/remote.js';
import {wxDaySheet, renderWeather} from '../src/ui/weather.js';
import {remoteSheet} from '../src/ui/media.js';
import {buildModel} from '../src/core/model.js';
import {fromDisplayRegistry} from '../src/core/hass.js';
import {demoHouse} from '../demo/house.js';

const AT = new Date(2026, 4, 12, 9, 41);

test('each integration’s remote gets its own key names, through the right service', () => {
  const reg = new Map([['media_player.tv', {device_id: 'd'}], ['remote.tv', {device_id: 'd', platform: 'apple_tv'}],
    ['media_player.fire', {platform: 'androidtv'}], ['media_player.lg', {platform: 'webostv'}], ['media_player.sonos', {device_id: 's', platform: 'sonos'}]]);
  const idx = remoteIndex(reg, {'remote.tv': {state: 'on'}});
  const apple = remoteFor('media_player.tv', reg, idx);
  assert.deepEqual(remoteCall(apple, 'back'), {domain: 'remote', service: 'send_command', data: {entity_id: 'remote.tv', command: 'menu'}});
  assert.deepEqual(remoteCall(remoteFor('media_player.fire', reg, idx), 'ok'), {domain: 'androidtv', service: 'adb_command', data: {entity_id: 'media_player.fire', command: 'CENTER'}});
  assert.deepEqual(remoteCall(remoteFor('media_player.lg', reg, idx), 'home'), {domain: 'webostv', service: 'button', data: {entity_id: 'media_player.lg', button: 'HOME'}});
  assert.equal(remoteFor('media_player.sonos', reg, idx), null, 'a speaker has no remote');
  assert.equal(remoteCall(apple, 'fly'), null);
  for (const p of REMOTE_PLATFORMS) for (const k of ['up', 'down', 'left', 'right', 'ok', 'back', 'home']) assert.ok(remoteCall({id: 'x', platform: p, via: 'remote'}, k), `${p} ${k}`);
});

test('the demo TV has its remote, and the pad sends every key', () => {
  const h = demoHouse(AT), m = buildModel({states: h.states, areas: h.areas, floors: h.floors, devices: h.devices, entities: fromDisplayRegistry(h.display)}, {now: +AT});
  const tv = m.entities['media_player.living_room_tv'];
  assert.deepEqual(tv.remote, {id: 'remote.living_room_tv', platform: 'apple_tv', via: 'remote'});
  const html = remoteSheet(tv, {m});
  for (const k of ['up', 'down', 'left', 'right', 'ok', 'back', 'home']) assert.match(html, new RegExp(`data-act="rc-key" data-id="media_player.living_room_tv" data-k="${k}"`));
  assert.match(html, /Remote · Apple TV/);
});

test('a forecast day opens its details, with its own hours when the hourly forecast reaches it', () => {
  const day = i => new Date(2026, 4, 12 + i, 12).toISOString();
  const forecast = {daily: [0, 1, 2].map(i => ({datetime: day(i), condition: 'rainy', temperature: 70 + i, templow: 50, precipitation_probability: 60, wind_speed: 12, wind_bearing: 180})),
    hourly: Array.from({length: 30}, (_, i) => ({datetime: new Date(+AT + i * 3600e3).toISOString(), condition: 'rainy', temperature: 60 + (i % 5)}))};
  const ctx = {states: {'weather.home': {state: 'rainy', attributes: {friendly_name: 'Home', supported_features: 3, wind_speed_unit: 'mph'}}}, forecast, now: AT, use24: false, weather: {entity: {id: 'weather.home'}}, p: {services: ['weather']}};
  assert.match(renderWeather(ctx), /<button class="wday" data-act="wx-day" data-id="weather.home" data-v="2"/);
  const t = wxDaySheet(ctx, {id: 'weather.home', i: 1});
  assert.match(t, /<h2>Tomorrow<\/h2>/);
  assert.match(t, /60% chance/);
  assert.match(t, /12 mph from the S/);
  assert.match(t, /Hour by hour/);
  assert.match(t, /12 AM/, 'tomorrow’s hours from midnight');
  assert.match(wxDaySheet(ctx, {id: 'weather.home', i: 2}), /doesn’t reach this day yet/);
  assert.equal(wxDaySheet(ctx, {id: 'weather.home', i: 9}), '', 'a day gone from the forecast closes it');
});
