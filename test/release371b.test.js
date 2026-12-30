// 3.7.1 (second round): a room's All off takes its switches but leaves appliances alone; Exclude / Include for any room device;
// Announcements' Devices / Rooms; the shortcut picker's lights on one line.
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {isAppliance, isHeldOut, heldOutIds, roomOffCalls} from '../src/core/actions.js';
import {menuSheet} from '../src/ui/sheets.js';
import {annRoomTiles} from '../src/ui/announce.js';

const sw = (id, name, extra = {}) => ({id, kind: 'switch', domain: 'switch', name, fullName: name, room: 'kitchen', on: true, available: true, state: 'on', ...extra});
const lamp = {id: 'light.kitchen_ceiling', kind: 'light', domain: 'light', name: 'Ceiling', fullName: 'Kitchen Ceiling', room: 'kitchen', on: true, available: true, state: 'on', attrs: {}};
const ents = [lamp, sw('switch.fridge_ice_maker', 'Ice Maker'), sw('switch.coffee_maker', 'Coffee Maker'), sw('switch.dishwasher_power', 'Power'),
  sw('switch.washer_power', 'Washer Power', {laundry: true}), {id: 'fan.range_hood', kind: 'fan', domain: 'fan', name: 'Range Hood', fullName: 'Range Hood', room: 'kitchen', on: true, available: true, state: 'on', attrs: {}}];
const model = {entities: Object.fromEntries(ents.map(e => [e.id, e])), rooms: {kitchen: {id: 'kitchen', name: 'Kitchen', lights: [lamp.id], fans: ['fan.range_hood'], covers: [], switches: ents.filter(e => e.kind === 'switch').map(e => e.id)}}};
const P = (x = {}) => normalizeProfile({...defaultProfile('d'), ...x});

test('the appliance rule: fridges, freezers, ice makers and kitchen appliances, by name or ID; not lights, not a range hood', () => {
  for (const n of ['Refrigerator', 'Fridge', 'Garage Freezer', 'Ice Box', 'Ice Machine', 'Icemaker', 'Cubed ice enabled', 'Dishwasher', 'Oven', 'Kegerator', 'Wine Cooler'])
    assert.ok(isAppliance(sw('switch.x', n)), n);
  assert.ok(isAppliance(model.entities['switch.dishwasher_power']), 'by its ID when its name says only Power');
  for (const n of ['Coffee Maker', 'Porch', 'Office Fan']) assert.ok(!isAppliance(sw('switch.x', n)), n);
  assert.ok(!isAppliance(model.entities['fan.range_hood']));
  assert.ok(!isAppliance({...lamp, name: 'Oven Light', fullName: 'Oven Light'}), 'a light always goes off');
});

test('a room’s All off: lights, fans and switches, but not appliances, laundry or what’s excluded; Undo turns the switches back on', () => {
  const r = roomOffCalls(model, 'kitchen', null, model.rooms.kitchen, heldOutIds(P(), model), {switches: true});
  const sws = r.calls.find(c => c.domain === 'switch');
  assert.deepEqual(sws.data.entity_id, ['switch.coffee_maker']);
  assert.equal(r.kept, 2, 'the ice maker and the dishwasher, held out');
  assert.ok(r.undo.some(c => c.domain === 'switch' && c.service === 'turn_on'));
  assert.ok(!roomOffCalls(model, 'kitchen', null, model.rooms.kitchen, [], {}).calls.some(c => c.domain === 'switch'), 'All lights off never takes switches');
  const kept = roomOffCalls(model, 'kitchen', null, model.rooms.kitchen, heldOutIds(P({allOffKeep: ['switch.fridge_ice_maker'], allOffSkip: ['switch.coffee_maker']}), model), {switches: true});
  assert.deepEqual(kept.calls.find(c => c.domain === 'switch').data.entity_id, ['switch.fridge_ice_maker'], 'an appliance put back; a switch excluded');
});

test('Exclude / Include from All off in any room device’s hold menu; an appliance starts excluded', () => {
  const ctx = p => ({m: model, p, layout: {name: 'wide'}, admin: true});
  const ice = 'switch.fridge_ice_maker', coffee = 'switch.coffee_maker';
  assert.match(menuSheet(ctx(P()), {id: ice, section: null, haName: 'x'}), /data-act="alloff-toggle"[^>]*aria-checked="false"[^>]*>[\s\S]*?Include in All off/);   // 4.1.0: a switch, off
  assert.match(menuSheet(ctx(P()), {id: ice, section: null, haName: 'x'}), /An appliance: left on by All off/);
  assert.match(menuSheet(ctx(P()), {id: coffee, section: null, haName: 'x'}), /data-act="alloff-toggle"[^>]*aria-checked="true"/);
  assert.doesNotMatch(menuSheet(ctx(P()), {id: 'switch.washer_power', section: null, haName: 'x'}), /alloff-toggle/, 'not a washer');
  assert.ok(isHeldOut(P(), model.entities[ice]));
  assert.ok(!isHeldOut(P({allOffKeep: [ice]}), model.entities[ice]));
  assert.deepEqual(P({allOffKeep: [ice, ice, 'light.x', 'nope']}).allOffKeep, [ice], 'only fans and switches, once each');
});

test('Announcements’ Rooms view: a tile per room at the Rooms page’s size, photos when chosen, ticked as a whole', () => {
  const speakers = [{id: 'media_player.k1', name: 'Kitchen 1', areaId: 'kitchen', area: 'Kitchen', available: true}, {id: 'media_player.k2', name: 'Kitchen 2', areaId: 'kitchen', area: 'Kitchen', available: true},
    {id: 'media_player.loose', name: 'Loose', areaId: '', area: '', available: true}];
  const m = {rooms: {kitchen: {id: 'kitchen', name: 'Kitchen', picture: '/pic.jpg'}}};
  const h = (p, on) => annRoomTiles({m, p: P(p)}, speakers, new Set(on));
  assert.match(h({}, []), /data-tiles="large"/);
  assert.match(h({roomTiles: 'photos'}, []), /class="rc ann-rc photo"[\s\S]*?rc-ph" style="background-image:url\('\/pic\.jpg'\)/);
  assert.match(h({roomTiles: 'short'}, []), /class="rc ann-rc short"/);
  assert.match(h({}, ['media_player.k1', 'media_player.k2']), /class="rc ann-rc lit sel"[^>]*data-act="ann-room" data-v="kitchen"[^>]*aria-checked="true"/);
  assert.match(h({}, ['media_player.k1']), /aria-checked="mixed"[\s\S]*?1 of 2 speakers/);
  assert.match(h({}, []), /<b>No area<\/b>/, 'speakers with no area share a tile');
  assert.equal(P({annView: 'rooms'}).annView, 'rooms');
  assert.equal(P({annView: 'x'}).annView, 'devices');
});

import {photoLinkPatch, roomPhotosOn} from '../src/core/profiles.js';
import {cleanTiles} from '../src/core/tileset.js';

test('room photos are one choice: Rooms’ Photos and Home’s Room photos move together, and turn on the other photos', () => {
  const on = {...P({deviceTiles: 'large', roomPopPhoto: false, roomsV: 1}), ...photoLinkPatch(P({deviceTiles: 'large'}), true)};
  assert.equal(on.roomTiles, 'photos');
  assert.equal(cleanTiles(on.tiles).roomPhoto, 'photo');
  assert.equal(on.roomPopPhoto, true);
  assert.equal(on.deviceTiles, 'smallphoto', 'device tiles and shortcuts get photos (Round)');
  assert.equal(photoLinkPatch(P({deviceTiles: 'photo'}), true).deviceTiles, 'photo', 'Photo, already chosen, stays');
  const off = photoLinkPatch(on, false);
  assert.equal(off.roomTiles, 'large');
  assert.equal(off.tiles.roomPhoto, 'plain');
  assert.ok(!('deviceTiles' in off) && !('roomPopPhoto' in off), 'turning it off leaves the rest');
});

test('a display saved before the link with either photo choice on gets the whole set once; after that its choices stand', () => {
  const old = normalizeProfile({id: 'a', roomsV: 1, roomTiles: 'photos', roomPopPhoto: false, deviceTiles: 'small'});
  assert.ok(roomPhotosOn(old));
  assert.equal(cleanTiles(old.tiles).roomPhoto, 'photo');
  assert.equal(old.roomPopPhoto, true);
  assert.equal(old.deviceTiles, 'smallphoto');
  const fromHome = normalizeProfile({id: 'b', roomsV: 1, tiles: {roomPhoto: 'photo'}});
  assert.equal(fromHome.roomTiles, 'photos', 'Home’s photo choice turns on Rooms’ too');
  const later = normalizeProfile({...old, roomPopPhoto: false});
  assert.equal(later.roomPopPhoto, false, 'once linked, a later choice stands');
  assert.equal(normalizeProfile({id: 'c', roomsV: 1, roomTiles: 'large'}).roomTiles, 'large', 'photos off: nothing changes');
});
