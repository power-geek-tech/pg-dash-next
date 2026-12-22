// Announcements on a phone (3.0.1): HA-nnounce's own card layout. Groups as chips, one row naming who hears it that opens the
// speaker picker, Save group and Clear, then the talk button; no long speaker list. Tablets keep their list.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readInfo} from '../src/core/announce.js';
import {defaultProfile} from '../src/core/profiles.js';
import {renderAnnounce, annPickSheet} from '../src/ui/announce.js';

const sp = (id, name, area) => ({entity_id: `media_player.${id}`, name, area, area_id: area?.toLowerCase() || null, group: false, platform: 'cast', available: true});
const info = readInfo({speakers: [sp('kitchen', 'Kitchen', 'Kitchen'), sp('den', 'Den', 'Den'), sp('office', 'Office', 'Office'), sp('garage', 'Garage', null)],
  defaults: {set_volume: true, volume: 60, chime: 'ding_dong', max_duration: 60}, chimes: ['none', 'ding_dong'], quiet: {enabled: false}, tts: {available: true}, last: null});
const sets = [{id: 's1', name: 'Downstairs', ids: ['media_player.kitchen', 'media_player.den']}];
const ctx = (p = {}, layout = 'phone', ann = {}) => ({now: new Date(1e12), annInstalled: true, annCan: 'voice', annSets: sets, ann: {status: 'ready', info, ...ann},
  user: {is_admin: true}, layout: {name: layout}, p: {...defaultProfile('x'), ...p}});

test('a phone gets one card: groups, the speaker row that opens the picker, then the talk button', () => {
  const h = renderAnnounce(ctx());
  assert.match(h, /class="ann ann-ph"/);
  assert.equal((h.match(/<section/g) || []).length, 1);
  assert.ok(!h.includes('data-act="ann-sel"') && !h.includes('ann-room'));   // no speaker list
  assert.match(h, /data-act="ann-pick"[^>]*>.*Choose speakers.*0\/4/s);
  assert.match(h, /data-act="ann-group" data-id="s1"/);
  assert.ok(h.indexOf('ann-prow') < h.indexOf('data-act="ann-rec"'));
  assert.match(h, /data-act="ann-rec" disabled/);
});

test('the row names who hears it; Save group only for speakers that are not a group yet; Clear', () => {
  const three = renderAnnounce(ctx({announceLast: {kind: 'pick', ids: ['media_player.kitchen', 'media_player.den', 'media_player.office']}}));
  assert.match(three, /<b>Kitchen, Den \+1<\/b><small class="num">3\/4/);
  assert.match(three, /data-act="ann-group-new"/);
  assert.match(three, /data-act="ann-clear"/);
  const grp = renderAnnounce(ctx({announceLast: {kind: 'set', id: 's1'}}));
  assert.match(grp, /<b>Downstairs<\/b>/);
  assert.ok(!grp.includes('ann-group-new'));
  assert.match(grp, /chip tog on[^>]*data-act="ann-group" data-id="s1"/);
  const naming = renderAnnounce(ctx({announceLast: {kind: 'pick', ids: ['media_player.kitchen', 'media_player.office']}}, 'phone', {saving: true}));
  assert.match(naming, /data-ann-groupname/);
});

test('tablets keep the speaker list; the picker offers saving as a group', () => {
  const h = renderAnnounce(ctx({}, 'wide'));
  assert.match(h, /data-act="ann-sel"/);
  assert.ok(!h.includes('ann-prow'));
  assert.match(annPickSheet(ctx(), {ids: [], q: ''}), /Save as a group \(optional\)/);
});
