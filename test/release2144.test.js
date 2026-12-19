// 2.14.4: Settings → Climate & Weather → Enhanced animations (item 38). Off by default; an animated sky behind Home's Outside
// tile and the forecast, drawn with CSS only, that says what the label says and follows every motion rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {skyKind, skyNight, skyScene} from '../src/ui/wxsky.js';
import {weatherTiles} from '../src/ui/home.js';
import {weatherSheet} from '../src/ui/weather.js';
import {CSS} from '../src/ui/styles.js';

test('off by default, older profiles read as off, and it travels in an export', () => {
  assert.equal(defaultProfile('d').weatherFx, false);
  assert.equal(normalizeProfile({...defaultProfile('d'), weatherFx: undefined}).weatherFx, false);
  assert.equal(normalizeProfile({...defaultProfile('d'), weatherFx: 'yes'}).weatherFx, false);
  const p = normalizeProfile({...defaultProfile('d'), weatherFx: true});
  assert.equal(readSettings(exportSettings(p)).file.settings.weatherFx, true);
});

test('every Home Assistant condition has a sky, and unknown ones a plain one', () => {
  const want = {sunny: 'sun', 'clear-night': 'clear', partlycloudy: 'part', cloudy: 'cloud', fog: 'fog', rainy: 'rain', pouring: 'pour', lightning: 'storm',
    'lightning-rainy': 'stormrain', snowy: 'snow', 'snowy-rainy': 'sleet', hail: 'hail', windy: 'wind', 'windy-variant': 'wind', exceptional: 'plain', unavailable: 'plain'};
  for (const [c, k] of Object.entries(want)) assert.equal(skyKind(c), k, c);
  assert.equal(skyKind('sunny', true), 'clear', 'a sunny state at night shows the night sky, as the forecast does');
});

test('night follows sun.sun, else the clock', () => {
  const noon = new Date(2026, 4, 12, 12), late = new Date(2026, 4, 12, 22);
  assert.equal(skyNight({'sun.sun': {state: 'below_horizon'}}, noon), true);
  assert.equal(skyNight({'sun.sun': {state: 'above_horizon'}}, late), false);
  assert.equal(skyNight({}, late), true);
  assert.equal(skyNight({}, noon), false);
});

test('the scene: partly cloudy keeps its clouds under a moon at night, and the sky is hidden from screen readers', () => {
  const day = skyScene('partlycloudy'), night = skyScene('partlycloudy', true);
  assert.match(day, /wx-sun/); assert.doesNotMatch(day, /wx-moon/);
  assert.match(night, /wx-moon/); assert.doesNotMatch(night, /wx-sun/);
  assert.equal((night.match(/wx-cl/g) || []).length, 2);
  assert.match(day, /aria-hidden="true"/);
  for (const c of ['sunny', 'rainy', 'pouring', 'lightning-rainy', 'snowy', 'fog', 'clear-night', 'windy', 'hail']) assert.ok((skyScene(c).match(/<i /g) || []).length <= 7, `${c} stays small`);
  assert.equal(skyScene('exceptional'), '<div class="wxsky" data-sky="plain" aria-hidden="true"><i class="wx-bg"></i></div>');
});

const ctx = fx => ({
  p: {...defaultProfile('d'), weatherFx: fx}, now: new Date(2026, 4, 12, 9), states: {},
  weather: {entity: {id: 'weather.home', state: 'rainy', temperature: 52}, hi: 55, lo: 44},
  m: {rooms: {}, sensors: {}, entities: {}, climates: [], weather: []},
});

test('Home’s Outside tile gets the sky only when it’s on, and keeps its label', () => {
  const off = weatherTiles(ctx(false)), on = weatherTiles(ctx(true));
  assert.doesNotMatch(off, /wxsky/);
  assert.match(on, /class="gt out"[^>]*>\s*<div class="wxsky" data-sky="rain"/);
  assert.match(on, /<b class="num">Rain<\/b>/, 'the text still names the condition');
  assert.match(on, /52°/);
});

test('the forecast gets the same sky', () => {
  const states = {'weather.home': {state: 'snowy', attributes: {temperature: 30, supported_features: 0}}};
  const base = {states, now: new Date(2026, 4, 12, 9), use24: false};
  assert.doesNotMatch(weatherSheet({...base, p: {weatherFx: false}}, 'weather.home'), /wxsky/);
  assert.match(weatherSheet({...base, p: {weatherFx: true}}, 'weather.home'), /<div class="wxbig"><div class="wxsky" data-sky="snow"/);
  assert.doesNotMatch(weatherSheet(base, 'weather.home'), /wxsky/, 'no profile, no sky');
});

test('motion rules: moves only with data-motion=on, holds still under a panel on Home and in Clock Mode, nothing moves when off', () => {
  assert.ok(CSS.includes('.pg:not([data-motion=on]) .wxsky *,.pg[data-clock] .wxsky *,.pg[data-sheet] .gt .wxsky *{animation-play-state:paused!important}'));
  assert.ok(CSS.includes(':is(.pg[data-motion=off],.pg[data-motion=static]) .wxsky *{animation:none!important}'));
  assert.ok(CSS.includes(':is(.pg[data-motion=off],.pg[data-motion=static]) .wx-cl{transform:translateX(var(--x))}'), 'a still sky keeps its clouds where a paused one has them');
  const keyframes = CSS.match(/@keyframes wx\w+\{[^@]*?\}\}/g);
  assert.equal(keyframes.length, 8);
  for (const k of keyframes) assert.doesNotMatch(k, /(left|top|width|height|background)\s*:/, `${k} animates only transform and opacity`);
});
