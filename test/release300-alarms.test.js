// Alarms (3.0, punch list 65): a Home Assistant automation per alarm, the household's list on every display, places found by what's
// installed (Assist satellites that announce, notify.mobile_app_* phones, HA-nnounce speakers), never by names.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cleanAlarm, cleanAlarms, alarmAutomation, alarmAutoId, alarmEntity, alarmOn, alarmDays, alarmTime, alarmMessage, nextRing, alarmPlaces, alarmWhere, alarmsComing, ALARM_MAX} from '../src/core/alarms.js';
import {normalizeHousehold, defaultProfile} from '../src/core/profiles.js';
import {alarmsSheet} from '../src/ui/alarms.js';
import {upcomingAlarms} from '../src/ui/tiles.js';

const A = (o = {}) => cleanAlarm({id: 'k1', name: 'Wake up', time: '06:30', days: [1, 2, 3, 4, 5], person: 'person.robin', speakers: ['media_player.kitchen'], sats: ['assist_satellite.den'], phones: ['mobile_app_robins_phone'], repeat: 3, ...o});
const tue = new Date(2027, 0, 5, 5, 0);   // a Tuesday, 5:00

test('an alarm is cleaned before it is kept; the list is capped and unique', () => {
  assert.equal(cleanAlarm({id: 'x', time: '25:00'}), null);
  assert.equal(cleanAlarm({id: 'bad id!', time: '07:00'}), null);
  const a = cleanAlarm({id: 'x', time: '07:00', days: [6, 1, 1, 9], speakers: ['light.no', 'media_player.a'], phones: ['notify.x', 'mobile_app_p'], repeat: 99, person: 'robin'});
  assert.deepEqual([a.days, a.speakers, a.phones, a.repeat, a.person, a.on], [[1, 6], ['media_player.a'], ['mobile_app_p'], 5, null, true]);
  assert.equal(cleanAlarms([A(), A()]).length, 1);
  assert.equal(cleanAlarms(Array.from({length: 40}, (_, i) => A({id: `a${i}`}))).length, ALARM_MAX);
  assert.deepEqual(normalizeHousehold({alarms: [A()]}).alarms, [A()]);
  assert.deepEqual(normalizeHousehold(null).alarms, []);
});

test('the automation rings each way it was given, carries on past one that fails, and repeats', () => {
  const c = alarmAutomation(A());
  assert.deepEqual(c.triggers, [{trigger: 'time', at: '06:30:00', weekday: ['mon', 'tue', 'wed', 'thu', 'fri']}]);
  const seq = c.actions[0].repeat.sequence;
  assert.equal(c.actions[0].repeat.count, 3);
  assert.deepEqual(seq.map(x => x.action || 'delay'), ['hannounce.announce', 'assist_satellite.announce', 'notify.mobile_app_robins_phone', 'delay']);
  assert.ok(seq.slice(0, 3).every(x => x.continue_on_error));
  assert.equal(seq[0].data.message, 'Wake up. It’s 6:30 AM.');
  assert.equal(seq[2].data.data.channel, 'alarm_stream');
  assert.equal(seq[2].data.data.push.sound.critical, 1);
  assert.equal(c.actions.length, 1, 'a repeating alarm stays on');
  const once = alarmAutomation(A({days: [], repeat: 1, sats: [], phones: []}));
  assert.deepEqual(once.triggers, [{trigger: 'time', at: '06:30:00'}]);
  assert.equal(once.actions[0].action, 'hannounce.announce');
  assert.deepEqual(once.actions.at(-1), {action: 'automation.turn_off', target: {entity_id: '{{ this.entity_id }}'}});
  assert.ok(!('weekday' in alarmAutomation(A({days: [0, 1, 2, 3, 4, 5, 6]})).triggers[0]), 'every day needs no weekday list');
  assert.equal(alarmAutoId(A()), 'pg_dash_alarm_k1');
});

test('on or off follows the automation when Home Assistant has it', () => {
  const states = {'automation.pg_dash_alarm_wake_up': {state: 'off', attributes: {id: 'pg_dash_alarm_k1'}}};
  assert.equal(alarmEntity(A(), states), 'automation.pg_dash_alarm_wake_up');
  assert.equal(alarmOn(A(), states), false);
  assert.equal(alarmOn(A(), {}), true);
});

test('when it rings next, in words', () => {
  assert.equal(new Date(nextRing(A(), tue)).getHours(), 6);
  assert.equal(new Date(nextRing(A(), tue)).getDate(), 5);
  assert.equal(new Date(nextRing(A(), new Date(2027, 0, 8, 7, 0))).getDay(), 1, 'Friday after 6:30: Monday');
  assert.equal(nextRing(A(), tue, false), null);
  assert.equal(new Date(nextRing(A({days: []}), new Date(2027, 0, 5, 7, 0))).getDate(), 6, 'once: tomorrow');
  assert.deepEqual([alarmDays([]), alarmDays([1, 2, 3, 4, 5]), alarmDays([0, 6]), alarmDays([0, 1, 2, 3, 4, 5, 6]), alarmDays([2, 4])], ['Once', 'Weekdays', 'Weekends', 'Every day', 'Tue, Thu']);
  assert.equal(alarmTime('18:05', false), '6:05 PM');
  assert.equal(alarmTime('18:05', true), '18:05');
  assert.equal(alarmMessage(A({name: ''}), true), 'It’s 06:30.');
});

test('places are found by what Home Assistant has, phones named from their device', () => {
  const hass = {services: {notify: {mobile_app_robins_phone: {}, family_group: {}}}, states: {
    'assist_satellite.den': {state: 'idle', attributes: {friendly_name: 'Den tablet Assist satellite', supported_features: 1}},
    'assist_satellite.mute': {state: 'idle', attributes: {friendly_name: 'Cannot announce', supported_features: 2}},
    'assist_satellite.gone': {state: 'unavailable', attributes: {supported_features: 1}}}};
  const p = alarmPlaces(hass, [{name: 'Robin’s Phone'}]);
  assert.deepEqual(p.sats, [{id: 'assist_satellite.den', name: 'Den tablet'}]);
  assert.deepEqual(p.phones, [{id: 'mobile_app_robins_phone', name: 'Robin’s Phone'}]);
  assert.deepEqual(alarmPlaces({services: {notify: {mobile_app_x_y: {}}}, states: {}}).phones[0].name, 'X Y');
  assert.equal(alarmWhere(A(), {'media_player.kitchen': 'Kitchen'}), 'Kitchen + 2 more');
});

test('every display shows everyone’s alarms and its person’s, on the clock tile too', () => {
  const list = [A(), A({id: 'k2', person: null, time: '05:30'}), A({id: 'k3', person: 'person.sky'})];
  assert.deepEqual(alarmsComing(list, {}, tue, 'person.robin').map(x => x.a.id), ['k2', 'k1']);
  const ctx = {p: {...defaultProfile('x'), person: 'person.robin'}, m: {rooms: {}, entities: {}}, states: {}, now: tue, alarms: list};
  const up = upcomingAlarms(ctx);
  assert.deepEqual(up.map(x => x.id), ['pga:k2', 'pga:k1']);
  assert.equal(up[1].own, false, 'called by its name, not This display');
  assert.equal(up[1].name, 'Wake up');
  assert.equal(upcomingAlarms({...ctx, alarms: []}), null, 'no alarms of any kind: no line');
});

test('the popup: admins make and switch alarms; others see them; a Kiosk Satellite display opens its own', () => {
  const base = {states: {}, now: tue, use24: false, alarms: [A()], alarmPlaces: {sats: [], phones: []}, annInstalled: false};
  const admin = alarmsSheet({...base, user: {is_admin: true}}, {type: 'alarms'});
  assert.match(admin, /data-act="alarm-new"/);
  assert.match(admin, /data-act="alarm-on" data-id="k1"/);
  const user = alarmsSheet({...base, user: {is_admin: false}, kiosk: true}, {type: 'alarms'});
  assert.ok(!user.includes('alarm-new') && !user.includes('alarm-on'));
  assert.match(user, /alarms-ks/);
  const form = alarmsSheet({...base, user: {is_admin: true}}, {type: 'alarms', draft: {...A(), speakers: [], sats: [], phones: []}});
  assert.match(form, /data-act="alarm-save" disabled/);
  assert.match(form, /HA-nnounce/);
});
