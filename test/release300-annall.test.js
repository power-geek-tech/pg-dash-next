import test from 'node:test';
import assert from 'node:assert/strict';
import {withAllPlayers, choiceTargets, readInfo} from '../src/core/announce.js';

const info = readInfo({speakers: [{entity_id: 'media_player.kitchen', name: 'Kitchen', area: 'Kitchen', area_id: 'kitchen', available: true}], defaults: {}});
const states = {
  'media_player.kitchen': {state: 'idle', attributes: {friendly_name: 'Kitchen'}},
  'media_player.den_tv': {state: 'off', attributes: {friendly_name: 'Den TV'}},
  'media_player.porch': {state: 'unavailable', attributes: {friendly_name: 'Porch'}},
  'media_player.hidden_one': {state: 'idle', attributes: {}},
  'light.x': {state: 'on', attributes: {}},
};
const reg = {entities: [{entity_id: 'media_player.den_tv', device_id: 'd1', platform: 'androidtv'}, {entity_id: 'media_player.hidden_one', hidden: true}],
  devices: [{id: 'd1', area_id: 'den'}], areas: [{area_id: 'den', name: 'Den'}]};

test('every media player is offered, not only HA-nnounce’s, in its room from its device', () => {
  const s = withAllPlayers(info, states, reg).speakers;
  assert.deepEqual(s.map(x => x.id), ['media_player.kitchen', 'media_player.den_tv', 'media_player.porch']);
  assert.equal(s[1].area, 'Den'); assert.equal(s[1].areaId, 'den'); assert.equal(s[1].extra, true); assert.equal(s[1].available, true);
  assert.equal(s[2].available, false); assert.equal(s[2].areaId, null);
});

test('Every speaker keeps to HA-nnounce’s own list; a pick can use the others', () => {
  const s = withAllPlayers(info, states, reg).speakers;
  assert.deepEqual(choiceTargets({kind: 'all'}, s, []).ids, ['media_player.kitchen']);
  assert.deepEqual(choiceTargets({kind: 'pick', ids: ['media_player.den_tv', 'media_player.porch']}, s, []).ids, ['media_player.den_tv']);
});

test('nothing extra, or no info, leaves it as it was', () => {
  assert.equal(withAllPlayers(info, {'media_player.kitchen': states['media_player.kitchen']}, reg), info);
  assert.equal(withAllPlayers(null, states, reg), null);
});
