// 2.15.11: Settings → Home Page has a switch each for the alarm clock and the timer; their options show only while it's on.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {renderDeep as renderSettings} from './settings-pages.js';   // 4.1.0: a section and its pages
import {homeTimers, canStartTimer} from '../src/ui/timers.js';
import {clockActionItems} from '../src/ui/clock.js';
import {TIMER_ACTION} from '../src/core/clock.js';

const at = new Date(2026, 11, 20, 6, 30).toISOString();
const states = {'sensor.phone_next_alarm': {entity_id: 'sensor.phone_next_alarm', state: at, attributes: {device_class: 'timestamp', friendly_name: 'Phone Next alarm'}},
  'timer.kitchen': {entity_id: 'timer.kitchen', state: 'idle', attributes: {friendly_name: 'Kitchen', duration: '0:05:00'}}};
const m = buildModel({areas: [], entities: [], states});
const page = patch => renderSettings({m, p: normalizeProfile({...defaultProfile('d'), ...patch}), now: new Date(), use24: false, section: 'home', layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, events: [], ksTimers: null});

test('Alarm clock: a switch; on shows whose alarm, off hides it', () => {
  const on = page({});
  assert.match(on, /data-k="alarm" data-v="off" role="switch" aria-checked="true"/);
  assert.match(on, /data-set="alarm"/);
  assert.doesNotMatch(on, /value="off"/, 'Off is the switch now, not an option');
  const off = page({alarm: 'off'});
  assert.match(off, /data-k="alarm" data-v="" role="switch" aria-checked="false"/);
  assert.doesNotMatch(off, /data-set="alarm"/);
});

test('Timer: a switch; on shows where timers start, off hides it', () => {
  const on = page({});
  assert.match(on, /data-k="timersOn" data-v="false" role="switch" aria-checked="true"/);
  assert.match(on, /data-set="timer"/);
  const off = page({timersOn: false});
  assert.match(off, /data-k="timersOn" data-v="true" role="switch" aria-checked="false"/);
  assert.doesNotMatch(off, /data-set="timer"/);
});

test('Timer off: no Timer button on Home or in Clock Mode, and no countdowns', () => {
  const p = normalizeProfile({...defaultProfile('d'), timersOn: false, clock: {...defaultProfile('d').clock, actions: [TIMER_ACTION]}});
  const ctx = {m, p, states, ksTimers: null, timers: [], now: new Date()};
  assert.equal(canStartTimer(ctx), false);
  assert.equal(homeTimers(ctx), '');
  assert.deepEqual(clockActionItems(ctx), []);
  const onCtx = {...ctx, p: {...p, timersOn: true}};
  assert.equal(canStartTimer(onCtx), true);
  assert.equal(clockActionItems(onCtx).length, 1);
});

test('timersOn: on by default and for older displays, and it travels in an export', () => {
  assert.equal(defaultProfile('d').timersOn, true);
  const old = {...defaultProfile('d')}; delete old.timersOn;
  assert.equal(normalizeProfile(old).timersOn, true);
  const has = {entity: () => true, device: () => true, area: () => true};
  assert.equal(planImport(readSettings(exportSettings(normalizeProfile({...old, timersOn: false}), {version: '2.15.11'})).file, normalizeProfile(defaultProfile('e')), has).profile.timersOn, false);
});
