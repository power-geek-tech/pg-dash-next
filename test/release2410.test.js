// 2.41.0: a background photo of your own in Clock Mode (issue 2), clear or blurred, with a halo that keeps the text readable.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaultClock, normalizeClock} from '../src/core/clock.js';
import {defaultProfile} from '../src/core/profiles.js';
import {clockCard} from '../src/ui/clock.js';
import {CLOCK_CSS} from '../src/ui/clock-styles.js';
import {isLockedAct} from '../src/core/lock.js';
import {buildModel} from '../src/core/model.js';

const m = buildModel({areas: [], entities: [], states: {}});
const card = clock => clockCard({m, p: {...defaultProfile('d1'), clock: normalizeClock(clock)}, use24: false, layout: {name: 'wide'}});
const PH = '/api/image/serve/abc123/original';

test('no photo until one is uploaded, and only an uploaded image’s address is kept', () => {
  assert.equal(defaultClock().photo, null);
  assert.equal(normalizeClock({}).photoLook, 'clear');
  assert.equal(normalizeClock({photo: PH}).photo, PH);
  for (const bad of ['https://x.test/a.jpg', 'javascript:alert(1)', '/api/image/serve/a")/original', 5]) assert.equal(normalizeClock({photo: bad}).photo, null);
  assert.equal(normalizeClock({photoLook: 'sepia'}).photoLook, 'clear');
  assert.equal(normalizeClock({photoLook: 'blur'}).photoLook, 'blur');
});

test('Settings offers Upload, then Clear background and the look in its place', () => {
  const none = card({});
  assert.match(none, /Upload a background photo/); assert.match(none, /data-clock-photo/);
  assert.doesNotMatch(none, /Clear background|photoLook/);
  const set = card({photo: PH, photoLook: 'blur'});
  assert.match(set, /data-act="clock-photo-clear"/); assert.doesNotMatch(set, /Upload a background photo/);
  assert.match(set, /data-k="photoLook" data-v="blur" aria-pressed="true"/);
  assert.match(set, /data-k="photoLook" data-v="clear" aria-pressed="false"/);
  assert.ok(isLockedAct('clock-photo-clear'), 'the interface lock covers it');
});

test('the text gets a halo over the photo, and nothing blurs or blends in CSS', () => {
  assert.match(CLOCK_CSS, /\.clockm\[data-photo\] \.ck-time\{text-shadow:/);
  assert.match(CLOCK_CSS, /\.clockm\.dim \.ck-photo\{opacity:/, 'dimmer at night');
  assert.doesNotMatch(CLOCK_CSS, /blur\(|mix-blend/);
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /async function blurPhoto\(src\)/, 'the blurred copy is drawn once on a canvas');
});
