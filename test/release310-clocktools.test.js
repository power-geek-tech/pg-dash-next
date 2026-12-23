// 3.1.0 item 88: the clock opens Timer, Alarm and Stopwatch; the clock card shows only pills; a phone's header is greeting, date and clock.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProfile, defaultProfile} from '../src/core/profiles.js';
import {buildModel} from '../src/core/model.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {renderHome, alarmPill} from '../src/ui/home.js';
import {homeTimers, clockTabs, stopwatchSheet, timerSheet, clockTimers} from '../src/ui/timers.js';
import {alarmsSheet} from '../src/ui/alarms.js';
import {cleanStopwatch, swToggle, swLap, swReset, swElapsed, swActive, swText, swSplits, SW_LAPS_MAX} from '../src/core/stopwatch.js';
import {cardOf} from '../src/core/cardreg.js';
import {ha as house} from './fixture.js';

const m = buildModel(house);
const prof = (o = {}) => normalizeProfile({...defaultProfile('d'), room: 'den', services: ['rooms', 'media', 'security'], ...o});
const NOW = new Date(2026, 11, 11, 9, 0);
const ctx = (o = {}, extra = {}) => ({m, p: prof(o), now: NOW, use24: false, arrange: null, events: [], states: house.states, issues: [], alerts: {count: 0}, mic: {status: 'none'},
  hassUrl: u => u, layout: {name: 'wide', width: 1280, height: 800}, weather: null, kioskName: null, tabs: [['home', 'Home', 'home']], sw: cleanStopwatch(null), timers: [], alarms: [], ...extra});

test('the stopwatch: start, lap, pause, resume and reset, and what it keeps', () => {
  let w = cleanStopwatch(null);
  assert.equal(swActive(w), false);
  w = swToggle(w, 1000); assert.equal(w.run, 1000);
  w = swLap(w, 4000); w = swLap(w, 9000);
  assert.deepEqual(w.laps, [3000, 8000]);
  w = swToggle(w, 10000); assert.equal(w.run, null); assert.equal(w.acc, 9000); assert.equal(swActive(w), true);
  assert.deepEqual(swLap(w, 20000), w, 'no lap while stopped');
  w = swToggle(w, 20000); assert.equal(swElapsed(w, 21500), 10500, 'resumes from where it stopped');
  assert.deepEqual(swSplits(w).map(l => l.split), [5000, 3000], 'newest first, each lap’s own length');
  assert.deepEqual(swReset(), {run: null, acc: 0, laps: []});
  assert.equal(swText(65400), '1:05'); assert.equal(swText(65400, true), '1:05.4'); assert.equal(swText(3723000), '1:02:03');
  assert.deepEqual(cleanStopwatch({run: 'x', acc: -4, laps: 'no'}), {run: null, acc: 0, laps: []});
  assert.equal(cleanStopwatch({acc: 1, laps: Array(200).fill(1)}).laps.length, SW_LAPS_MAX);
});

test('the clock card opens the popup, and with nothing running shows no pills and no Timer button', () => {
  const h = renderHome(ctx());
  assert.match(h, /<section class="card hero a-clock" data-key="clock" data-act="clock-tools"/);
  assert.doesNotMatch(h, /tm-new|class="alarm"|tm-chips/);
  assert.equal(homeTimers(ctx()), '');
  assert.equal(cardOf('clock', m).open, 'clock-tools', 'Tiles’ clock tile too');
});

test('a timer, the stopwatch and the next alarm are pills on the clock card, on every layout', () => {
  const t = {id: 'k1', src: 'ks', name: 'Pasta', state: 'running', endsAt: +NOW + 6e5, canEdit: true, duration: 600};
  const sw = swToggle(cleanStopwatch(null), +NOW - 65000);
  const at = new Date(2026, 11, 12, 6, 30).toISOString();
  const states = {...house.states, 'sensor.phone_next_alarm': {entity_id: 'sensor.phone_next_alarm', state: at, attributes: {device_class: 'timestamp', friendly_name: 'Phone Next alarm'}}};
  for (const layout of ['wide', 'mini', 'phone']) {
    const c = ctx({alarm: 'sensor.phone_next_alarm', layout: layout === 'phone' ? 'phone' : undefined}, {timers: [t], sw, states, layout: {name: layout, width: 1024, height: 600}});
    const h = layout === 'phone' ? renderPhoneHome(c) : renderHome(c);
    assert.match(h, /tm-chip running" data-act="timer-open"/, layout);
    assert.match(h, /sw-pill running" data-act="sw-open"[^]*data-sw-from="[0-9]+">1:05</, layout);
    assert.match(h, /al-pill" data-act="alarms" data-id="sensor\.phone_next_alarm"[^>]*>[^]*6:30 AM/, layout);
  }
  const paused = swToggle(sw, +NOW);
  assert.match(homeTimers(ctx({}, {sw: paused})), /sw-pill paused"[^]*<b class="num">1:05</, 'a paused stopwatch keeps its pill, without counting');
  assert.match(clockTimers(ctx({}, {sw})), /Stopwatch/, 'and the screen saver shows it');
});

test('a Home Assistant alarm is the pill when this display has no alarm clock; Alarm clock → Off shows none', () => {
  const a = {id: 'a1', name: 'School', time: '07:15', days: [], on: true, speakers: ['x'], sats: [], phones: [], person: null};
  const c = ctx({}, {alarms: [a]});
  assert.match(alarmPill(c), /al-pill" data-act="alarms-open"[^]*7:15 AM/);
  assert.equal(alarmPill(ctx({alarm: 'off'}, {alarms: [a]})), '');
});

test('the popup’s tabs: Timer, Alarm and Stopwatch, with Timer left out when timers are off', () => {
  const tabs = clockTabs(ctx(), 'timer');
  assert.match(tabs, /data-act="timer-open" aria-selected="true"[^]*data-act="alarms-open" aria-selected="false"[^]*data-act="sw-open"/);
  assert.doesNotMatch(clockTabs(ctx({timersOn: false}), 'alarm'), /timer-open/);
  assert.match(timerSheet(ctx({}, {ksTimers: {canStart: true}}), {}), /ck-tabs/);
  assert.doesNotMatch(timerSheet(ctx({}, {ksTimers: {canStart: true}}), {}), /tm-alarm/, 'the old Alarm chip is the tab now');
  assert.match(alarmsSheet(ctx(), {}), /ck-tabs[^]*data-act="alarms-open" aria-selected="true"/);
});

test('the Stopwatch tab: Start, then Pause and Lap, then Resume and Reset, with the laps', () => {
  assert.match(stopwatchSheet(ctx()), /sw-big num" data-key="sw-big">0:00\.0<[^]*data-act="sw-go">[^]*Start</);
  let w = swToggle(cleanStopwatch(null), +NOW - 5000); w = swLap(w, +NOW - 2000);
  const run = stopwatchSheet(ctx({}, {sw: w}));
  assert.match(run, /data-sw-big="[0-9]+"[^]*data-act="sw-lap"[^]*Pause/);
  assert.match(run, /Lap 1<\/span><b class="num">0:03\.0/);
  const stop = stopwatchSheet(ctx({}, {sw: swToggle(w, +NOW)}));
  assert.match(stop, /data-act="sw-reset"[^]*Resume/); assert.doesNotMatch(stop, /data-sw-big=/);
});

test('a phone’s top: the greeting across the width, then the date and the clock (which opens the popup), the PG button beside it', () => {
  const h = renderPhoneHome(ctx({layout: 'phone'}, {layout: {name: 'phone', width: 390, height: 844}}));
  assert.match(h, /<header class="ph-head"[^>]*>\s*<h1 class="ph-greet" style="--n:13">Good Morning!<\/h1>\s*<div class="ph-top"><button class="ph-hi" data-act="clock-tools" data-key="ph-clock"[^>]*>\s*<span>Friday, December 11<\/span>\s*<b class="ph-clock num">9:00<small>AM<\/small><\/b><\/button>\s*<div class="ph-tools"><button class="logo ph-pg"/);
  assert.doesNotMatch(h, /ph-timer/, 'the Timer button is the clock now');
  assert.match(h, /--n:13/, 'the greeting’s length sets its size (smaller type as it grows, in phone-styles.js)');
});
