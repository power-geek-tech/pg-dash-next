// 3.1.0, GitHub #17: popups open and close without the page being rebuilt under their zoom, and what wiggles has no blur to redraw.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ZOOM_IN_MS, ZOOM_OUT_MS} from '../src/ui/zoom.js';
import {CSS as STYLES} from '../src/ui/styles.js';

const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');

test('a popup opening or closing draws only itself, and the page once the zoom is over', () => {
  assert.ok(ZOOM_IN_MS > 0 && ZOOM_OUT_MS > 0);
  const body = src.slice(src.indexOf('  _sheetFirst(ctx, pg) {'), src.indexOf('  _mountHaCards() {'));
  assert.match(body, /this\._renderSheet\(ctx\)/);
  assert.match(body, /setTimeout\(\(\) => \{ this\._afterZoom = null; this\._render\(\); \}, ms\)/);
  assert.match(body, /this\._html == null \|\| this\._clock \|\| this\._setup \|\| this\._lesson\) return false/, 'not for a page that was never drawn');
  assert.match(src, /if \(this\._sheetFirst\(ctx, pg\)\) return;/);
  assert.match(src, /Math\.max\(wait, zooming\)/, 'Home Assistant’s changes wait out the zoom');
});

test('nothing wiggling keeps a backdrop blur', () => {
  assert.match(STYLES, /\.pg \.wiggle,\.pg \.wiggle \*\{backdrop-filter:none!important/);
});
