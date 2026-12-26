// 2.15.4: room popups follow Room tiles (item 42), the full player shows the whole artwork (item 43),
// and Live view on a camera streams (item 44).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {roomSheet} from '../src/ui/sheets.js';
import {liveCameraCard} from '../src/ui/security.js';
import {CSS} from '../src/ui/styles.js';

const st = (state, attributes = {}) => ({state, attributes, last_changed: '2026-12-19T08:00:00Z', last_updated: '2026-12-19T08:00:00Z'});
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [
  {entity_id: 'light.den_lamp', area_id: 'den'}, {entity_id: 'fan.den', area_id: 'den'}, {entity_id: 'media_player.den_tv', area_id: 'den'}], states: {
  'light.den_lamp': st('on', {friendly_name: 'Den Lamp', brightness: 128}), 'fan.den': st('on', {friendly_name: 'Den Fan'}),
  'media_player.den_tv': st('playing', {friendly_name: 'Den TV', device_class: 'tv', media_title: 'News', supported_features: 16437})}});
// A display from before 3.7.0 (no deviceTiles saved): its popup still follows Room tiles: Short (item 111 keeps that look).
const ctx = p => ({m, p: normalizeProfile({...defaultProfile('d', 'den'), deviceTiles: undefined, ...p}), now: new Date(2026, 11, 19, 9), use24: false, arrange: null, events: [], states: {}, issues: [],
  alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: 'wide'}, weather: null, kioskName: null});

test('item 42: a room popup marks its tiles with the Room tiles setting', () => {
  assert.match(roomSheet(ctx({roomTiles: 'short'}), 'den'), /<div class="room-panel" data-tiles="short">/);
  for (const t of ['large', 'photos', undefined]) assert.match(roomSheet(ctx({roomTiles: t}), 'den'), /<div class="room-panel" data-tiles="large">/, String(t));
});

test('item 42: short popup tiles use the one-row tile, and outrank the panel default', () => {
  const tile = CSS.match(/\.pg \.tiles\.dt-s \.tile\{([^}]*)\}/);
  assert.ok(tile, 'the short tile rule exists');
  assert.ok(tile[1].includes('grid-template-areas'), 'icon on the left, the name beside it');
  assert.ok(CSS.indexOf(tile[0]) > CSS.indexOf('.room-panel .tile{min-height:104px}'), 'after the panel default');
});

test('item 42: with Short, even one player in the popup uses the compact row', () => {
  const players = h => (h.match(/<div class="np [^"]*/g) || []).map(s => s.includes(' multi'));
  const p = {roomPlayers: {den: ['media_player.den_tv']}};
  const short = players(roomSheet(ctx({...p, roomTiles: 'short'}), 'den')), large = players(roomSheet(ctx({...p, roomTiles: 'large'}), 'den'));
  assert.ok(short.length, 'the den shows its TV');
  assert.deepEqual(short, short.map(() => true));
  assert.deepEqual(large, large.map(() => false));
});

test('item 42: the room panel passes Short to its players', () => {
  assert.match(fs.readFileSync(new URL('../src/ui/sheets.js', import.meta.url), 'utf8'), /multi: short \|\| players\.length > 1/);
});

test('item 43: the full player fits the whole artwork in its square', () => {
  const rule = CSS.match(/\.bigplayer \.art:not\(\.ph\)\{([^}]*)\}/);
  assert.ok(rule, 'the rule exists');
  assert.match(rule[1], /center\/contain no-repeat/);
  assert.ok(CSS.indexOf(rule[0]) > CSS.indexOf('.media .art{'), 'after the Media page rule, so it wins there too');
});

test('item 44: live view asks Home Assistant for the card that streams', () => {
  const c = liveCameraCard('camera.porch');
  assert.equal(c.type, 'picture-entity');   // the plain picture card ignores camera_view and draws nothing
  assert.equal(c.entity, 'camera.porch');
  assert.equal(c.camera_view, 'live');
  assert.equal(c.show_name, false);
  assert.equal(c.show_state, false);
  assert.equal(c.tap_action.action, 'none');
  const src = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /createCardElement\(liveCameraCard\(id, /);   // 3.1.0: a tile's picture fills it
  assert.doesNotMatch(src, /type: 'picture', camera_image/);
  assert.match(CSS, /\.cam-stream>\*\{display:block;width:100%;height:100%/);
});
