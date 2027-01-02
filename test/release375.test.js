// 3.7.5: a phone's Speakers & TVs card as compact rows (as on the Media page), and a phone that chose players while that card was hidden shows it, once.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {mediaCard} from '../src/ui/home.js';

const s = (state, attributes = {}) => ({state, attributes});
const states = {'media_player.den_speaker': s('playing', {friendly_name: 'Den Speaker', supported_features: 1 | 4 | 16384 | 4096 | 8 | 16 | 32, volume_level: .3, media_title: 'Morning Mix'})};
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: Object.keys(states).map(entity_id => ({entity_id, area_id: 'den'})), states});
const ctx = (p, name) => ({m, p, layout: {name}, now: new Date(2026, 11, 20, 9, 0), use24: false, arrange: null, events: [], states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, timers: []});
const hiddenOld = {...defaultProfile('d'), homeV: 2, os: 'android', deviceType: 'phone', room: null, roomPlayers: {'': ['media_player.den_speaker']}, hidden: {'home-cards': ['card.media', 'card.camera']}};

test('a phone that chose a player while Speakers & TVs was hidden shows the card, once', () => {
  const p = normalizeProfile(hiddenOld);
  assert.deepEqual(p.hidden['home-cards'], ['card.camera']);
  assert.equal(p.homeV, 3);
  const hiddenAgain = normalizeProfile({...p, hidden: {'home-cards': ['card.media']}});   // hidden again after that: it stays hidden
  assert.deepEqual(hiddenAgain.hidden['home-cards'], ['card.media']);
});

test('a tablet, or a phone with no players chosen, keeps the card as it was', () => {
  assert.ok(normalizeProfile({...hiddenOld, deviceType: 'tablet', layout: 'auto'}).hidden['home-cards'].includes('card.media'));
  assert.ok(normalizeProfile({...hiddenOld, roomPlayers: {}}).hidden['home-cards'].includes('card.media'));
});

test("a phone's card shows each player as the Media page's Active players row: tap for its player, hold for its menu, play/pause and volume", () => {
  const p = normalizeProfile({...defaultProfile('d'), room: null, roomPlayers: {'': ['media_player.den_speaker']}});
  const html = mediaCard(ctx(p, 'phone'));
  assert.match(html, /class="np [^"]*" data-hold="media_player\.den_speaker" data-sec="home-media"[\s\S]*data-act="player-open" data-id="media_player\.den_speaker"/);
  assert.doesNotMatch(html, /class="player /, 'no old rows anywhere');
  assert.match(html, /data-act="media" data-cmd="toggle"/);
  assert.match(html, /data-vol="media_player\.den_speaker"/);
  assert.doesNotMatch(mediaCard(ctx(p, 'portrait')), /class="player /, 'nor on wider screens');
});

test('setup asks about room photos and tile size, and with photos whether names show; each answer saves its settings', async () => {
  const {startSetup, setupSteps, setupPick} = await import('../src/core/device.js');
  const {setupPhotoPatch} = await import('../src/core/profiles.js');
  const {renderSetup} = await import('../src/ui/setup.js');
  const rooms = {den: {name: 'Den'}}, mm = {rooms, floors: [], unassignedRooms: ['den']}, p0 = defaultProfile('d');
  let s = ['android', 'tablet', 'medium', 'den', 'dark'].reduce(setupPick, {...startSetup(p0, {rooms}), deviceName: 'Den tablet', step: 'os'});
  assert.equal(s.step, 'photos');
  assert.match(renderSetup(s, {m: mm}), /Show room photos\?[\s\S]*Settings → Rooms[\s\S]*Show photos[\s\S]*No photos/);
  const yes = setupPick(s, 'yes');
  assert.deepEqual(setupSteps(yes).slice(-5), ['photos', 'tiles', 'photoNames', 'preset', 'review']);
  assert.match(renderSetup(yes, {m: mm}), /Round[\s\S]*Photo: a device/);
  assert.deepEqual(setupSteps(setupPick(s, 'no')).slice(-4), ['photos', 'tiles', 'preset', 'review'], 'no photos: no names question');
  assert.match(renderSetup(setupPick(s, 'no'), {m: mm}), /Small icons[\s\S]*Large icons/);
  const pick = (photos, tiles, photoNames) => setupPhotoPatch({photos, tiles, photoNames}, p0);
  assert.deepEqual([pick('yes', 'small', 'show').deviceTiles, pick('yes', 'large', 'show').deviceTiles, pick('no', 'small').deviceTiles, pick('no', 'large').deviceTiles], ['smallphoto', 'photo', 'small', 'large']);
  const on = pick('yes', 'small', 'hide');
  assert.deepEqual([on.roomTiles, on.tiles.roomPhoto, on.roomPopPhoto, on.photoNames], ['photos', 'photo', true, false]);
  assert.equal(pick('no', 'large').roomTiles, undefined, 'no photos leaves the room tiles alone');
  const back = setupPick({...setupPick(yes, 'large'), step: 'photos'}, 'no');
  assert.deepEqual([back.tiles, back.photoNames], [null, null], 'changing the photo answer asks the next two again');
});

test('names off hides every photo tile\'s name on the Rooms page; each room can still hide its own', async () => {
  const {roomNameShown} = await import('../src/ui/rooms.js');
  assert.equal(roomNameShown('photo', true, false), false);
  assert.equal(roomNameShown('short', true, false), true, 'only photo tiles lose their name');
  assert.equal(normalizeProfile({...defaultProfile('d'), photoNames: false}).photoNames, false);
  assert.equal(normalizeProfile(defaultProfile('d')).photoNames, true);
});
