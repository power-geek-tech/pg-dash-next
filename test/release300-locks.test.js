import {test} from 'node:test';
import assert from 'node:assert/strict';
import {findIssues, lockSettling, LOCK_SETTLE} from '../src/core/issues.js';

const now = 1e12;
const lock = (state, since = now - 5000, extra = {}) => ({id: 'lock.front', kind: 'lock', name: 'Front door', fullName: 'Front door', available: true,
  state, locked: state === 'locked' ? true : state === 'unlocked' ? false : null, jammed: state === 'jammed', since, ...extra});
const M = e => ({entities: {[e.id]: e}, rooms: {}});

test('a lock still locking is no issue yet, but Home and Security say Locking…, not All secure', () => {
  const m = M(lock('locking'));
  assert.deepEqual(findIssues(m, {now}), []);
  assert.equal(lockSettling(m, now), 'Locking…');
  assert.equal(lockSettling(M(lock('unlocking')), now), 'Unlocking…');
  assert.equal(lockSettling(M(lock('locked')), now), '');
});

test('stuck past the settle time, open, or an unknown state is an issue; never counted as locked', () => {
  const stuck = M(lock('locking', now - LOCK_SETTLE - 1));
  assert.equal(findIssues(stuck, {now})[0].key, 'unconfirmed:lock.front');
  assert.equal(lockSettling(stuck, now), '');
  const open = findIssues(M(lock('open')), {now})[0];
  assert.equal(open.title, 'Front door open');
  assert.equal(open.action, 'lock');
  assert.equal(findIssues(M(lock('weird')), {now})[0].title, 'Front door not confirmed');
});
