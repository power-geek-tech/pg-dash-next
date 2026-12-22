// 3.0.0, item 57: Home's device tiles and shortcuts keep one size, whatever their text.
// Measured in the demo with a long name on wide, compact, Mini, tiny, portrait and phone; these guard the rules that make it so.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src = f => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
const styles = src('styles.js'), base = src('demo-styles.js'), phone = src('phone-styles.js');
const Q = '.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny]))';
const rule = (css, sel) => { const i = css.indexOf(sel + '{'); assert.ok(i >= 0, sel); return css.slice(i, css.indexOf('}', i)); };

test('the room card: fixed rows, a fixed tile, and lines that add up to it', () => {
  assert.match(rule(styles, `${Q} .roomcard .tiles,${Q} .roomcard .tiles.many`), /grid-auto-rows:76px!important/);
  const t = rule(styles, `${Q} .roomcard .tile`);
  assert.match(t, /height:76px;min-height:0/);
  assert.match(t, /row-gap:2px/); assert.match(t, /padding:10px 12px/);
  const b = rule(styles, `${Q} .roomcard .tile b`);
  assert.match(b, /line-height:18px/); assert.match(b, /-webkit-line-clamp:2/);
  assert.match(rule(styles, `${Q} .roomcard .tile small`), /line-height:16px;white-space:nowrap/);
  assert.match(rule(styles, `${Q} .roomcard .tile .pct`), /line-height:16px/);
  // 2 × 18 + 2 + 16 + 2 × 10 padding + 2 × 1 border = 76
  assert.equal(2 * 18 + 2 + 16 + 20 + 2, 76);
});
test('tiny: the name and the status keep to one line each', () => {
  assert.match(base, /\[data-tiny\] \.tile :is\(b,small\)\{white-space:nowrap;overflow:hidden;text-overflow:ellipsis\}/);
  assert.match(base, /\[data-tiny\] \.tile>span:last-child\{min-width:0;flex:1\}/);
});
test('Shades on Home and the phone room card: nothing runs past the bottom edge', () => {
  assert.match(styles, /\.a-shades \.tile :is\(b,small\)\{white-space:nowrap;overflow:hidden;text-overflow:ellipsis\}/);
  assert.match(rule(phone, '.phone-home .roomcard .tile b'), /-webkit-line-clamp:2/);
  assert.match(rule(phone, '.phone-home .roomcard .tile small'), /white-space:nowrap/);
});
test('shortcuts: one height, room for two lines', () => {
  assert.match(styles, /\.pg:not\(\[data-layout=mini\]\):not\(\[data-layout=phone\]\) \.sc-card \.sc:not\(\.add\)\{min-height:100px\}/);
  assert.match(styles, /\.pg:not\(\[data-layout=mini\]\):not\(\[data-layout=phone\]\) \.sc-card \.sc>span:last-child\{line-height:17px\}/);
  assert.match(styles, /\.pg\[data-layout=mini\] \.sc-card \.sc>span:last-child\{line-height:15px\}/);
  assert.match(base, /\.sc>span:last-child\{display:-webkit-box;-webkit-line-clamp:2/);
});
