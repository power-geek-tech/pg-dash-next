// 2.14.2: a default timer for each display (item 36).
import test from 'node:test';
import assert from 'node:assert/strict';
import {timerTarget} from '../src/core/timers.js';
import {canStartTimer, timerSheet} from '../src/ui/timers.js';
import {normalizeProfile} from '../src/core/profiles.js';

const st = {'timer.kitchen': {state: 'idle', attributes: {friendly_name: 'Kitchen'}}, 'timer.oven': {state: 'idle', attributes: {friendly_name: 'Oven'}},
  'timer.busy': {state: 'active', attributes: {friendly_name: 'Busy'}}};

test('item 36: the Timer setting reads only automatic, kiosk or a timer helper', () => {
  assert.equal(normalizeProfile({id: 'a'}).timer, null);
  assert.equal(normalizeProfile({id: 'a', timer: 'kiosk'}).timer, 'kiosk');
  assert.equal(normalizeProfile({id: 'a', timer: 'timer.oven'}).timer, 'timer.oven');
  assert.equal(normalizeProfile({id: 'a', timer: 'light.den'}).timer, null);
});

test('item 36: automatic is unchanged (kiosk, else the first idle helper by name)', () => {
  assert.deepEqual(timerTarget(null, st, true), {src: 'ks'});
  assert.deepEqual(timerTarget(null, st, false), {src: 'ha', id: 'timer.kitchen'});
  assert.equal(timerTarget(null, {}, false), null);
});

test('item 36: a chosen helper wins, even on a kiosk; a busy one gives way, never failing', () => {
  assert.deepEqual(timerTarget('timer.oven', st, true), {src: 'ha', id: 'timer.oven'});
  assert.deepEqual(timerTarget('timer.busy', st, true), {src: 'ha', id: 'timer.kitchen'});
  assert.deepEqual(timerTarget('timer.busy', {'timer.busy': st['timer.busy']}, true), {src: 'ks'});
  assert.deepEqual(timerTarget('timer.gone', st, false), {src: 'ha', id: 'timer.kitchen'});
});

test('item 36: kiosk chosen but unable falls back to a helper', () => {
  assert.deepEqual(timerTarget('kiosk', st, true), {src: 'ks'});
  assert.deepEqual(timerTarget('kiosk', st, false), {src: 'ha', id: 'timer.kitchen'});
});

test('item 36: the popup follows the setting', () => {
  const ctx = timer => ({p: {timer}, states: st, timers: [], ksTimers: {canStart: true}});
  assert.match(timerSheet(ctx(null), {}), /Rings on this display/);
  const html = timerSheet(ctx('timer.oven'), {});
  assert.match(html, /<span>Oven<\/span>/);
  assert.match(html, /value="timer.oven" selected/);
  assert.equal(canStartTimer({p: {timer: 'kiosk'}, states: {}, ksTimers: null}), false);
});

test('item 36: the Timer choice exports; a helper missing on import goes back to automatic, the kiosk stays', async () => {
  const {exportSettings, readSettings, planImport} = await import('../src/core/transfer.js');
  const {defaultProfile} = await import('../src/core/profiles.js');
  const has = ok => ({entity: id => ok.includes(id), area: () => true, device: () => true});
  const go = (timer, ok) => planImport(readSettings(exportSettings(normalizeProfile({...defaultProfile('a'), timer}))).file, normalizeProfile(defaultProfile('b')), has(ok)).profile.timer;
  assert.equal(go('timer.oven', ['timer.oven']), 'timer.oven');
  assert.equal(go('timer.oven', []), null);
  assert.equal(go('kiosk', []), 'kiosk');
});
