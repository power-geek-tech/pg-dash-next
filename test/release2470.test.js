// 2.47.0: calendar colors, Mini's timer chips, and Play together's names.
import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarColors, CAL_PALETTE} from '../src/core/calcolors.js';
import {normalizeHousehold} from '../src/core/profiles.js';
import {homeTimers, timerSheet} from '../src/ui/timers.js';

const cals = n => Array.from({length: n}, (_, i) => ({id: `calendar.c${i}`}));

test('calendars get different colors in order, and a chosen one keeps its own', () => {
  const col = calendarColors(cals(8));
  assert.equal(new Set(Object.values(col)).size, 8);
  assert.equal(col['calendar.c0'], CAL_PALETTE[0]);
  const chose = calendarColors(cals(3), {'calendar.c2': CAL_PALETTE[0]});
  assert.equal(chose['calendar.c2'], CAL_PALETTE[0]); assert.equal(chose['calendar.c0'], CAL_PALETTE[1], 'a chosen color is skipped by the rest');
  assert.equal(Object.keys(calendarColors(cals(10))).length, 10, 'past eight they repeat');
  assert.deepEqual(normalizeHousehold({calColors: {'calendar.a': CAL_PALETTE[2], 'calendar.b': 'red', 'x': CAL_PALETTE[1]}}).calColors, {'calendar.a': CAL_PALETTE[2]});
});

test('Mini shows timers as chips that open the Timer popup, where their controls are', () => {
  const t = {id: 'k1', src: 'ks', name: 'Pasta', state: 'running', endsAt: 1e13, canEdit: true, duration: 600};
  const ctx = {layout: {name: 'mini'}, timers: [t], now: Date.now(), p: {}, states: {}};
  const mini = homeTimers(ctx);
  assert.match(mini, /tm-chip running" data-act="timer-open"/); assert.doesNotMatch(mini, /tm-row|Another timer/);
  assert.match(homeTimers({...ctx, timers: [{...t, state: 'ringing'}]}), /data-v="dismiss"/);
  assert.doesNotMatch(homeTimers({...ctx, layout: {name: 'wide'}}), /tm-row/, 'since 3.1.0 every layout has the chips');
  assert.match(timerSheet({...ctx, ksTimers: {canStart: true}}, {}), /tm-sheet[\s\S]*data-v="pause"/);
});
