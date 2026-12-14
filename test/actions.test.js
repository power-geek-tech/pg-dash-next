import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ha} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {tapCalls, brightnessCalls, kelvinCalls, fanSpeedCalls, fanStep, roomOffCalls, fixCalls, mediaCalls, mediaProgress} from '../src/core/actions.js';
import {findIssues} from '../src/core/issues.js';
import {phaseOf, greetingOf, greetingFor, whenText, alarmWhen, untilText} from '../src/core/time.js';
import {alarmFor} from '../src/ui/home.js';

const m = buildModel(ha);
const E = m.entities;

test('tap does the natural thing for each kind of entity', () => {
  assert.deepEqual(tapCalls(E['light.sams_lamp']), [{domain: 'light', service: 'toggle', data: {entity_id: 'light.sams_lamp'}}]);
  assert.deepEqual(tapCalls(E['script.lights_out'])[0].service, 'turn_on');
  assert.deepEqual(tapCalls(E['scene.movie'])[0].service, 'turn_on');
  assert.deepEqual(tapCalls(E['button.doorbell_chime'])[0].service, 'press');
  assert.deepEqual(tapCalls(E['input_boolean.guests'])[0].service, 'toggle');
  assert.deepEqual(tapCalls(E['light.den_lamp']), [], 'offline devices do nothing');
});

test('brightness, white temperature and fan speed', () => {
  const k = E['light.kitchen_ceiling'];
  assert.deepEqual(brightnessCalls(k, 42)[0].data, {entity_id: k.id, brightness_pct: 42});
  assert.equal(brightnessCalls(k, 0)[0].service, 'turn_off');
  assert.equal(kelvinCalls({...E['light.sams_lamp'], kelvinRange: [2200, 4000]}, 6000)[0].data.color_temp_kelvin, 4000, 'clamped to what the bulb can do');
  const fan = {...E['fan.sams_room_fan'], speeds: 4};
  assert.equal(fanStep(fan), 1);
  assert.deepEqual(fanSpeedCalls(fan, 3)[0], {domain: 'fan', service: 'set_percentage', data: {entity_id: fan.id, percentage: 75}});
  assert.equal(fanSpeedCalls(fan, 0)[0].service, 'turn_off');
  assert.equal(fanSpeedCalls({...fan, speeds: 0}, 2)[0].service, 'turn_on', 'on/off-only fans just turn on');
});

test('room "All off" switches each light once and can be undone', () => {
  const r = roomOffCalls(m, 'main_bedroom');
  assert.deepEqual(r.calls, [{domain: 'light', service: 'turn_off', data: {entity_id: ['light.main_left_lamp']}}], 'the group is not switched as well as its lamp');
  assert.deepEqual(r.undo, [{domain: 'light', service: 'turn_on', data: {entity_id: 'light.main_left_lamp', brightness_pct: 50}}]);
  assert.equal(roomOffCalls(m, 'shed').count, 0);
});

test('alert quick fixes', () => {
  const issues = Object.fromEntries(findIssues(m).map(i => [i.key, i]));
  assert.equal(fixCalls(issues['unlocked:lock.front_door'])[0].service, 'lock');
  assert.equal(fixCalls(issues['garage:cover.garage'])[0].service, 'close_cover');
  assert.deepEqual(fixCalls(issues['offline:lock.back_door']), [], 'an offline lock opens details instead');
});

test('media controls go to the copy that is actually playing', () => {
  const s = E['media_player.kitchen_player'];
  assert.equal(mediaCalls(s, 'toggle')[0].data.entity_id, 'media_player.ma_player');
  assert.equal(mediaProgress({duration: 100, position: 50, state: 'playing', positionAt: 1000}, 11000), .6);
});

test('time of day', () => {
  assert.equal(phaseOf(22), 'night');
  assert.equal(phaseOf(7), 'dawn');
  assert.equal(greetingOf(10), 'Good Morning');
  assert.equal(greetingFor(14, 'Sam Rivera'), 'Good Afternoon, Sam!');
  assert.equal(greetingFor(14, null), 'Good Afternoon!');
  assert.equal(greetingFor(19, '  '), 'Good Evening!');
  const now = new Date(2026, 11, 11, 10, 0);
  assert.equal(whenText({start: new Date(2026, 11, 11, 9), end: new Date(2026, 11, 11, 11)}, now), 'Now');
  assert.equal(whenText({start: new Date(2026, 11, 11, 15, 30), end: new Date(2026, 11, 11, 16)}, now), '3:30 PM');
  assert.match(whenText({start: new Date(2026, 11, 12), end: new Date(2026, 11, 13), allDay: true}, now), /All day$/);
  assert.equal(whenText({start: new Date(2026, 11, 7), end: new Date(2026, 11, 14), allDay: true}, now), 'All day', 'a week-long event that started Monday is just "All day" today');
});

test('next alarm: weekday and time, never a date', () => {
  const now = new Date(2026, 11, 11, 10, 0);
  assert.equal(alarmWhen(new Date(2026, 11, 12, 6, 30)), 'Saturday 6:30 AM');
  assert.equal(untilText(new Date(2026, 11, 12, 6, 30), now), 'in 20 h 30 min');
  assert.equal(untilText(new Date(2026, 11, 11, 10, 45), now), 'in 45 min');
  assert.equal(untilText(new Date(2026, 11, 14, 10, 0), now), 'in 3 days');
});

test("a Kiosk Satellite display finds its own alarm even when the sensor has no room", () => {
  const states = {
    'sensor.old_display_next_alarm': {state: 'unavailable', attributes: {friendly_name: 'Old Display Next alarm'}},
    'sensor.bedroom_tablet_next_alarm': {state: '2026-12-12T11:30:00+00:00', attributes: {friendly_name: 'Bedroom Tablet Next alarm'}},
  };
  const m = {rooms: {bed: {alarms: ['sensor.old_display_next_alarm']}}};
  assert.equal(alarmFor({m, p: {room: 'bed'}, states, kioskName: 'Bedroom Tablet'}), 'sensor.bedroom_tablet_next_alarm');
  assert.equal(alarmFor({m, p: {room: 'bed', alarm: 'sensor.old_display_next_alarm'}, states, kioskName: 'Bedroom Tablet'}), 'sensor.old_display_next_alarm', 'the Settings choice wins');
  assert.equal(alarmFor({m, p: {room: 'bed'}, states}), 'sensor.old_display_next_alarm', 'outside Kiosk Satellite: the room sensor');
});

test('thermostat taps stay within limits and keep heat below cool', async () => {
  const {bumpSetpoint, setpointCalls} = await import('../src/core/actions.js');
  const t = {id: 'climate.t', mode: 'heat_cool', low: 69, high: 71, step: 0.5, min: 45, max: 95};
  const close = {...t, low: 70};   // one degree apart is as close as they get
  assert.deepEqual(bumpSetpoint(close, 'low', 1), {low: 70});
  assert.deepEqual(bumpSetpoint(close, 'high', -1), {high: 71});
  assert.deepEqual(bumpSetpoint(t, 'low', -1), {low: 68.5});
  assert.deepEqual(bumpSetpoint({...t, mode: 'heat', target: 95}, 'target', 1), {target: 95});
  assert.deepEqual(setpointCalls(t), [{domain: 'climate', service: 'set_temperature', data: {entity_id: 'climate.t', target_temp_low: 69, target_temp_high: 71}}]);
  assert.deepEqual(setpointCalls({...t, mode: 'cool', target: 72}), [{domain: 'climate', service: 'set_temperature', data: {entity_id: 'climate.t', temperature: 72}}]);
});

test('alarm panel offers only the modes it supports', async () => {
  const {alarmModes, alarmCalls} = await import('../src/core/actions.js');
  assert.deepEqual(alarmModes({features: 2}).map(m => m[0]), ['disarmed', 'armed_away']);
  assert.deepEqual(alarmCalls({id: 'alarm_control_panel.a'}, 'disarmed'), [{domain: 'alarm_control_panel', service: 'alarm_disarm', data: {entity_id: 'alarm_control_panel.a'}}]);
});

test('calendar: 6-week grid starts on Sunday; multi-day events mark each day', async () => {
  const {monthGrid, eventDays} = await import('../src/ui/calendar.js');
  const g = monthGrid(new Date(2026, 11, 1));
  assert.equal(g.length, 42);
  assert.equal(g[0].getDay(), 0);
  assert.equal(g[0].getDate(), 29);    // Sun Nov 29, 2026
  assert.equal(eventDays({start: new Date(2026, 11, 24), end: new Date(2026, 11, 26), allDay: true}).length, 2);
  assert.equal(eventDays({start: new Date(2026, 11, 24, 9), end: new Date(2026, 11, 24, 10), allDay: false}).length, 1);
});
