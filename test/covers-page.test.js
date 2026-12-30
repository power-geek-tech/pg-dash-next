// 2.27: the shades page (named by each display), the swipe direction, shades on Home by themselves, and hiding Home's Add a speaker or TV box.
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile, orderedPages, pageEntry} from '../src/core/profiles.js';
import {fromDisplayRegistry} from '../src/core/hass.js';
import {whereIs} from '../src/core/finder.js';
import {isLockedHold} from '../src/core/lock.js';
import {renderCovers, shadeRooms} from '../src/ui/covers.js';
import {roomDeviceIds, roomSection, addBoxSheet} from '../src/ui/home.js';
import {renderSettings} from '../src/ui/settings.js';
import {demoHouse} from '../demo/house.js';

const house = () => { const h = demoHouse(new Date(2026, 4, 12, 9, 41)); return {states: h.states, areas: h.areas, floors: h.floors, devices: h.devices, entities: fromDisplayRegistry(h.display)}; };
const ha = house(), m = buildModel(ha);
const ctxOf = (o = {}) => { const c = {m, p: normalizeProfile({id: 'c', ...o}), states: ha.states, registry: new Map(ha.entities.map(e => [e.entity_id, e])), devices: ha.devices, areas: ha.areas, layout: {name: 'wide', width: 1280, height: 800}, household: {hidden: []}, synced: true, browser: null, kiosk: true, hassUrl: u => u, weather: null, issues: [], now: new Date(2026, 4, 12, 9, 45)}; c.find = c; return c; };

test('the page takes the name the display picks, and the navigation follows', () => {
  assert.deepEqual(pageEntry('covers', normalizeProfile({id: 'a'})), ['covers', 'Shades', 'shade']);
  for (const [k, n, ic] of [['blinds', 'Blinds', 'blinds'], ['covers', 'Covers', 'covers'], ['drapes', 'Drapes', 'drapes']]) {
    const p = normalizeProfile({id: 'a', coversName: k});
    assert.deepEqual(orderedPages(p).find(([id]) => id === 'covers'), ['covers', n, ic]);
    assert.match(renderCovers(ctxOf({coversName: k})), new RegExp(`<h1>${n}</h1>`));
  }
  assert.equal(normalizeProfile({id: 'a', coversName: 'awnings'}).coversName, 'shades');
  assert.ok(normalizeProfile({id: 'a', services: ['rooms'], navV: 3}).services.includes('covers'), 'on once for displays saved before it');
  assert.ok(!normalizeProfile({id: 'a', services: ['rooms'], navV: 5}).services.includes('covers'), 'after that, their choice stands');
  assert.equal(m.shades, 4, 'a garage door isn’t a shade (the two shutters are, 183)');
});

test('every shade by room, with Open and Close; the garage stays on Security', () => {
  const html = renderCovers(ctxOf());
  assert.match(html, /data-tile="cover.living_room_shades"/);
  assert.match(html, /data-tile="cover.office_blinds"/);
  assert.doesNotMatch(html, /cover.garage_door/);
  assert.match(html, /data-act="shades-room" data-room="office" data-v="open"/);
  assert.match(html, /drag right to open/);
  assert.match(renderCovers(ctxOf({coverSwipe: 'updown'})), /drag up to open, down to close/);
  const hidden = ctxOf({hidden: {'room:office': ['cover.office_blinds']}});
  assert.ok(!shadeRooms(hidden).some(r => r.rid === 'office'), 'hidden on Home is hidden here too, as a light is');
});

test('shades come onto Home by themselves, and Find a Device says where they are', () => {
  const c = ctxOf();
  assert.ok(roomDeviceIds(c, 'office').includes('cover.office_blinds'));
  assert.ok(!roomDeviceIds(c, 'garage').includes('cover.garage_door'));
  assert.equal(whereIs(c, 'cover.office_blinds').state, 'on');
  assert.equal(whereIs(ctxOf({hidden: {'room:office': ['cover.office_blinds']}}), 'cover.office_blinds').state, 'off');
});

test('Settings: the page’s name and the swipe direction', () => {
  const html = renderDeep({...ctxOf({coversName: 'drapes'}), section: 'covers', version: '9.9.9'});
  for (const k of ['shades', 'blinds', 'covers', 'drapes']) assert.match(html, new RegExp(`data-k="coversName" data-v="${k}"`));
  assert.match(html, /data-k="coversName" data-v="drapes" aria-pressed="true"/);
  assert.match(html, /data-k="coverSwipe" data-v="updown"/);
  assert.equal(normalizeProfile({id: 'a', coverSwipe: 'sideways'}).coverSwipe, 'across');
});

test('Home’s Add a speaker or TV box can be held and hidden', () => {
  const room = 'dining_room';   // lights, and no speaker or TV
  const shown = roomSection(ctxOf({room}));
  assert.match(shown, /data-hold="addbox.media"/);
  assert.ok(isLockedHold('addbox.media'), 'not with the interface locked');
  assert.match(addBoxSheet(), /data-act="media-add-hide"/);
  const gone = roomSection(ctxOf({room, mediaAdd: false}));
  assert.doesNotMatch(gone, /np-add/);
  assert.match(gone, /roomcard a-room no-media/);
  assert.match(renderDeep({...ctxOf({room, mediaAdd: false}), section: 'home', version: '9.9.9'}), /data-k="mediaAdd" data-v="true"/);
});
