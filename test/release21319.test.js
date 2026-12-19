// 2.13.19: Mini Security shows more than one camera (item 32). Two across the top, the rest three to a row, then the lists, in one scrolling column.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CSS} from '../src/ui/styles.js';

test('Mini Security is one scrolling column', () => {
  assert.match(CSS, /\.pg\[data-layout=mini\] \.view\[data-key=security\]\{overflow-y:auto/);
  assert.match(CSS, /\.pg\[data-layout=mini\] \.security\{grid-template-columns:minmax\(0,1fr\);height:auto\}/);
});

test('cameras: two across the top, the rest three to a row, one alone full width, three as three across', () => {
  assert.match(CSS, /\.pg\[data-layout=mini\] \.cams\{grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
  assert.match(CSS, /\.pg\[data-layout=mini\] \.cams \.cam\{grid-column:span 2;aspect-ratio:16\/9/);
  assert.match(CSS, /\.pg\[data-layout=mini\] \.cams:not\(\[data-n="3"\]\) \.cam:nth-child\(-n\+2\)\{grid-column:span 3\}/);
  assert.match(CSS, /\.pg\[data-layout=mini\] \.cams\[data-n="1"\] \.cam:first-child\{grid-column:1\/-1/);
});

test('the old Mini camera rule that never took effect is gone', () => {
  assert.doesNotMatch(CSS, /\[data-layout=mini\] \.cam:first-child\{min-height:190px\}/);
});
