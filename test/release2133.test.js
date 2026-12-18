// 2.13.3: Security shows every camera, not just the first five.
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {buildModel} from '../src/core/model.js';
import {renderSecurity} from '../src/ui/security.js';

const render = n => {
  const states = {};
  for (let i = 1; i <= n; i++) states[`camera.cam${i}`] = {state: 'idle', attributes: {friendly_name: `Cam ${String(i).padStart(2, '0')}`}, last_changed: '2026-12-13T08:00:00Z'};
  const m = buildModel({areas: [], entities: Object.keys(states).map(entity_id => ({entity_id})), states});
  return renderSecurity({m, p: normalizeProfile({...defaultProfile('d')}), now: new Date(2026, 11, 13, 9, 0), use24: false, arrange: null, states, issues: [],
    layout: {name: 'wide'}, weather: null, hassUrl: u => u, todo: {}, alerts: {count: 0, active: [], safety: [], all: []}, cal: {month: new Date(2026, 11, 1), day: null, events: []}});
};
const tiles = html => html.split('Cam ').length - 1;

test('up to five cameras keep their layout', () => {
  for (const n of [1, 2, 3, 4, 5]) assert.match(render(n), new RegExp(`class="cams" data-n="${n}"`));
});
test('more than five cameras all show', () => {
  for (const n of [6, 7, 12]) {
    const html = render(n);
    assert.match(html, /data-n="many"/);
    assert.ok(tiles(html) >= n, `${n} cameras`);
    assert.ok(html.includes(`Cam ${String(n).padStart(2, '0')}`), 'the last one is there');
  }
});

test('a TV bridge\'s screen mirror is not a camera', async () => {
  const {buildModel} = await import('../src/core/model.js');
  const st = id => ({state: 'streaming', attributes: {friendly_name: id}});
  const states = {'camera.family_room_shield_tv_screen': st('a'), 'camera.chromecast_screen': st('b'), 'camera.front_door': st('c'), 'camera.kitchen_display_screenshot': st('d')};
  const m = buildModel({areas: [], entities: Object.keys(states).map(entity_id => ({entity_id})), states});
  assert.deepEqual(m.cameras, ['camera.front_door']);
});
