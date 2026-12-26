// Item 120: the room's picture as a band behind the room popup's heading, a setting per display, off by default.
import test from 'node:test';
import assert from 'node:assert/strict';
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {roomSheet} from '../src/ui/sheets.js';
import {roomPicLayer} from '../src/ui/roompic.js';

const T0 = new Date(2026, 11, 21, 18, 0), HA_PIC = '/api/image/serve/abc123/original';
async function ctx(extra = {}) {
  const ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection), m = buildModel({states: ha.hass.states, ...reg});
  return {m, p: normalizeProfile({...defaultProfile('d'), ...extra}), states: ha.hass.states, now: T0, use24: false, arrange: null, events: [], issues: [], timers: [],
    alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: 'wide', width: 1280, height: 800}, weather: null, kioskName: null, watchCleared: {}};
}
const withPic = (c, rid, pic) => { c.m.rooms[rid] = {...c.m.rooms[rid], picture: pic}; return c; };
const head = html => html.slice(0, html.indexOf('<div class="room-panel"'));

test('120: off by default and on new displays; only true turns it on', () => {
  assert.equal(defaultProfile('d').roomPopPhoto, false);
  assert.equal(normalizeProfile({}).roomPopPhoto, false);
  assert.equal(normalizeProfile({roomPopPhoto: 'yes'}).roomPopPhoto, false);
  assert.equal(normalizeProfile({roomPopPhoto: true}).roomPopPhoto, true);
});

test('120: exported and read back', () => {
  const f = readSettings(exportSettings(normalizeProfile({roomPopPhoto: true})));
  assert.equal(f.error, undefined);
  assert.equal(f.file.settings.roomPopPhoto, true);
});

test('120: on, a room with a picture gets the band behind its heading only', async () => {
  const c = withPic(await ctx({roomPopPhoto: true}), 'living_room', HA_PIC), h = roomSheet(c, 'living_room');
  assert.match(head(h), /<div class="sheet-h rs-ph"><i class="tt-rph" aria-hidden="true"><img src="\/api\/image\/serve\/abc123\/512x512"/);
  assert.equal((h.match(/tt-rph/g) || []).length, 1, 'one picture, in the heading');
  assert.match(head(h), /onerror="[^"]*closest\('\.rs-ph'\)[^"]*remove\('rs-ph'\)/, 'a broken picture puts the heading back as it was');
});

test('120: no picture, or the setting off, the heading is exactly as before', async () => {
  const off = withPic(await ctx(), 'living_room', HA_PIC), none = withPic(await ctx({roomPopPhoto: true}), 'living_room', null);
  const plain = head(roomSheet(withPic(await ctx(), 'living_room', null), 'living_room'));
  assert.equal(head(roomSheet(off, 'living_room')), plain);
  assert.equal(head(roomSheet(none, 'living_room')), plain);
  assert.match(plain, /^<div class="sheet-h"><span class="iconbtn"/);
});

test('120: a picture that failed once is not asked for again', async () => {
  const c = withPic(await ctx({roomPopPhoto: true}), 'living_room', HA_PIC);
  globalThis.pgDashBadPics = new Set(['/api/image/serve/abc123/512x512']);
  try { assert.doesNotMatch(roomSheet(c, 'living_room'), /rs-ph|tt-rph/); } finally { delete globalThis.pgDashBadPics; }
});

