// 2.14.1: room tiles (item 3), and the rest of 2.14.1's items as they land.
import test from 'node:test';
import assert from 'node:assert/strict';
import {roomTile} from '../src/ui/rooms.js';
import {normalizeProfile} from '../src/core/profiles.js';
import {CSS} from '../src/ui/styles.js';

test('room tiles: large until chosen; photos keep large tiles only where a room has a picture', () => {
  assert.equal(normalizeProfile({id: 'a'}).roomTiles, 'large');
  assert.equal(normalizeProfile({id: 'a', roomTiles: 'giant'}).roomTiles, 'large');
  const pic = {picture: '/api/image/serve/abc/512x512'}, none = {picture: null};
  assert.equal(roomTile({roomTiles: 'large'}, pic), 'large');
  assert.equal(roomTile({roomTiles: 'short'}, pic), 'short');
  assert.equal(roomTile({roomTiles: 'photos'}, pic), 'photo');
  assert.equal(roomTile({roomTiles: 'photos'}, none), 'short');
});

test('a photo tile spans two short rows, so a floor stays a clean rectangle', () => {
  assert.match(CSS, /\.rooms:is\(\[data-tiles=short\],\[data-tiles=photos\]\)\{grid-auto-rows:minmax\(60px,auto\)\}/);
  assert.match(CSS, /\.rc\.photo\{grid-row:span 2/);
});
