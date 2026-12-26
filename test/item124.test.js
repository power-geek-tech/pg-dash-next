// Item 124: a room's camera from the room popup: one opens its live view, several a short list; a switch, on by default.
import test from 'node:test';
import assert from 'node:assert/strict';
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {roomSheet, roomCams, roomCamsSheet} from '../src/ui/sheets.js';

const T0 = new Date(2026, 11, 21, 18, 0);
async function ctx(extra = {}, layout = 'wide', edit = () => {}) {
  const house = demoHouse(T0); edit(house.states);
  const ha = mockHomeAssistant(house, {clock: () => +T0, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection), m = buildModel({states: ha.hass.states, ...reg});
  return {m, p: normalizeProfile({...defaultProfile('d'), ...extra}), states: ha.hass.states, now: T0, use24: false, arrange: null, events: [], issues: [], timers: [],
    alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: layout, width: layout === 'phone' ? 390 : 1280, height: 800}, weather: null, kioskName: null, watchCleared: {}};
}
const head = html => html.slice(0, html.indexOf('<div class="room-panel"'));

test('124: on by default and after an update; only false turns it off; exported', () => {
  assert.equal(defaultProfile('d').roomCamera, true);
  assert.equal(normalizeProfile({}).roomCamera, true);
  assert.equal(normalizeProfile({roomCamera: false}).roomCamera, false);
  const f = readSettings(exportSettings(normalizeProfile({roomCamera: false})));
  assert.equal(f.error, undefined);
  assert.equal(f.file.settings.roomCamera, false);
});

test('124: a room’s cameras are Security’s: in its area, its order, hidden and offline ones left out', async () => {
  const c = await ctx();
  assert.deepEqual(roomCams(c, c.m.rooms.front_yard), ['camera.driveway', 'camera.front_porch']);
  assert.deepEqual(roomCams(c, c.m.rooms.backyard), ['camera.backyard']);
  assert.deepEqual(roomCams(c, c.m.rooms.kitchen), []);
  const h = await ctx({hidden: {cameras: ['camera.front_porch']}, order: {}});
  assert.deepEqual(roomCams(h, h.m.rooms.front_yard), ['camera.driveway']);
  const o = await ctx({order: {cameras: ['camera.front_porch', 'camera.driveway']}});
  assert.deepEqual(roomCams(o, o.m.rooms.front_yard), ['camera.front_porch', 'camera.driveway']);
  const off = await ctx({}, 'wide', st => { st['camera.backyard'].state = 'unavailable'; });
  assert.deepEqual(roomCams(off, off.m.rooms.backyard), []);
});

test('124: the heading’s camera button, only in rooms with a camera, and not with the switch off', async () => {
  const c = await ctx();
  assert.match(head(roomSheet(c, 'backyard')), /<button class="iconbtn rs-cam" data-act="room-cam" data-room="backyard" aria-label="Camera: Backyard"/);
  assert.match(head(roomSheet(c, 'front_yard')), /aria-label="Cameras \(2\)"/);
  assert.doesNotMatch(roomSheet(c, 'kitchen'), /room-cam/);
  assert.doesNotMatch(roomSheet(await ctx({roomCamera: false}), 'backyard'), /room-cam/);
  assert.doesNotMatch(roomSheet(c, 'backyard'), /camera-stream|<img class="feed"/, 'nothing streams in the room popup');
});

test('124: on a phone, a chip at the end of the panel (Room activity is in the heading since 3.7.1)', async () => {
  const c = await ctx({}, 'phone'), h = roomSheet(c, 'front_yard');
  assert.doesNotMatch(head(h), /rs-cam/);
  assert.match(h, /<div class="rs-group rs-end-row" data-key="rs-activity"><button class="chip ghost rs-cam-row" data-act="room-cam" data-room="front_yard">.*2 cameras<\/button><\/div>/, '3.7.1: Room activity moved to the heading');
  assert.match(head(h), /rs-act" data-act="room-activity"/);
  const only = roomSheet(await ctx({roomActivity: false}, 'phone'), 'backyard');
  assert.match(only, /rs-end-row" data-key="rs-activity"><button class="chip ghost rs-cam-row"[^>]*>.*Camera<\/button>/);
  assert.doesNotMatch(roomSheet(await ctx({roomActivity: false}, 'phone'), 'kitchen'), /rs-end-row/);
});

test('124 (3.7.1): several cameras: their snapshots with names, a hold menu each, nothing streaming', async () => {
  const c = await ctx(), h = roomCamsSheet(c, 'front_yard');
  assert.match(h, /<h2>Cameras<\/h2><span>Front Yard · tap one for live video<\/span>/);
  assert.deepEqual([...h.matchAll(/data-act="room-cam-pick" data-id="([^"]+)"/g)].map(x => x[1]), ['camera.driveway', 'camera.front_porch']);
  assert.match(h, /data-hold="camera\.driveway" data-sec="cameras"/, 'Security’s camera menu on a hold');
  assert.match(h, /<img class="feed" src="[^"]+"/, 'a snapshot');
  assert.match(h, /<span class="lbl">Driveway<\/span>/);
  assert.doesNotMatch(h, /camera-stream|row-id/, 'no live video, no entity ID');
  assert.equal(roomCamsSheet(c, 'kitchen'), '');
});
