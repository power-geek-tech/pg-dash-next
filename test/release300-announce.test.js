// Announcements (3.0, punch list 61): HA-nnounce found by its service domain, never by entity names; voice only in a secure context;
// speakers by area, sets for the household, the last choice per display; HA-nnounce's errors in plain words.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hasAnnounce, micSupport, recType, readInfo, speakerAreas, speakerLabel, cleanSets, cleanChoice, choiceTargets, annError, annSentLine, annQuietLine, ANN_SET_MAX} from '../src/core/announce.js';
import {defaultProfile, normalizeProfile, normalizeHousehold, PAGES, SERVICES} from '../src/core/profiles.js';
import {renderAnnounce, annPickSheet, annSettings} from '../src/ui/announce.js';

const INFO = {
  speakers: [
    {entity_id: 'media_player.kitchen', name: 'Kitchen', area: 'Kitchen', area_id: 'kitchen', group: false, platform: 'cast', available: true},
    {entity_id: 'media_player.den', name: 'Den', area: 'Den', area_id: 'den', group: false, platform: 'sonos', available: true},
    {entity_id: 'media_player.den_2', name: 'Den', area: 'Den', area_id: 'den', group: false, platform: 'music_assistant', available: false},
    {entity_id: 'media_player.garage', name: 'Garage', area: null, area_id: null, group: false, platform: 'cast', available: true},
    {entity_id: 'media_player.everywhere', name: 'Everywhere', area: null, area_id: null, group: true, platform: 'cast', available: true},
    {entity_id: 'light.not_a_speaker', name: 'Nope'},
  ],
  defaults: {set_volume: true, volume: 60, chime: 'ding_dong', max_duration: 60, voice_enhancement: true}, chimes: ['none', 'ding_dong', 'soft'],
  quiet: {enabled: true, active: true, mode: 'skip', start: '22:00', end: '07:00'}, tts: {available: true}, last: null,
};
const info = readInfo(INFO);

test('HA-nnounce is found by its service domain, and only a reply in its shape is read', () => {
  assert.equal(hasAnnounce({services: {hannounce: {announce: {}}}}), true);
  assert.equal(hasAnnounce({services: {}, states: {'switch.eq_closet_ha_nnounce_quiet_hours': {}}}), false);   // entity names prove nothing
  assert.equal(readInfo({speakers: 'x'}), null);
  assert.equal(info.speakers.length, 5);
  assert.deepEqual(info.defaults, {volume: 60, chime: 'ding_dong', maxDuration: 60, setVolume: true});
  assert.equal(readInfo({...INFO, defaults: {max_duration: 9999}}).defaults.maxDuration, 300);
});

test('voice only where the browser allows the microphone; text everywhere', () => {
  assert.equal(micSupport({secure: false, media: true, recorder: true}), 'insecure');
  assert.equal(micSupport({secure: true, media: false, recorder: true}), 'nomic');
  assert.equal(micSupport({secure: true, media: true, recorder: true}), 'voice');
  assert.deepEqual(recType(t => t === 'audio/mp4'), {type: 'audio/mp4', ext: 'm4a'});
  assert.deepEqual(recType(() => { throw new Error('old'); }), {type: '', ext: 'webm'});
});

test('speakers by area, no area last; a name listed twice carries its platform', () => {
  assert.deepEqual(speakerAreas(info.speakers).map(a => a.name), ['Den', 'Kitchen', 'No area']);
  assert.equal(speakerLabel(info.speakers[1], info.speakers), 'Den · sonos');
  assert.equal(speakerLabel(info.speakers[0], info.speakers), 'Kitchen');
});

test('targets: every speaker skips groups and unavailable ones; a set counts the speakers HA-nnounce no longer offers', () => {
  assert.deepEqual(choiceTargets({kind: 'all'}, info.speakers, []).ids, ['media_player.kitchen', 'media_player.den', 'media_player.garage']);
  assert.deepEqual(choiceTargets({kind: 'area', id: 'den'}, info.speakers, []).ids, ['media_player.den']);
  const sets = cleanSets([{id: 's1', name: 'Downstairs', ids: ['media_player.kitchen', 'media_player.gone']}]);
  assert.deepEqual(choiceTargets({kind: 'set', id: 's1'}, info.speakers, sets), {ids: ['media_player.kitchen'], missing: 1, name: 'Downstairs'});
  assert.deepEqual(choiceTargets({kind: 'set', id: 'deleted'}, info.speakers, sets).ids, []);
  assert.deepEqual(choiceTargets(null, info.speakers, sets).ids, []);
});

test('sets are cleaned for the household; the last choice per display', () => {
  assert.deepEqual(cleanSets([{id: 'a', name: '  Up ', ids: ['media_player.x', 'media_player.x', 'light.y']}, {id: 'a', name: 'dup', ids: ['media_player.z']}, {id: 'b', name: '', ids: ['media_player.z']}, {id: 'c', name: 'Empty', ids: []}]),
    [{id: 'a', name: 'Up', ids: ['media_player.x']}]);
  assert.equal(cleanSets(Array.from({length: 30}, (_, i) => ({id: `s${i}`, name: `S${i}`, ids: ['media_player.a']}))).length, ANN_SET_MAX);
  assert.deepEqual(normalizeHousehold({announceSets: [{id: 'a', name: 'Up', ids: ['media_player.x']}]}).announceSets, [{id: 'a', name: 'Up', ids: ['media_player.x']}]);
  assert.deepEqual(normalizeHousehold(null).announceSets, []);
  assert.equal(cleanChoice({kind: 'pick', ids: ['light.x']}), null);
  assert.deepEqual(cleanChoice({kind: 'area', id: 'den'}), {kind: 'area', id: 'den'});
  const d = defaultProfile('x');
  assert.equal(d.announceMode, 'voice');
  assert.equal(d.announceLast, null);
  assert.equal(normalizeProfile({...d, announceMode: 'shout'}).announceMode, 'voice');
});

test('the page is in the list of pages; a display saved before it keeps its pages until someone turns it on', () => {
  assert.ok(SERVICES.includes('announce'));
  assert.deepEqual(PAGES.find(x => x[0] === 'announce'), ['announce', 'Announce', 'megaphone']);
  assert.ok(defaultProfile('x').services.includes('announce'));
  assert.ok(!normalizeProfile({...defaultProfile('x'), services: ['rooms', 'media'], navV: 5}).services.includes('announce'));
});

test('plain words for HA-nnounce errors, results and quiet hours', () => {
  assert.match(annError('quiet_hours'), /quiet hours/);
  assert.match(annError('unknown_command'), /changed/);
  assert.match(annError('weird', 'Boom'), /HA-nnounce: Boom/);
  assert.equal(annSentLine(['media_player.kitchen'], info.speakers), 'Sent to Kitchen');
  assert.equal(annSentLine(['media_player.kitchen', 'media_player.den', 'media_player.garage'], info.speakers), 'Sent to Kitchen and 2 more');
  assert.equal(annQuietLine({active: false}), '');
  assert.match(annQuietLine(info.quiet), /skipped/);
});

const ctx = ({p = {}, ...over} = {}) => ({now: new Date(1e12), annInstalled: true, annCan: 'voice', annSets: [], ann: {status: 'ready', info}, user: {is_admin: true}, ...over, p: {...defaultProfile('x'), ...p}});

test('the page: voice where it works, text otherwise, nothing sent without a speaker', () => {
  const v = renderAnnounce(ctx({p: {announceLast: {kind: 'pick', ids: ['media_player.kitchen']}}}));
  assert.match(v, /data-act="ann-rec"/);
  assert.match(v, /Quiet hours/);
  assert.match(v, /data-act="ann-clear"/);
  assert.ok(!v.includes('ann-group-new'), 'Save group needs two or more');
  const t = renderAnnounce(ctx({annCan: 'insecure'}));
  assert.ok(!t.includes('data-act="ann-rec"'));
  assert.match(t, /data-ann-text/);
  assert.match(t, /HTTPS/);
  const none = renderAnnounce(ctx({p: {announceLast: {kind: 'area', id: 'nowhere'}}}));
  assert.match(none, /No speakers chosen/);
  assert.match(none, /data-act="ann-rec" disabled/);
  assert.match(renderAnnounce(ctx({annInstalled: false})), /set-open" data-v="announce"/);
  assert.match(renderAnnounce(ctx({ann: {status: 'error', error: 'Nope'}})), /ann-load/);
});

test('choose speakers: unavailable ones can’t be ticked; Settings explains what’s needed, and only admins get HA-nnounce’s options', () => {
  const s = annPickSheet(ctx(), {type: 'ann-pick', ids: ['media_player.kitchen'], q: ''});
  assert.match(s, /class="pick  off" aria-disabled="true" data-id="media_player.den_2"/);   // no ann-tick: it can't be ticked, but holds for its menu (3.0.2)
  assert.match(s, /<b>1<\/b> chosen/);
  const parts = {setCard: (t, b) => `<section>${t}${b}</section>`, pageCard: () => '<page>', setRow: (n, v) => `<row>${n}: ${v}</row>`};
  assert.match(annSettings(ctx({annInstalled: false}), parts), /hacs_repository/);
  const on = annSettings(ctx(), parts);
  assert.match(on, /Voice and text/);
  assert.match(on, /integration\/hannounce/);
  assert.ok(!annSettings(ctx({user: {is_admin: false}}), parts).includes('integration/hannounce'));
});

test('the speaker list: a room’s box ticks its speakers, each speaker ticks on its own; groups tick theirs; Save group and Clear all', () => {
  const sets = [{id: 'g1', name: 'Downstairs', ids: ['media_player.kitchen', 'media_player.den']}];
  const none = renderAnnounce(ctx({annSets: sets}));
  assert.match(none, /No speakers chosen/);
  assert.match(none, /data-act="ann-rec" disabled/);
  assert.ok(!none.includes('ann-clear'));
  assert.match(none, /data-act="ann-room"[^>]*><span class="ann-box"><\/span>Den<\/button>/);
  assert.match(none, /class="ann-sp  off"  data-hold="media_player.den_2"[^>]*aria-disabled="true"/, 'an unavailable speaker can’t be ticked, and still holds');
  const two = renderAnnounce(ctx({annSets: sets, p: {announceLast: {kind: 'pick', ids: ['media_player.den', 'media_player.kitchen']}}}));
  assert.match(two, /data-act="ann-group" data-id="g1"[^>]*aria-pressed="true"/, 'the group shows as chosen in any order');
  assert.match(two, /data-act="ann-group-new"/);
  assert.match(two, /aria-checked="true"/);
  assert.match(renderAnnounce(ctx({ann: {status: 'ready', info, saving: true}, p: {announceLast: {kind: 'pick', ids: ['media_player.den', 'media_player.kitchen']}}})), /data-ann-groupname/);
});

test('Settings: Install the integration when HA-nnounce is missing', () => {
  const parts = {setCard: (t, b) => `<section>${t}${b}</section>`, pageCard: () => '', setRow: () => ''};
  assert.match(annSettings(ctx({annInstalled: false}), parts), /href="https:\/\/my.home-assistant.io\/redirect\/hacs_repository\/\?owner=fabioscarparo&amp;repository=ha-nnounce|hacs_repository[^"]*ha-nnounce[^"]*"[^>]*>[\s\S]*Install the integration/);
});

test('a speaker’s hold menu: Rename, Reorder within its room, Hide; hidden is off the page and out of the sends', async () => {
  const {annShown, annSection} = await import('../src/core/announce.js');
  const {annSpeakerSheet} = await import('../src/ui/announce.js');
  const p = {hidden: {ann: ['media_player.kitchen']}, aliases: {'media_player.den': 'Den Echo'}, announceLast: {kind: 'pick', ids: []}};
  const shown = annShown(info, p);
  assert.ok(!shown.speakers.some(s => s.id === 'media_player.kitchen'));
  assert.equal(shown.speakers.find(s => s.id === 'media_player.den').name, 'Den Echo');
  assert.equal(info.speakers.find(s => s.id === 'media_player.den').name !== 'Den Echo', true, 'HA-nnounce’s own list is untouched');
  const v = renderAnnounce(ctx({ann: {status: 'ready', info: shown}, p}));
  assert.ok(!v.includes('media_player.kitchen'));
  assert.match(v, /data-hold="media_player.den" data-sec="ann:/);
  assert.equal(annSection(''), 'ann:none');
  const den = shown.speakers.find(s => s.id === 'media_player.den');
  const sheet = annSpeakerSheet(ctx({ann: {status: 'ready', info: shown}, p}), {id: den.id, section: annSection(den.areaId), haName: 'Den'});
  assert.match(sheet, /data-act="ann-rename"/);
  assert.match(sheet, /data-act="hide-item" data-sec="ann" data-id="media_player.den"/);
  assert.match(sheet, /gets no announcements from here/);
  assert.match(annSpeakerSheet(ctx({ann: {status: 'ready', info: shown}, p: {...p, locked: true}}), {id: den.id, section: 'ann:x', haName: 'Den'}), /Interface lock is on/);
});

test('rooms tick all their speakers; Groups heading, groups hold; a speaker’s menu shows its ID; a volume bar', async () => {
  const {annGroupSheet, annSpeakerSheet} = await import('../src/ui/announce.js');
  const sets = [{id: 'g1', name: 'Downstairs', ids: ['media_player.kitchen', 'media_player.den']}, {id: 'g2', name: 'Up', ids: ['media_player.den']}];
  const v = renderAnnounce(ctx({annSets: sets, p: {announceLast: {kind: 'pick', ids: ['media_player.den']}}}));
  assert.match(v, /<div class="sect-t">Groups<\/div><div class="ann-groups" data-section="ann-groups">/);
  assert.match(v, /data-act="ann-group" data-id="g1" data-hold="g1" data-sec="ann-groups"/);
  assert.match(v, /class="sect-t ann-room" data-act="ann-room" data-v="[^"]*" role="checkbox" aria-checked="(false|mixed)"/);
  assert.match(v, /data-ann-vol/);
  const c = ctx({annSets: sets});
  const g = annGroupSheet(c, {id: 'g1'});
  assert.match(g, /ann-grp-ren/); assert.match(g, /data-act="move"[^>]*data-sec="ann-groups"/); assert.match(g, /ann-grp-del/);
  assert.match(annGroupSheet(c, {id: 'g1', sure: true}), /Tap again to delete/);
  const sp = info.speakers[0];
  assert.match(annSpeakerSheet(c, {id: sp.id, section: 'ann:x', haName: sp.name}), new RegExp(`class="menu-id"[^>]*>${sp.id.replace('.', '\\.')}<`));
});

test('a group’s menu: Edit speakers, and the delete confirm rides on the button', async () => {
  const {annGroupSheet} = await import('../src/ui/announce.js');
  const c = ctx({annSets: [{id: 'g1', name: 'Downstairs', ids: ['media_player.kitchen', 'media_player.den']}]});
  assert.match(annGroupSheet(c, {id: 'g1'}), /data-act="ann-set-edit"[^>]*data-id="g1"/);
  assert.ok(!annGroupSheet(c, {id: 'g1'}).includes('data-sure'));
  assert.match(annGroupSheet(c, {id: 'g1', sure: true}), /data-act="ann-grp-del"[^>]*data-sure="1"/);
});
