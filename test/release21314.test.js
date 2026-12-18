// 2.13.14: phones: the Around the house card never overlaps the card below it (item 27).
// Cause: the phone Home is a flex column, and its cards could shrink (min-height:0, and Shortcuts' inline flex:1). When the
// column got a set height, as it can inside the Home Assistant app, a card fell below its content and the next card drew over it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CSS} from '../src/ui/styles.js';

test('on phones, every Home card keeps its own height, whatever its inline style says', () => {
  assert.match(CSS, /\.pg\[data-layout=phone\] \.phone-home>\*\{flex:none!important\}/);
});

test('the rule comes after the phone Home column itself, and is the phone’s own', () => {
  const col = CSS.indexOf('.phone-home{display:flex!important;flex-direction:column'), fix = CSS.indexOf('.phone-home>*{flex:none!important}');
  assert.ok(col >= 0 && fix > col);
});
