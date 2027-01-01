// 216 (GitHub #72): Check this display lists every item that's gone from Home Assistant, not "and 15 more".
import test from 'node:test';
import assert from 'node:assert/strict';
import {checkSheet, CHECK_CSS} from '../src/ui/backup.js';

test('216: every missing item is listed, with no "and N more"', () => {
  const items = Array.from({length: 27}, (_, i) => `light.gone_${i}`);
  const html = checkSheet([{id: 'gone', kind: 'fix', title: 'Missing from Home Assistant', detail: '27 items', items}]);
  assert.equal(html.match(/<li>/g).length, 27);
  assert.ok(html.includes('light.gone_26'));
  assert.ok(!/and \d+ more/.test(html));
  assert.ok(html.includes('data-act="check-fix"'));
});

test('216: a long list scrolls inside its row', () => {
  assert.match(CHECK_CSS, /\.chk-items\{[^}]*max-height:240px;overflow-y:auto/);
});
