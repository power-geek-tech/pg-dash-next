// 3.0.0: Steampunk is gone. A display that used it shows Flat, and a schedule rule for it is dropped.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProfile, defaultProfile, SKINS, MOVING_SKINS} from '../src/core/profiles.js';
import {CSS} from '../src/ui/styles.js';

test('Steampunk is no longer offered, and leaves no styles behind', () => {
  assert.ok(!SKINS.includes('steampunk') && !MOVING_SKINS.includes('steampunk'));
  assert.doesNotMatch(CSS, /steampunk/i);
});
test('a display saved with Steampunk comes back as Flat, and loses only that schedule rule', () => {
  const rule = (skin, m) => ({skin, from: {m, d: 1}, to: {m, d: 28}});
  const p = normalizeProfile({...defaultProfile('n'), skin: 'steampunk', themeHold: {over: 'steampunk'}, themeSchedule: {on: true, rules: [rule('steampunk', 2), rule('synthwave', 3)]}});
  assert.equal(p.skin, 'flat');
  assert.equal(p.themeHold, null);
  assert.deepEqual(p.themeSchedule.rules.map(r => r.skin), ['synthwave']);
});
