// 5.1 Media redesign: Active players (two hours, Start Media, Remove), the large player and its controls, Volume from everywhere
// (the remote too), Media Favorites (storage, where each can play, what's sent, partial failures). A made-up house; no devices.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile, normalizeHousehold} from '../src/core/profiles.js';
import {MP, mediaOffCalls} from '../src/core/actions.js';
import {ACTIVE_TTL_MS, noteActivity, activePlayers, nextExpiry, addActive, removeActive, pruneActive, pickActive, mediaSig} from '../src/core/mediaactive.js';
import {cleanFavs, favFromBrowse, favFromSource, favToggle, favMove, favRename, favSetArt, favRemember, favTargets, checkedIn, favPlan, favResult, favRun, favKey, keepArt, MFAV_MAX} from '../src/core/mediafavs.js';
import {renderMedia, remoteSheet, playerOrder} from '../src/ui/media.js';
import {startMediaSheet, favPlaySheet, favMenuSheet, noRemoteSheet} from '../src/ui/mediapage.js';
import {playerRow, browseSheet, mediaPickSheet, mxVolume} from '../src/ui/player.js';

const H = 3600e3, T0 = Date.UTC(2027, 0, 1, 18);
const iso = ms => new Date(ms).toISOString();
const SPK = MP.pause | MP.play | MP.volume | MP.mute | MP.prev | MP.next | MP.playMedia | MP.browse | MP.group | MP.stop;
const st = (state, a = {}, changed = T0 - 10 * 60e3) => ({state, attributes: a, last_changed: iso(changed), last_updated: iso(T0)});
const AREAS = [['den', 'Den'], ['kitchen', 'Kitchen'], ['office', 'Office'], ['bedroom', 'Bedroom']].map(([area_id, name]) => ({area_id, name}));

/** A made-up house: two Sonos speakers on one config entry, a third on another, a Roku TV with its remote, a TV with only volume steps, and a sound bar. */
function home(over = {}, opts = {}) {
  const states = {
    'media_player.den_speaker': st('playing', {friendly_name: 'Den Speaker', supported_features: SPK, volume_level: .3, media_title: 'Song A', media_artist: 'Band', group_members: ['media_player.den_speaker']}),
    'media_player.kitchen_speaker': st('paused', {friendly_name: 'Kitchen Speaker', supported_features: SPK, volume_level: .2, media_title: 'Song B', group_members: ['media_player.kitchen_speaker']}, T0 - 30 * 60e3),
    'media_player.office_speaker': st('idle', {friendly_name: 'Office Speaker', supported_features: SPK, volume_level: .2, group_members: ['media_player.office_speaker']}, T0 - 3 * H),
    'media_player.bedroom_tv': st('off', {friendly_name: 'Bedroom TV', device_class: 'tv', supported_features: MP.on | MP.off | MP.step | MP.mute | MP.source | MP.play | MP.pause, source_list: ['Home', 'YouTube', 'HDMI 1']}, T0 - 5 * H),
    'remote.bedroom_tv': st('off', {friendly_name: 'Bedroom TV'}),
    'media_player.den_tv': st('on', {friendly_name: 'Den TV', device_class: 'tv', supported_features: MP.on | MP.off | MP.step | MP.play | MP.pause}),
    'media_player.den_soundbar': st('on', {friendly_name: 'Den Sound Bar', supported_features: MP.volume | MP.mute | MP.on | MP.off, volume_level: .45}),
    ...over};
  const ent = (entity_id, area_id, platform, device_id) => ({entity_id, area_id, platform, device_id});
  const entities = [ent('media_player.den_speaker', 'den', 'sonos', 'd_den'), ent('media_player.kitchen_speaker', 'kitchen', 'sonos', 'd_kit'), ent('media_player.office_speaker', 'office', 'sonos', 'd_off'),
    ent('media_player.bedroom_tv', 'bedroom', 'roku', 'd_btv'), ent('remote.bedroom_tv', 'bedroom', 'roku', 'd_btv'), ent('media_player.den_tv', 'den', 'androidtv_remote', 'd_dtv'), ent('media_player.den_soundbar', 'den', 'cast', 'd_bar')]
    .filter(e => states[e.entity_id]);
  const devices = [['d_den', 'sonos_a'], ['d_kit', 'sonos_a'], ['d_off', 'sonos_b'], ['d_btv', 'roku_1'], ['d_dtv', 'atv_1'], ['d_bar', 'cast_1']].map(([id, entry]) => ({id, config_entries: [entry], primary_config_entry: entry}));
  return buildModel({areas: AREAS, entities, devices, states}, opts);
}
const prof = (x = {}) => normalizeProfile({...defaultProfile('d'), room: 'den', ...x});
const ids = list => list.map(x => x.e.id);
const players = m => m.players.map(id => m.entities[id]);

// ── Active players ──────────────────────────────────────────────────────────

test('playing always; paused or idle for two hours after its last change (from Home Assistant, so a player paused before startup is dated right); off never', () => {
  const m = home(), list = players(m), seen = noteActivity({}, list, T0).seen;
  assert.equal(seen['media_player.office_speaker'].at, T0 - 3 * H, 'first seen: dated by last_changed');
  assert.deepEqual(ids(activePlayers(list, {seen, now: T0, roomId: 'den'})).sort(), ['media_player.den_speaker', 'media_player.den_tv', 'media_player.den_soundbar', 'media_player.kitchen_speaker'].sort());
  const later = T0 + 95 * 60e3;   // the paused one's two hours are up at T0 + 90 min
  const after = ids(activePlayers(list, {seen, now: later, roomId: 'den'}));
  assert.ok(after.includes('media_player.den_speaker'), 'still playing');
  assert.ok(!after.includes('media_player.kitchen_speaker'), 'paused past two hours: gone (the Sonos that stays paused forever)');
  assert.ok(!after.includes('media_player.bedroom_tv'), 'off');
});

test('activity is a change of state or what’s on, never position or volume', () => {
  const m = home(), list = players(m);
  let seen = noteActivity({}, list, T0).seen;
  const k = m.entities['media_player.kitchen_speaker'], before = seen[k.id].at;
  Object.assign(k, {position: 99, volume: .9});
  seen = noteActivity(seen, list, T0 + H).seen;
  assert.equal(seen[k.id].at, before, 'position and volume reports don’t keep it listed');
  k.title = 'Another song';
  seen = noteActivity(seen, list, T0 + H).seen;
  assert.equal(seen[k.id].at, T0 + H, 'a new track is activity');
  assert.notEqual(mediaSig({...k, state: 'playing'}), mediaSig(k));
});

test('Start Media lists a player at once, even off, for the same two hours; an open popup keeps one from leaving', () => {
  const m = home(), list = players(m), seen = noteActivity({}, list, T0).seen;
  const store = addActive({}, 'media_player.bedroom_tv', T0);
  assert.ok(ids(activePlayers(list, {seen, store, now: T0 + H})).includes('media_player.bedroom_tv'));
  assert.ok(!ids(activePlayers(list, {seen, store, now: T0 + 2 * H + 1})).includes('media_player.bedroom_tv'), 'its window ends');
  assert.ok(ids(activePlayers(list, {seen, store, now: T0 + 3 * H, keep: new Set(['media_player.bedroom_tv'])})).includes('media_player.bedroom_tv'), 'kept while in use');
  assert.ok(ids(activePlayers(list, {seen, touch: {'media_player.office_speaker': T0}, now: T0 + H})).includes('media_player.office_speaker'), 'a control pressed here counts');
});

test('Remove from Active players hides it until its state changes, or it’s added again; it never sends anything', () => {
  const m = home(), list = players(m), seen = noteActivity({}, list, T0).seen, den = m.entities['media_player.den_speaker'];
  const store = removeActive({}, den);
  assert.ok(!ids(activePlayers(list, {seen, store, now: T0})).includes(den.id));
  den.title = 'Next song in the playlist';
  assert.ok(!ids(activePlayers(list, {seen, store, now: T0})).includes(den.id), 'the playlist moving on doesn’t bring it back');
  den.state = 'paused';
  assert.ok(ids(activePlayers(list, {seen, store, now: T0})).includes(den.id), 'pausing is a real change');
  assert.deepEqual(addActive(removeActive({}, den), den.id, T0).removed, {}, 'adding it again forgets the Remove');
  assert.deepEqual(pruneActive(store, list, T0).removed, {}, 'a stale Remove is tidied away');
  assert.equal(pruneActive(removeActive({}, m.entities['media_player.kitchen_speaker']), list, T0), null, 'nothing to tidy: no write');
});

test('order: playing (this room’s first), then paused, then the rest; one timer for the next to leave', () => {
  const m = home(), list = players(m), seen = noteActivity({}, list, T0).seen;
  const out = activePlayers(list, {seen, now: T0, roomId: 'den'});
  assert.equal(out[0].e.id, 'media_player.den_speaker');
  assert.equal(out.findIndex(x => x.e.state === 'paused'), 1);
  assert.equal(nextExpiry(out, {now: T0}), Math.min(...out.filter(x => !x.live).map(x => x.at)) + ACTIVE_TTL_MS);
});

test('a group is listed once per player, members after their leader, and leaves together', () => {
  const g = ['media_player.den_speaker', 'media_player.kitchen_speaker'];
  const m = home({'media_player.den_speaker': st('playing', {friendly_name: 'Den Speaker', supported_features: SPK, volume_level: .3, media_title: 'Song A', group_members: g}),
    'media_player.kitchen_speaker': st('playing', {friendly_name: 'Kitchen Speaker', supported_features: SPK, volume_level: .2, media_title: 'Song A', group_members: g}, T0 - 5 * H)});
  const out = ids(activePlayers(players(m), {seen: noteActivity({}, players(m), T0).seen, now: T0, roomId: 'office'}));
  assert.equal(out.filter(id => g.includes(id)).length, 2, 'no duplicates');
  assert.equal(out.indexOf(g[1]), out.indexOf(g[0]) + 1, 'side by side');
  const html = renderMedia({m, p: prof(), hassUrl: u => u, now: T0, arrange: null, selPlayer: g[0]});
  assert.match(html, /Grouped · With Kitchen/);
  assert.match(html, /data-act="group-open"[^>]*>[\s\S]*?2 together/);
});

test('the one shown large: the one picked while it’s listed, else this room’s playing one, else nothing (Start Media)', () => {
  const m = home(), list = players(m), entries = activePlayers(list, {seen: noteActivity({}, list, T0).seen, now: T0, roomId: 'den'});
  assert.equal(pickActive(entries, 'media_player.kitchen_speaker', 'den').id, 'media_player.kitchen_speaker', 'a choice isn’t stolen by another that starts');
  assert.equal(pickActive(entries, 'media_player.gone', 'den').id, 'media_player.den_speaker');
  assert.equal(pickActive([], null, 'den'), null);
  const empty = renderMedia({m: home({'media_player.den_speaker': st('off', {friendly_name: 'Den Speaker', supported_features: SPK}), 'media_player.kitchen_speaker': st('off', {friendly_name: 'Kitchen Speaker', supported_features: SPK}), 'media_player.den_tv': st('off', {friendly_name: 'Den TV', supported_features: MP.on}), 'media_player.den_soundbar': st('off', {friendly_name: 'Den Sound Bar', supported_features: MP.on})}),
    p: prof(), hassUrl: u => u, now: T0, arrange: null});
  assert.match(empty, /Ready when you are[\s\S]*data-act="mx-start"/);
  assert.match(empty, /Nothing active right now/);
  assert.match(empty, /Media Favorites/, 'the shelf stays');
});

// ── The large player and its controls ───────────────────────────────────────

const page = (m, sel, p = prof()) => renderMedia({m, p, hassUrl: u => u, now: T0, arrange: null, selPlayer: sel, mediaFavs: []});
const heroOf = html => html.split('class="mx-side')[0];

test('the large player offers only what the player really has: Remote, Source, Group, Turn on', () => {
  const m = home({}, {});
  const den = heroOf(page(m, 'media_player.den_speaker'));
  assert.doesNotMatch(den, /remote-open|mx-noremote/, 'a speaker has no remote button');
  assert.match(den, /data-act="group-open"/, 'Sonos speakers can group');
  assert.match(den, /data-act="browse"/);
  assert.match(den, /data-act="mx-menu"/, '••• opens its Action Menu');
  const tv = m.entities['media_player.bedroom_tv'];
  assert.ok(tv.remote, 'the Roku’s remote entity is found');
  const off = heroOf(renderMedia({m, p: prof({mediaActive: addActive({}, tv.id, T0)}), hassUrl: u => u, now: T0, arrange: null, selPlayer: tv.id}));
  assert.match(off, /Player off[\s\S]*data-act="mpower"[^>]*data-v="on"[\s\S]*data-act="remote-open"/, 'off: Turn on, and its remote');
  assert.doesNotMatch(off, /data-act="media" data-cmd="toggle"/, 'no transport while it’s off');
  const denTv = heroOf(page(m, 'media_player.den_tv'));
  assert.match(denTv, /data-act="mx-noremote"/, 'a TV with no remote says why, rather than pretending');
  assert.match(noRemoteSheet({m}, m.entities['media_player.den_tv']), /doesn’t offer a remote/);
});

test('Volume from: the large player, the list, Home’s player and the remote all change the chosen player, step-only and mute-only too', () => {
  const m = home({}, {volumeFrom: {'media_player.den_tv': 'media_player.den_soundbar'}}), tv = m.entities['media_player.den_tv'];
  assert.equal(tv.volumeFrom, 'media_player.den_soundbar');
  const slider = mxVolume(m, tv, {tap: true});
  assert.match(slider, /data-vol="media_player.den_soundbar"/);
  assert.match(slider, /data-act="mute" data-id="media_player.den_soundbar"/);
  const bar = m.entities['media_player.den_soundbar'].name;
  assert.ok(slider.includes(bar), 'says whose');
  assert.match(playerRow(tv, {m, hassUrl: u => u, now: T0}), /data-vol="media_player.den_soundbar"/, 'Home and the rooms');
  const rc = remoteSheet({...tv, remote: {id: 'remote.x', platform: 'roku', via: 'remote'}}, {m});
  assert.match(rc, /data-act="vol-step" data-v="down" data-id="media_player.den_soundbar"/);
  assert.match(rc, /data-act="mute" data-id="media_player.den_soundbar"/);
  assert.ok(rc.includes(`Volume: ${bar}`));
  // The sound bar off: back to the TV's own, which only steps: − and +, never a slider.
  const m2 = home({'media_player.den_soundbar': st('off', {friendly_name: 'Den Sound Bar', supported_features: MP.volume | MP.on})}, {volumeFrom: {'media_player.den_tv': 'media_player.den_soundbar'}});
  const own = mxVolume(m2, m2.entities['media_player.den_tv']);
  assert.match(own, /data-act="vol-step" data-id="media_player.den_tv" data-v="down"/);
  assert.doesNotMatch(own, /hslider/, 'no fake slider for a step-only player');
  const rc2 = remoteSheet({...m2.entities['media_player.den_tv'], remote: {id: 'remote.x', platform: 'roku', via: 'remote'}}, {m: m2});
  assert.match(rc2, /data-act="vol-step" data-v="up" data-id="media_player.den_tv"/);
  assert.doesNotMatch(rc2, /data-act="mute"/, 'the TV itself can’t mute: no Mute');
  // Mute only
  const m3 = home({'media_player.den_soundbar': st('on', {friendly_name: 'Den Sound Bar', supported_features: MP.mute})}, {volumeFrom: {'media_player.den_tv': 'media_player.den_soundbar'}});
  const mute = mxVolume(m3, m3.entities['media_player.den_tv']);
  assert.match(mute, /data-act="mute" data-id="media_player.den_soundbar"[\s\S]*Mute only/);
  assert.doesNotMatch(mute, /hslider|vol-step/);
});

test('All media off keeps its exclusions and fallbacks; the page offers it only when there’s something to switch', () => {
  const m = home(), list = playerOrder(m, prof());
  const r = mediaOffCalls(list, ['media_player.den_tv']);
  assert.ok(!r.calls.some(c => [].concat(c.data.entity_id).includes('media_player.den_tv')), 'held out');
  assert.ok(r.calls.some(c => c.service === 'media_stop' && c.data.entity_id.includes('media_player.den_speaker')), 'a speaker that can’t turn off is stopped');
  assert.match(page(m, null), /data-act="media-off"/);
});

test('Start Media: the players that aren’t active, by room with this one first; picking sends nothing', () => {
  const m = home(), list = playerOrder(m, prof()), active = new Set(['media_player.den_speaker', 'media_player.kitchen_speaker']);
  const sheet = startMediaSheet({m, p: prof({room: 'bedroom'})}, list, active);
  assert.ok(sheet.indexOf('data-id="media_player.bedroom_tv"') < sheet.indexOf('data-id="media_player.office_speaker"'), 'this display’s room first');
  assert.match(sheet, /this display’s room/);
  assert.doesNotMatch(sheet, /data-id="media_player.den_speaker"/);
  assert.deepEqual([...new Set(sheet.match(/data-act="[\w-]+"/g))], ['data-act="close-sheet"', 'data-act="mx-add"']);
});

// ── Media Favorites ──────────────────────────────────────────────────────────

const browsed = {title: 'Dinner Jazz', media_content_id: 'FV:2/7', media_content_type: 'favorite_item_id', media_class: 'playlist', can_play: true, can_expand: false, thumbnail: 'https://art.example/jazz.jpg'};
const jazz = () => favFromBrowse(browsed, {id: 'media_player.den_speaker', platform: 'sonos', entry: 'sonos_a'}, {now: T0});
const yt = () => favFromSource('YouTube', {id: 'media_player.bedroom_tv', platform: 'roku'}, {now: T0 + 1});

test('saved with the household, cleaned: no duplicates, no signed or odd artwork, separate from Home’s favorites', () => {
  const list = cleanFavs([jazz(), jazz(), yt(), {id: 'bad', kind: 'media', title: 'No id'}, {...yt(), id: 'x2', source: 'youtube'}]);
  assert.equal(list.length, 2, 'one of each');
  assert.equal(keepArt('/api/media_player_proxy/media_player.x?token=abc'), null, 'an expiring signed address isn’t kept');
  assert.equal(keepArt('javascript:alert(1)'), null);
  assert.equal(keepArt('/local/art/jazz.jpg'), '/local/art/jazz.jpg');
  const house = normalizeHousehold({mediaFavs: list});
  assert.equal(house.mediaFavs.length, 2);
  assert.deepEqual(normalizeProfile({...defaultProfile('d'), shortcuts: ['scene.movie']}).shortcuts, ['scene.movie'], 'Home’s favorites are their own list');
  assert.equal(normalizeHousehold({mediaFavs: 'nonsense'}).mediaFavs.length, 0, 'a broken saved list is dropped, not fatal');
  const many = cleanFavs(Array.from({length: 60}, (_, i) => ({...yt(), id: `y${i}`, source: `App ${i}`})));
  assert.equal(many.length, MFAV_MAX);
});

test('add, remove, rename, artwork, reorder and last players chosen: none change what it plays', () => {
  let list = favToggle([], jazz()).list;
  assert.equal(favToggle(list, jazz()).list.length, 0, '☆ again takes it off');
  list = favToggle(list, yt()).list;
  const id = list[0].id, key = favKey(list[0]);
  list = favRename(list, id, 'Supper Jazz');
  list = favSetArt(list, id, 'https://art.example/mine.jpg');
  list = favRemember(list, id, ['media_player.kitchen_speaker']);
  assert.equal(list[0].name, 'Supper Jazz');
  assert.equal(favKey(list[0]), key, 'the same item');
  assert.equal(list[0].cid, 'FV:2/7');
  assert.deepEqual(favMove(list, id, 1).map(f => f.kind), ['source', 'media']);
  assert.equal(favRename(list, id, 'Dinner Jazz')[0].name, null, 'its own name again');
});

test('where a music favorite can play: where it was saved, the same Sonos system, a library that has it; never a guess', () => {
  const m = home(), list = players(m), f = jazz();
  const t = Object.fromEntries(favTargets(f, list).map(x => [x.e.id, x]));
  assert.equal(t['media_player.den_speaker'].status, 'ok');
  assert.equal(t['media_player.kitchen_speaker'].status, 'ok', 'same config entry: one Sonos library');
  assert.equal(t['media_player.office_speaker'].status, 'check', 'another Sonos system: look in its library first');
  assert.equal(t['media_player.bedroom_tv'].status, 'no');
  assert.equal(favTargets(f, list, {'media_player.office_speaker': true}).find(x => x.e.id === 'media_player.office_speaker').status, 'ok');
  assert.equal(favTargets(f, list, {'media_player.office_speaker': false}).find(x => x.e.id === 'media_player.office_speaker').status, 'no');
  assert.ok(checkedIn(f, {children: [{can_play: true, media_content_id: 'FV:2/7'}]}));
  assert.ok(!checkedIn(f, {children: [{can_play: true, media_content_id: 'FV:2/8'}]}));
});

test('YouTube opens only where that player’s own source list names it, by that player’s own name for it', () => {
  const m = home({'media_player.den_tv': st('on', {friendly_name: 'Den TV', device_class: 'tv', supported_features: MP.source | MP.on, source_list: ['Live TV', 'Netflix']})}), t = favTargets(yt(), players(m));
  const by = Object.fromEntries(t.map(x => [x.e.id, x]));
  assert.equal(by['media_player.bedroom_tv'].status, 'ok', 'off, but its list has YouTube');
  assert.equal(by['media_player.bedroom_tv'].value, 'YouTube');
  assert.equal(by['media_player.den_tv'].status, 'no', 'an Android TV that doesn’t list it isn’t assumed to have it');
  assert.equal(by['media_player.den_speaker'].status, 'no');
  const plan = favPlan(yt(), [by['media_player.bedroom_tv']], m);
  assert.deepEqual(plan.steps[0].calls.map(c => c.service), ['turn_on', 'select_source'], 'an off TV is turned on first');
  assert.deepEqual(plan.steps[0].calls[1].data, {entity_id: 'media_player.bedroom_tv', source: 'YouTube'});
});

test('several speakers: one group where the integration groups them, one play_media; a member already grouped isn’t sent it twice', () => {
  const m = home(), f = jazz(), ok = favTargets(f, players(m)).filter(x => x.status === 'ok');
  const plan = favPlan(f, ok, m);
  assert.equal(plan.together, true);
  assert.deepEqual(plan.steps.map(s => s.calls.map(c => c.service)), [['join'], ['play_media']]);
  assert.deepEqual(plan.steps[0].calls[0].data, {entity_id: 'media_player.den_speaker', group_members: ['media_player.kitchen_speaker']});
  assert.deepEqual(plan.steps[1].calls[0].data, {entity_id: 'media_player.den_speaker', media_content_id: 'FV:2/7', media_content_type: 'favorite_item_id'});
  const g = ['media_player.den_speaker', 'media_player.kitchen_speaker'];
  const m2 = home({'media_player.den_speaker': st('playing', {friendly_name: 'Den Speaker', supported_features: SPK, media_title: 'x', group_members: g}), 'media_player.kitchen_speaker': st('playing', {friendly_name: 'Kitchen Speaker', supported_features: SPK, media_title: 'x', group_members: g})});
  const plan2 = favPlan(f, favTargets(f, players(m2)).filter(x => x.status === 'ok'), m2);
  assert.deepEqual(plan2.covered, ['media_player.kitchen_speaker']);
  assert.deepEqual(plan2.steps.map(s => s.calls.map(c => c.service)), [['play_media']]);
  // Players that can't group play it on their own, and the picker says so first.
  const m3 = home({'media_player.kitchen_speaker': st('paused', {friendly_name: 'Kitchen Speaker', supported_features: SPK & ~MP.group, media_title: 'Song B'})});
  const ok3 = favTargets(f, players(m3)).filter(x => x.status === 'ok'), plan3 = favPlan(f, ok3, m3);
  assert.equal(plan3.together, false);
  assert.equal(plan3.steps.length, 2);
  const sheet = favPlaySheet({m: m3, p: prof(), hassUrl: u => u}, {fav: f, picked: new Set(ok3.map(x => x.e.id)), checked: {}}, favTargets(f, players(m3)), plan3);
  assert.match(sheet, /each plays it on its own, not in step/);
  assert.match(sheet, /Can’t confirm[\s\S]*data-id="media_player.bedroom_tv" disabled/);
});

test('sending: a player that won’t turn on is left out of the group, and the rest still play', async () => {
  const m = home({'media_player.kitchen_speaker': st('off', {friendly_name: 'Kitchen Speaker', supported_features: SPK | MP.on})}), f = jazz();
  const picks = favTargets(f, players(m)).filter(x => ['media_player.den_speaker', 'media_player.kitchen_speaker'].includes(x.e.id));
  const sent = [], send = async (d, sv, x) => { sent.push([sv, x]); if (sv === 'turn_on') throw {message: 'Player unavailable'}; };
  const out = await favRun(favPlan(f, picks, m), send);
  assert.deepEqual(sent.map(([sv]) => sv), ['turn_on', 'play_media'], 'no join with nobody left to join');
  assert.deepEqual(out.map(r => [r.ok, r.ids]), [[false, ['media_player.kitchen_speaker']], [true, ['media_player.den_speaker']]]);
  assert.match(favResult(f, out, id => id).text, /^Playing on 1 of 2 · media_player.kitchen_speaker: Player unavailable$/);
  const lead = await favRun(favPlan(f, picks, m), async (d, sv) => { if (sv === 'play_media') throw {message: 'Not found'}; });
  assert.equal(favResult(f, lead, id => id).ok, false, 'the leader failing means nobody plays');
});

test('partial failures name who failed and keep who worked', () => {
  const f = jazz(), name = id => ({a: 'Den', b: 'Kitchen', c: 'Office'})[id];
  assert.deepEqual(favResult(f, [{ok: true, ids: ['a']}, {ok: true, ids: ['b']}], name), {ok: true, text: 'Playing Dinner Jazz on Den and Kitchen'});
  const part = favResult(f, [{ok: true, ids: ['a']}, {ok: false, ids: ['c'], error: 'Player unavailable'}], name);
  assert.equal(part.partial, true);
  assert.equal(part.text, 'Playing on 1 of 2 · Office: Player unavailable');
  assert.equal(favResult(yt(), [{ok: false, ids: ['a'], error: 'nope'}], name).text, 'Couldn’t open YouTube · nope');
});

test('the shelf, its Action Menu, and ☆ in the browser and the source list', () => {
  const m = home(), p = prof(), favs = cleanFavs([jazz(), yt()]);
  const html = renderMedia({m, p, hassUrl: u => u, now: T0, arrange: null, mediaFavs: favs});
  assert.match(html, /data-act="mx-fav" data-v="[\w-]+" aria-label="Play Dinner Jazz: choose where"/);
  assert.match(html, /data-hold="mfav:[\w-]+" data-sec="mfav"/, 'press and hold, or right-click');
  assert.match(html, /mx-badge yt/, 'YouTube has its tile');
  const menu = favMenuSheet({m, p, hassUrl: u => u}, favs[0], 0, 2);
  for (const a of ['mx-fav', 'mx-fav-rename', 'mx-fav-art', 'mx-fav-move', 'mx-fav-remove']) assert.ok(menu.includes(`data-act="${a}"`), a);
  assert.doesNotMatch(favMenuSheet({m, p: prof({locked: true}), hassUrl: u => u}, favs[0], 0, 2), /mx-fav-remove|mx-fav-rename/, 'locked: play only');
  const e = m.entities['media_player.den_speaker'];
  const b = browseSheet({m, p, hassUrl: u => u, mediaFavs: favs}, {id: e.id, via: e.id, stack: [], node: {title: 'Library', children: [browsed, {...browsed, title: 'Folder', can_play: false, can_expand: true}]}});
  assert.match(b, /data-act="mx-fav-star" data-v="0" aria-pressed="true"/, 'already a favorite');
  assert.doesNotMatch(b, /data-act="mx-fav-star" data-v="1"/, 'a folder that can’t play has no ☆');
  assert.match(b, /data-hold="mbrowse:0" data-sec="mbrowse"/);
  assert.doesNotMatch(browseSheet({m, p: prof({locked: true}), hassUrl: u => u, mediaFavs: favs}, {id: e.id, via: e.id, stack: [], node: {children: [browsed]}}), /mx-fav-star/);
  const tv = m.entities['media_player.bedroom_tv'];
  const src = mediaPickSheet(tv, 'source', {list: favs});
  assert.match(src, /off now/, 'an off Roku still lists its apps');
  assert.match(src, /data-act="mx-fav-src" data-id="media_player.bedroom_tv" data-v="YouTube" aria-pressed="true"/);
});
