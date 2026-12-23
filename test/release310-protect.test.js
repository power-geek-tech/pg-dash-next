// 3.1.0, item 77: Protect This House on Security. It locks, closes and arms what this display chose (profile.protect),
// never anything else, always asks first, and says what it left alone and why.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {protectPlan, protectTargets, protectChosen, cleanProtect, isSecureNow, sentText, planLine} from '../src/core/protect.js';
import {renderSecurity, protectSheet} from '../src/ui/security.js';
import {isLockedAct} from '../src/core/lock.js';

const s = (state, attributes = {}) => ({state, attributes});
const states = {
  'lock.front': s('unlocked', {friendly_name: 'Front Door'}),
  'lock.back': s('locked', {friendly_name: 'Back Door'}),
  'lock.side': s('jammed', {friendly_name: 'Side Door'}),
  'lock.shed': s('unavailable', {friendly_name: 'Shed'}),
  'cover.garage': s('open', {friendly_name: 'Garage Door', device_class: 'garage', supported_features: 3}),
  'cover.gate': s('closed', {friendly_name: 'Gate', device_class: 'gate', supported_features: 3}),
  'cover.odd': s('open', {friendly_name: 'Odd Door', device_class: 'garage', supported_features: 1}),
  'cover.blind': s('open', {friendly_name: 'Den Blind', device_class: 'blind', supported_features: 3}),
  'alarm_control_panel.house': s('disarmed', {friendly_name: 'House Alarm', supported_features: 3, code_arm_required: false}),
  'lock.suv': s('unlocked', {friendly_name: 'SUV Doors'}),
};
const ids = Object.keys(states).filter(id => id !== 'lock.suv');
const house = Object.fromEntries(ids.map(id => [id, states[id]]));   // a car's lock isn't one of the house's
const base = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: ids.map(entity_id => ({entity_id, area_id: 'den'})), states: house});
const m = {...base, cars: [{id: 'dev_suv', name: 'Family SUV', lock: 'lock.suv'}]};
const prof = (p = {}) => normalizeProfile({...defaultProfile('d'), ...p});
const ctx = (p = {}, st = states) => ({m, p: prof(p), states: st, layout: {name: 'wide', width: 1280, height: 800}, arrange: null, issues: [], now: Date.now(), hassUrl: u => u, camTick: 0});
const SAFE = new Set(['lock/lock', 'cover/close_cover', 'alarm_control_panel/alarm_arm_away', 'alarm_control_panel/alarm_arm_home', 'alarm_control_panel/alarm_arm_night', 'alarm_control_panel/alarm_arm_vacation']);

test('the default: every house lock, garage door and gate; not blinds, the alarm or cars', () => {
  const t = protectTargets(m, prof({alarmPanel: 'alarm_control_panel.house'}));
  assert.deepEqual(t.garages.map(x => x.id).sort(), ['cover.garage', 'cover.gate', 'cover.odd']);
  assert.equal(t.alarm.length, 1); assert.equal(t.cars[0].id, 'lock.suv');
  const chosen = protectChosen(m, prof({alarmPanel: 'alarm_control_panel.house'})).map(x => x.id);
  assert.ok(!chosen.includes('alarm_control_panel.house') && !chosen.includes('lock.suv') && !chosen.includes('cover.blind'));
  assert.equal(protectTargets(m, prof()).alarm.length, 0, 'no alarm until a panel is chosen in Settings');
});

test('it only ever locks, closes or arms, and says why it leaves each thing alone', () => {
  const p = prof({alarmPanel: 'alarm_control_panel.house', protect: {ids: [...ids, 'lock.suv']}});
  const {go, skip} = protectPlan(m, p, states);
  for (const x of go) assert.ok(SAFE.has(`${x.call.domain}/${x.call.service}`), `${x.id}: ${x.call.service}`);
  assert.deepEqual(go.map(x => x.id).sort(), ['alarm_control_panel.house', 'cover.garage', 'lock.front', 'lock.suv']);
  assert.equal(go.find(x => x.kind === 'alarm').call.service, 'alarm_arm_away');
  const why = Object.fromEntries(skip.map(x => [x.id, x.why]));
  assert.deepEqual(why, {'lock.back': 'already', 'lock.side': 'jammed', 'lock.shed': 'offline', 'cover.gate': 'already', 'cover.odd': 'cant'});
  // Every state anything could be in: still nothing but the three secure calls.
  for (const st of ['unlocked', 'locked', 'open', 'opening', 'closing', 'unlocking', 'locking', 'jammed', 'unknown', 'unavailable', 'disarmed', 'armed_home', 'pending', 'triggered', 'arming', 'disarming']) {
    const all = Object.fromEntries(Object.entries(states).map(([id, v]) => [id, {...v, state: st}]));
    for (const x of protectPlan(m, p, all).go) assert.ok(SAFE.has(`${x.call.domain}/${x.call.service}`), `${st}: ${x.call.service}`);
  }
});

test('the alarm: the chosen mode, or the next the panel has; never with a PIN, never while it’s going off', () => {
  const p = a => prof({alarmPanel: 'alarm_control_panel.house', protect: {ids: ['alarm_control_panel.house'], arm: a}});
  assert.equal(protectPlan(m, p('armed_home'), states).go[0].call.service, 'alarm_arm_home');
  assert.equal(protectPlan(m, p('armed_night'), states).go[0].call.service, 'alarm_arm_away', 'Night isn’t offered: Away');
  for (const [st, why] of [['armed_home', 'already'], ['arming', 'moving'], ['triggered', 'alarm'], ['pending', 'alarm']]) assert.equal(protectPlan(m, p(), {...states, 'alarm_control_panel.house': s(st)}).skip[0].why, why);
  const coded = {...states, 'alarm_control_panel.house': s('disarmed', {friendly_name: 'House Alarm', supported_features: 3, code_format: 'number'})};
  const {'lock.suv': _car, ...codedHouse} = coded;
  const mc = {...buildModel({areas: [], entities: ids.map(entity_id => ({entity_id})), states: codedHouse}), cars: []};
  assert.equal(protectPlan(mc, p(), coded).skip[0].why, 'code');
});

test('Security shows the button only while something would change; the question lists both sides', () => {
  assert.match(renderSecurity(ctx()), /data-act="protect-ask"[^>]*>.*Protect This House/);
  const secure = {...states, 'lock.front': s('locked'), 'cover.garage': s('closed')};
  assert.doesNotMatch(renderSecurity(ctx({}, secure)), /protect-ask/);
  const sheet = protectSheet(ctx());
  assert.match(sheet, /Lock Front Door/); assert.match(sheet, /Close Garage Door/); assert.match(sheet, /Left alone/); assert.match(sheet, /jammed/);
  assert.match(sheet, /data-act="protect-go"/);
  assert.doesNotMatch(protectSheet(ctx({}, secure)), /protect-go/);
});

test('the saved choice is cleaned, kept, and locked behind Interface lock; wording and checks', () => {
  assert.deepEqual(cleanProtect(null), {ids: null, arm: 'armed_away'});
  assert.deepEqual(cleanProtect({ids: ['lock.a', 'light.x', 'lock.a', 5], arm: 'armed_disco'}), {ids: ['lock.a'], arm: 'armed_away'});
  assert.deepEqual(prof({protect: {ids: [], arm: 'armed_home'}}).protect, {ids: [], arm: 'armed_home'});
  assert.equal(protectChosen(m, prof({protect: {ids: []}})).length, 0, 'nothing ticked: nothing included, and no button');
  assert.ok(isLockedAct('protect-pick') && isLockedAct('protect-arm') && !isLockedAct('protect-go'));
  assert.ok(isSecureNow({kind: 'alarm'}, s('armed_night')) && !isSecureNow({kind: 'cover'}, s('closing')) && isSecureNow({kind: 'carlock'}, s('locked')));
  const {go} = protectPlan(m, prof({alarmPanel: 'alarm_control_panel.house', protect: {ids: [...ids, 'lock.suv']}}), states);
  assert.equal(sentText(go), '2 locks, 1 door closing and the alarm');
  assert.equal(planLine(go.find(x => x.kind === 'alarm')), 'Arm House Alarm (Away)');
});
