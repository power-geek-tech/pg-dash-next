// 2.45.0: Software update in Settings → About: status, Check now, Update now and Home Assistant's dialog.
import test from 'node:test';
import assert from 'node:assert/strict';
import {updateStatus, updateOffer, pgDashRepo} from '../src/core/selfupdate.js';
import {updateCard} from '../src/ui/settings.js';

const ent = (attrs = {}, state = 'on') => ({'update.pg_dash_next': {state, attributes: {friendly_name: 'PG Dash (Next)', installed_version: 'v2.44.0', latest_version: 'v2.45.0', supported_features: 23, ...attrs}}});
const card = (states, extra = {}) => updateCard({p: {updateNotice: true}, version: '2.44.0', updStatus: updateStatus(states), updCheck: null, admin: true, ...extra});

test('updateStatus says when nothing is waiting, and ignores the Home notice', () => {
  assert.equal(updateStatus({}), null);
  assert.equal(updateStatus(ent()).ready, true);
  assert.equal(updateStatus(ent({latest_version: 'v2.44.0'}, 'off')).ready, false);
  assert.equal(updateOffer(ent(), {updateLater: '2.45.0'}, true), null, 'Later hides the Home notice');
  assert.equal(updateOffer(ent(), {updateLater: '2.45.0'}, true, true).version, '2.45.0', 'but not About');
  assert.equal(updateOffer(ent(), {updateNotice: false}, true, true).version, '2.45.0');
  assert.equal(updateOffer(ent(), {}, false, true), null, 'never for people who can’t install it');
});

test('the Software update card', () => {
  const up = card(ent({latest_version: 'v2.44.0'}, 'off'));
  assert.match(up, /PG Dash is up to date/); assert.match(up, /data-act="update-check"/); assert.match(up, /data-act="more" data-id="update.pg_dash_next"/);
  assert.doesNotMatch(up, /update-notes/);
  const ready = card(ent());
  assert.match(ready, /PG Dash 2.45.0 is ready/); assert.match(ready, /data-act="update-notes"/); assert.match(ready, /update-check/);
  assert.match(card(ent(), {updCheck: {busy: true}}), /Checking…/);
  assert.match(card(ent({in_progress: true, update_percentage: 40})), /Installing PG Dash 2.45.0… 40%/);
  assert.doesNotMatch(card(ent(), {admin: false}), /update-check|update-notes/);
  assert.match(card({}), /wasn’t installed from the Marketplace/);
  assert.match(card(ent()), /data-k="updateNotice"/);
});

test('Check now finds PG Dash in the Marketplace’s list', () => {
  assert.equal(pgDashRepo([{id: '9', full_name: 'someone/other-card'}, {id: '1494705861', full_name: 'power-geek-tech/pg-dash-next'}]).id, '1494705861');
  assert.equal(pgDashRepo([{id: '7', full_name: 'fork/pg-dash-next-old'}]), null);
  assert.equal(pgDashRepo([{id: '3', full_name: 'fork/thing', file_name: 'pg-dash-next.js', installed: true}]).id, '3');
  assert.equal(pgDashRepo(null), null);
});

test('2.46.0: Refresh now blinks while this display runs an older copy than Home Assistant has installed', () => {
  const done = ent({installed_version: 'v2.45.0', latest_version: 'v2.45.0'}, 'off');
  const stale = card(done);
  assert.match(stale, /PG Dash 2.45.0 is installed/); assert.match(stale, /still runs 2.44.0/);
  assert.match(stale, /class="chip lit upd-blink" data-act="refresh-page"/);
  assert.doesNotMatch(stale, /is up to date/);
  assert.match(card(done, {admin: false}), /upd-blink/, 'anyone can refresh');
  assert.doesNotMatch(card(done, {version: '2.45.0'}), /upd-blink/, 'gone once the new version runs');
  assert.doesNotMatch(card(ent({in_progress: true})), /upd-blink/, 'not while installing');
});

test('3.7.3: Check now refreshes PG Dash, not a fork listed before it', () => {
  const fork = {id: '1499847247', full_name: 'solacedesigns/pg-dash-next', file_name: 'pg-dash-solace.js', installed: false};
  const own = {id: '1494705861', full_name: 'power-geek-tech/pg-dash-next', file_name: 'pg-dash-next.js', installed: true};
  assert.equal(pgDashRepo([fork, own]).id, '1494705861');
  assert.equal(pgDashRepo([fork, {...own, installed: false}]).id, '1494705861', 'by its own name when nothing is installed');
  assert.equal(pgDashRepo([{...fork, installed: true, file_name: 'pg-dash-next.js'}, {...own, installed: false}]).id, '1499847247', 'the fork someone installed in its place');
  assert.equal(pgDashRepo([fork]).id, '1499847247', 'a fork only when nothing else matches');
});
