// Follow-up 9: "Confirm sensitive security actions", per display. The taps themselves are checked in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile, createProfileStore} from '../src/core/profiles.js';
import {sensitiveAction, alarmNeedsCode} from '../src/core/actions.js';
import {menuSheet} from '../src/ui/sheets.js';
import {allSettings} from './settings-pages.js';

const s = (state, attributes) => ({state, attributes});
const house = (alarm = {}) => buildModel({areas: [], entities: [], states: {
  'lock.front': s('locked', {friendly_name: 'Front Door'}),
  'cover.garage': s('closed', {friendly_name: 'Garage Door', device_class: 'garage'}),
  'alarm_control_panel.house': s('disarmed', {friendly_name: 'House Alarm', supported_features: 3, ...alarm}),
}});
const sent = a => a.calls.map(c => `${c.domain}.${c.service} ${c.data.entity_id}`).join();

test('on by default: new displays, ones saved before it, and odd values', () => {
  assert.equal(defaultProfile('a').confirmSecurity, true);
  for (const v of [undefined, null, 'false', 0]) assert.equal(normalizeProfile({id: 'a', confirmSecurity: v}).confirmSecurity, true);
  assert.equal(normalizeProfile({id: 'a', confirmSecurity: false}).confirmSecurity, false);
});

test('off is kept after a reload, on that display only', async () => {
  const mem = new Map(), local = {getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v)};
  const a = createProfileStore({connection: null, local});
  await a.load();
  await a.save({...a.current(() => 'one'), confirmSecurity: false});
  await a.save(defaultProfile('two'));
  const b = createProfileStore({connection: null, local});
  await b.load();
  assert.equal(b.current().confirmSecurity, false);
  assert.equal(b.all().two.confirmSecurity, true);
});

test('each sensitive action asks "Are you sure?" and sends one call', () => {
  const e = house().entities, alarm = e['alarm_control_panel.house'];
  const all = [[sensitiveAction(e['lock.front'], 'unlock'), 'lock.unlock lock.front'], [sensitiveAction(e['cover.garage'], 'open'), 'cover.open_cover cover.garage'],
    [sensitiveAction(alarm, 'armed_away', 'Away'), 'alarm_control_panel.alarm_arm_away alarm_control_panel.house'], [sensitiveAction(alarm, 'disarmed'), 'alarm_control_panel.alarm_disarm alarm_control_panel.house']];
  for (const [a, call] of all) { assert.equal(sent(a), call); assert.match(a.detail, /^Are you sure\?/); }
  assert.equal(all[2][0].title, 'Arm House Alarm (Away)?');
});

test('a PIN is asked for whenever the alarm needs one', () => {
  const need = attrs => { const e = house(attrs).entities['alarm_control_panel.house']; return [alarmNeedsCode(e, 'armed_home'), alarmNeedsCode(e, 'disarmed')]; };
  assert.deepEqual(need({}), [false, false]);
  assert.deepEqual(need({code_format: 'number'}), [true, true]);
  assert.deepEqual(need({code_format: 'number', code_arm_required: false}), [false, true]);
});

test('Settings and the press-and-hold menu say what will happen', () => {
  const m = house();
  for (const on of [true, false]) {
    const p = {...defaultProfile('a'), confirmSecurity: on};
    const html = allSettings({m, p, layout: {name: 'wide', width: 1280, height: 800}, household: {hidden: []}, states: {}, synced: true, version: 't', browser: null});
    assert.match(html, new RegExp(`data-k="confirmSecurity" data-v="${!on}" role="switch" aria-checked="${on}"`));
    for (const id of ['lock.front', 'cover.garage']) assert.equal(/Asks first/.test(menuSheet({m, p}, {id, section: 'locks', haName: ''})), on);
  }
});
