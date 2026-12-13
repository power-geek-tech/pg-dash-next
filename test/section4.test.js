// Section 4: players on Home (chosen per display, surviving a copy going offline), volume by capability,
// browsing through each copy's library, and readable app names.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildModel, appName} from '../src/core/model.js';
import {volumeControl, browseSources, volumeStepCalls, muteCalls, playMediaCalls, MP} from '../src/core/actions.js';
import {normalizeProfile, MAX_HOME_PLAYERS} from '../src/core/profiles.js';
import {volumeRow} from '../src/ui/player.js';
import {homePlayers, resolvePlayer} from '../src/core/players.js';

const s = (state, attributes = {}) => ({state, attributes});
const STEP_REMOTE = MP.pause | MP.mute | MP.step | MP.play | MP.playMedia | MP.browse | MP.on | MP.off;   // an Android TV remote
const LIBRARY = MP.pause | MP.volume | MP.mute | MP.step | MP.play | MP.playMedia | MP.browse;
const house = {
  areas: [{area_id: 'den', name: 'Den'}, {area_id: 'porch', name: 'Porch'}],
  devices: [{id: 'd-box', name: 'Den Streamer', area_id: 'den'}],
  entities: [
    {entity_id: 'media_player.den_streamer', device_id: 'd-box', platform: 'androidtv_remote'},
    {entity_id: 'media_player.den_streamer_ma', device_id: 'd-box', platform: 'music_assistant'},
    {entity_id: 'media_player.den_streamer_ma_2', device_id: 'd-box', platform: 'music_assistant'},
    {entity_id: 'media_player.den_frame', area_id: 'den', platform: 'meural'},
    {entity_id: 'media_player.porch_speaker', area_id: 'porch', platform: 'sonos'},
  ],
  states: {
    'media_player.den_streamer': s('on', {friendly_name: 'Den Streamer', device_class: 'tv', supported_features: STEP_REMOTE, app_name: 'com.google.android.backdrop'}),
    'media_player.den_streamer_ma': s('idle', {friendly_name: 'Den Streamer', supported_features: LIBRARY, volume_level: 0.4}),
    'media_player.den_streamer_ma_2': s('idle', {friendly_name: 'Den Streamer', supported_features: MP.browse | MP.playMedia}),
    'media_player.den_frame': s('playing', {friendly_name: 'Den Frame', supported_features: MP.pause | MP.play | MP.browse | MP.playMedia}),
    'media_player.porch_speaker': s('paused', {friendly_name: 'Porch Speaker', supported_features: LIBRARY, volume_level: 0.25, is_volume_muted: true}),
  },
};

test('Home players: automatic until chosen, then this display’s list, resolved through any copy', () => {
  const m = buildModel(house);
  assert.deepEqual(homePlayers({m, p: {room: 'den'}}), {ids: ['media_player.den_frame'], auto: true});
  // A saved Music Assistant copy still finds the player shown for it.
  assert.equal(resolvePlayer(m, 'media_player.den_streamer_ma'), 'media_player.den_streamer');
  assert.deepEqual(homePlayers({m, p: {room: 'den', roomPlayers: {den: ['media_player.den_streamer_ma', 'media_player.porch_speaker', 'media_player.gone']}}}).ids,
    ['media_player.den_streamer', 'media_player.porch_speaker']);
  assert.deepEqual(homePlayers({m, p: {room: 'den', roomPlayers: {den: []}}}), {ids: [], auto: false});
});

test('profiles keep a clean, short list of Home players', () => {
  assert.deepEqual(normalizeProfile({}).roomPlayers, {});
  const many = ['media_player.a', 'media_player.a', 'light.x', 'media_player.b', 'media_player.c', 'media_player.d', 'media_player.e'];
  assert.deepEqual(normalizeProfile({room: 'den', roomPlayers: {den: many}}).roomPlayers.den, ['media_player.a', 'media_player.b', 'media_player.c', 'media_player.d'].slice(0, MAX_HOME_PLAYERS));
});

test('volume follows what each player supports', () => {
  const m = buildModel(house);
  assert.deepEqual(volumeControl(m.entities['media_player.den_streamer']), {kind: 'step', mute: true});
  assert.deepEqual(volumeControl(m.entities['media_player.porch_speaker']), {kind: 'level', mute: true});
  assert.deepEqual(volumeControl(m.entities['media_player.den_frame']), {kind: null, mute: false});
  // Can set a level but never reports one: no slider, and no steps (Home Assistant steps from the level).
  assert.deepEqual(volumeControl({features: MP.volume, volume: null}), {kind: null, mute: false});
  assert.match(volumeRow(m.entities['media_player.den_streamer']), /data-act="vol-step"[^>]*data-v="down"/);
  assert.match(volumeRow(m.entities['media_player.porch_speaker']), /Muted/);
  assert.doesNotMatch(volumeRow(m.entities["media_player.porch_speaker"]), /data-tap/);
  assert.match(volumeRow(m.entities['media_player.porch_speaker'], {tapSet: true}), /data-tap="1"/);
  assert.deepEqual(volumeStepCalls({id: 'media_player.x'}, true), [{domain: 'media_player', service: 'volume_up', data: {entity_id: 'media_player.x'}}]);
  assert.deepEqual(muteCalls({id: 'media_player.x'}, false), [{domain: 'media_player', service: 'volume_mute', data: {entity_id: 'media_player.x', is_volume_muted: false}}]);
});

test('browsing offers one library per integration, the visible copy first, and plays on that copy', () => {
  const m = buildModel(house);
  assert.deepEqual(browseSources(m.entities['media_player.den_streamer']), [
    {id: 'media_player.den_streamer', label: 'Apps'}, {id: 'media_player.den_streamer_ma', label: 'Music Assistant'}]);
  assert.deepEqual(browseSources(m.entities['media_player.den_frame']), [{id: 'media_player.den_frame', label: 'Canvas'}]);
  assert.deepEqual(playMediaCalls('media_player.den_streamer_ma', {media_content_id: 'library://playlist/1', media_content_type: 'playlist'}),
    [{domain: 'media_player', service: 'play_media', data: {entity_id: 'media_player.den_streamer_ma', media_content_id: 'library://playlist/1', media_content_type: 'playlist'}}]);
});

test('Android TV package ids read as app names', () => {
  assert.equal(appName('com.google.android.backdrop'), 'Screensaver');
  assert.equal(appName('com.netflix.ninja'), 'Netflix');
  assert.equal(appName('com.example.something.tv'), null);
  assert.equal(appName('Netflix'), 'Netflix');
  assert.equal(buildModel(house).entities['media_player.den_streamer'].app, 'Screensaver');
});
