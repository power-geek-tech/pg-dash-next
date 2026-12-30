// Follow-up 7: Clock Mode — its schedule, screensaver, what it shows, Kiosk Satellite's own screensaver, and burn-in movement.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {resolveLayout} from '../src/core/layout.js';
import {backDepth, backStep} from '../src/core/phone.js';
import {defaultProfile, normalizeProfile, createProfileStore} from '../src/core/profiles.js';
import {defaultClock, normalizeClock, windowStart, clockDue, holdsNative, shiftRange, shiftAt, clockActions, LIGHTS_OFF, SCHEDULE_QUIET_MS, SCHEDULE_RESUME_MS} from '../src/core/clock.js';
import {createBacklight, lightLevel, LOWEST_LIGHT, NIGHT_TAP_LIGHT} from '../src/core/backlight.js';
import {clockFace, clockControls, clockCard} from '../src/ui/clock.js';

const at = (h, m = 0, d = 12) => new Date(2026, 11, d, h, m);
const night = {...defaultClock(), schedule: true};   // 22:00–06:00

const model = () => buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [{entity_id: 'light.lamp', area_id: 'den'}, {entity_id: 'scene.movie', area_id: 'den'}],
  states: {'light.lamp': {entity_id: 'light.lamp', state: 'on', attributes: {friendly_name: 'Lamp'}}, 'scene.movie': {entity_id: 'scene.movie', state: 'x', attributes: {friendly_name: 'Movie'}},
    'calendar.home': {entity_id: 'calendar.home', state: 'off', attributes: {friendly_name: 'Home'}}}});
const ctx = (clock = {}, over = {}) => ({m: model(), p: normalizeProfile({id: 'd', navV: 2, room: 'den', clock}), now: at(9, 5), use24: false, states: {}, kiosk: false, layout: resolveLayout({width: 1280, height: 800}),
  weather: {entity: {id: 'weather.x', state: 'sunny', temperature: 48.6}}, events: [1, 2, 3, 4].map(i => ({key: `e${i}`, title: `Event ${i}`, start: at(9 + i), end: at(10 + i)})), ...over});

/** 4.1.0: Screen Saver's page and its three pages inside (the saver, its options, the Schedule), as one. */
const clockDeep = c => ['', 'saver', 'look', 'schedule'].map(sub => clockCard({...c, sub: sub || undefined})).join('\n');

test('existing displays get Clock Mode with the screensaver and schedule off, and bad values fall back', () => {
  const {clock: _, ...old} = defaultProfile('d');
  assert.deepEqual(normalizeProfile(old).clock, defaultClock());
  assert.equal(defaultClock().idle, 0);
  assert.equal(defaultClock().schedule, false);
  assert.deepEqual(normalizeClock({idle: 7, from: '25:00', to: 'x', date: 'no', actions: 3}), defaultClock());
  assert.deepEqual(normalizeClock({actions: ['light.a', 'light.a', LIGHTS_OFF, '<b>', 'scene.b', 'scene.c', 'scene.d']}).actions, ['light.a', LIGHTS_OFF, 'scene.b', 'scene.c']);
  assert.deepEqual(clockActions(normalizeClock({actions: []})), []);   // none chosen is a choice
});

test('an overnight window crosses midnight and belongs to the evening it started', () => {
  assert.equal(windowStart(night, at(21, 59)), null);
  assert.equal(+windowStart(night, at(22)), +at(22));
  assert.equal(+windowStart(night, at(2, 30, 13)), +at(22));
  assert.equal(+windowStart(night, at(5, 59, 13)), +at(22));
  assert.equal(windowStart(night, at(6, 0, 13)), null);
  const day = {...night, from: '09:00', to: '17:30'};
  assert.equal(windowStart(day, at(8, 59)), null);
  assert.equal(+windowStart(day, at(17, 29)), +at(9));
  assert.equal(windowStart(day, at(17, 30)), null);
  assert.equal(+windowStart({...night, to: '22:00'}, at(12)), +at(22, 0, 11));   // same start and end: all day
  assert.equal(windowStart({...night, schedule: false}, at(23)), null);
});

test('closed by hand in the window, it stays closed until the display is left alone; a new window starts fresh', () => {
  assert.equal(clockDue(night, {now: at(22), quietMs: SCHEDULE_QUIET_MS - 1}), null);   // someone is using the display at 10 PM
  assert.equal(clockDue(night, {now: at(22), quietMs: SCHEDULE_QUIET_MS}), 'schedule');
  const closedAt = +at(2, 0, 13);
  for (const [min, want] of [[1, null], [4, null], [5, 'schedule']]) assert.equal(clockDue(night, {now: at(2, min, 13), quietMs: min * 60e3, closedAt}), want, `${min} min`);
  assert.ok(SCHEDULE_RESUME_MS > SCHEDULE_QUIET_MS);
  assert.equal(clockDue(night, {now: at(22, 1, 13), quietMs: SCHEDULE_QUIET_MS, closedAt}), 'schedule');   // the next evening
});

test('as the screensaver it opens after its own time, and Off never opens', () => {
  const c = {...defaultClock(), idle: 120};
  assert.equal(clockDue(c, {now: at(12), quietMs: 119e3}), null);
  assert.equal(clockDue(c, {now: at(12), quietMs: 120e3}), 'idle');
  assert.equal(clockDue(defaultClock(), {now: at(23), quietMs: 1e9}), null);
});

test('Kiosk Satellite keeps its own screensaver unless Clock Mode is showing or in charge', () => {
  assert.equal(holdsNative(defaultClock(), {now: at(23)}), false);
  assert.equal(holdsNative(defaultClock(), {open: true, now: at(23)}), true);
  assert.equal(holdsNative({...defaultClock(), idle: 60}, {now: at(12)}), true);
  assert.equal(holdsNative(night, {now: at(23)}), true);
  assert.equal(holdsNative(night, {now: at(12)}), false);
});

test('the burn-in path stays inside the screen and reaches both sides', () => {
  for (const [area, block] of [[{width: 1280, height: 700}, {width: 760, height: 420}], [{width: 640, height: 900}, {width: 600, height: 300}], [{width: 300, height: 200}, {width: 320, height: 210}]]) {
    const r = shiftRange(area, block), pts = Array.from({length: 299}, (_, i) => shiftAt(i, r));
    for (const [x, y] of pts) assert.ok(Math.abs(x) <= Math.max(0, (area.width - block.width) / 2) && Math.abs(y) <= Math.max(0, (area.height - block.height) / 2));
    if (r.x) assert.ok(Math.max(...pts.map(p => p[0])) > r.x * .8 && Math.min(...pts.map(p => p[0])) < -r.x * .8);
    for (let i = 1; i < pts.length; i++) assert.ok(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) < 35);   // small steps
  }
  assert.deepEqual(shiftAt(0, {x: 100, y: 80}), [0, 0]);
});

test('the clock shows only what is switched on, and follows the Calendar page', () => {
  const all = clockFace(ctx());
  assert.match(all, />9:05<.*December 12.*49°.*Sunny.*Event 1.*Event 3/s);
  assert.doesNotMatch(all, /Event 4/);
  const bare = clockFace(ctx({date: false, weather: false, events: false}));
  assert.doesNotMatch(bare, /ck-sub|ck-events/);
  const c = ctx();
  assert.doesNotMatch(clockFace({...c, p: {...c.p, services: ['rooms']}}), /Event/);
});

test('quick actions: Lights off by default, then the chosen ones; then the way out', () => {
  assert.match(clockControls(ctx()), /clock-lights-off.*Lights off.*ck-hint">Tap anywhere again to close the screen saver/s);
  assert.doesNotMatch(clockControls(ctx()), /clock-exit/, 'Tap anywhere to close (the default): no Exit button');
  assert.match(clockControls(ctx({tapClose: false, tapV: 1})), /Lights off.*clock-exit/s);
  assert.doesNotMatch(clockControls(ctx({tapClose: false, tapV: 1})), /ck-hint/);
  const own = clockControls(ctx({actions: ['light.lamp', 'scene.movie', 'light.gone'], tapClose: false, tapV: 1}));
  assert.match(own, /class="on" data-act="run" data-id="light.lamp".*scene.movie.*clock-exit/s);
  assert.doesNotMatch(own, /Lights off|light\.gone/);
  const c = ctx();
  assert.doesNotMatch(clockControls({...c, p: {...c.p, room: null}}), /Lights off/);
  assert.match(clockControls(ctx({actions: [], tapClose: false, tapV: 1})), /^\s*<button class="ck-exit"/);
});

test('Settings explains the kiosk app’s own screensaver (without naming it, since 3.0) and shows times only with the schedule on', () => {
  assert.match(clockDeep(ctx({}, {kiosk: true})), /kiosk app shows its own screensaver/);
  assert.match(clockDeep(ctx({idle: 120}, {kiosk: true})), /After 2 min without a tap · this display’s kiosk app keeps its own screensaver away/);
  assert.doesNotMatch(clockDeep(ctx({}, {kiosk: true})), /Kiosk Satellite/);
  assert.doesNotMatch(clockDeep(ctx()), /data-clock=/);
  const s = clockDeep(ctx({schedule: true, from: '22:10'}));   // since 3.0 an old schedule is the Schedule's first window, for Night Clock
  assert.match(s, /data-saver-rule="0:from"[^>]*>[\s\S]*?value="22:10" selected/);
  assert.match(s, /data-saver-rule="0:kind"[^>]*>[\s\S]*?value="clock" selected/);
});

test('Clock Mode settings survive a reload, and back closes it first', async () => {
  const mem = new Map(), local = {getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v)};
  const a = createProfileStore({connection: null, local});
  await a.load();
  await a.save({...a.current(), clock: {...night, idle: 300, shift: false, actions: ['light.a']}});
  const b = createProfileStore({connection: null, local});
  await b.load();
  assert.deepEqual(b.current().clock, {...night, idle: 300, shift: false, actions: ['light.a']});
  assert.equal(backDepth({view: 'rooms', clock: true}), 2);
  assert.equal(backStep({view: 'rooms', sheet: {type: 'room'}, clock: true}), 'close-clock');
});

function kioskLight(level) {
  const mem = new Map(), k = {level, saver: null, log: []};
  const ks = {getBrightness: async () => k.saver ?? k.level, setBrightness: async v => { k.level = v; k.log.push(v); }};
  const make = over => createBacklight({kiosk: () => ks, saverActive: () => k.saver !== null, wait: async () => {}, local: {getItem: x => mem.get(x) ?? null, setItem: (x, v) => mem.set(x, v), removeItem: x => mem.delete(x)}, ...over});
  return {k, make, mem};
}

test('the backlight goes to its lowest, up on a tap, and back to the display\'s own level', async () => {
  const {k, make, mem} = kioskLight(0.8), l = make();
  await l.set('low'); await l.set('night'); await l.set('low'); await l.set('full'); await l.set(null);
  assert.deepEqual(k.log, [LOWEST_LIGHT, NIGHT_TAP_LIGHT, LOWEST_LIGHT, 0.8, 0.8]);
  assert.ok(LOWEST_LIGHT > 0);
  assert.equal(mem.size, 0);
  assert.equal(lightLevel('night', 0.1), 0.1);   // never brighter than the display's own level
});

test('a reload while dimmed puts the brightness back, and an untouched display is left alone', async () => {
  const {k, make} = kioskLight(0.6);
  await make().set('low');
  assert.equal(k.level, LOWEST_LIGHT);
  await make().set(null);   // the next page load
  assert.equal(k.level, 0.6);
  await make().set(null);
  assert.equal(k.log.length, 2);
});

test('taking over from the native screensaver remembers the display\'s level, not the screensaver\'s', async () => {
  const {k, make} = kioskLight(0.7);
  k.saver = 0.05;
  let n = 0;
  const l = make({wait: async () => { if (++n === 3) k.saver = null; }});
  await l.set('low');
  assert.equal(k.level, LOWEST_LIGHT);
  await l.set(null);
  assert.equal(k.level, 0.7);
});

test('closing at once, or no way to remember the level, changes nothing; a browser has no backlight control', async () => {
  const a = kioskLight(0.7), l = a.make();
  l.set('low'); await l.set(null);
  assert.equal(a.k.level, 0.7);
  const b = kioskLight(0.7);
  await b.make({local: {getItem: () => null, setItem() { throw new Error('full'); }, removeItem() {}}}).set('low');
  assert.deepEqual(b.k.log, []);
  await createBacklight({kiosk: () => undefined, local: null}).set('low');
  assert.doesNotMatch(clockDeep(ctx()), /Dim the screen/);
  assert.match(clockDeep(ctx({}, {kiosk: true})), /Dim the screen/);
});

test('Exit hands the light back even though its tap first asks for the level already showing', async () => {
  const {k, make, mem} = kioskLight(0.8), l = make();
  await l.set('night');
  l.set('night'); await l.set(null);   // both in the same tap
  assert.equal(k.level, 0.8);
  assert.equal(mem.size, 0);
});
