// 3.7.0, punch list 107: a forecast day's summary in words, and its weather warnings from CAP Alerts, NWS Alerts or MeteoAlarm.
// The attribute formats below are pinned from CAP Alerts 0.9.1 (model.py, normalize.py, sensor.py), NWS Alerts (coordinator.py)
// and MeteoAlarm's docs. CAP Alerts is 0.x: if one of its updates changes these, this test should fail first.
import test from 'node:test';
import assert from 'node:assert/strict';
import {weatherAlerts, alertsForDay, daySummary, hasAlertSource} from '../src/core/wxalerts.js';
import {wxDaySheet} from '../src/ui/weather.js';

const AT = new Date(2026, 4, 12, 9, 0), T = (d, h) => new Date(2026, 4, 12 + d, h).toISOString();

const CAP = (id, x) => [`sensor.yard_cap_alerts_nws_${id}`, {state: x.severity_normalized, attributes: {id, provider: 'nws', phase: 'alert', icon: 'mdi:alert', incident_platform_version: '0.9.1', ...x}}];
const STATES = Object.fromEntries([
  ['sensor.yard_cap_alerts_nws_alert_count', {state: '2', attributes: {active: 2, upcoming: 0}}],   // the count sensor: not an alert
  CAP('a1', {severity_normalized: 'extreme', event: 'Tornado Warning', headline: 'Tornado Warning issued May 12', description: 'At 9:05 AM, a tornado was observed.\n\nTake cover.',
    instruction: 'Move to an interior room.', onset: T(0, 8), expires: T(0, 11), ends: T(0, 12), web: 'https://alerts.example/a1', area_desc: 'North County'}),
  CAP('a2', {severity_normalized: 'moderate', event: 'Wind Advisory', onset: T(1, 6), expires: T(1, 20)}),
  CAP('a3', {severity_normalized: 'minor', phase: 'cancel', event: 'Frost Advisory', onset: T(0, 1)}),
  CAP('a4', {severity_normalized: 'minor', event: 'Old Advisory', onset: T(-1, 1), expires: T(0, 2)}),
  ['sensor.nws_alerts', {state: '2', attributes: {Alerts: [
    {Event: 'Tornado Warning', ID: 'n1', URL: 'https://alerts.example/n1', Headline: 'dup', Severity: 'Extreme', Sent: T(0, 8), Onset: T(0, 8), Expires: T(0, 11), Ends: T(0, 12), Description: 'x', Instruction: ''},
    {Event: 'Flood Watch', ID: 'n2', Severity: 'Severe', Onset: T(2, 0), Ends: T(3, 12), Description: 'Rivers rising.'}]}}],
  ['binary_sensor.meteoalarm', {state: 'on', attributes: {awareness_level: '3; orange; Severe', event: 'Heat', headline: 'Heat warning', onset: T(0, 10), expires: T(1, 22)}}],
  ['binary_sensor.meteoalarm_off', {state: 'off', attributes: {awareness_level: '2; yellow; Moderate', event: 'Rain'}}],
]);

test('warnings from CAP Alerts, NWS Alerts and MeteoAlarm, ended and canceled ones left out, one warning kept once', () => {
  const list = weatherAlerts(STATES, +AT);
  assert.deepEqual(list.map(x => [x.event, x.source, x.severity]), [
    ['Tornado Warning', 'CAP Alerts', 'extreme'], ['Heat', 'MeteoAlarm', 'severe'], ['Flood Watch', 'NWS Alerts', 'severe'], ['Wind Advisory', 'CAP Alerts', 'moderate']]);
  const t = list[0];
  assert.equal(t.end, Date.parse(T(0, 12)), 'ends wins over expires');
  assert.equal(t.instruction, 'Move to an interior room.');
  assert.equal(t.web, 'https://alerts.example/a1');
  assert.equal(t.area, 'North County');
});

test('a warning belongs to every day it touches', () => {
  const list = weatherAlerts(STATES, +AT), on = d => alertsForDay(list, new Date(2026, 4, 12 + d, 12), +AT).map(x => x.event);
  assert.deepEqual(on(0), ['Tornado Warning', 'Heat']);
  assert.deepEqual(on(1), ['Heat', 'Wind Advisory']);
  assert.deepEqual(on(3), ['Flood Watch']);
  assert.deepEqual(on(5), []);
});

test('an alerts integration is found by its registry entries or its attributes, with no warning standing', () => {
  assert.equal(hasAlertSource({'sensor.x': {state: '0', attributes: {active: 0}}}, [{entity_id: 'sensor.x', platform: 'cap_alerts'}]), true);
  assert.equal(hasAlertSource({}, new Map([['sensor.y', {platform: 'nws_alerts'}]])), true);
  assert.equal(hasAlertSource({'sensor.nws': {state: '0', attributes: {Alerts: []}}}, []), true);
  assert.equal(hasAlertSource({'sensor.t': {state: '20', attributes: {}}}, [{platform: 'met'}]), false);
});

test('a day in words, from its hours', () => {
  const hours = (spec) => spec.flatMap(([from, to, condition, rain]) => Array.from({length: to - from}, (_, i) => ({datetime: T(1, from + i), condition, precipitation_probability: rain ?? 0})));
  assert.equal(daySummary(hours([[0, 6, 'clear-night'], [6, 12, 'sunny'], [12, 18, 'sunny'], [18, 24, 'partlycloudy']])),
    'Clear overnight, sunny in the morning and afternoon, partly cloudy in the evening.');
  assert.equal(daySummary(hours([[6, 24, 'cloudy']])), 'Cloudy all day.');
  assert.equal(daySummary(hours([[10, 24, 'cloudy']]), {rest: true}), 'Cloudy for the rest of the day.');
  assert.equal(daySummary(hours([[6, 12, 'cloudy'], [12, 15, 'rainy', 30], [15, 16, 'rainy', 70], [16, 18, 'cloudy'], [18, 24, 'cloudy']])),
    'Cloudy in the morning, rain in the afternoon, cloudy in the evening. Rain is most likely around 3 PM (70%).');
  assert.equal(daySummary(hours([[12, 14, 'rainy'], [14, 16, 'lightning-rainy']])), 'Storms in the afternoon.', 'a tie goes to the stronger sky');
  assert.equal(daySummary([]), '');
});

test('the day’s popup shows the summary and its warnings, and a tap opens one', () => {
  const forecast = {daily: [0, 1].map(i => ({datetime: T(i, 12), condition: 'cloudy', temperature: 70, templow: 50})),
    hourly: Array.from({length: 30}, (_, i) => ({datetime: new Date(+AT + i * 3600e3).toISOString(), condition: 'cloudy', temperature: 60}))};
  const ctx = {states: {...STATES, 'weather.home': {state: 'cloudy', attributes: {friendly_name: 'Home', supported_features: 3}}}, forecast, now: AT, use24: false};
  const shut = wxDaySheet(ctx, {id: 'weather.home', i: 0});
  assert.match(shut, /<p class="wxd-sum">Cloudy for the rest of the day\.<\/p>/);
  assert.match(shut, /wxd-warn sev-extreme".*?<b>Tornado Warning<\/b><small>Extreme · Until today 12:00 PM<\/small>/s);
  assert.doesNotMatch(shut, /interior room/);
  const open = wxDaySheet(ctx, {id: 'weather.home', i: 0, open: 'sensor.yard_cap_alerts_nws_a1|a1'});
  assert.match(open, /<p>At 9:05 AM, a tornado was observed\.<\/p><p>Take cover\.<\/p>/);
  assert.match(open, /What to do<\/div><p>Move to an interior room\.<\/p>/);
  assert.match(open, /North County · From CAP Alerts · <a href="https:\/\/alerts\.example\/a1"/);
  assert.doesNotMatch(wxDaySheet({...ctx, states: {'weather.home': ctx.states['weather.home']}}, {id: 'weather.home', i: 0}), /wxd-warn/, 'no alerts integration: nothing shown');
});

test('Settings → Climate & Weather says how to get warnings only when no alerts integration is found', async () => {
  const {section} = await import('./settings-pages.js');
  const {ha} = await import('./fixture.js');
  const {buildModel} = await import('../src/core/model.js');
  const {defaultProfile, normalizeProfile} = await import('../src/core/profiles.js');
  const p = normalizeProfile(defaultProfile('t', 'den')), m = buildModel(ha);
  const html = src => section({m, p, alertSource: () => src, setSub: 'alerts'}, 'climate');   // 4.1.0: Weather warnings → CAP Alerts
  // 4.1.0: CAP Alerts' GitHub and Marketplace links are there either way; without it, how to set it up too
  for (const src of [false, true]) {
    assert.match(html(src), /<b>CAP Alerts<\/b>[\s\S]*href="https:\/\/github\.com\/seevee\/cap_alerts"[^>]*>[\s\S]*?GitHub<\/a>/);
    assert.match(html(src), /href="https:\/\/my\.home-assistant\.io\/redirect\/hacs_repository\/\?owner=seevee&amp;repository=cap_alerts&amp;category=integration"[^>]*>[\s\S]*?Open in Marketplace<\/a>/);
  }
  assert.match(html(false), /Not installed · add it in Devices/);
  assert.doesNotMatch(html(true), /Not installed/);
});
