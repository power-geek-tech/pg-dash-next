// 2.13.10: each camera's live view or snapshot, in Settings → Security too, and a clearer label on the card (item 24).
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile, defaultProfile} from '../src/core/profiles.js';
import {renderSecurity} from '../src/ui/security.js';
import {allSettings} from './settings-pages.js';

const s = (state, attributes) => ({state, attributes, last_changed: new Date().toISOString()});
const m = buildModel({areas: [], entities: [], states: {
  'camera.yard': s('idle', {friendly_name: 'Yard', entity_picture: '/api/camera_proxy/camera.yard?token=a'}),
  'camera.drive': s('idle', {friendly_name: 'Drive', entity_picture: '/api/camera_proxy/camera.drive?token=b'}),
}});
const prof = x => normalizeProfile({...defaultProfile('d'), ...x});
const settings = p => allSettings({m, p, layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: {}, synced: true, version: 't', browser: null});
const card = p => settings(p).match(/data-key="cameras-card"[\s\S]*?<\/section>/)?.[0] || '';

test('Settings → Security lists each camera with a Live view switch', () => {
  const html = card(prof({liveCameras: ['camera.yard']}));
  assert.match(html, /1 of 2 in live view/);
  assert.match(html, /data-act="cam-live" data-id="camera.yard"[^>]*role="switch" aria-checked="true"/);
  assert.match(html, /data-act="cam-live" data-id="camera.drive"[^>]*role="switch" aria-checked="false"/);
});

test('a hidden camera is left out; with no cameras there is no card', () => {
  assert.doesNotMatch(card(prof({hidden: {cameras: ['camera.drive']}})), /camera.drive/);
  const none = buildModel({areas: [], entities: [], states: {}});
  assert.doesNotMatch(allSettings({m: none, p: prof({}), layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: {}, synced: true, version: 't', browser: null}), /cameras-card/);
});

test('the card says which it is: LIVE with a dot, or Snapshot and its time', () => {
  const html = renderSecurity({m, p: prof({liveCameras: ['camera.yard']}), issues: [], now: new Date(2026, 11, 18, 18, 38), arrange: null, hassUrl: u => u, camTick: 1});
  assert.match(html, /<span class="ts live"><i><\/i>LIVE<\/span>/);
  assert.match(html, /<span class="ts">Snapshot · 6:38 PM<\/span>/);
  assert.match(html, /Snapshot · tap for live video/);
});
