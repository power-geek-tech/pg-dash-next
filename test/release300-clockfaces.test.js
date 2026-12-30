// 3.0.0, item 67: Clock Mode's faces (Digital, Big, Analog, Character with Bolt) and the optional seconds hand.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {resolveLayout} from '../src/core/layout.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {defaultClock, normalizeClock, handAngles, secondsShown, isDial, CLOCK_FACES} from '../src/core/clock.js';
import {clockFace, clockCard} from '../src/ui/clock.js';
import {analogFace, secondsDelay} from '../src/ui/analog.js';
import {CLOCK_CSS} from '../src/ui/clock-styles.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';

const at = (h, m = 0, s = 0) => new Date(2026, 11, 22, h, m, s);
const model = () => buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {'calendar.home': {entity_id: 'calendar.home', state: 'off', attributes: {friendly_name: 'Home'}}}});
const ON = {mode: 'on'}, STILL = {mode: 'still'}, OFF = {mode: 'off'};
const ctx = (clock = {}, over = {}) => ({m: model(), p: normalizeProfile({id: 'd', navV: 2, room: 'den', clock}), now: at(10, 42), use24: false, states: {}, kiosk: false, motion: ON,
  layout: resolveLayout({width: 1280, height: 800}), weather: {entity: {id: 'weather.x', state: 'sunny', temperature: 48}}, events: [{key: 'e1', title: 'Dentist', start: at(11), end: at(12)}], ...over});

/** 4.1.0: Screen Saver's page and its three pages inside (the saver, its options, the Schedule), as one. */
const clockDeep = c => ['', 'saver', 'look', 'schedule'].map(sub => clockCard({...c, sub: sub || undefined})).join('\n');

test('every display keeps the digital face, with no seconds hand, until it chooses another', () => {
  assert.equal(defaultClock().face, 'digital');
  assert.equal(defaultClock().seconds, false);
  const {clock: _, ...older} = defaultProfile('d');
  assert.equal(normalizeProfile(older).clock.face, 'digital');
  assert.equal(normalizeProfile({...older, clock: {idle: 300}}).clock.face, 'digital');
  for (const bad of ['Analog', 'mickey', 3, null]) assert.equal(normalizeClock({face: bad}).face, 'digital', String(bad));
  for (const f of CLOCK_FACES) assert.equal(normalizeClock({face: f}).face, f);
  assert.equal(normalizeClock({seconds: 'yes'}).seconds, false);
  assert.equal(normalizeClock({seconds: true}).seconds, true);
});

test('the face and seconds hand travel in an exported settings file', () => {
  const p = normalizeProfile({...defaultProfile('d'), clock: {face: 'character', seconds: true}});
  const back = readSettings(exportSettings(p)).file;
  assert.equal(back.settings.clock.face, 'character');
  assert.equal(back.settings.clock.seconds, true);
});

test('the hands point at the time: the hour hand creeps with the minutes', () => {
  assert.deepEqual(handAngles(at(12, 0)), {h: 0, m: 0, s: 0});
  assert.deepEqual(handAngles(at(15, 0)), {h: 90, m: 0, s: 0});
  assert.deepEqual(handAngles(at(18, 30)), {h: 195, m: 180, s: 0});
  assert.deepEqual(handAngles(at(9, 45, 30)), {h: 292.75, m: 273, s: 180});
  const svg = analogFace({now: at(15, 0)});
  assert.match(svg, /class="an-h" transform="rotate\(90 100 100\)"/);
  assert.match(svg, /class="an-m" transform="rotate\(0 100 100\)"/);
});

test('each face draws its own time, and Big leaves out events and timers', () => {
  const dig = clockFace(ctx());
  assert.match(dig, /class="ck-time num">10:42</);
  assert.match(dig, /Dentist/);
  const big = clockFace(ctx({face: 'big'}));
  assert.match(big, /class="ck-big num"[^>]*><span>10<\/span><i>:<\/i><span>42<\/span>/);
  assert.match(big, /Sunday|Monday|Tuesday/);   // the date line stays
  assert.doesNotMatch(big, /Dentist|ck-time|ck-events/);
  const tall = clockFace(ctx({face: 'big'}, {layout: resolveLayout({width: 800, height: 1280})}));
  assert.match(tall, /ck-big num tall"[^>]*><span>10<\/span><span>42<\/span>/);
  const an = clockFace(ctx({face: 'analog'}));
  assert.match(an, /ck-dial[\s\S]*class="an an-plain"[\s\S]*aria-label="10:42 AM"/);
  assert.match(an, /Dentist/);
  assert.doesNotMatch(an, /ck-time/);
  const ch = clockFace(ctx({face: 'character'}));
  assert.match(ch, /an-character[\s\S]*an-bolt/);
  // With Show the time off, no face at all, whichever is chosen.
  assert.doesNotMatch(clockFace(ctx({face: 'analog', time: false})), /ck-dial|ck-time|ck-big/);
});

test('the seconds hand only sweeps with motion fully on, and only on a dial', () => {
  assert.equal(secondsShown(normalizeClock({face: 'analog', seconds: true}), ON), true);
  for (const m of [STILL, OFF, {mode: 'lite'}, undefined]) assert.equal(secondsShown(normalizeClock({face: 'analog', seconds: true}), m), false);
  assert.equal(secondsShown(normalizeClock({face: 'digital', seconds: true}), ON), false);
  assert.equal(secondsShown(normalizeClock({face: 'character', seconds: false}), ON), false);
  assert.match(clockFace(ctx({face: 'analog', seconds: true})), /an-sec" data-keep/);
  assert.doesNotMatch(clockFace(ctx({face: 'analog', seconds: true}, {motion: STILL})), /an-sec/);
  // Its sweep starts at the real second, and CSS hides it anywhere motion isn't on.
  assert.equal(secondsDelay(15500), '-15.5s');
  assert.equal(secondsDelay(60000 * 7 + 30000), '-30s');
  assert.match(CLOCK_CSS, /\.pg:not\(\[data-motion=on\]\) \.an-sec\{display:none\}/);
  assert.match(CLOCK_CSS, /an-sweep 60s linear infinite/);
});

test('the dial is drawn in lines of the clock\'s color, and Bolt is original (no outside art)', () => {
  const svg = analogFace({now: at(10, 10), look: 'character'});
  assert.match(svg, /stroke="currentColor"/);
  assert.doesNotMatch(svg, /<image|href=|<text/);
  assert.ok(isDial('analog') && isDial('character') && !isDial('big'));
});

test('Settings: the Clock face choice, and the Seconds hand only for the dials', () => {
  const card = c => clockDeep({...ctx(c), m: model()});
  assert.match(card({}), /data-k="face" data-v="digital" aria-pressed="true"/);
  for (const v of ['big', 'analog', 'character']) assert.match(card({}), new RegExp(`data-k="face" data-v="${v}"`));
  assert.doesNotMatch(card({}), /data-k="seconds"/);
  assert.match(card({face: 'analog'}), /data-k="seconds"/);
  assert.match(card({face: 'character', seconds: true}, ), /Sweeps round the dial/);
  assert.match(clockDeep({...ctx({face: 'analog', seconds: true}), motion: STILL}), /Hidden while animations are off/);
  assert.doesNotMatch(card({time: false}), /data-k="face"/);
});

test('the burn-in shift still moves every face: each is drawn inside the moving block', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /morph\(block, face\)/);
  assert.match(src, /'face', 'dial'\]\.includes\(k\)/);   // the choice is saved as a word, not true/false
});
