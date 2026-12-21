// 2.15.0 (item 5): a Custom Home room, a card this display names and fills with devices from any room.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {normalizeSpaces, homeSpace, roomOf, spaceChoices, spaceNamePatch, spaceTogglePatch, SPACE_FILTERS} from '../src/core/spaces.js';
import {roomOffCalls} from '../src/core/actions.js';
import {isLockedAct} from '../src/core/lock.js';
import {renderHome, roomDeviceIds, homeCardSheet, homeRoomId} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {roomSheet, menuSheet} from '../src/ui/sheets.js';
import {spaceAddSheet, spaceAddList, spaceNameSheet} from '../src/ui/spaces.js';
import {renderSetup} from '../src/ui/setup.js';
import {homeRoomSheet} from '../src/ui/playerlist.js';

const st = (state, attributes = {}) => ({state, attributes});
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}, {area_id: 'yard', name: 'Yard'}], entities: [
  {entity_id: 'light.den_lamp', area_id: 'den'}, {entity_id: 'light.path', area_id: 'yard'}, {entity_id: 'lock.front', area_id: 'yard'}, {entity_id: 'cover.garage', area_id: 'yard'},
  {entity_id: 'cover.blind', area_id: 'den'}, {entity_id: 'binary_sensor.gate_door', area_id: 'yard'}, {entity_id: 'fan.den', area_id: 'den'}], states: {
  'light.den_lamp': st('on', {friendly_name: 'Den Lamp'}), 'light.path': st('off', {friendly_name: 'Path Lights'}), 'fan.den': st('on', {friendly_name: 'Den Fan'}),
  'lock.front': st('locked', {friendly_name: 'Front Door'}), 'lock.side': st('unlocked', {friendly_name: 'Side Door'}), 'lock.shed': st('unavailable', {friendly_name: 'Shed'}),
  'cover.garage': st('closed', {friendly_name: 'Garage Door', device_class: 'garage'}), 'cover.blind': st('open', {friendly_name: 'Blind', device_class: 'blind'}),
  'binary_sensor.gate_door': st('on', {friendly_name: 'Gate Door', device_class: 'door'}), 'person.kit': st('home', {friendly_name: 'Kit'})}});
const prof = o => normalizeProfile({...defaultProfile('d'), ...o});
const ctx = (p, layout = 'wide', more = {}) => ({m, p, now: new Date(2026, 11, 18, 9, 0), use24: false, arrange: null, events: [], states: {}, issues: [],
  alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: layout}, weather: null, kioskName: null, ...more});
const space = (name, items = []) => ({spaces: [{id: 's1', name, items}]});
const roomCard = html => html.match(/<section class="card roomcard[^]*?<\/section>/)?.[0] || '';

test('spaces are cleaned, default to none, and travel with an export', () => {
  assert.deepEqual(defaultProfile('d').spaces, []);
  assert.deepEqual(normalizeSpaces([{id: 's1', name: ' Garden ', items: ['light.path', 'light.path', 3]}, {id: 's1'}, {id: 'Bad id!'}, null, 'x']), [{id: 's1', name: ' Garden ', items: ['light.path']}]);
  assert.deepEqual(normalizeSpaces('x'), []);
  const p = prof(space('Garden', ['light.path']));
  const back = planImport(readSettings(JSON.stringify(exportSettings(p, {version: '2.15.0'}))), p, m);
  assert.deepEqual(back.patch?.spaces ?? back.profile?.spaces ?? p.spaces, p.spaces);
});

test('existing displays with no Home room look the same until the space has a name or a device', () => {
  for (const layout of ['wide', 'portrait', 'phone']) {
    const render = layout === 'phone' ? renderPhoneHome : renderHome;
    const before = render(ctx(prof({}), layout)), empty = render(ctx(prof(space('  ')), layout));
    assert.equal(empty, before, layout);
    assert.doesNotMatch(before, /This room/, layout);
  }
  assert.equal(homeSpace({m, p: prof(space('', ['light.gone']))}), null, 'a device that no longer exists doesn’t count');
  assert.equal(homeRoomId({m, p: prof({room: 'den', ...space('Garden', ['light.path'])})}), 'den', 'a real Home room wins; the space waits');
});

test('a named space is the room card: This room, its name, Add devices and the players', () => {
  const card = roomCard(renderHome(ctx(prof(space('Garden')))));
  assert.match(card, /<div class="eyebrow">This room<\/div><h2>Garden<\/h2>/);
  assert.match(card, /data-act="space-add"[^>]*>.*Add devices/s);
  assert.doesNotMatch(card, /Add a speaker or TV/);
  assert.doesNotMatch(renderHome(ctx(prof(space('Garden')))), /a-media/, 'with no speakers or TVs in Home Assistant, no Speakers & TVs card (2.42.0)');
  assert.match(roomCard(renderHome(ctx(prof({...space('Garden'), hidden: {'home-cards': ['card.media']}})))), /Add a speaker or TV/, 'hidden, they go back in the room card');
  assert.doesNotMatch(renderHome(ctx(prof(space('Garden')))), /Speakers &amp; TVs<\/h2>/, 'it takes the room card’s place');
  assert.match(renderHome(ctx(prof(space('Garden')))), /Around the house/, 'Around the house is still its own card');
});

test('its tiles: lights and fans work as in a room, locks ask before unlocking, contacts and garage doors never act on a tap', () => {
  const p = prof(space('Doors', ['light.path', 'fan.den', 'lock.front', 'lock.side', 'lock.shed', 'cover.garage', 'binary_sensor.gate_door']));
  const card = roomCard(renderHome(ctx(p)));
  assert.match(card, /data-tile="light.path"/);
  assert.match(card, /data-act="ask-unlock" data-id="lock.front"/, 'a locked lock asks before unlocking');
  assert.match(card, /data-act="lock" data-id="lock.side"/, 'locking needs no question');
  const shed = card.match(/<button class="tile lk[^>]*lock.shed[^]*?<\/button>/)[0];
  assert.match(shed, /data-act="state-history"/);
  assert.doesNotMatch(shed, />Locked</, 'an offline lock is never shown as locked');
  const gate = card.match(/<button class="tile op[^>]*gate_door[^]*?<\/button>/)[0];
  assert.match(gate, /data-act="state-history"/);
  assert.match(gate, />Open</);
  assert.match(card, /<button class="tile cover[^>]*data-tile="cover.garage"/, 'the garage tile only opens its panel, which asks');
  assert.doesNotMatch(card, /garage-close|ask-garage-open/);
  assert.match(card, /data-act="room-off" data-room="pg~s1"/, 'All off for the lights and fans that are on');
});

test('the virtual room: its order, hiding, All off and the room panel', () => {
  const p = prof({...space('Mix', ['lock.front', 'light.den_lamp', 'fan.den', 'binary_sensor.gate_door']), hidden: {'room:pg~s1': ['binary_sensor.gate_door']}});
  assert.deepEqual(roomDeviceIds({m, p}, 'pg~s1'), ['lock.front', 'light.den_lamp', 'fan.den'], 'the order they were added, hidden ones left out');
  const R = roomOf({m, p}, 'pg~s1');
  assert.equal(R.name, 'Mix');
  assert.equal(m.rooms['pg~s1'], undefined, 'the Rooms page and room pickers never see it');
  const off = roomOffCalls(m, 'pg~s1', roomDeviceIds({m, p}, 'pg~s1'), R);
  assert.equal(off.count, 2);
  const panel = roomSheet(ctx(p), 'pg~s1');
  assert.match(panel, /<h2>Mix<\/h2>/);
  assert.match(panel, />Locks</);
});

test('phones get the card too, only once the space is set up', () => {
  assert.doesNotMatch(renderPhoneHome(ctx(prof({}), 'phone')), /roomcard/);
  const html = renderPhoneHome(ctx(prof(space('At a glance', ['light.path'])), 'phone'));
  assert.match(html, /This room<\/div><h2>At a glance<\/h2>/);
});

test('the card’s menu: Add devices, Rename and Custom in Change Home room', () => {
  const html = homeCardSheet(ctx(prof(space('Garden'))), 'room');
  assert.match(html, /data-act="space-add"/);
  assert.match(html, /data-act="space-rename"[^>]*>.*Rename/s);
  assert.match(html, /Custom now/);
  assert.doesNotMatch(homeCardSheet(ctx(prof({room: 'den'})), 'room'), /space-add/, 'a real room has no Add devices');
  assert.match(homeRoomSheet({m, p: prof({})}), /Custom \(no single room\)[^]*Pick devices from any room/);
  assert.match(spaceNameSheet(ctx(prof(space('Garden')))), /What should this be called\?[^]*value="Garden"[^]*placeholder="Garden, Doors or At a glance"/);
  const item = menuSheet(ctx(prof(space('Garden', ['light.path']))), {type: 'item', id: 'light.path', section: 'room:pg~s1', haName: 'Path Lights'});
  assert.match(item, /data-act="space-toggle" data-id="light.path"/, 'a device can be taken off from its own menu');
});

test('Add devices: every kind from any room, by room, with kind filters and Find a Device’s search', () => {
  const groups = spaceChoices(m), ids = groups.flatMap(g => g.items.map(e => e.id));
  assert.deepEqual(groups.map(g => g.room), ['Den', 'Yard', 'No room']);
  for (const id of ['light.den_lamp', 'fan.den', 'cover.blind', 'lock.front', 'cover.garage', 'binary_sensor.gate_door']) assert.ok(ids.includes(id), id);
  assert.ok(!ids.includes('person.kit'));
  const only = k => spaceChoices(m, {kind: k}).flatMap(g => g.items.map(e => e.id));
  assert.deepEqual(only('garage'), ['cover.garage']);
  assert.deepEqual(only('cover'), ['cover.blind'], 'shades leave out the garage');
  assert.deepEqual(only('opening'), ['binary_sensor.gate_door']);
  assert.deepEqual(SPACE_FILTERS.map(f => f[0]), ['all', 'light', 'fan', 'switch', 'cover', 'lock', 'opening', 'garage']);
  const found = {groups: [{items: [{id: 'light.path'}, {id: 'person.kit'}]}]};
  assert.deepEqual(spaceChoices(m, {q: 'path', found}).flatMap(g => g.items.map(e => e.id)), ['light.path'], 'a search keeps only what can be added');
  const p = prof(space('Garden', ['light.path']));
  const sheet = spaceAddSheet(ctx(p), {q: '', kind: 'all'});
  assert.match(sheet, /data-space-search/);
  assert.match(sheet, /data-act="space-toggle" data-id="light.path"[^>]*aria-pressed="true"/);
  assert.match(spaceAddList(ctx(p), {kind: 'lock'}), /Front Door/);
});

test('patches: naming and adding make the first space; taking one off keeps the rest', () => {
  assert.deepEqual(spaceNamePatch(prof({}), '  Garden  '), {spaces: [{id: 's1', name: 'Garden', items: []}]});
  const p = prof(space('Garden', ['light.path']));
  assert.deepEqual(spaceTogglePatch(p, 'lock.front').spaces[0].items, ['light.path', 'lock.front']);
  assert.deepEqual(spaceTogglePatch(p, 'light.path').spaces[0].items, []);
  for (const act of ['space-add', 'space-toggle', 'space-rename', 'space-name-save']) assert.ok(isLockedAct(act), act);
});

test('setup: None is now Custom, and choosing it asks for a name', () => {
  const s = {step: 'room', os: 'computer', deviceType: 'pc', deviceSize: 'pc-medium', room: undefined};
  const html = renderSetup(s, {m});
  assert.match(html, /Custom \(no single room\)<\/b><small>Pick devices from any room/);
  assert.doesNotMatch(html, /data-setup-space/);
  assert.match(renderSetup({...s, room: ''}, {m}), /What should this be called\?[^]*data-setup-space/);
});
