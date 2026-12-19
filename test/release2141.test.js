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

import {playerRow} from '../src/ui/player.js';
import {playerSheet} from '../src/ui/media.js';
import {MP} from '../src/core/actions.js';

const tv = (over = {}) => ({id: 'media_player.den_tv', name: 'Den TV', kind: 'media', room: 'den', available: true, state: 'playing', features: MP.off | MP.on | MP.play | MP.pause, title: 'A Show', group: [], ctl: {play: {features: MP.play | MP.pause}}, ...over});
const pctx = e => ({hassUrl: u => u, now: new Date(), m: {rooms: {den: {name: 'Den'}}, entities: {[e.id]: e}, players: [e.id], offlinePlayers: [], playerOf: {}}, p: {locked: false}});

test('item 33: a player that is on and can turn off has a power button; off, offline or unable, none', () => {
  const on = tv();
  assert.match(playerRow(on, pctx(on)), /data-act="mpower" data-id="media_player\.den_tv" data-v="off"/);
  for (const e of [tv({state: 'off'}), tv({available: false}), tv({features: MP.play | MP.pause})]) assert.doesNotMatch(playerRow(e, pctx(e)), /data-v="off"/);
});

test('item 33: the art and words open the full player for that one device; the buttons do not, nor when arranging', () => {
  const e = tv(), row = playerRow(e, pctx(e));
  assert.equal(row.match(/data-act="player-open" data-id="media_player\.den_tv"/g).length, 2);
  assert.doesNotMatch(row.match(/<div class="ctl">[\s\S]*$/)[0], /player-open/);
  assert.doesNotMatch(playerRow(e, pctx(e), {badge: '<i></i>'}), /player-open/);
  assert.match(playerSheet(e, pctx(e)), /<h2>Den TV<\/h2>[\s\S]*class="bigplayer sheet-player" data-key="sp-media_player\.den_tv"/);
});
