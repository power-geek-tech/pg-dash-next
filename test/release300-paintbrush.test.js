// 3.0.0, item 58: the paintbrush is gone from light tiles and shortcuts; holding a color light still offers Color & effects.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lightTile} from '../src/ui/home.js';

const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('a color light tile has no paintbrush, on or off', () => {
  for (const on of [true, false]) assert.doesNotMatch(lightTile({id: 'light.x', name: 'X', available: true, on, dimmable: true, brightness: 50, hue: true, rgb: [255, 0, 0]}), /cbtn|data-act="color"/);
});
test('no style or handler is left for it, and the hold menu keeps Color & effects', () => {
  for (const f of ['ui/styles.js', 'ui/phone-styles.js', 'ui/demo-styles.js', 'ui/starship-styles.js', 'index.js', 'ui/home.js', 'ui/lesson.js']) assert.doesNotMatch(src(f), /cbtn/, f);
  assert.match(src('ui/sheets.js'), /\['color', 'brush', 'Color & effects'/);
});
