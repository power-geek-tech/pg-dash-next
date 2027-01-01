// Item 236: Setup's Sync with another list (and its leftovers step) say *Last used* only for real use, a tap, a key or the
// wheel (225's interactedAt), as Manage displays does; a display only open on a device says *Last changed* instead.
import test from 'node:test';
import assert from 'node:assert/strict';
import {syncChoices, leftovers, handUsed} from '../src/core/device.js';
import {displayRows} from '../src/ui/displays.js';
import {defaultProfile} from '../src/core/profiles.js';

const disp = (id, devices, extra = {}) => ({...defaultProfile(id), name: id, os: 'android', deviceType: 'tablet', deviceSize: 'medium', updatedAt: 5, devices, ...extra});

test('handUsed: the latest real use of the display or its live devices; gone ones only when asked', () => {
  const p = disp('a', {x: {usedAt: 900, interactedAt: 300}, y: {usedAt: 950, interactedAt: 700, gone: true}}, {interactedAt: 100});
  assert.equal(handUsed(p), 300);
  assert.equal(handUsed(p, true), 700);
  assert.equal(handUsed(disp('b', {x: {usedAt: 900}})), null, 'open only: not recorded');
  assert.equal(handUsed(null), null);
});

test('the sync list and Manage displays agree on Last used', () => {
  const all = {a: disp('a', {x: {usedAt: 900, interactedAt: 400}}), b: disp('b', {y: {usedAt: 990}})};
  const list = syncChoices(all, 'me', null), rows = displayRows(all, 'me');
  for (const id of ['a', 'b']) assert.equal(list.find(o => o.id === id).last, rows.find(r => r.id === id).last, id);
  assert.equal(list.find(o => o.id === 'b').used, 990, 'open-on-a-device date kept as it was');
});

test('leftovers: a display whose devices are all gone still gives their real use', () => {
  const [o] = leftovers({old: disp('old', {b1: {usedAt: 900, interactedAt: 600, gone: true}}, {seen: 'm'})}, 'new', 'm');
  assert.equal(o.last, 600);
});
