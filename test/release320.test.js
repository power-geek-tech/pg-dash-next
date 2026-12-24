// 3.2.0: items 94 to 99 of the punch list.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ringCall, ringPhase, RING_SCRIPT, RING_WAIT_MS} from '../src/core/ringdevice.js';
import {ringBlock} from '../src/ui/person.js';

const css = readFileSync(new URL('../src/ui/styles.js', import.meta.url), 'utf8');

test('94: a ring starts through script.turn_on, so Home Assistant answers once it is ringing', () => {
  const [d, s, data] = ringCall({service: 'mobile_app_x', platform: 'android'}, 'Sam');
  assert.equal(`${d}.${s}`, 'script.turn_on');
  assert.equal(data.entity_id, RING_SCRIPT);
  assert.equal(data.variables.action, 'ring');
  assert.deepEqual(ringCall({service: 'mobile_app_x'}, '', 'stop').slice(0, 2), ['script', 'pg_dash_find_device'], 'Stop stays the quick direct call');
  assert.ok(RING_WAIT_MS >= 10000);
});

test('94: spinner while asking, then Now ringing', () => {
  assert.equal(ringPhase({mobile_app_x: {calling: true}}, 'mobile_app_x', {}), 'calling');
  const x = {id: 'person.mia', name: 'Mia Rivera'}, phone = {service: 'mobile_app_mias_phone', name: 'Mia’s Phone', platform: 'android'};
  const base = {can: true, admin: false, own: true, list: [phone], pick: phone, ready: true};
  const calling = ringBlock(x, {...base, phase: 'calling'});
  assert.match(calling, /class="ring-spin"/);
  assert.match(calling, /aria-busy="true"/);
  assert.doesNotMatch(calling, /data-act="ring-go"/, 'no second ring while the first is asked');
  assert.match(ringBlock(x, {...base, phase: 'ringing'}), /Now ringing Mia’s Phone/);
});

test('94: the spinner only turns (transform) and stops under reduced motion', () => {
  assert.match(css, /@keyframes ringspin\{to\{transform:rotate\(360deg\)\}\}/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.ring-spin\{animation:none/);
});

import {playersByRoom} from '../src/ui/media.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';

test('95: group by room is on for new and existing displays, and can be turned off', () => {
  assert.equal(defaultProfile('x').mediaByRoom, true);
  const old = normalizeProfile({...defaultProfile('x')});
  delete old.mediaByRoom;
  assert.equal(normalizeProfile(old).mediaByRoom, true, 'a display saved before 3.2.0 gets it on');
  assert.equal(normalizeProfile({...defaultProfile('x'), mediaByRoom: false}).mediaByRoom, false);
});

test('95: players under their rooms, in the list’s order, no room last', () => {
  const m = {rooms: {den: {name: 'Den'}, kitchen: {name: 'Kitchen'}}, floors: [], unassignedRooms: ['kitchen', 'den'], entities: {}};
  const p = {...defaultProfile('x')};
  const list = [{id: 'a', room: 'kitchen'}, {id: 'b', room: null}, {id: 'c', room: 'den'}, {id: 'd', room: 'kitchen'}];
  const g = playersByRoom(m, p, list);
  assert.deepEqual(g.map(([id, , es]) => [id, es.map(e => e.id)]), [['kitchen', ['a', 'd']], ['den', ['c']], ['none', ['b']]], 'the Rooms page’s order');
  assert.equal(g.at(-1)[1], 'No room');
  assert.equal(playersByRoom(m, p, [{id: 'b', room: null}]), null, 'nothing to group');
});

import {photoDoor} from '../src/ui/rooms.js';

test('96: a photo tile shows an open door, not the room icon; nothing while closed', () => {
  assert.equal(photoDoor({doorsOpen: 0}), '');
  const one = photoDoor({doorsOpen: 1, doorOut: false});
  assert.match(one, /rc-door warn/);
  assert.match(one, /aria-label="Door open"/);
  assert.doesNotMatch(one, /<i class="num">/);
  const two = photoDoor({doorsOpen: 2, doorOut: true});
  assert.match(two, /rc-door bad/, 'an outside door is red');
  assert.match(two, /<i class="num">2<\/i>/);
  assert.match(readFileSync(new URL('../src/ui/rooms.js', import.meta.url), 'utf8'), /tile === 'photo' \? photoDoor\(c\) : `<span class="ric">/);
});

import {personRingDevices} from '../src/core/ringdevice.js';

test('97: a person’s popup lists only their own phones, never a watch, never someone else’s by a shared name', () => {
  const states = {
    'person.bert': {attributes: {device_trackers: ['device_tracker.pixel_8_2', 'device_tracker.berts_watch']}},
    'person.robin': {attributes: {device_trackers: ['device_tracker.pixel_8']}},
    'person.kim': {attributes: {device_trackers: ['device_tracker.router_kim']}},
  };
  const registry = new Map([
    ['device_tracker.pixel_8', {platform: 'mobile_app', device_id: 'r'}], ['device_tracker.pixel_8_2', {platform: 'mobile_app', device_id: 'b'}],
    ['device_tracker.berts_watch', {platform: 'mobile_app', device_id: 'w'}], ['device_tracker.router_kim', {platform: 'unifi'}],
  ]);
  const devices = [{id: 'r', name: 'Pixel 8'}, {id: 'b', name: 'Pixel 8', name_by_user: 'Bert’s Phone'}, {id: 'w', name: 'Bert’s Watch', model: 'Pixel Watch 3'}];
  const services = {notify: {mobile_app_pixel_8: {}, mobile_app_pixel_8_2: {}, mobile_app_berts_watch: {}}};
  const env = {states, registry, devices, services};
  assert.deepEqual(personRingDevices('person.bert', env).map(d => d.service), ['mobile_app_pixel_8_2'], 'not Robin’s phone, and not the watch');
  assert.deepEqual(personRingDevices('person.robin', env).map(d => d.service), ['mobile_app_pixel_8']);
  assert.deepEqual(personRingDevices('person.kim', env), [], 'no app phone: nothing, not every phone in the house');
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /allRingDevices\(/, 'the popup no longer falls back to every phone');
});

import {cardById, cardExists} from '../src/core/cardreg.js';
import {TILE_VIEWS, tileHtml} from '../src/ui/tiles.js';

test('98: the Announcements tile: offered with HA-nnounce and the page on, groups recall, Announce opens the page', () => {
  const c = cardById('announce'), p = {...defaultProfile('x')}, m = {entities: {}, rooms: {}, people: []};
  assert.equal(c.sizes, 'swl');
  assert.equal(cardExists('announce', {m, p, annInstalled: false}), false, 'not without HA-nnounce');
  assert.equal(cardExists('announce', {m, p: {...p, services: p.services.filter(s => s !== 'announce')}, annInstalled: true}), false, 'not with the page off');
  assert.equal(cardExists('announce', {m, p, annInstalled: true}), true);
  const annSets = [{id: 'g1', name: 'Downstairs', ids: ['media_player.a', 'media_player.b']}, {id: 'g2', name: 'Kids', ids: ['media_player.c']}];
  const w = TILE_VIEWS.announce({m, p: {...p, announceLast: {kind: 'pick', ids: ['media_player.b', 'media_player.a']}}, annSets}, 'announce', 'w');
  assert.match(w.body, /data-act="ann-group" data-id="g1" aria-pressed="true"/, 'the group whose speakers are picked is lit');
  assert.match(w.body, /data-act="ann-group" data-id="g2" aria-pressed="false"/);
  assert.match(w.body, /data-act="nav" data-v="announce"/);
  assert.match(w.label, /Downstairs/);
  const s = TILE_VIEWS.announce({m, p, annSets: []}, 'announce', 's');
  assert.match(s.body, /Choose speakers/);
  assert.match(TILE_VIEWS.announce({m, p, annSets: []}, 'announce', 'w').body, /Save a speaker group/);
});

test('99: a Find tile rings that person’s phone, or one phone of theirs, and stops at a second tap', () => {
  const x = {id: 'person.mia', name: 'Mia Rivera', home: true}, phone = {service: 'mobile_app_mia', name: 'Mia’s Phone'}, tab = {service: 'mobile_app_tab', name: 'Mia’s Tablet'};
  const info = (phase = null, svc) => ({can: true, ready: true, list: [phone, tab], pick: svc === tab.service ? tab : phone, phase});
  const ctx = (phase, cards) => ({m: {people: [x], entities: {}, rooms: {}}, p: {...defaultProfile('x')}, hassUrl: u => u, ringFor: (id, svc) => info(phase, svc), cards});
  const c = cardById('find');
  assert.deepEqual(c.items(ctx()).map(i => i.id), ['find~person.mia', 'find~person.mia~mobile_app_mia', 'find~person.mia~mobile_app_tab']);
  assert.equal(cardExists('find~person.mia~mobile_app_tab', ctx()), true);
  assert.equal(cardExists('find~person.gone', ctx()), false);
  assert.match(TILE_VIEWS.find(ctx(), 'find~person.mia', 'w').body, /Find Mia/);
  assert.match(TILE_VIEWS.find(ctx(), 'find~person.mia~mobile_app_tab', 's').body, /Ring Mia’s Tablet/);
  assert.match(TILE_VIEWS.find(ctx('calling'), 'find~person.mia', 'w').body, /ring-spin/);
  assert.match(TILE_VIEWS.find(ctx('ringing'), 'find~person.mia', 'w').cls, /on/);
  const idx = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(idx, /case 'ring-go': return this\._ring\(id, false, el\.dataset\.v \|\| null\);/);
});

test('99: Today’s chores tile and a wide person tile', () => {
  assert.equal(cardById('chores').sizes, 'wl');
  assert.equal(cardById('person').sizes, 'sw');
  const p = {...defaultProfile('x')}, m = {entities: {'todo.chores': {id: 'todo.chores', name: 'Chores', kind: 'todo', features: 4}}, rooms: {}, people: [], todos: ['todo.chores']};
  const v = TILE_VIEWS.chores({m, p, states: {}, now: new Date(), todo: {'todo.chores': []}}, 'chores', 'w');
  assert.match(v.body, /Today’s chores/);
  const w = TILE_VIEWS.person({m: {people: [{id: 'person.mia', name: 'Mia', where: 'School', changed: Date.now(), battery: 80}]}, p, hassUrl: u => u, use24: true}, 'person.mia', 'w');
  assert.match(w.body, /School/);
  assert.match(w.body, /Since /);
  assert.match(w.body, /Phone 80%/);
});

import {buildModel} from '../src/core/model.js';

test('95 follow-up: a speaker or TV can be moved to another room on this display', () => {
  const ha = {states: {'media_player.den_tv': {state: 'off', attributes: {friendly_name: 'Den TV'}}}, areas: [{area_id: 'den', name: 'Den'}, {area_id: 'kitchen', name: 'Kitchen'}],
    entities: [{entity_id: 'media_player.den_tv', area_id: 'den'}], devices: []};
  assert.equal(buildModel(ha).entities['media_player.den_tv'].room, 'den');
  assert.equal(buildModel(ha, {placed: {'media_player.den_tv': 'kitchen'}}).entities['media_player.den_tv'].room, 'kitchen');
  assert.deepEqual(normalizeProfile({...defaultProfile('x'), placed: {'media_player.den_tv': 'kitchen'}}).placed, {'media_player.den_tv': 'kitchen'}, 'kept when saved');
  assert.match(readFileSync(new URL('../src/ui/sheets.js', import.meta.url), 'utf8'), /id\.startsWith\('media_player\.'\)\) \? row\('place-open'/);
});

import {normalizeHomeLayout, homeArrangement} from '../src/core/homelayout.js';
import {findSheet} from '../src/ui/family.js';

test('99 Classic: Today’s chores and a to-do list start hidden everywhere, below Family (wide: below Speakers & TVs)', () => {
  assert.deepEqual(defaultProfile('x').hidden['home-cards'], ['card.camera', 'card.chores', 'card.todo']);
  const old = normalizeProfile({id: 'o', homeV: 1, hidden: {'home-cards': ['card.sc']}});
  assert.deepEqual(old.hidden['home-cards'], ['card.sc', 'card.chores', 'card.todo'], 'a display from before 3.2.0 gets them hidden, once');
  const shown = normalizeProfile({...old, hidden: {'home-cards': []}});
  assert.deepEqual(shown.hidden['home-cards'] || [], [], 'after that, its choice stands');
  assert.deepEqual(homeArrangement(defaultProfile('x'), 'wide')[1], ['room', 'media', 'chores', 'todo']);
  assert.deepEqual(normalizeHomeLayout({portrait: ['people', 'clock']}).portrait.slice(2, 5), ['people', 'chores', 'todo']);
});

test('99 Classic: the Family card’s Find opens every person this login may ring', () => {
  const x = {id: 'person.mia', name: 'Mia Rivera'}, y = {id: 'person.leo', name: 'Leo Rivera'}, phone = {service: 'mobile_app_mia', name: 'Mia’s Phone', platform: 'android'};
  const ringFor = id => (id === 'person.mia' ? {can: true, ready: true, own: true, list: [phone], pick: phone, phase: null} : {can: true, ready: true, own: true, list: [], pick: null});
  const html = findSheet({m: {people: [x, y]}, ringFor, hassUrl: u => u});
  assert.match(html, /Mia Rivera[\s\S]*data-act="ring-go" data-id="person.mia"/);
  assert.doesNotMatch(html, /Leo Rivera/, 'no phone, not listed');
  assert.match(readFileSync(new URL('../src/ui/home.js', import.meta.url), 'utf8'), /data-act="ring-find-open"/);
});

import {comingsFrom, comingsText, comingsMessage} from '../src/core/comings.js';

test('99: who came and went, from the people’s history, newest first, skipping drop-outs', () => {
  const r = {'person.mia': [{s: 'home', lu: 100}, {s: 'not_home', lu: 200}, {s: 'unavailable', lu: 250}, {s: 'not_home', lu: 260}, {s: 'School', lu: 300}, {s: 'home', lu: 400}],
    'person.leo': [{s: 'Work', lu: 50}, {s: 'not_home', lu: 350}]};
  const c = comingsFrom(r, ['person.mia', 'person.leo']);
  assert.deepEqual(c.map(x => [x.id, x.kind, x.where, x.at]), [['person.mia', 'home', 'Home', 400e3], ['person.mia', 'zone', 'School', 300e3], ['person.mia', 'left', '', 200e3]], 'Work → away is no trip of its own');
  assert.equal(comingsText(c[1]), 'got to School');
  assert.equal(comingsMessage(['person.mia'], 864e5).no_attributes, true);
});

test('99: quick add, message, today for one person, and the Large Family tile with Find', () => {
  const x = {id: 'person.mia', name: 'Mia Rivera', home: true, where: 'Home'}, phone = {service: 'mobile_app_mia', name: 'Mia’s Phone'};
  const ringFor = () => ({can: true, ready: true, list: [phone], pick: phone, phase: null});
  const m = {people: [x], entities: {'todo.shop': {id: 'todo.shop', name: 'Groceries', kind: 'todo', features: 1}}, rooms: {}, todos: ['todo.shop']};
  const ctx = {m, p: {...defaultProfile('x')}, hassUrl: u => u, ringFor, todo: {'todo.shop': [{uid: 'a', summary: 'Milk', status: 'needs_action'}]}, now: new Date(), states: {}, events: [], calPeople: {}};
  assert.deepEqual(cardById('quickadd').items(ctx).map(i => i.id), ['add~todo.shop']);
  assert.match(TILE_VIEWS.quickadd(ctx, 'add~todo.shop', 'w').body, /<form class="tadd tt-qa-f" data-fam-add="todo.shop">/);
  assert.match(tileHtml(ctx, {card: 'add~todo.shop', size: 'w'}, '0:0'), /data-act="tile-focus"/, 'a tap never leaves the page while typing');
  const msg = TILE_VIEWS.message({...ctx, msg: {to: ['person.mia']}}, 'message', 'w').body;
  assert.match(msg, /data-act="msg-to" data-id="person.mia" aria-pressed="true"/);
  assert.match(msg, /data-msg-form/);
  assert.match(TILE_VIEWS.today(ctx, 'today~person.mia', 'w').body, /Nothing for Mia today/);
  const big = TILE_VIEWS.people(ctx, 'people', 'l').body;
  assert.match(big, /data-act="ring-go" data-id="person.mia"/);
  assert.equal(cardById('people').sizes, 'swl');
});
