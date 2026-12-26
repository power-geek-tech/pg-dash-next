// 3.7.1: Room photo in the popup and Small device tiles by default (once for displays saved before), and a device's photo from its panel.
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {photoChips} from '../src/ui/photorows.js';
import {lightSheet, fanSheet, coverSheet} from '../src/ui/sheets.js';

const PIC = '/api/image/serve/abc123/512x512';
const ctx = (extra = {}, admin = true, house = {}) => ({p: normalizeProfile({...defaultProfile('d'), ...extra}), tilePhotos: house, admin});

test('3.7.1: new displays: the room photo on and Small tiles', () => {
  const d = normalizeProfile(defaultProfile('d'));
  assert.equal(d.roomPopPhoto, true);
  assert.equal(d.deviceTiles, 'small');
  assert.equal(d.roomsV, 1);
});

test('3.7.1: a display saved by 3.7.0 moves once, and its later choices stand', () => {
  const old = normalizeProfile({id: 'a', roomPopPhoto: false, deviceTiles: 'auto'});
  assert.equal(old.roomPopPhoto, true);
  assert.equal(old.deviceTiles, 'small');
  const again = normalizeProfile({...old, roomPopPhoto: false, deviceTiles: 'large'});
  assert.equal(again.roomPopPhoto, false);
  assert.equal(again.deviceTiles, 'large');
  assert.equal(normalizeProfile({id: 'a', deviceTiles: 'photo'}).deviceTiles, 'photo', 'Photo, chosen for photos, stays');
});

test('3.7.1: photo chips for admins: Add, then Change, Show on every display and Remove', () => {
  assert.match(photoChips(ctx(), 'light.den'), /<label class="chip ghost pic-chip"><input type="file" accept="image\/\*" data-tile-photo="light.den" hidden>.*Add a photo<\/label>$/);
  const h = photoChips(ctx({tilePhotos: {'light.den': PIC}}), 'light.den');
  assert.match(h, /Change photo/);
  assert.match(h, /data-act="tile-photo-every" data-id="light.den" aria-pressed="false">.*Show on every display/);
  assert.match(h, /data-act="tile-photo-off" data-id="light.den">.*Remove photo/);
  assert.match(photoChips(ctx({}, true, {'light.den': PIC}), 'light.den'), /aria-pressed="true">.*On every display/);
  assert.equal(photoChips(ctx({}, false), 'light.den'), '', 'not an admin: Home Assistant wouldn’t take the upload');
  assert.equal(photoChips(ctx({locked: true}), 'light.den'), '', 'Interface lock');
  assert.equal(photoChips(ctx(), 'sensor.den'), '');
});

test('3.7.1: the light, fan and shade panels carry the chips', () => {
  const m = {entities: {'light.den': {id: 'light.den', kind: 'light', name: 'Den', available: true, on: false, room: 'den'}, 'fan.den': {id: 'fan.den', kind: 'fan', name: 'Fan', available: true, on: false, room: 'den'}, 'cover.den': {id: 'cover.den', kind: 'cover', name: 'Blind', available: true, state: 'closed', room: 'den'}}, rooms: {den: {id: 'den', name: 'Den'}}};
  const pics = '<i class="pics"></i>';
  assert.match(lightSheet(m.entities['light.den'], m, 'room:den', {pics}), /<i class="pics"><\/i><\/div>/);
  assert.match(fanSheet(m.entities['fan.den'], m, 'room:den', {pics}), /<i class="pics"><\/i><\/div>/);
  assert.match(coverSheet(m.entities['cover.den'], m, 'room:den', {pics}), /<i class="pics"><\/i><\/div>/);
  assert.doesNotMatch(coverSheet({...m.entities['cover.den'], access: true}, m, 'room:den', {pics}), /pics/, 'not a garage door');
});
