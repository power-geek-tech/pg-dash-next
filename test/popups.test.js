import {test} from 'node:test';
import assert from 'node:assert/strict';
import {POPUP_CSS} from '../src/ui/popup-styles.js';

test('popups: every rule belongs to the new look and to a popup, so nothing else on the page can change', () => {
  const rules = POPUP_CSS.trim().split('\n');
  assert.ok(rules.length > 30);
  for (const r of rules) for (const sel of r.slice(0, r.indexOf('{')).split(/,(?=\.pg)/)) { assert.match(sel, /^\.pg\[data-popups=new\]/); assert.match(sel, /#sheet-root \.sheet/); }
});
