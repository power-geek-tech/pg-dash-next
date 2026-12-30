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
const card = clock => clockDeep({m, p: {...defaultProfile('d1'), saver: {kind: 'clock'}, clock: normalizeClock(clock)}, use24: false, layout: {name: 'wide'}});
const PH = '/api/image/serve/abc123/original';

/** 4.1.0: Screen Saver's page and its three pages inside (the saver, its options, the Schedule), as one. */
const clockDeep = c => ['', 'saver', 'look', 'schedule'].map(sub => clockCard({...c, sub: sub || undefined})).join('\n');

test('no photo until one is uploaded, and only an uploaded image’s address is kept', () => {
  assert.equal(defaultClock().photo, null);
  assert.equal(normalizeClock({}).photoLook, 'clear');
  assert.equal(normalizeClock({photo: PH}).photo, PH);
  for (const bad of ['https://x.test/a.jpg', 'javascript:alert(1)', '/api/image/serve/a")/original', 5]) assert.equal(normalizeClock({photo: bad}).photo, null);
  assert.equal(normalizeClock({photoLook: 'sepia'}).photoLook, 'clear');
  assert.equal(normalizeClock({photoLook: 'blur'}).photoLook, 'strong', '2.41.0’s Blurred is the strong blur');
  for (const v of ['weak', 'medium', 'strong']) assert.equal(normalizeClock({photoLook: v}).photoLook, v);
});

test('Night Clock no longer takes a new photo (Custom does, since 3.0); one set before keeps Clear background and its look', () => {
  const none = card({});
  assert.doesNotMatch(none, /Upload|data-clock-photo|Clear background|photoLook/);
  const set = card({photo: PH, photoLook: 'medium'});
  assert.match(set, /data-act="clock-photo-clear"/); assert.doesNotMatch(set, /Upload/);
  assert.match(set, /data-k="photoLook" data-v="medium" aria-pressed="true"/);
  assert.match(set, /data-k="photoLook" data-v="clear" aria-pressed="false"/);
  assert.ok(isLockedAct('clock-photo-clear'), 'the interface lock covers it');
});

test('the text gets a halo over the photo, and nothing blurs or blends in CSS', () => {
  assert.match(CLOCK_CSS, /\.clockm\[data-photo\] \.ck-time\{text-shadow:/);
  assert.match(CLOCK_CSS, /\.clockm\.dim \.ck-photo\{opacity:/, 'dimmer at night');
  assert.doesNotMatch(CLOCK_CSS, /blur\(|mix-blend/);
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /async function blurPhoto\(src, share\)/, 'the blurred copy is drawn once on a canvas');
});

// 2.41.1: Reduce burn-in chooses what moves when there's a photo.
import {burnInParts, photoShiftAt} from '../src/core/clock.js';
test('Reduce burn-in moves the clock, the photo or both, and the photo by a few pixels only', () => {
  assert.equal(normalizeClock({}).shiftWhat, 'both');
  assert.equal(normalizeClock({shiftWhat: 'x'}).shiftWhat, 'both');
  assert.deepEqual(burnInParts(normalizeClock({shift: true})), {text: true, photo: false}, 'no photo: the clock only, as before');
  assert.deepEqual(burnInParts(normalizeClock({shift: false, photo: PH})), {text: false, photo: false});
  assert.deepEqual(burnInParts(normalizeClock({shift: true, photo: PH, shiftWhat: 'photo'})), {text: false, photo: true});
  assert.deepEqual(burnInParts(normalizeClock({shift: true, photo: PH})), {text: true, photo: true});
  for (let i = -3; i < 30; i++) assert.ok(photoShiftAt(i).every(v => Math.abs(v) <= 4));
  assert.notDeepEqual(photoShiftAt(0), photoShiftAt(1));
  assert.match(CLOCK_CSS, /\.ck-photo\{position:absolute;inset:-6px/, 'oversized, so a shift never shows an edge');
  assert.doesNotMatch(card({shift: true}), /data-k="shiftWhat"/, 'offered only with a photo');
  assert.match(card({shift: true, photo: PH, shiftWhat: 'photo'}), /data-k="shiftWhat" data-v="photo" aria-pressed="true"/);
  assert.doesNotMatch(card({shift: false, photo: PH}), /data-k="shiftWhat"/);
});

// 2.41.2: three strengths of blur, strong being 2.41.0's.
import {BLUR_SHARE, BLUR_WIDTH} from '../src/core/clock.js';
test('weak only softens the photo, medium more, strong most; made at about screen size', () => {
  assert.ok(BLUR_SHARE.weak < BLUR_SHARE.medium && BLUR_SHARE.medium < BLUR_SHARE.strong);
  assert.ok(BLUR_SHARE.weak * 1600 <= 6, 'a few pixels on a full screen'); assert.ok(BLUR_SHARE.strong < .025, 'under 2.41.0’s blur');
  assert.ok(BLUR_WIDTH >= 1280);
  const set = card({photo: PH, photoLook: 'blur'});
  for (const v of ['clear', 'weak', 'medium', 'strong']) assert.match(set, new RegExp(`data-k="photoLook" data-v="${v}"`));
  assert.match(set, /data-v="strong" aria-pressed="true"/);
});
