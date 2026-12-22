import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeClock, shiftAt, posAnchor, defaultClock} from '../src/core/clock.js';
import {clockLook} from '../src/ui/clock.js';

test('the time\'s new settings: defaults keep today\'s clock, bad values fall back', () => {
  const d = normalizeClock({});
  assert.deepEqual([d.time, d.timeSize, d.textOpacity, d.pos], [true, 'xl', 100, 'c']);
  const c = normalizeClock({time: false, timeSize: 'm', textOpacity: '50', pos: 'br'});
  assert.deepEqual([c.time, c.timeSize, c.textOpacity, c.pos], [false, 'm', 50, 'br']);
  const bad = normalizeClock({time: 'no', timeSize: 'huge', textOpacity: 33, pos: 'x'});
  assert.deepEqual([bad.time, bad.timeSize, bad.textOpacity, bad.pos], [true, 'xl', 100, 'c']);
  assert.deepEqual(clockLook(defaultClock()), {pos: 'c', scale: 1, opacity: 1});
  assert.deepEqual(clockLook(c), {pos: 'br', scale: .6, opacity: .5});
});

test('burn-in against an edge only moves inward; in the middle it swings both ways as before', () => {
  assert.deepEqual(posAnchor('tl'), [-1, -1]);
  assert.deepEqual(posAnchor('br'), [1, 1]);
  assert.deepEqual(posAnchor('c'), [0, 0]);
  const r = {x: 100, y: 60};
  for (let step = 0; step < 300; step++) {
    const [x, y] = shiftAt(step, r, 'tl'), [bx, by] = shiftAt(step, r, 'br');
    assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 60);
    assert.ok(bx <= 0 && bx >= -100 && by <= 0 && by >= -60);
    assert.deepEqual(shiftAt(step, r), shiftAt(step, r, 'c'));
  }
});
