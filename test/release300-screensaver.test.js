// 3.0.0, item 71: Clock Mode becomes Screen Saver. None, Night Clock (what Clock Mode was), Bitten Fruit, Data Broker, Pixel Saver and
// Custom; each with Night Clock's time options in its own style; a Schedule whose windows start their saver; the Settings section;
// and Kiosk Satellite's name out of Settings.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {resolveLayout} from '../src/core/layout.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {SAVERS, SAVER_NAMES, cleanSaver, saverDue, saverPatch, saversUsed, inWindow, saverClock, SAVER_RULES_MAX} from '../src/core/saver.js';
import {saverBg, saverFace, saverLook, pixelPhase, pixelText, pixelDial, scallop} from '../src/ui/savers.js';
import {windowStart, clockDue, holdsNative, normalizeClock} from '../src/core/clock.js';
import {SAVER_CSS} from '../src/ui/saver-styles.js';
import {clockCard, clockControls, clockHeadAction} from '../src/ui/clock.js';
import {SETTINGS_PAGES, settingsIndex, searchSettings} from '../src/ui/settings.js';
import {isLockedAct} from '../src/core/lock.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {pgLabel} from '../src/ui/pgbutton.js';

const INDEX = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const at = (h, m = 0) => new Date(2026, 11, 22, h, m);
const model = () => buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {'calendar.home': {entity_id: 'calendar.home', state: 'off', attributes: {friendly_name: 'Home'}}}});
const ctx = (saver = {}, over = {}) => ({m: model(), p: normalizeProfile({id: 'd', navV: 2, room: 'den', saver}), now: at(13, 5), use24: false, states: {}, kiosk: false, motion: {mode: 'on'},
  layout: resolveLayout({width: 1280, height: 800}), weather: {entity: {id: 'weather.x', state: 'sunny', temperature: 48.4}}, events: [{key: 'e1', title: 'Dentist', start: at(15), end: at(16)}], timers: [], ...over});

test('a new display gets Data Broker all day; one updating keeps Night Clock, and its old schedule becomes a Schedule window', () => {
  assert.equal(defaultProfile('d').saver.kind, 'broker');
  assert.deepEqual(defaultProfile('d').saver.rules, []);
  const {saver: _, ...older} = defaultProfile('d');
  assert.equal(normalizeProfile(older).saver.kind, 'clock');
  assert.deepEqual(normalizeProfile(older).saver.rules, []);
  const sched = normalizeProfile({...older, clock: {schedule: true, from: '22:00', to: '06:30', idle: 300}});
  assert.deepEqual(sched.saver.rules, [{from: '22:00', to: '06:30', kind: 'clock'}]);
  // …and it opens and closes at the same times as before.
  const c = saverClock(sched.clock, sched.saver, at(23));
  assert.ok(windowStart(c, at(23)));
  assert.equal(clockDue(c, {now: at(23), quietMs: 120000}), 'schedule');
  assert.equal(windowStart(saverClock(sched.clock, sched.saver, at(12)), at(12)), null);
  for (const bad of ['photos', 'Clock', 3, null]) assert.equal(cleanSaver({kind: bad}).kind, 'clock', String(bad));
  for (const k of SAVERS) assert.equal(cleanSaver({kind: k}).kind, k);
  assert.equal(SAVER_NAMES.clock, 'Night Clock');
});

test('the Schedule: the first window holding the minute wins, past midnight works, the usual saver the rest of the time', () => {
  const s = {kind: 'fruit', rules: [{from: '21:00', to: '07:00', kind: 'clock'}, {from: '12:00', to: '13:00', kind: 'pixel'}]};
  assert.equal(saverDue(s, at(22)), 'clock');
  assert.equal(saverDue(s, at(6, 59)), 'clock');
  assert.equal(saverDue(s, at(7)), 'fruit');
  assert.equal(saverDue(s, at(12, 30)), 'pixel');
  assert.ok(inWindow('09:00', '17:00', at(9)) && !inWindow('09:00', '17:00', at(17)));
  assert.deepEqual(saversUsed(s), ['clock', 'fruit', 'pixel']);
  const bad = cleanSaver({rules: [{from: '9:00', to: '10:00', kind: 'clock'}, {from: '10:00', to: '10:00', kind: 'clock'}, {from: '10:00', to: '11:00', kind: 'photo'}, 'x', ...Array(6).fill({from: '01:00', to: '02:00', kind: 'pixel'})]});
  assert.equal(bad.rules.length, SAVER_RULES_MAX);
});

test('None: PG Dash starts nothing by itself and leaves the kiosk’s own screensaver alone, also inside a None window', () => {
  const clock = normalizeClock({idle: 300});
  const none = saverClock(clock, {kind: 'none'}, at(12));
  assert.equal(clockDue(none, {now: at(12), quietMs: 9e6}), null);
  assert.equal(holdsNative(none, {now: at(12)}), false);
  const night = {kind: 'none', rules: [{from: '21:00', to: '07:00', kind: 'clock'}]};
  assert.equal(clockDue(saverClock(clock, night, at(23)), {now: at(23), quietMs: 120000}), 'schedule');
  assert.equal(holdsNative(saverClock(clock, night, at(12)), {now: at(12)}), false);
  const day = {kind: 'broker', rules: [{from: '08:00', to: '17:00', kind: 'none'}]};
  assert.equal(clockDue(saverClock(clock, day, at(12)), {now: at(12), quietMs: 9e6}), null);
  assert.equal(clockDue(saverClock(clock, day, at(18)), {now: at(18), quietMs: 9e6}), 'idle');
  assert.match(INDEX, /due === 'none' \? 'clock' : due/);   // a tap still shows Night Clock
});

test('Settings’ edits: the usual saver, add, change, an empty window refused, remove, and each look', () => {
  let s = saverPatch(undefined, 'kind', {kind: 'broker'});
  s = saverPatch(s, 'add');
  assert.deepEqual(s.rules, [{from: '21:00', to: '07:00', kind: 'clock'}]);
  s = saverPatch(s, 'rule', {i: 0, k: 'from', v: '22:30'});
  assert.equal(s.rules[0].from, '22:30');
  assert.equal(saverPatch(s, 'rule', {i: 0, k: 'to', v: '22:30'}).rules[0].to, '07:00');
  s = saverPatch(s, 'look', {saver: 'broker', k: 'tone', v: 'grape'});
  assert.equal(s.looks.broker.tone, 'grape');
  assert.equal(saverPatch(s, 'look', {saver: 'broker', k: 'tone', v: 'neon'}).looks.broker.tone, 'sky');
  assert.equal(saverPatch(s, 'look', {saver: 'pixel', k: 'face', v: 'character'}).looks.pixel.face, 'digital');   // Pixel Saver has no Bolt
  assert.equal(saverPatch(s, 'look', {saver: 'fruit', k: 'textOpacity', v: '50'}).looks.fruit.textOpacity, 50);
  assert.equal(saverPatch(s, 'look', {saver: 'fruit', k: 'seconds', v: 'true'}).looks.fruit.seconds, true);
  assert.equal(saverPatch(s, 'look', {saver: 'custom', k: 'photo', v: ''}).looks.custom.photo, null);
  assert.equal(saverPatch(s, 'look', {saver: 'custom', k: 'photo', v: '/api/image/serve/abc/original'}).looks.custom.photo, '/api/image/serve/abc/original');
  assert.deepEqual(saverPatch(s, 'remove', {i: 0}).rules, []);
});

test('each saver draws the time, the date, weather and the next event, in code only, and its own background', () => {
  for (const k of ['fruit', 'broker', 'pixel', 'custom']) {
    const c = ctx({kind: k}), face = saverFace(c, k), bg = saverBg(c, k);
    if (k === 'pixel') assert.match(face, /aria-label="1:05 PM"/); else assert.match(face, /1(<\/b><b class="db-m">|:)05/);
    assert.match(face, k === 'broker' ? /<b class="num">22<\/b>/ : /December 22/, k);
    assert.match(face, /48°/, k);
    assert.match(face, /Dentist/, k);
    assert.ok(bg.length > 40, k);
    assert.doesNotMatch(face + bg, /<image|href=|url\(|<img/, k);
  }
  const quiet = ctx({kind: 'fruit'}); quiet.p.clock = {...quiet.p.clock, date: false, weather: false, events: false};
  assert.doesNotMatch(saverFace(quiet, 'fruit'), /December|48°|Dentist/);
  assert.equal(saverBg(ctx(), 'clock'), '');
});

test('every saver has Night Clock’s time options, drawn in its own style', () => {
  const face = (k, look) => saverFace(ctx({kind: k, looks: {[k]: look}}), k);
  for (const k of ['fruit', 'broker', 'custom']) {
    assert.match(face(k, {face: 'analog', dial: 'numerals'}), /an-numerals/, k);
    assert.match(face(k, {face: 'character'}), /an-character/, k);
    assert.match(face(k, {face: 'big'}), k === 'broker' ? /db-big/ : /fr-big/, k);
    assert.doesNotMatch(face(k, {face: 'big'}), /Dentist/, k);   // Big: the date and weather only, as on Night Clock
    assert.match(face(k, {face: 'analog', seconds: true}), /an-sec/, k);
    assert.doesNotMatch(saverFace(ctx({kind: k, looks: {[k]: {face: 'analog', seconds: true}}}, {motion: {mode: 'off'}}), k), /an-sec/, k);
  }
  assert.match(face('pixel', {face: 'analog'}), /px-dial/);
  assert.match(face('pixel', {face: 'big'}), /px-time big/);
  assert.doesNotMatch(face('fruit', {time: false}), /fr-time|fr-big|sv-dial/);
  assert.deepEqual(saverLook(ctx({kind: 'fruit', looks: {fruit: {pos: 'tr', timeSize: 'm', textOpacity: 50}}}), 'fruit'), {pos: 'tr', scale: .6, opacity: .5});
  assert.equal(saverLook(ctx(), 'pixel').pos, 'tc');
  assert.match(pixelDial(at(3)), /pd-h/);
  assert.match(INDEX, /saverLook\(ctx, c\.kind\)/);
  assert.match(INDEX, /c\.kind === 'custom' \? own : \{\}/);   // Custom's photo goes through Night Clock's photo layer
});

test('Pixel Saver’s sky follows the sun: sun.sun where there is one, else the hour', () => {
  assert.equal(pixelPhase({'sun.sun': {state: 'below_horizon', attributes: {elevation: -20}}}), 'night');
  assert.equal(pixelPhase({'sun.sun': {state: 'above_horizon', attributes: {elevation: 3, rising: true}}}), 'dawn');
  assert.equal(pixelPhase({'sun.sun': {state: 'above_horizon', attributes: {elevation: 3, rising: false}}}), 'dusk');
  assert.equal(pixelPhase({}, at(12)), 'day');
  assert.equal(pixelPhase({}, at(23)), 'night');
  assert.match(saverBg({...ctx(), states: {'sun.sun': {attributes: {elevation: -20}}}}, 'pixel'), /data-phase="night"[\s\S]*px-st/);
  assert.match(pixelText('12:47'), /viewBox="0 0 26 8"/);
  assert.match(scallop(9), /^M[\d. L]+Z$/);
});

test('motion: every saver animation runs only with motion on, by transform and opacity, with no filters or blending', () => {
  const css = SAVER_CSS;
  for (const m of css.matchAll(/([^{}]+)\{[^{}]*animation:[^n][^{}]*\}/g)) assert.match(m[1], /\.pg\[data-motion=on\]/, m[1]);
  for (const k of css.matchAll(/@keyframes [\w-]+\{([\s\S]*?)\}\}/g)) assert.doesNotMatch(k[1], /(?<![-\w])(left|top|width|height|background|color|filter)\s*:/, k[0]);
  assert.doesNotMatch(css, /mix-blend|backdrop-filter|filter:\s*blur/);
});

test('the screen saver opens the saver due now, a Preview stays on its own, and the schedule moves an open one on', () => {
  assert.match(INDEX, /kind: SHOWN_SAVERS\.includes\(kind\) \? kind : due === 'none' \? 'clock' : due/);
  assert.match(INDEX, /if \(!this\._clock\.pin && due !== 'none' && due !== this\._clock\.kind\) this\._saverKind\(due\)/);
  assert.match(INDEX, /this\._clock\?\.kind === 'clock' && this\._profile\.clock\.dim/);   // only Night Clock lowers the backlight
  assert.ok(isLockedAct('saver'));
  assert.match(clockControls(ctx()), /close the screen saver/);
});

test('Settings → Screen Saver: the saver, its options and the Schedule as pages of their own, then General settings; one Preview; found as Clock Mode too', () => {
  assert.equal(SETTINGS_PAGES.clock[0], 'Screen Saver');
  const c = ctx({kind: 'fruit', rules: [{from: '21:00', to: '07:00', kind: 'clock'}]}), at = sub => clockCard({...c, sub});
  const root = at(), picks = at('saver'), opts = at('look'), sched = at('schedule');
  // 4.1.0: the page lists them, each a row that opens its own page
  const order = ['data-v="saver"', 'data-v="look"', 'data-v="schedule"', '<h3>General</h3>'].map(t => root.indexOf(t));
  assert.ok(order.every((x, i) => x > 0 && (!i || x > order[i - 1])), String(order));
  assert.match(root, /Screen saver<\/b><span class="pgs-val">Bitten Fruit/);
  // None first, then every saver, the chosen one ticked
  assert.deepEqual([...picks.matchAll(/data-op="kind" data-v="(\w+)"/g)].map(x => x[1]), SAVERS);
  assert.equal(SAVERS[0], 'none');
  assert.match(picks, /data-v="fruit" aria-pressed="true"/);
  assert.match(opts, /<h3>Bitten Fruit<\/h3>[\s\S]*data-k="face"/);
  assert.doesNotMatch(opts, /Night Clock/);   // only the chosen saver's options, though the Schedule uses Night Clock too
  assert.match(clockCard({...ctx({kind: 'clock'}), sub: 'look'}), /<h3>Clock<\/h3>[\s\S]*data-k="face"/);   // the demo's heading for the clock's own options
  assert.doesNotMatch(clockCard({...ctx({kind: 'clock'}), sub: 'look'}), /Upload|data-clock-photo/);   // only Custom takes a photo
  assert.match(opts, /data-v="character"[^>]*>Bolt</);
  assert.match(sched, /data-saver-rule="0:from"/);
  for (const html of [root, picks, opts, sched]) {
    assert.doesNotMatch(html, /data-k="schedule"|Start at set times/);   // the Schedule replaces it
    assert.doesNotMatch(html, /data-act="clock"/);   // the one Preview is the page's
  }
  assert.match(clockHeadAction(ctx({kind: 'fruit'})), /data-act="clock" data-v="fruit"[^>]*>[\s\S]*Preview/);
  assert.equal(clockHeadAction(ctx({kind: 'none'})), '');
  assert.match(clockCard({...ctx({kind: 'custom'}), sub: 'look'}), /<h3>Custom<\/h3>[\s\S]*data-clock-photo="custom"[\s\S]*data-k="accent"/);
  assert.doesNotMatch(clockCard(ctx({kind: 'none'})), /data-v="look"/, 'None has no options');
  const c2 = ctx(), idx = settingsIndex(c2);
  assert.equal(searchSettings(idx, 'clock mode', c2.p)[0].sec, 'clock');
  assert.equal(pgLabel(c2.m, c2.p, ['home']), 'Screen saver');
});

test('Settings no longer names Kiosk Satellite: it says this display’s kiosk app', () => {
  const k = clockCard(ctx({}, {kiosk: true}));
  assert.doesNotMatch(k, /Kiosk Satellite/);
  assert.match(k, /kiosk app/);
  for (const f of ['../src/ui/settings.js', '../src/ui/backup.js', '../src/ui/clock.js']) {
    const src = readFileSync(new URL(f, import.meta.url), 'utf8').split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    assert.doesNotMatch(src.replace(/\/\/[^\n]*/g, ''), /Kiosk Satellite/, f);
  }
});

test('the saver choice travels in an exported file', () => {
  const p = normalizeProfile({...defaultProfile('d'), saver: {kind: 'pixel', rules: [{from: '21:00', to: '07:00', kind: 'clock'}]}});
  const back = readSettings(exportSettings(p)).file.settings.saver;
  assert.equal(cleanSaver(back).kind, 'pixel');
  assert.equal(cleanSaver(back).rules.length, 1);
});
