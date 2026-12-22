// 3.0.0, item 68: the clock tile's look on Tiles Home (digital, stacked, three dials and Bolt, optional seconds), and Clock Mode's new dials.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {cleanTiles, TILE_CLOCKS} from '../src/core/tileset.js';
import {normalizeClock, defaultClock, CLOCK_DIALS} from '../src/core/clock.js';
import {TILE_VIEWS, clockTileRows, tileCardSheet} from '../src/ui/tiles.js';
import {analogFace, ANALOG_LOOKS} from '../src/ui/analog.js';
import {clockFace} from '../src/ui/clock.js';
import {resolveLayout} from '../src/core/layout.js';
import {isLockedAct} from '../src/core/lock.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';

const INDEX = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const now = new Date(2026, 11, 22, 10, 42, 7);
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {}});
const ctx = (tiles = {}, over = {}) => ({m, p: normalizeProfile({...defaultProfile('d'), room: 'den', homeStyle: 'tiles', tiles}), now, use24: false, states: {}, motion: {mode: 'on'}, issues: [], ...over});

test('every display keeps today’s digital clock tile, without seconds, until it chooses another', () => {
  assert.equal(cleanTiles(undefined).clock, 'digital');
  assert.equal(cleanTiles({}).clockSec, false);
  for (const bad of ['Analog', 'seconds', 3, null]) assert.equal(cleanTiles({clock: bad}).clock, 'digital', String(bad));
  for (const k of TILE_CLOCKS) assert.equal(cleanTiles({clock: k}).clock, k);
  assert.equal(cleanTiles({clockSec: 'yes'}).clockSec, false);
  const v = TILE_VIEWS.clock(ctx(), 'clock', 'l');
  assert.match(v.body, /class="tt-clock num">10:42<small>AM/);
  assert.doesNotMatch(v.body, /tt-sec|<svg class="an/);
});

test('digital: one line or stacked, with seconds only while motion is fully on', () => {
  assert.match(TILE_VIEWS.clock(ctx({clock: 'stacked'}), 'clock', 's').body, /tt-stack num"><span>10<\/span><span>42/);
  assert.match(TILE_VIEWS.clock(ctx({clockSec: true}), 'clock', 'w').body, /10:42<span class="tt-sec" data-tsec>:07<\/span>/);
  for (const mode of ['off', 'still', 'lite']) assert.doesNotMatch(TILE_VIEWS.clock(ctx({clockSec: true}, {motion: {mode}}), 'clock', 'l').body, /tt-sec/, mode);
  assert.match(INDEX, /querySelectorAll\('\.tt-sec\[data-tsec\]'\)/);   // ticked by the timers' one-second loop, no redraw
});

test('analog: the shared dial at every size, Bolt only where he can be read, the seconds hand only with motion on', () => {
  for (const lk of ['plain', 'numerals', 'minimal']) for (const z of ['s', 'w', 'l']) assert.match(TILE_VIEWS.clock(ctx({clock: lk}), 'clock', z).body, new RegExp(`<svg class="an an-${lk}"`), `${lk} ${z}`);
  assert.match(TILE_VIEWS.clock(ctx({clock: 'character'}), 'clock', 'l').body, /an-character/);
  assert.match(TILE_VIEWS.clock(ctx({clock: 'character'}), 'clock', 'w').body, /an-character/);
  assert.match(TILE_VIEWS.clock(ctx({clock: 'character'}), 'clock', 's').body, /an-plain/);
  assert.match(TILE_VIEWS.clock(ctx({clock: 'plain', clockSec: true}), 'clock', 'l').body, /an-sec/);
  assert.doesNotMatch(TILE_VIEWS.clock(ctx({clock: 'plain', clockSec: true}, {motion: {mode: 'off'}}), 'clock', 'l').body, /an-sec/);
  const l = TILE_VIEWS.clock(ctx({clock: 'numerals'}), 'clock', 'l');
  assert.match(l.body, /tt-greet/); assert.match(l.label, /10:42 AM/);
  assert.match(INDEX, /\.tt \.an-sec > g/);   // a new tile hand starts at the real second
});

test('the dials: twelve numbers, four marks, nothing outside', () => {
  assert.deepEqual(ANALOG_LOOKS, ['plain', 'numerals', 'minimal', 'character']);
  const n = analogFace({now, look: 'numerals'});
  assert.equal((n.match(/<text /g) || []).length, 12);
  assert.match(n, />12<\/text>/);
  const mn = analogFace({now, look: 'minimal'});
  assert.equal((mn.match(/<line /g) || []).length, 4 + 2);   // four marks, two hands
  assert.doesNotMatch(mn, /an-ring|an-dots/);
  assert.match(analogFace({now, look: 'nope'}), /an-plain/);
  assert.doesNotMatch(n + mn, /href|<image|url\(/);
});

test('Clock Mode: the Analog face gets a Dial choice, saved per display, plain by default', () => {
  assert.equal(defaultClock().dial, 'plain');
  for (const d of CLOCK_DIALS) assert.equal(normalizeClock({dial: d}).dial, d);
  assert.equal(normalizeClock({dial: 'character'}).dial, 'plain');
  const c = {m, p: normalizeProfile({id: 'd', navV: 2, room: 'den', clock: {face: 'analog', dial: 'numerals'}}), now, use24: false, states: {}, motion: {mode: 'on'}, layout: resolveLayout({width: 1280, height: 800}), events: []};
  assert.match(clockFace(c), /an-numerals/);
  c.p = normalizeProfile({id: 'd', navV: 2, room: 'den', clock: {face: 'character', dial: 'minimal'}});
  assert.match(clockFace(c), /an-character/);   // Bolt keeps his own dial
});

test('chosen in Tiles settings and the clock tile’s hold menu, held back by Interface lock, and exported', () => {
  const rows = clockTileRows(ctx({clock: 'numerals'}));
  assert.match(rows, /data-k="clock" data-v="numerals" aria-pressed="true">Analog/);   // the family keeps its dial
  assert.match(rows, /<b>Dial<\/b>/); assert.doesNotMatch(rows, /<b>Numbers<\/b>/);
  assert.match(clockTileRows(ctx({clock: 'stacked'})), /<b>Numbers<\/b>/);
  assert.match(rows, /data-k="clockSec"/);
  assert.match(tileCardSheet(ctx(), {id: 'clock'}), /Its look/);
  const locked = ctx(); locked.p.locked = true;
  assert.doesNotMatch(tileCardSheet(locked, {id: 'clock'}), /Its look/);
  assert.ok(isLockedAct('tiles-set'));
  assert.match(INDEX, /\['urgent', 'finished', 'clockSec'\]\.includes\(k\)/);
  const p = normalizeProfile({...defaultProfile('d'), tiles: {clock: 'minimal', clockSec: true}});
  const back = readSettings(exportSettings(p));
  assert.equal(cleanTiles(back.file.settings.tiles).clock, 'minimal');
});
