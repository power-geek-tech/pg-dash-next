// 2.13.18: Mini room cards without the dead space (item 31). One short row: icon, name and what's on, temperature.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CSS} from '../src/ui/styles.js';

test('on Mini a room card is one short row, with a tap target of at least 44px', () => {
  assert.match(CSS, /\.pg\[data-layout=mini\] \.rc\{display:grid;[^}]*grid-template-areas:"ic b t" "ic s t";[^}]*min-height:68px/);
  assert.match(CSS, /\.pg\[data-layout=mini\] \.rc \.row\{display:contents\}/);
  const tiny = CSS.match(/\.pg\[data-tiny\] \.rc\{min-height:(\d+)px/);
  assert.ok(tiny && Number(tiny[1]) >= 44);
});

test('other layouts keep the tall card', () => {
  assert.match(CSS, /(?:^|\n)\.rc\{position:relative;padding:16px;min-height:132px/);
});
