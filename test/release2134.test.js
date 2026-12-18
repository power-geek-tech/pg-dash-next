// 2.13.4: displays stop loading an old PG Dash after an update (item 14).
import test from 'node:test';
import assert from 'node:assert/strict';
import {compareVersions, installedVersion, pgDashResources, healPlan, healUrls, HEAL_GAP} from '../src/core/selfupdate.js';
import {findHealth} from '../src/core/health.js';

test('versions compare by number, with or without a v', () => {
  assert.ok(compareVersions('2.11.0', '2.13.0') < 0);
  assert.ok(compareVersions('2.13.10', '2.13.9') > 0);
  assert.equal(compareVersions('v2.13.4', '2.13.4'), 0);
});

test('the installed version comes from PG Dash\'s update entity only', () => {
  const states = {
    'update.other_card_update': {state: 'off', attributes: {title: 'Other card', installed_version: 'v9.0.0'}},
    'update.pg_dash_next_update': {state: 'off', attributes: {title: 'PG Dash (Next)', installed_version: 'v2.13.4'}},
  };
  assert.equal(installedVersion(states), '2.13.4');
  assert.equal(installedVersion({}), null);
});

test('every resource that loads PG Dash is found, and nothing else', () => {
  const list = [{url: '/hacsfiles/pg-dash-next/pg-dash-next.js?hacstag=123'}, {url: '/local/pg-dash-next.js'}, {url: '/hacsfiles/mushroom/mushroom.js'}];
  assert.deepEqual(pgDashResources(list).map(r => r.url), [list[0].url, list[1].url]);
});

test('two copies set up show in Alerts, with both addresses', () => {
  const resources = [{url: '/hacsfiles/pg-dash-next/pg-dash-next.js?hacstag=1'}, {url: '/local/pg-dash-next.js'}];
  const plan = healPlan({running: '2.13.4', installed: '2.13.4', resources});
  assert.equal(plan.reload, false);
  assert.equal(plan.issues[0].issue_id, 'two_copies');
  const list = findHealth({states: {}, entities: [], devices: [], areas: []}, {repairs: plan.issues, admin: true});
  assert.match(list[0].detail, /\/local\/pg-dash-next\.js/);
  assert.equal(list[0].page, '/config/lovelace/resources');
  assert.equal(findHealth({states: {}, entities: [], devices: [], areas: []}, {repairs: plan.issues, admin: false})[0].page, null);
});

test('an older copy reloads once, then says so instead of looping', () => {
  const now = Date.now(), resources = [{url: '/hacsfiles/pg-dash-next/pg-dash-next.js?hacstag=1'}];
  assert.equal(healPlan({running: '2.13.4', installed: '2.13.5', resources, now}).reload, true);
  const again = healPlan({running: '2.13.4', installed: '2.13.5', resources, now, last: {to: '2.13.5', at: now - 1000}});
  assert.equal(again.reload, false);
  assert.equal(again.issues[0].issue_id, 'old_copy');
  assert.equal(healPlan({running: '2.13.4', installed: '2.13.5', resources, now, last: {to: '2.13.5', at: now - HEAL_GAP - 1}}).reload, true);
  assert.equal(healPlan({running: '2.13.4', installed: '2.13.6', resources, now, last: {to: '2.13.5', at: now}}).reload, true);
  assert.equal(healPlan({running: '2.13.5', installed: '2.13.5', resources, now}).reload, false);
  assert.equal(healPlan({running: '2.13.5', installed: null, resources, now}).reload, false);
});

test('refreshing covers every PG Dash resource and the running copy', () => {
  const urls = healUrls([{url: '/local/pg-dash-next.js'}, {url: '/hacsfiles/pg-dash-next/pg-dash-next.js?hacstag=1'}], 'https://ha.example/local/pg-dash-next.js', 'https://ha.example');
  assert.deepEqual(urls, ['https://ha.example/local/pg-dash-next.js', 'https://ha.example/hacsfiles/pg-dash-next/pg-dash-next.js?hacstag=1']);
});
