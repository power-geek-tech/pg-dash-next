// 2.15.13: hold a dock icon to move the dock's icons; a tap outside the dock ends it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {dockOrder} from '../src/core/profiles.js';
import {arrangeBar} from '../src/ui/arrange.js';

test('dragging the dock reorders its pages and leaves pages that are off in place', () => {
  assert.deepEqual(dockOrder(['home', 'climate', 'media', 'security', 'alerts'], ['home', 'security', 'climate', 'alerts']), ['home', 'security', 'media', 'climate', 'alerts']);
});

test('moving the dock has no arranging bar', () => {
  assert.equal(arrangeBar({arrange: 'dock', p: {}, m: {}}), '');
});
