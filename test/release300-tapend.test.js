// 3.0.0, item 56: a tap on empty space ends move mode.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tapEndsArrange} from '../src/core/arrange.js';

const base = {arrange: 'home-cards', sheet: null, inView: true, onSomething: false};
test('a tap on the page’s empty background ends move mode', () => {
  assert.equal(tapEndsArrange(base), true);
  assert.equal(tapEndsArrange({...base, arrange: 'shortcuts'}), true);
  assert.equal(tapEndsArrange({...base, arrange: 'page:climate'}), true);
});
test('but not on an item or a control, in a popup, outside the page, out of move mode, or in the dock’s own', () => {
  assert.equal(tapEndsArrange({...base, onSomething: true}), false);
  assert.equal(tapEndsArrange({...base, sheet: {type: 'item'}}), false);
  assert.equal(tapEndsArrange({...base, inView: false}), false);
  assert.equal(tapEndsArrange({...base, arrange: null}), false);
  assert.equal(tapEndsArrange({...base, arrange: 'dock'}), false);
});
test('the click after a drop is never taken for a tap', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src.slice(src.indexOf('  _dropItem(g) {'), src.indexOf('  _dropItem(g) {') + 600), /this\._heldAt = Date\.now\(\)/);
});
