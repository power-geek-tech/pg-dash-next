// 3.2.1 (item 100): the system's swipes from the bottom edge no longer open hold menus.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inGestureStrip, GESTURE_STRIP} from '../src/core/gesture.js';

const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');

test('a finger in the bottom strip is a system swipe; just above it is not', () => {
  assert.equal(GESTURE_STRIP, 24);
  assert.equal(inGestureStrip({y: 951, height: 952}), true);   // the Pixel's swipes: the last 13 px
  assert.equal(inGestureStrip({y: 952 - 24, height: 952}), true);
  assert.equal(inGestureStrip({y: 952 - 25, height: 952}), false);
  assert.equal(inGestureStrip({y: 400, height: 952}), false);
});

test('below a bottom dock counts too, on the dock does not', () => {
  assert.equal(inGestureStrip({y: 915, height: 952, dockBottom: 910}), true);
  assert.equal(inGestureStrip({y: 905, height: 952, dockBottom: 910}), false);
  assert.equal(inGestureStrip({y: 915, height: 952, dockBottom: null}), false);
});

test('mouse and pen presses, and a page with no size, never count', () => {
  assert.equal(inGestureStrip({y: 951, height: 952, touch: false}), false);
  assert.equal(inGestureStrip({y: 951, height: 0}), false);
});

test('every hold goes through the guard: no timer from the strip, none that opens without focus', () => {
  assert.match(src, /this\._edgeDown = ev\.pointerType === 'touch' && inGestureStrip\(/);
  assert.match(src, /_holdAfter\(g, fn\) \{\n\s+if \(this\._edgeDown\) return;/);
  assert.match(src, /document\.hasFocus\?\.\(\) === false/);
  // Every long-press timer in _down is _holdAfter's (3.1.3), so the strip covers tiles, cards, the dock and Add a card alike.
  assert.equal(src.match(/\.hold = setTimeout\(/g).length, 1);
});

test("the page's own long-press menu is stopped for a strip press too", () => {
  const cm = src.slice(src.indexOf("root.addEventListener('contextmenu'"), src.indexOf("root.addEventListener('pointerdown'"));
  assert.match(cm, /if \(this\._edgeDown && Date\.now\(\) - \(this\._lastTouch \|\| 0\) < 3000\) return ev\.preventDefault\(\);/);
  assert.ok(cm.indexOf('_edgeDown') < cm.indexOf('data-lesson'));
});

test('the dock rule reads only a bottom dock and leaves popups alone', () => {
  const fn = src.slice(src.indexOf('  _dockBottom(ev) {'), src.indexOf('  _dropTouch()'));
  assert.match(fn, /#sheet-root/);
  assert.match(fn, /dataset\.dock !== 'bottom'/);
});
