// 3.1.0, item 75: All media off on the Media page, and Exclude from All media off in a player's hold menu (profile allOffSkip).
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {mediaOffCalls, MP} from '../src/core/actions.js';
import {renderMedia} from '../src/ui/media.js';
import {menuSheet, lightSheet} from '../src/ui/sheets.js';

const s = (state, attributes = {}) => ({state, attributes});
const ALL = 21437, NO_OFF = ALL & ~MP.off;
const states = {
  'light.den_lamp': s('on', {friendly_name: 'Den Lamp'}),
  'media_player.den_tv': s('playing', {friendly_name: 'Den TV', device_class: 'tv', supported_features: ALL, media_title: 'A Show'}),
  'media_player.den_radio': s('paused', {friendly_name: 'Den Radio', supported_features: ALL}),
  'media_player.den_frame': s('on', {friendly_name: 'Den Frame', device_class: 'tv', supported_features: ALL}),
  'media_player.den_box': s('playing', {friendly_name: 'Den Box', supported_features: NO_OFF, media_title: 'Song'}),
  'media_player.den_old': s('off', {friendly_name: 'Den Old', supported_features: ALL}),
};
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: Object.keys(states).map(entity_id => ({entity_id, area_id: 'den'})), states});
const prof = (p = {}) => normalizeProfile({...defaultProfile('d'), ...p});
const ctx = (p = {}) => ({m, p: prof(p), layout: {name: 'wide', width: 1280, height: 800}, arrange: null, states, hassUrl: u => u, admin: true});
const ents = ids => ids.map(id => m.entities[id]);
const players = ents(['media_player.den_tv', 'media_player.den_radio', 'media_player.den_frame', 'media_player.den_box', 'media_player.den_old']);

test('All media off turns off what can turn off, stops what can only stop, and leaves off and held-out players alone', () => {
  let r = mediaOffCalls(players);
  assert.deepEqual(r.calls, [{domain: 'media_player', service: 'turn_off', data: {entity_id: ['media_player.den_tv', 'media_player.den_radio', 'media_player.den_frame']}},
    {domain: 'media_player', service: 'media_stop', data: {entity_id: ['media_player.den_box']}}]);
  assert.equal(r.count, 4); assert.equal(r.kept, 0);
  r = mediaOffCalls(players, ['media_player.den_frame']);
  assert.ok(!r.calls[0].data.entity_id.includes('media_player.den_frame'));
  assert.equal(r.kept, 1); assert.equal(r.count, 3);
  // No stop: paused instead; paused and no off: nothing to do.
  const pauseOnly = {...m.entities['media_player.den_box'], features: MP.pause};
  assert.deepEqual(mediaOffCalls([pauseOnly]).calls, [{domain: 'media_player', service: 'media_pause', data: {entity_id: ['media_player.den_box']}}]);
  assert.equal(mediaOffCalls([{...pauseOnly, state: 'paused'}]).count, 0);
  assert.equal(mediaOffCalls([{...m.entities['media_player.den_tv'], available: false}]).count, 0, 'not while it isn’t responding');
});

test('the Media page shows the button only while something it would switch is on', () => {
  assert.match(renderMedia(ctx()), /data-act="media-off"[^>]*>.*All media off/);
  const all = players.map(e => e.id);
  assert.doesNotMatch(renderMedia(ctx({allOffSkip: all})), /media-off/);
});

test('a player’s hold menu: Exclude from All media off, then Include in All media off; the setting is kept', () => {
  const id = 'media_player.den_frame', menu = p => menuSheet(ctx(p), {id, section: 'players', haName: 'x'});
  // 4.1.0: one switch, Include in All media off, on until it's held out.
  const sw = html => html.match(/data-act="alloff-toggle" data-id="media_player\.den_frame" role="switch" aria-checked="(true|false)"[\s\S]*?Include in All media off/)?.[1];
  assert.equal(sw(menu()), 'true');
  assert.equal(sw(menu({allOffSkip: [id]})), 'false');
  assert.deepEqual(prof({allOffSkip: [id, 'light.den_lamp', 'switch.x', 'nope']}).allOffSkip, [id, 'light.den_lamp', 'switch.x'], '3.7.1: switches can be held out too');
});

test('lights, fans and shades have Include in All off, on (4.1.0: a switch)', () => {
  const id = 'light.den_lamp';
  assert.match(menuSheet(ctx(), {id, section: 'room:den', haName: 'x'}), /data-act="alloff-toggle"[^>]*aria-checked="true"[\s\S]*?Include in All Off/);
  assert.doesNotMatch(menuSheet(ctx(), {id, section: 'room:den', haName: 'x'}), /Don’t include/);
});
