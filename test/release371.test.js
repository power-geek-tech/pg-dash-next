// 3.7.1: Room photo in the popup and Small device tiles by default (once for displays saved before), and a device's photo from its panel.
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {photoChips} from '../src/ui/photorows.js';
import {lightSheet, fanSheet, coverSheet} from '../src/ui/sheets.js';

const PIC = '/api/image/serve/abc123/512x512';
const ctx = (extra = {}, admin = true, house = {}) => ({p: normalizeProfile({...defaultProfile('d'), ...extra}), tilePhotos: house, admin});

test('3.7.1: new displays: the room photo on and Round tiles', () => {
  const d = normalizeProfile(defaultProfile('d'));
  assert.equal(d.roomPopPhoto, true);
  assert.equal(d.deviceTiles, 'smallphoto');
  assert.equal(d.roomsV, 1);
});

test('3.7.1: a display saved by 3.7.0 moves once, and its later choices stand', () => {
  const old = normalizeProfile({id: 'a', roomPopPhoto: false, deviceTiles: 'auto'});
  assert.equal(old.roomPopPhoto, true);
  assert.equal(old.deviceTiles, 'smallphoto');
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

test('3.7.1: the fan and shade panels carry the chips (4.1.0: a light’s are on its Action Menu’s Appearance page)', () => {
  const m = {entities: {'light.den': {id: 'light.den', kind: 'light', name: 'Den', available: true, on: false, room: 'den'}, 'fan.den': {id: 'fan.den', kind: 'fan', name: 'Fan', available: true, on: false, room: 'den'}, 'cover.den': {id: 'cover.den', kind: 'cover', name: 'Blind', available: true, state: 'closed', room: 'den'}}, rooms: {den: {id: 'den', name: 'Den'}}};
  const pics = '<i class="pics"></i>';
  assert.match(fanSheet(m.entities['fan.den'], m, 'room:den', {pics}), /<i class="pics"><\/i><\/div>/);
  assert.match(coverSheet(m.entities['cover.den'], m, 'room:den', {pics}), /<i class="pics"><\/i><\/div>/);
  assert.match(coverSheet({...m.entities['cover.den'], access: true}, m, 'room:den', {pics}), /pics/, 'a garage door too, since 3.12.1 (GitHub #60)');
});

// Round by default, Classic Home's Inside room photo, shortcut photos, and photo rows for scenes and scripts.
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import {weatherTiles, shortcutPic, insidePic} from '../src/ui/home.js';
import {menuSheet} from '../src/ui/sheets.js';
import {menuAll} from './am-pages.js';

const T0 = new Date(2026, 11, 21, 18, 0), ROOM_PIC = '/api/image/serve/room1/original';
async function home(extra = {}, admin = true) {
  const ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection), m = buildModel({states: ha.hass.states, ...reg});
  for (const R of Object.values(m.rooms)) R.picture = ROOM_PIC;
  return {m, p: normalizeProfile({...defaultProfile('d'), ...extra}), states: ha.hass.states, now: T0, use24: false, arrange: null, events: [], issues: [], timers: [],
    alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: 'wide', width: 1280, height: 800}, weather: null, kioskName: null, watchCleared: {}, admin, tilePhotos: {}};
}

test('3.7.1: Classic Home’s Inside tile shows its room’s picture with Room photos on Photo, and not on Plain', async () => {
  const on = await home({tiles: {roomPhoto: 'photo'}});
  assert.match(weatherTiles(on), /<button class="gt in gt-pic" [^>]*>\s*<i class="tt-rph" aria-hidden="true"><img src="\/api\/image\/serve\/room1\/512x512"/);
  assert.doesNotMatch(weatherTiles(await home()), /gt-pic|tt-rph/, 'Plain, the default: as before');
  const R = Object.values(on.m.rooms).find(x => x.lights?.length);
  const gray = await home({tiles: {roomPhoto: 'photo'}, roomsGray: true});
  for (const id of R.lights) gray.m.entities[id] = {...gray.m.entities[id], on: false};
  assert.match(insidePic(gray, R.id).cls, /gt-gray/);
  const noPic = await home({tiles: {roomPhoto: 'photo'}}); for (const r of Object.values(noPic.m.rooms)) r.picture = null;
  assert.doesNotMatch(weatherTiles(noPic), /gt-pic/, 'a room without a picture stays plain');
});

test('3.7.1: a shortcut’s photo follows Device tiles: round on Round, behind on Photo, none on Small or Large', async () => {
  const c = await home({tilePhotos: {'script.good_night': PIC}});
  assert.equal(shortcutPic(c, 'script.good_night').cls, ' sc-r');
  assert.match(shortcutPic(c, 'script.good_night').ic, /<i class="scph-r" aria-hidden="true"><img src="\/api\/image\/serve\/abc123\/512x512"/);
  const ph = await home({tilePhotos: {'script.good_night': PIC}, deviceTiles: 'photo', roomsV: 1});
  assert.equal(shortcutPic(ph, 'script.good_night').cls, ' sc-pic');
  for (const v of ['small', 'large']) assert.equal(shortcutPic(await home({tilePhotos: {'script.good_night': PIC}, deviceTiles: v, roomsV: 1}), 'script.good_night').cls, '', v);
  assert.equal(shortcutPic(c, 'script.movie_time').cls, '', 'no photo: its icon');
});

test('3.7.1: holding a scene or script offers a photo to admins', async () => {
  const c = await home(), id = Object.keys(c.m.entities).find(x => x.startsWith('script.'));
  assert.match(menuAll(c, {type: 'menu', id, section: 'shortcuts'}), /data-tile-photo="script\.[^"]+"/);
  assert.match(menuAll(c, {type: 'menu', id, section: 'shortcuts'}), /Shown on every display/, 'a new photo is for every display');
});

test('4.1.0: a light’s photo chips moved from its panel to its Action Menu’s Appearance page, for administrators', async () => {
  const c = await home();
  const light = Object.values(c.m.entities).find(e => e.kind === 'light' && e.room && !e.members);
  const page = menuSheet(c, {type: 'item', id: light.id, section: `room:${light.room}`, haName: light.name, sub: 'appearance'});
  assert.match(page, new RegExp(`data-tile-photo="${light.id.replace('.', '\\.')}"`), 'Add a photo is on Appearance');
  assert.doesNotMatch(menuSheet({...c, admin: false}, {type: 'item', id: light.id, section: `room:${light.room}`, haName: light.name, sub: 'appearance'}), /data-tile-photo/, 'not for everyone');
});
