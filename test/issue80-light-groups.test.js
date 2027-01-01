// GitHub #80: a light group in a room whose bulbs are in no room counts as one light; with its bulbs in a room, they count instead.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel, countsAsLight} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {roomCounts} from '../src/ui/rooms.js';
import {lightsOn} from '../src/ui/house.js';

const s = (state, attributes) => ({state, attributes, last_changed: '2027-01-01T00:00:00Z'});
const states = {
  'light.fixture': s('on', {friendly_name: 'Fixture', entity_id: ['light.bulb_1', 'light.bulb_2']}),
  'light.bulb_1': s('on', {friendly_name: 'Bulb 1'}), 'light.bulb_2': s('on', {friendly_name: 'Bulb 2'}),
  'light.lamp': s('off', {friendly_name: 'Lamp'}),
};
const model = bulbArea => buildModel({areas: [{area_id: 'den', name: 'Den'}], states, config: {},
  entities: [{entity_id: 'light.fixture', area_id: 'den'}, {entity_id: 'light.lamp', area_id: 'den'},
    ...['light.bulb_1', 'light.bulb_2'].map(entity_id => ({entity_id, area_id: bulbArea}))]});
const p = normalizeProfile(defaultProfile('d'));

test('#80: a group whose bulbs are in no room counts as one light, in the room and around the house', () => {
  const m = model(null);
  assert.equal(countsAsLight(m.entities['light.fixture']), true);
  const c = roomCounts({m, p}, {...m.rooms.den, id: 'den'});
  assert.equal(c.on, 1); assert.equal(c.total, 2);
  assert.deepEqual(lightsOn(m, p).map(e => e.id), ['light.fixture']);
});

test('#80: with its bulbs in a room, the bulbs count and the group doesn’t (nothing counted twice)', () => {
  const m = model('den');
  assert.equal(countsAsLight(m.entities['light.fixture']), false);
  const c = roomCounts({m, p}, {...m.rooms.den, id: 'den'});
  assert.equal(c.on, 2); assert.equal(c.total, 3);
  assert.deepEqual(lightsOn(m, p).map(e => e.id).sort(), ['light.bulb_1', 'light.bulb_2']);
});
