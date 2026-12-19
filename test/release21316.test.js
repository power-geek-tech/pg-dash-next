// 2.13.16: Mini popups sized for the small screen (item 29). Each sheet names its type in a class, and Mini and tiny size them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CSS} from '../src/ui/styles.js';

const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');

test('every popup names its type, so a layout can size it', () => {
  assert.match(src, /sheet\.className = `sheet s-\$\{s\.type\}/);
});

test('Mini and tiny popups leave the page showing around them; control panels stay wider', () => {
  assert.match(CSS, /\.pg\[data-layout=mini\] #sheet-root \.sheet\{width:min\(560px,calc\(100% - 96px\)\)/);
  assert.match(CSS, /\.pg\[data-layout=mini\] #sheet-root \.sheet:is\(\.s-light,[^)]*\.s-room[^)]*\)\{width:min\(720px/);
  assert.match(CSS, /\.pg\[data-tiny\] #sheet-root \.sheet\{width:min\(520px,calc\(100% - 56px\)\);max-height:calc\(100% - 20px\)/);
  // The full-screen ones (weather, browsing, a person, a Home Assistant page) keep their own, more specific size.
  assert.match(CSS, /#sheet-root \.sheet:is\(\.wx-sheet,\.person-sheet\)\{width:calc\(100% - 24px\);height:calc\(100% - 24px\)\}/);
});
