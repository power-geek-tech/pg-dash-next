// Item 222: a display loaded an older PG Dash after an update until refreshed by hand.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {healPlan, HEAL_GAP, updateStatus} from '../src/core/selfupdate.js';

const resources = [{url: '/local/community/pg-dash-next/pg-dash-next.js?v=1-v4.0.1'}];
const now = 1_000_000_000;

test('nothing reloads while Home Assistant is still installing, though it already reports the new version', () => {
  const plan = healPlan({running: '4.0.1', installed: '4.0.2', installing: true, resources, now});
  assert.equal(plan.reload, false);
  assert.equal(plan.settled, false, 'keeps checking, so it reloads once the install ends');
  assert.equal(healPlan({running: '4.0.1', installed: '4.0.2', installing: false, resources, now}).reload, true);
});

test('a try that did not help is tried again after the gap, never in a loop', () => {
  const last = {to: '4.0.2', at: now - 1000};
  const tried = healPlan({running: '4.0.1', installed: '4.0.2', resources, last, now});
  assert.equal(tried.reload, false);
  assert.equal(tried.settled, false, 'was: the display stopped checking for good until refreshed by hand');
  assert.ok(tried.issues.some(i => i.issue_id === 'old_copy'));
  assert.equal(healPlan({running: '4.0.1', installed: '4.0.2', resources, last, now: now + HEAL_GAP}).reload, true);
});

test('a current display is settled', () => {
  assert.equal(healPlan({running: '4.0.2', installed: '4.0.2', resources, now}).settled, true);
  assert.equal(healPlan({running: '4.0.2', installed: null, resources, now}).settled, true);
});

test('installing is read from the update entity, as Home Assistant sends it', () => {
  const st = a => ({'update.pg_dash_next': {state: 'off', attributes: {friendly_name: 'PG Dash (Next)', installed_version: 'v4.0.2', latest_version: 'v4.0.2', ...a}}});
  assert.equal(updateStatus(st({in_progress: true, update_percentage: 90})).installing, true);
  assert.equal(updateStatus(st({in_progress: false})).installing, false);
});

test('the display passes installing, keeps checking while not settled, and reads the resources again before reloading', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('async _versionCheck('), src.indexOf('async _refreshPage('));
  assert.match(body, /installing: !!updateStatus\(this\._hass\?\.states\)\?\.installing/);
  assert.match(body, /if \(plan\.settled\) this\._checkedFor = installed/);
  assert.ok(body.indexOf("type: 'lovelace/resources'", body.indexOf('Refreshing.')) > 0, 'resources read again before healUrls');
});
