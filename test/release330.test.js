import {test} from 'node:test';
import assert from 'node:assert/strict';
import {annIdleChoice, cleanAnnClear, annClearLabel} from '../src/core/announce.js';
import {normalizeProfile} from '../src/core/profiles.js';
import {isLockedAct} from '../src/core/lock.js';

const sets = [{id: 'up', name: 'Upstairs', ids: ['media_player.a', 'media_player.b']}];

test('Start fresh: 15 minutes on new and existing displays, Never and the other choices kept', () => {
  assert.equal(cleanAnnClear(undefined), 15);
  assert.equal(cleanAnnClear(0), 0);
  assert.equal(cleanAnnClear('60'), 60);
  assert.equal(cleanAnnClear(7), 15);
  assert.equal(annClearLabel(0), 'Never');
  assert.equal(annClearLabel(60), '1 hour');
  const p = normalizeProfile({id: 'd1'});
  assert.equal(p.announceClear, 15);
  assert.equal(p.announceDefault, null);
  assert.equal(normalizeProfile({id: 'd1', announceDefault: 'up', announceClear: 0}).announceDefault, 'up');
});

test('Start fresh clears the ticked speakers, or goes back to the default group', () => {
  const pick = {kind: 'pick', ids: ['media_player.c']};
  assert.equal(annIdleChoice(pick, null, sets), null);
  assert.equal(annIdleChoice(null, null, sets), undefined);
  assert.deepEqual(annIdleChoice(pick, 'up', sets), {kind: 'pick', ids: ['media_player.a', 'media_player.b']});
  assert.equal(annIdleChoice({kind: 'pick', ids: ['media_player.b', 'media_player.a']}, 'up', sets), undefined);
  assert.deepEqual(annIdleChoice(null, 'up', sets, ['media_player.b']), {kind: 'pick', ids: ['media_player.a']});
  assert.equal(annIdleChoice(pick, 'gone', sets), null);   // a deleted default group counts as none
});

test('Choosing a default group is locked with the interface lock', () => {
  assert.ok(isLockedAct('ann-default'));
  assert.ok(isLockedAct('set', 'announceClear'));
});

test('Up next can show the date after the weekday (GitHub #24)', async () => {
  const {whenText} = await import('../src/core/time.js');
  const now = new Date(2026, 11, 24, 9), ev = {start: new Date(2026, 11, 27), end: new Date(2026, 11, 28), allDay: true};
  assert.equal(whenText(ev, now), 'Sun · All day');
  assert.equal(whenText(ev, now, false, 'md'), 'Sun 12/27 · All day');
  assert.equal(whenText(ev, now, false, 'dm'), 'Sun 27/12 · All day');
  const today = {start: new Date(2026, 11, 24, 15), end: new Date(2026, 11, 24, 16), allDay: false};
  assert.equal(whenText(today, now, false, 'dm'), '3:00 PM');
});
