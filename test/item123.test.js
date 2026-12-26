// Item 123: airing tips from CO₂, humidity and warmth, in the room popup and on Rooms cards; a setting per display, off by default.
import test from 'node:test';
import assert from 'node:assert/strict';
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {airTip, absHumidity, roomCo2} from '../src/core/airing.js';
import {roomSheet} from '../src/ui/sheets.js';
import {roomCounts, roomLine} from '../src/ui/rooms.js';

const T0 = new Date(2026, 11, 21, 18, 0);
async function ctx(extra = {}, edit = () => {}) {
  const house = demoHouse(T0); edit(house.states);
  const ha = mockHomeAssistant(house, {clock: () => +T0, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection), m = buildModel({states: ha.hass.states, ...reg, units: {temp: 'F', ha: 'F'}});
  return {m, p: normalizeProfile({...defaultProfile('d'), ...extra}), states: ha.hass.states, now: T0, use24: false, arrange: null, events: [], issues: [], timers: [],
    alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: 'wide', width: 1280, height: 800}, units: {temp: 'F', ha: 'F'}, weather: null, kioskName: null, watchCleared: {}};
}
const set = (id, v) => st => { st[id].state = v; };
const head = html => html.slice(0, html.indexOf('<div class="room-panel"'));
const room = (o = {}) => ({air: [], temperature: null, humidity: null, ...o});
const wx = (t, h) => ({weather: [{state: 'sunny', temperature: t, humidity: h}], sensors: {}});

test('123: off by default and on new displays; exported and read back', () => {
  assert.equal(defaultProfile('d').airTips, false);
  assert.equal(normalizeProfile({}).airTips, false);
  assert.equal(normalizeProfile({airTips: 'yes'}).airTips, false);
  assert.equal(normalizeProfile({airTips: true}).airTips, true);
  const f = readSettings(exportSettings(normalizeProfile({airTips: true})));
  assert.equal(f.error, undefined);
  assert.equal(f.file.settings.airTips, true);
});

test('123: absolute humidity: cold air at 90 % holds less water than a warm room at 65 %', () => {
  assert.ok(Math.abs(absHumidity(20, 50) - 8.6) < 0.2);
  assert.ok(absHumidity(5, 90) < absHumidity(22, 65));
  assert.equal(absHumidity(NaN, 50), null);
});

test('123: stuffy from CO₂ in ppm, at the threshold and above, offline sensors and other units left out', () => {
  const m = {weather: [], sensors: {a: {available: true, air: 'carbon_dioxide', unit: 'ppm', value: 1200}, b: {available: false, air: 'carbon_dioxide', unit: 'ppm', value: null}, c: {available: true, air: 'carbon_dioxide', unit: '%', value: 3000}}};
  assert.equal(roomCo2(m, room({air: ['b', 'c']})), null);
  assert.equal(airTip(m, room({air: ['a', 'b']}), 'C').kind, 'stuffy');
  m.sensors.a.value = 1199;
  assert.equal(airTip(m, room({air: ['a']}), 'C'), null);
});

test('123: warm only when outside is cooler by enough, in either unit', () => {
  assert.equal(airTip(wx(22, 50), room({temperature: 26}), 'C').kind, 'warm');
  assert.equal(airTip(wx(24.5, 50), room({temperature: 26}), 'C'), null, 'outside only 1.5° cooler');
  assert.equal(airTip(wx(25, 50), room({temperature: 25}), 'C'), null, 'not warm');
  assert.equal(airTip(wx(70, 50), room({temperature: 79}), 'F').kind, 'warm');
  assert.equal(airTip(wx(76, 50), room({temperature: 79}), 'F'), null);
  assert.equal(airTip({weather: [], sensors: {}}, room({temperature: 30}), 'C'), null, 'no weather: no warm tip');
});

test('123: humid only when the outside air holds less water', () => {
  assert.equal(airTip(wx(5, 90), room({temperature: 21, humidity: 70}), 'C').kind, 'humid');
  assert.equal(airTip(wx(24, 90), room({temperature: 21, humidity: 70}), 'C'), null, 'muggy outside');
  assert.equal(airTip(wx(5, null), room({temperature: 21, humidity: 70}), 'C'), null, 'no outdoor humidity');
  assert.equal(airTip(wx(5, 90), room({temperature: 21, humidity: 60}), 'C'), null, 'not humid');
  assert.equal(airTip({weather: [{state: 'unavailable', temperature: 5, humidity: 90}], sensors: {}}, room({temperature: 21, humidity: 70}), 'C'), null);
});

test('123: stuffy comes first', () => {
  const m = {...wx(5, 90), sensors: {a: {available: true, air: 'carbon_dioxide', unit: 'ppm', value: 1500}}};
  assert.equal(airTip(m, room({air: ['a'], temperature: 27, humidity: 70}), 'C').kind, 'stuffy');
});

test('123: the model keeps the weather’s humidity', async () => {
  const c = await ctx();
  assert.equal(c.m.weather.find(w => w.id === 'weather.home').humidity, 52);
});

test('123: the popup heading shows the tip only with the setting on', async () => {
  const stuffy = set('sensor.office_air_quality', '1350');
  assert.doesNotMatch(head(roomSheet(await ctx({}, stuffy), 'office')), /rs-tip/);
  const h = head(roomSheet(await ctx({airTips: true}, stuffy), 'office'));
  assert.match(h, /<span class="rs-tip" data-tip="stuffy">.*Stuffy \(CO₂ 1350 ppm\): open a window<\/span><\/div>/);
  assert.doesNotMatch(head(roomSheet(await ctx({airTips: true}), 'office')), /rs-tip/, 'CO₂ fine: nothing');
  assert.doesNotMatch(head(roomSheet(await ctx({airTips: true}), 'kitchen')), /rs-tip/, 'a room without those readings looks as before');
});

test('123: demo Bathroom humid and Leo’s Room warm against a 61 °F, 52 % outside', async () => {
  const c = await ctx({airTips: true}, st => { set('sensor.bathroom_humidity', '72')(st); set('sensor.leos_room_temperature', '80')(st); });
  assert.equal(roomCounts(c, c.m.rooms.bathroom).tip?.kind, 'humid');
  assert.equal(roomCounts(c, c.m.rooms.leos_room).tip?.kind, 'warm');
});

test('123: the room card line: tip after what’s open, kept when cut short, All off still said', () => {
  const tip = {icon: 'wind', short: 'Stuffy: air it'};
  assert.deepEqual(roomLine({tip, things: 2}).map(x => x.text), ['Stuffy: air it', 'All off']);
  assert.deepEqual(roomLine({tip}).map(x => x.text), ['Stuffy: air it']);
  assert.deepEqual(roomLine({tip, windowsOpen: 1, on: 2}).map(x => x.text), ['Window open', 'Stuffy: air it', '2 lights on']);
  assert.deepEqual(roomLine({tip, windowsOpen: 1, on: 2, fansOn: 1, playing: true}).map(x => x.text), ['Window open', 'Stuffy: air it', '+3 more']);
  assert.equal(roomLine({tip}).at(0).tone, 'tip');
  assert.deepEqual(roomLine({on: 1, things: 1}).map(x => x.text), ['1 light on'], 'no tip: as before');
  assert.deepEqual(roomLine({things: 1}).map(x => x.text), ['All off']);
});
