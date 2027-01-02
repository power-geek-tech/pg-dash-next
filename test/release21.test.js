// 2.1: a player's full controls on Media, volume in its list, Home cards that collapse, and Home's own layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {normalizeHomeLayout, homeArrangement, homeColumns, homeAreas} from '../src/core/homelayout.js';
import {shuffleCalls, repeatCalls, nextRepeat, seekCalls, stopCalls, mediaPickCalls} from '../src/core/actions.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {renderMedia, playerSheet} from '../src/ui/media.js';
import {renderHome, homeCardSheet} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';

const ALL = 1 | 2 | 4 | 8 | 16 | 32 | 128 | 256 | 2048 | 4096 | 16384 | 32768 | 262144;
const s = (state, attributes = {}) => ({state, attributes});
const house = states => buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: Object.keys(states).map(entity_id => ({entity_id, area_id: 'den'})), states});
const song = {media_title: 'A Song', media_artist: 'A Band', media_duration: 200, media_position: 50, media_position_updated_at: new Date(0).toISOString()};
const speaker = (x = {}) => s('playing', {friendly_name: 'Speaker', supported_features: ALL, volume_level: .4, shuffle: true, repeat: 'one', source: 'TV', source_list: ['TV', 'Line-in'], ...song, ...x});
const prof = (x = {}) => normalizeProfile({...defaultProfile('d'), room: 'den', ...x});
const media = (states, sel) => renderMedia({m: house(states), p: prof(), selPlayer: sel, hassUrl: u => u, now: 0, arrange: null});
const big = html => html.split('data-key="players"')[0], list = html => html.split('data-key="players"')[1];

// 5.1: the full player lives in its popup (from the Media page's ••• → Open player, Home and the rooms); Media's large card is the redesign's.
const full = states => { const m = house(states); return playerSheet(m.entities[m.players[0]], {m, p: prof(), hassUrl: u => u, now: 0}); };
test('the full player shows every control the player has, and what each is set to', () => {
  const on = full({'media_player.a': speaker()});
  assert.match(on, /class="mode on" data-act="media-shuffle"[^>]*aria-pressed="true"[\s\S]*Shuffle on/);
  assert.match(on, /class="mode on" data-act="media-repeat"[\s\S]*m10\.8 10\.6[\s\S]*Repeat one/, 'repeat one has the 1 in its icon');
  assert.match(on, /data-seek="media_player.a" data-dur="200" style="--v:0.2500"/);
  for (const act of ['media-stop', 'media-pick-open']) assert.ok(on.includes(`data-act="${act}"`), act);
  const all = full({'media_player.a': speaker({repeat: 'all', shuffle: false})});
  assert.match(all, /class="mode " data-act="media-shuffle"[\s\S]*Shuffle off[\s\S]*class="mode on" data-act="media-repeat"[\s\S]*Repeat all/);
  const plain = full({'media_player.a': speaker({supported_features: 1 | 16384})});
  for (const x of ['media-shuffle', 'media-repeat', 'data-seek', 'media-stop', 'media-pick-open']) assert.ok(!plain.includes(x), `${x} only where it works`);
});

test('each control goes to the copy of the player that can do it', () => {
  const tv = {'media_player.tv_adb': s('playing', {friendly_name: 'TV', media_title: 'A Song', supported_features: 1 | 16384 | 4096}), 'media_player.tv': speaker({friendly_name: 'TV'})};
  const m = house(tv), e = m.entities[m.players[0]];
  assert.equal(m.players.length, 1);
  assert.deepEqual(shuffleCalls(e, false)[0], {domain: 'media_player', service: 'shuffle_set', data: {entity_id: 'media_player.tv', shuffle: false}});
  assert.equal(repeatCalls(e, 'all')[0].data.entity_id, 'media_player.tv');
  assert.deepEqual(seekCalls(e, 61.6)[0].data, {entity_id: 'media_player.tv', seek_position: 62});
  assert.equal(stopCalls(e)[0].service, 'media_stop');
  assert.deepEqual(mediaPickCalls(e, 'source', 'Line-in')[0].data, {entity_id: 'media_player.tv', source: 'Line-in'});
  assert.deepEqual(mediaPickCalls(e, 'source', 'Nope'), []);
  assert.deepEqual(['off', 'all', 'one'].map(nextRepeat), ['all', 'one', 'off']);
});

// 5.1: Active players show the volume whenever the player is on (paused too, as the approved design does); one that only steps gets − and +.
test('Active players: a slider, or − and +, while it’s on; an off player isn’t listed unless picked', () => {
  assert.match(list(media({'media_player.a': speaker()})), /class="hslider mx-range[^"]*" data-vol="media_player.a"/);
  const step = list(media({'media_player.a': speaker({supported_features: 1 | 1024, volume_level: undefined})}));
  assert.match(step, /data-act="vol-step"[^>]*data-v="down"[\s\S]*data-act="vol-step"[^>]*data-v="up"/);
  assert.doesNotMatch(step, /hslider/);
  for (const state of ['paused', 'idle']) assert.match(list(media({'media_player.a': {...speaker(), state}})), /data-vol="media_player.a"/, state);
  assert.doesNotMatch(list(media({'media_player.a': {...speaker(), state: 'off'}})), /data-vol=/);
});

const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {'person.kit': s('home', {friendly_name: 'Kit'}), 'calendar.home': s('off', {friendly_name: 'Home'}), 'lock.front': s('locked', {friendly_name: 'Front Door'})}});
const ctx = (p, name = 'wide', x = {}) => ({m, p: normalizeProfile({...defaultProfile('d'), room: 'den', ...p}), now: new Date(2026, 11, 13, 9, 0), use24: false, arrange: null, events: [], states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u,
  layout: {name}, weather: null, kioskName: null, ...x});
const issue = {key: 'lock.front', title: 'Front Door', detail: 'Unlocked', severity: 'warn'};

test('collapsed: Around the house says how many need attention, Up next keeps the people', () => {
  for (const [name, render] of [['wide', renderHome], ['phone', renderPhoneHome]]) {
    const open = render(ctx({}, name, {issues: [issue, {...issue, key: 'b'}]})), shut = render(ctx({statusOpen: false, agendaOpen: false, houseOpen: false}, name, {issues: [issue, {...issue, key: 'b'}]}));
    assert.match(open, /class="fold-n num" hidden>/);
    assert.match(shut, /class="fold-n num" aria-label="2 need attention">2</);
    assert.match(open, /Nothing on the calendar/);
    assert.doesNotMatch(shut, /Nothing on the calendar/);
    for (const h of [open, shut]) assert.match(h, /class="people"[^>]*><button/, 'people stay');
    assert.match(open, /ph-row-media/);
    assert.doesNotMatch(shut, /ph-row-media/);
    for (const t of ['Calendar', 'Around the house']) assert.match(shut, new RegExp(`aria-label="Expand ${t}"`), `${name} ${t}`);
  }
  assert.match(renderHome(ctx({statusOpen: false})), /fold-n num" hidden/, 'nothing to count, no number');
  const none = ctx({services: ['media'], agendaOpen: false});
  assert.match(renderHome(none), /a-people/);
  assert.doesNotMatch(renderHome(none), /a-agenda/, 'no calendar: no Up next');
});

test('Home’s layout is cleaned, kept per kind of screen, and drawn', () => {
  assert.deepEqual(normalizeHomeLayout({wide: [['clock', 'glance', 'agenda', 'people'], ['room'], ['status', 'shades', 'energy', 'sc']]}), {}, 'the standard one isn’t saved');
  const L = normalizeHomeLayout({wide: [['room', 'room', 'x'], [], ['clock']], phone: ['agenda'], compact: ['room'], portrait: 'no'});
  assert.deepEqual(L, {wide: [['room', 'media', 'chores', 'todo', 'shades', 'agenda', 'people'], [], ['clock', 'glance', 'status', 'camera', 'energy', 'sports', 'sc', 'hacards']], phone: ['agenda', 'energy', 'sports', 'people', 'chores', 'todo', 'glance', 'status', 'camera', 'room', 'media', 'sc', 'hacards']});
  for (const bad of [null, [], 'x', 3]) assert.deepEqual(normalizeHomeLayout(bad), {});
  assert.equal(homeColumns(L.wide), 'minmax(420px,1.5fr) minmax(300px,1fr)', 'an empty column gives its space away');
  assert.equal(homeAreas(['sc', 'agenda', 'room', 'clock']), '"sc agenda" "room room" "clock clock"');
  assert.equal(homeAreas(['sc', 'room', 'agenda']), '"sc sc" "room room" "agenda agenda"');
  const p = {homeLayout: {wide: [['sc'], ['room'], ['status', 'clock', 'agenda']], phone: ['agenda', 'sc', 'glance', 'status', 'house']}};
  const at = (h, k) => h.indexOf(k), w = renderHome(ctx(p)), ph = renderPhoneHome(ctx(p, 'phone'));
  assert.ok(at(w, 'a-sc') < at(w, 'a-room') && at(w, 'a-status') < at(w, 'a-clock'));
  assert.ok(at(ph, 'a-agenda') < at(ph, 'a-sc'));
  assert.deepEqual(homeArrangement(normalizeProfile(p), 'portrait')[0], 'clock', 'portrait keeps its own');
});

test('a card is held for its menu, arranged as blocks, and the layout travels in an export', () => {
  assert.match(renderHome(ctx({})), /a-status[^>]*data-hold="card.status"/);
  for (const name of ['compact', 'mini']) assert.doesNotMatch(renderHome(ctx({}, name)), /data-hold="card\.(?!sc|room)/, `${name} is fixed`);
  const arr = renderHome(ctx({}, 'wide', {arrange: 'home-cards'}));
  assert.deepEqual([...arr.matchAll(/data-move="card\.(\w+)"/g)].map(x => x[1]), ['clock', 'agenda', 'people', 'room', 'status', 'sc']);
  assert.match(homeCardSheet(ctx({}), 'status'), /home-arrange[\s\S]*Collapse[\s\S]*Hide/);
  const p = normalizeProfile({...defaultProfile('a'), agendaOpen: false, homeLayout: {wide: [['sc'], ['room'], ['status', 'clock', 'agenda', 'people']]}});
  const next = planImport(readSettings(exportSettings(p)).file, normalizeProfile(defaultProfile('b')), {entity: () => true, area: () => true, device: () => true}).profile;
  assert.deepEqual([next.agendaOpen, next.homeLayout], [false, p.homeLayout]);
});
