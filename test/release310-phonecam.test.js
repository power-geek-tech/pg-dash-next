// 3.1.0, item 82: holding Home's camera picture opens the camera's menu, with Hide from Home Screen (it used to do nothing).
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {cameraCard, homeCardSheet} from '../src/ui/home.js';
import {menuSheet} from '../src/ui/sheets.js';
import {menuAll} from './am-pages.js';

const s = (state, attributes = {}) => ({state, attributes});
const states = {
  'camera.porch': s('idle', {friendly_name: 'Porch', entity_picture: '/api/camera_proxy/camera.porch'}),
  'camera.yard': s('idle', {friendly_name: 'Yard', entity_picture: '/api/camera_proxy/camera.yard'}),
};
const m = buildModel({areas: [{area_id: 'out', name: 'Outside'}], entities: Object.keys(states).map(entity_id => ({entity_id, area_id: 'out'})), states});
const ctx = (p = {}, extra = {}) => ({m, p: normalizeProfile({...defaultProfile('d'), homeCamera: 'camera.porch', ...p}), layout: {name: 'phone', width: 390, height: 844}, arrange: null, states, hassUrl: u => u, camTick: 0, ...extra});
const menu = (p = {}) => menuSheet(ctx(p), {id: 'camera.porch', section: 'home-camera', haName: 'Porch'});

test('the picture holds for the camera\'s own menu, on Home only, never while arranging', () => {
  assert.match(cameraCard(ctx()), /class="cam hcam"[^>]*data-hold="camera\.porch" data-sec="home-camera"/);
  assert.doesNotMatch(cameraCard(ctx({}, {arrange: 'home-cards'})), /data-sec="home-camera"/);
});

test('its menu: watch, Live view, Change camera, Rename, and Hide from Home Screen that hides only the card', () => {
  const h = menuAll(ctx(), {id: 'camera.porch', section: 'home-camera', haName: 'Porch'});
  for (const want of ['data-act="cam-open"', 'data-act="cam-live"', 'data-act="home-cam-open"', 'data-act="rename"', 'Hide from Home Screen']) assert.ok(h.includes(want), want);
  assert.match(h, /data-act="hide-item" data-sec="home-cards" data-id="card\.camera"/);
  assert.doesNotMatch(h, /data-sec="home-camera" data-id="camera\.porch"/);   // never hides the camera from the dashboard
  assert.doesNotMatch(h, /data-act="move"/);
});

test('Interface lock: the menu keeps what the camera does and drops Hide', () => {
  const h = menu({locked: true});
  assert.match(h, /data-act="cam-open"/);
  assert.doesNotMatch(h, /Hide from Home Screen/);
});

test('the card\'s own menu says Hide from Home Screen too', () => {
  assert.match(homeCardSheet(ctx(), 'camera'), /Hide from Home Screen<span>It stays on Security/);
});
