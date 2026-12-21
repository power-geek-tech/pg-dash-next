// 2.13.7: Clock Mode's Tap anywhere to close (item 21). Off by default; the bottom row of buttons never closes it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultClock, normalizeClock, clockTap} from '../src/core/clock.js';
import {readSettings, EXPORT_FORMAT} from '../src/core/transfer.js';
import {CSS} from '../src/ui/styles.js';

const tap = (x = {}) => clockTap({tapClose: true, inRow: false, hasActions: true, ready: false, ...x});

test('on by default since 2.39.0, and older profiles read as on, even an old off', () => {
  assert.equal(defaultClock().tapClose, true);
  assert.equal(normalizeClock({idle: 5, schedule: true}).tapClose, true);
  assert.equal(normalizeClock({tapClose: 'yes', tapV: 1}).tapClose, true);
  assert.equal(normalizeClock({tapClose: false}).tapClose, true, 'chosen before 2.39.0: turned on');
  assert.equal(normalizeClock({tapClose: null}).tapClose, true);
  assert.equal(normalizeClock({tapClose: false, tapV: 1}).tapClose, false, 'turned off since: stays off');
  assert.equal(normalizeClock({tapClose: false, tapV: 1}).tapV, 1);
});

test('switched off, taps work as before: the first shows the buttons, the next presses', () => {
  for (const inRow of [true, false]) for (const hasActions of [true, false]) {
    assert.equal(tap({tapClose: false, inRow, hasActions}), 'reveal');
    assert.equal(tap({tapClose: false, inRow, hasActions, ready: true}), 'press');
  }
});

test('with quick actions: the first tap shows them, a tap outside them then closes', () => {
  assert.equal(tap(), 'reveal');
  assert.equal(tap({ready: true}), 'close');
});

test('with no quick actions, one tap closes', () => {
  assert.equal(tap({hasActions: false}), 'close');
  assert.equal(tap({hasActions: false, ready: true}), 'close');
});

test('a tap in the bottom row never closes: on a button, between buttons, or on a grayed-out one', () => {
  for (const hasActions of [true, false]) {
    assert.equal(tap({inRow: true, hasActions}), 'reveal');
    assert.equal(tap({inRow: true, hasActions, ready: true}), 'press');
  }
});

test('the row is the whole strip, and hidden until a tap, so a tap in the dark never lands in it', () => {
  assert.match(CSS, /\.ck-ctl\{[^}]*visibility:hidden/);
  assert.match(CSS, /\.clockm\.reveal \.ck-ctl\{[^}]*visibility:visible/);
});

test('it travels in an export', () => {
  const r = readSettings(JSON.stringify({format: EXPORT_FORMAT, version: 1, settings: {clock: {...defaultClock(), tapClose: true}}}));
  assert.ok(!r.error, r.error);
});
