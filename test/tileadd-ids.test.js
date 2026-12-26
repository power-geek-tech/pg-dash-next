// Add a card on Tiles shows each entity's ID under its name, like the other lists to choose from, unless IDs are switched off.
import test from 'node:test';
import assert from 'node:assert/strict';
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {tileAddList} from '../src/ui/tiles.js';

const T0 = new Date(2026, 11, 24, 10, 0);
async function ctxOf(x = {}) {
  const ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}}), reg = await loadRegistries(ha.hass.connection);
  return {m: buildModel({states: ha.hass.states, ...reg}), p: normalizeProfile({...defaultProfile('d'), room: 'living_room', homeStyle: 'tiles', ...x}), states: ha.hass.states, now: T0, use24: false, arrange: null,
    events: [], issues: [], timers: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, weather: null, kioskName: null, watchCleared: {}, camTick: 1};
}

test('Add a card: an entity card shows its ID under the name; other cards and IDs off show none', async () => {
  const on = tileAddList(await ctxOf(), {screen: 0, q: 'living room'});
  assert.match(on, /<small>Living Room<\/small><small class="row-id">light\.living_room_ceiling<\/small><\/span>/);
  assert.ok(!/rr~[^"]*"[^]*?<small class="row-id">rr~/.test(on), 'a room climate card has no entity ID');
  const off = tileAddList(await ctxOf({showIds: false}), {screen: 0, q: 'living room'});
  assert.ok(!off.includes('row-id'));
});
