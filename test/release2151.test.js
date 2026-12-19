// 2.15.1 (item 41): an update notice on Home for administrators, with Update now, What's new and Later.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings} from '../src/core/transfer.js';
import {updateOffer, pgDashUpdate, notesHtml} from '../src/core/selfupdate.js';
import {updateNotice, updateAskSheet, updateNotesSheet} from '../src/ui/update.js';
import {renderHome} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {demoHouse} from '../demo/house.js';

const up = (o = {}, state = 'on') => ({'update.pg_dash_next': {state, attributes: {friendly_name: 'PG Dash (Next)', installed_version: 'v2.15.0', latest_version: 'v2.15.1', in_progress: false, supported_features: 23, release_url: 'https://example.invalid/r', ...o}},
  'update.other_card': {state: 'on', attributes: {friendly_name: 'Other Card', installed_version: '1.0', latest_version: '2.0', supported_features: 1}}});
const prof = o => normalizeProfile({...defaultProfile('d'), ...o});

test('the notice shows for administrators while a newer PG Dash is ready, and not otherwise', () => {
  const u = updateOffer(up(), prof({}), true);
  assert.deepEqual(u, {id: 'update.pg_dash_next', version: '2.15.1', installed: '2.15.0', installing: false, percent: null, canInstall: true, hasNotes: true, url: 'https://example.invalid/r'});
  assert.equal(updateOffer(up(), prof({}), false), null, 'not for people who can’t install it');
  assert.equal(updateOffer(up({}, 'off'), prof({}), true), null, 'nothing waiting');
  assert.equal(updateOffer(up({latest_version: 'v2.15.0'}), prof({}), true), null);
  assert.equal(updateOffer({}, prof({}), true), null, 'no Marketplace entity');
  assert.equal(updateOffer(up(), prof({updateNotice: false}), true), null, 'switched off');
  assert.equal(updateOffer(up(), prof({updateLater: '2.15.1'}), true), null, 'Later, for this version');
  assert.ok(updateOffer(up({latest_version: 'v2.16.0'}), prof({updateLater: '2.15.1'}), true), 'the next version shows again');
  assert.equal(pgDashUpdate(up())[0], 'update.pg_dash_next');
});

test('Installing… while Home Assistant is at it, even after Later; without the install feature it opens Home Assistant', () => {
  const u = updateOffer(up({in_progress: true, update_percentage: 40}), prof({updateLater: '2.15.1'}), true);
  assert.equal(u.installing, true);
  assert.match(updateNotice({update: u}), /Installing 2\.15\.1… 40%/);
  assert.doesNotMatch(updateNotice({update: u}), /data-act/);
  const plain = updateOffer(up({supported_features: 0}), prof({}), true);
  assert.match(updateNotesSheet({update: plain}, {notes: 'x'}), /data-act="more" data-id="update.pg_dash_next">Open in Home Assistant/);
  const row = updateNotice({update: updateOffer(up(), prof({}), true)});
  assert.match(row, /data-act="update-notes"[^]*PG Dash 2\.15\.1 is ready/);
  const sheet = updateNotesSheet({update: updateOffer(up(), prof({}), true)}, {notes: '- x'});
  assert.match(sheet, /You have 2\.15\.0[^]*data-act="update-later" data-v="2.15.1">Later[^]*data-act="update-ask">Update now/);
  assert.equal(updateNotice({update: null}), '');
});

test('Update now asks once; What’s new shows the notes as safe text', () => {
  const u = updateOffer(up(), prof({}), true);
  assert.match(updateAskSheet({update: u}), /Install PG Dash 2\.15\.1\?[^]*data-act="update-install"/);
  assert.match(updateNotesSheet({update: u}, {}), /Loading the release notes/);
  assert.match(updateNotesSheet({update: u}, {error: true}), /didn’t send the release notes[^]*example\.invalid/);
  const html = notesHtml('## New\n\n- **Bold** and `code`\n- a [link](https://x) <script>\n\nPlain *word*.');
  assert.equal(html, '<h3>New</h3><ul><li><b>Bold</b> and <code>code</code></li><li>a link &lt;script&gt;</li></ul><p>Plain <i>word</i>.</p>');
});

test('on Home in the clock card, and under a phone’s greeting; settings default on and export', () => {
  const m = buildModel({areas: [], entities: [], states: {}});
  const ctx = (layout, update) => ({m, p: prof({}), now: new Date(2026, 11, 18, 9), use24: false, arrange: null, events: [], states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: layout}, weather: null, kioskName: null, update});
  const u = updateOffer(up(), prof({}), true);
  assert.match(renderHome(ctx('wide', u)), /<section class="card hero[^]*upd-chip[^]*<\/section>/);
  assert.match(renderPhoneHome(ctx('phone', u)), /upd-chip/);
  assert.doesNotMatch(renderHome(ctx('wide', null)), /upd-chip/);
  assert.equal(defaultProfile('d').updateNotice, true);
  assert.equal(prof({updateLater: '<b>'}).updateLater, null);
  const out = exportSettings(prof({updateNotice: false, updateLater: '2.15.1'}), {version: '2.15.1'});
  const flat = JSON.stringify(JSON.parse(out));
  assert.match(flat, /"updateNotice":false/);
  assert.doesNotMatch(flat, /updateLater/, 'Later stays with the display that chose it');
});

test('the demo installs it: in progress, then installed; release notes answer', async () => {
  const house = demoHouse(new Date(2026, 11, 18, 9));
  house.states['update.pg_dash_next'] = up({demo_notes: '- hi'})['update.pg_dash_next'];
  const timers = [];
  const ha = mockHomeAssistant(house, {later: (fn, ms) => timers.push([ms, fn])});
  await ha.hass.callService('update', 'install', {entity_id: 'update.pg_dash_next'});
  assert.equal(ha.hass.states['update.pg_dash_next'].attributes.in_progress, true);
  for (const [, fn] of timers.sort((a, b) => a[0] - b[0])) fn();
  const a = ha.hass.states['update.pg_dash_next'];
  assert.equal(a.state, 'off');
  assert.equal(a.attributes.installed_version, 'v2.15.1');
  assert.equal(await ha.hass.connection.sendMessagePromise({type: 'update/release_notes', entity_id: 'update.pg_dash_next'}), '- hi');
});
