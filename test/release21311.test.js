// 2.13.11: Change camera in a camera's press-and-hold menu (item 25). Only that spot changes; saved per display.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile, defaultProfile} from '../src/core/profiles.js';
import {arranged, cameraSwapPatch} from '../src/core/arrange.js';
import {menuSheet} from '../src/ui/sheets.js';
import {cameraPickSheet} from '../src/ui/playerlist.js';
import {isLockedAct} from '../src/core/lock.js';

const s = (state, name) => ({state, attributes: {friendly_name: name, entity_picture: `/api/camera_proxy/x?token=a`}, last_changed: new Date().toISOString()});
const m = buildModel({areas: [], entities: [], states: {'camera.a': s('idle', 'A'), 'camera.b': s('idle', 'B'), 'camera.c': s('idle', 'C'), 'camera.d': s('idle', 'D'), 'camera.off': s('unavailable', 'Off')}});
const prof = x => normalizeProfile({...defaultProfile('d'), ...x});
const after = (p, from, to) => normalizeProfile({...p, ...cameraSwapPatch(p, m.cameras, from, to)});
const shown = p => arranged(p, 'cameras', m.cameras.filter(id => m.entities[id].available));

test('a camera that is not shown takes the spot; the one replaced is hidden, the rest untouched', () => {
  const p = prof({hidden: {cameras: ['camera.d']}, liveCameras: ['camera.b']});
  assert.deepEqual(shown(p), ['camera.a', 'camera.b', 'camera.c']);
  const q = after(p, 'camera.b', 'camera.d');
  assert.deepEqual(shown(q), ['camera.a', 'camera.d', 'camera.c']);
  assert.deepEqual(q.hidden.cameras, ['camera.b']);
  assert.ok(q.liveCameras.includes('camera.d'), 'it keeps the spot’s live view');
});

test('a camera already in another spot swaps places, and nothing is hidden', () => {
  const p = prof({});
  const q = after(p, 'camera.a', 'camera.c');
  assert.deepEqual(shown(q).slice(0, 3), ['camera.c', 'camera.b', 'camera.a']);
  assert.deepEqual(q.hidden.cameras || [], []);
});

test('choosing the same camera changes nothing', () => {
  assert.deepEqual(cameraSwapPatch(prof({}), m.cameras, 'camera.a', 'camera.a'), {});
});

test('the menu offers it on Security, and the list marks the camera there now', () => {
  const ctx = {m, p: prof({hidden: {cameras: ['camera.d']}}), issues: [], now: new Date(), arrange: null, hassUrl: u => u};
  assert.match(menuSheet(ctx, {id: 'camera.b', section: 'cameras', haName: 'B'}), /data-act="cam-change"[^>]*>[\s\S]*?Change camera/);
  const html = cameraPickSheet(ctx, 'camera.b');
  assert.match(html, /class="pick sel" data-act="cam-swap" data-id="camera.b" data-v="camera.b"[^>]*aria-pressed="true"[\s\S]*?In this spot now/);
  assert.match(html, /data-v="camera.a"[\s\S]*?swaps places with B/);
  assert.match(html, /data-v="camera.d"[\s\S]*?Not shown · takes this spot/);
  assert.match(html, /data-v="camera.off"[^>]*disabled/);
});

test('interface lock covers it', () => {
  assert.ok(isLockedAct('cam-change'));
  assert.ok(isLockedAct('cam-swap'));
});
