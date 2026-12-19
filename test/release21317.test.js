// 2.13.17: press-and-hold menus without dead space, on every layout (item 30). Rows stay big enough to tap.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CSS} from '../src/ui/styles.js';

test('menus are no wider than their rows need, except the phone bottom sheet', () => {
  assert.match(CSS, /\.pg:not\(\[data-layout=phone\]\) #sheet-root \.sheet\.s-item\{width:min\(520px/);
  assert.match(CSS, /\.pg\[data-layout=mini\] #sheet-root \.sheet\.s-item\{width:min\(480px/);
  assert.match(CSS, /\.pg\[data-tiny\] #sheet-root \.sheet\.s-item\{width:min\(460px/);
  // Mini's menu rule comes after the general one, so it wins at the same specificity.
  assert.ok(CSS.indexOf('.pg[data-layout=mini] #sheet-root .sheet.s-item') > CSS.indexOf('.pg:not([data-layout=phone]) #sheet-root .sheet.s-item'));
});

test('menu rows keep a 44px tap target, even on the tiny Mini', () => {
  for (const [, h] of CSS.matchAll(/\.s-item \.actions-list \.gn\{[^}]*min-height:(\d+)px/g)) assert.ok(Number(h) >= 44, h);
});
