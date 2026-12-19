// 2.22.0: the skies behind Enhanced animations are painted on a canvas (src/ui/skyscape.js) instead of drawn with CSS shapes.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SKY_COLORS, SKY_FALL, skNoise, skyBolt, skyColorsOf, skyStart, skyStrike} from '../src/ui/skyscape.js';
import {skyKind} from '../src/ui/wxsky.js';
import {CSS} from '../src/ui/styles.js';

const KINDS = ['sunny', 'clear-night', 'partlycloudy', 'cloudy', 'fog', 'rainy', 'pouring', 'lightning', 'lightning-rainy', 'snowy', 'snowy-rainy', 'hail', 'windy', 'exceptional'].map(c => skyKind(c));

test('every sky has day and night colors, and the same ones under its canvas until its clouds are made', () => {
  for (const k of KINDS) for (const night of [false, true]) {
    const colors = skyColorsOf(k, night);
    assert.equal(colors.length, 3, k);
    for (const c of colors) assert.match(c, /^#[0-9a-f]{6}$/);
    assert.ok(CSS.includes(`.wxsky[data-sky=${k}]${night ? '[data-night]' : ''}{background:linear-gradient(180deg,${colors[0]},`), `${k} ${night}`);
  }
  assert.deepEqual(skyColorsOf('clear', false), SKY_COLORS.sun[1], 'a clear night is dark whatever the flag says');
});

test('what falls matches the words: rain in rain, snow in snow, both in sleet, stones in hail, nothing in a dry storm', () => {
  assert.ok(SKY_FALL.rain.rain && !SKY_FALL.rain.snow);
  assert.ok(SKY_FALL.snow.snow && !SKY_FALL.snow.rain);
  assert.ok(SKY_FALL.sleet.rain && SKY_FALL.sleet.snow);
  assert.ok(SKY_FALL.hail.hail);
  assert.equal(SKY_FALL.storm, undefined);
  SKY_FALL.pour.rain.forEach((n, i) => assert.ok(n > SKY_FALL.rain.rain[i], 'pouring is heavier'));
});

test('lightning never flashes more than three times in any second', () => {
  const peaks = [];
  let a = 0, b = 0;
  for (let t = 0; t < 600; t += .01) { const c = skyStrike(t).bolt; assert.ok(c >= 0 && c <= 1); if (b > a && b >= c && b > .2) peaks.push(t); a = b; b = c; }
  assert.ok(peaks.length > 60, 'a strike every few seconds');
  for (let i = 3; i < peaks.length; i++) assert.ok(peaks[i] - peaks[i - 3] > 1, `at ${peaks[i]}`);
});

test('a still storm shows its bolt, and a bolt reaches down from the cloud, the same every time', () => {
  for (const k of ['storm', 'stormrain']) assert.ok(skyStrike(skyStart(k)).bolt > .2, k);
  for (let n = 0; n < 50; n++) {
    const bolt = skyBolt(n), [trunk] = bolt;
    assert.equal(trunk.w, 1);
    assert.ok(trunk.pts.at(-1)[1] > .6 && trunk.pts.at(-1)[1] < 1.4);
    assert.ok(bolt.length < 40);
    assert.deepEqual(bolt, skyBolt(n));
  }
});

test('a cloud strip repeats without a join', () => {
  for (const y of [.3, 4.7]) assert.ok(Math.abs(skNoise(0.25, y, 5) - skNoise(5.25, y, 5)) < 1e-9);
});

test('motion rules: a painter asks before every frame, and index.js says no unless motion is on, and in Clock Mode and under a panel on Home', () => {
  const index = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8'), painter = fs.readFileSync(new URL('../src/ui/skyscape.js', import.meta.url), 'utf8');
  assert.ok(index.includes("this._motion().mode === 'on' && !this._clock && !this._nativeSaver && (inPanel || !this._sheet)"));
  assert.ok(painter.includes('if (gone || !seen || !host.isConnected || !moves()) return;'));
  assert.doesNotMatch(CSS, /@keyframes wx/, 'nothing else moves it');
});
