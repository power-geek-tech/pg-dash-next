// Announcements on a phone (3.0.1): HA-nnounce's own card layout. Groups as chips, one row naming who hears it that opens the
// speaker picker, Save group and Clear, then the talk button; no long speaker list. Tablets keep their list.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readInfo} from '../src/core/announce.js';
import {defaultProfile} from '../src/core/profiles.js';
import {renderAnnounce, annPickSheet, annPickList} from '../src/ui/announce.js';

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

test('the picker (3.0.2): one list scrolls; each speaker holds for its menu; Move wiggles its room with a Done, no search', () => {
  const h = annPickSheet(ctx(), {ids: ['media_player.kitchen'], q: ''});
  assert.match(h, /data-act="ann-tick" data-id="media_player.den" data-hold="media_player.den" data-sec="ann:den"/);
  assert.match(h, /<div class="picker" data-section="ann:den">/);
  const moving = annPickSheet({...ctx(), arrange: 'ann:den'}, {ids: ['media_player.kitchen'], q: 'kit'});
  assert.match(moving, /class="pick wiggle by-grip" data-move="media_player.den">.*class="grip"/s);
  assert.match(moving, /data-act="arrange-done"/);
  assert.ok(!moving.includes('data-ann-search') && !moving.includes('ann-pick-done'));
  assert.match(moving, /data-act="ann-tick" data-id="media_player.kitchen"/);   // other rooms still tick; the search is ignored while moving
  const p = {...defaultProfile('x'), order: {'ann:none': ['media_player.office', 'media_player.garage']}};
  const two = readInfo({speakers: [sp('garage', 'Garage', null), sp('office', 'Office', null)], defaults: {}, chimes: [], quiet: {}, tts: {}, last: null});
  const list = annPickList(two.speakers, new Set(), '', {p});
  assert.ok(list.indexOf('Office') < list.indexOf('Garage'));   // the order as moved
});

test('a phone (3.0.2): short chime and volume choices in one row each, the defaults in the labels; Clear in the speaker row', () => {
  const h = renderAnnounce(ctx({announceLast: {kind: 'pick', ids: ['media_player.kitchen', 'media_player.office']}}));
  assert.match(h, /class="ann-opts short"/);
  assert.match(h, /Chime<span> · Default: Ding dong<\/span>/);
  assert.match(h, />None<\/button>/);
  assert.match(h, />As is<\/button>/);
  assert.match(h, /class="ann-prow sel"><button class="ann-pmain" data-act="ann-pick".*<button class="ann-pclear" data-act="ann-clear"/s);
  assert.match(h, /data-act="ann-group-new">.*<\/button><\/div>/s);   // Save group at the end of the groups row
  const wide = renderAnnounce(ctx({}, 'wide'));
  assert.ok(!wide.includes('ann-opts short') && wide.includes('Default (Ding dong)'));
});

test('a phone (3.0.3): after a send the card keeps its height: the result under the talk button, replay beside Voice and Text', () => {
  const info2 = {...info, last: {id: 'x'}}, sent = {result: {ok: true, text: 'Sent to Kitchen'}, info: info2};
  const p = {announceLast: {kind: 'pick', ids: ['media_player.kitchen']}};
  const h = renderAnnounce(ctx(p, 'phone', sent));
  assert.match(h, /<div class="ann-mrow">.*class="iconbtn ann-again" data-act="ann-replay"/s);
  assert.ok(!h.includes('Play the last one again</button>') && !h.includes('ann-foot') && !h.includes('<p class="ann-result'));
  assert.match(h, /<span class="ann-left ann-result ok" role="status">.*Sent to Kitchen<\/span>/s);
  assert.ok(!h.includes('Up to 1:00'));
  const typed = renderAnnounce(ctx({...p, announceMode: 'text'}, 'phone', {...sent, mode: 'text'}));
  assert.match(typed, /<div class="ann-send"><span class="hint ann-result ok"/);
  const wide = renderAnnounce(ctx(p, 'wide', sent));
  assert.match(wide, /Play the last one again<\/button>/);
  assert.match(wide, /<p class="ann-result ok"/);
});
