// 3.1.0, GitHub #19: a bigger Room tile does more. Wide: a chip per light that's on; Large: one per light, fan and switch.
import test from 'node:test';
import assert from 'node:assert/strict';
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {tileHtml} from '../src/ui/tiles.js';

const T0 = new Date(2026, 11, 21, 18, 0);
async function ctx() {
  const ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection), m = buildModel({states: ha.hass.states, ...reg});
  return {m, p: normalizeProfile({...defaultProfile('d'), room: 'living_room', homeStyle: 'tiles'}), states: ha.hass.states, now: T0, use24: false, arrange: null, events: [], issues: [], timers: [],
    alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: 'wide', width: 1280, height: 800}, weather: null, kioskName: null, watchCleared: {}};
}
const chips = html => [...html.matchAll(/data-act="toggle" data-id="([^"]+)" aria-pressed="(true|false)"/g)].map(x => [x[1], x[2] === 'true']);

test('Wide: a chip for each light that is on; Large: every light, fan and switch; Small: none', async () => {
  const c = await ctx(), on = id => c.m.entities[id].on;
  const wide = chips(tileHtml(c, {card: 'area.living_room', size: 'w'}, '0:0'));
  assert.ok(wide.length > 0 && wide.every(([id, pressed]) => id.startsWith('light.') && pressed && on(id)));
  const large = chips(tileHtml(c, {card: 'area.living_room', size: 'l'}, '0:0'));
  assert.ok(large.length > wide.length);
  assert.ok(large.some(([id]) => id.startsWith('fan.')), 'fans too');
  assert.ok(large.some(([, pressed]) => !pressed), 'off ones too, to turn on');
  assert.ok(large.every(([id]) => !c.m.entities[id].members), 'no light groups twice');
  assert.deepEqual(chips(tileHtml(c, {card: 'area.office', size: 's'}, '0:0')), []);
});
