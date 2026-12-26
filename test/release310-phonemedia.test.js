// 3.1.0, item 81: on a phone, a speaker or TV added from Add a card shows on Home (it used to be saved and never drawn).
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {hidePatch, HOME_CARDS} from '../src/core/arrange.js';
import {homeArrangement, normalizeHomeLayout} from '../src/core/homelayout.js';
import {homePlayers, homePlayersPatch} from '../src/core/players.js';
import {playerPickerSheet} from '../src/ui/player.js';
import {renderHome, hasCard, homeCardSheet} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {classicAddSheet} from '../src/ui/tiles.js';

const now = new Date(2026, 11, 23, 15, 0);
const s = (state, attributes = {}) => ({state, attributes});
const states = {
  'light.den_lamp': s('on', {friendly_name: 'Den Lamp'}),
  'media_player.den_tv': s('playing', {friendly_name: 'Den TV', device_class: 'tv', supported_features: 21437, media_title: 'A Show'}),
  'media_player.den_radio': s('paused', {friendly_name: 'Den Radio', supported_features: 21437}),
};
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: Object.keys(states).map(entity_id => ({entity_id, area_id: 'den'})), states});
const prof = (p = {}) => normalizeProfile({...defaultProfile('d'), ...p});
const ctx = (p = {}, name = 'phone') => ({m, p: prof(p), layout: {name, width: 390, height: 844}, now, use24: false, arrange: null, events: [], states, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, timers: [], household: {hidden: []}});
const picked = (p = {}) => ({...p, ...homePlayersPatch(prof(p), ['media_player.den_radio'])});

test('a phone that never chose a player looks as it did: no card, no Add box', () => {
  for (const p of [{}, {room: 'den'}]) {
    assert.equal(hasCard(ctx(p), 'media'), false, JSON.stringify(p));
    assert.doesNotMatch(renderPhoneHome(ctx(p)), /a-media|np-add/);
  }
});

test('Add a card on a phone offers a speaker or TV, and the one picked shows on Home with its controls', () => {
  assert.match(classicAddSheet(ctx(), []), /data-act="home-add"/);
  for (const p of [picked(), picked({room: 'den'})]) {
    assert.equal(hasCard(ctx(p), 'media'), true);
    const html = renderPhoneHome(ctx(p));
    assert.match(html, /class="card a-media[^"]*" data-key="media"[\s\S]*Speakers &amp; TVs[\s\S]*pl-media_player\.den_radio/);
    assert.match(html, /data-id="media_player\.den_radio"/, 'its controls');
    assert.doesNotMatch(html, /pl-media_player\.den_tv/, 'only the one chosen');
  }
});

test('it stays after a refresh: the choice is in the saved profile', () => {
  const saved = JSON.parse(JSON.stringify(prof(picked())));
  assert.match(renderPhoneHome(ctx(normalizeProfile(saved))), /a-media[\s\S]*pl-media_player\.den_radio/);
});

test('it sits below the room card, also in a phone layout saved before 3.1.0', () => {
  assert.deepEqual(homeArrangement(prof(), 'phone').slice(3, 6), ['room', 'media', 'sc']);
  const L = normalizeHomeLayout({phone: ['sc', 'room', 'glance', 'status', 'camera', 'agenda', 'energy', 'sports', 'people']});
  assert.deepEqual(L.phone.slice(0, 3), ['sc', 'room', 'media']);
});

test('a phone’s Custom Home room keeps the players in its card, as before', () => {
  const p = picked({room: null, spaces: [{id: 's1', name: 'Bedside', items: ['light.den_lamp']}]});
  assert.equal(hasCard(ctx(p), 'media'), false);
  assert.match(renderPhoneHome(ctx(p)), /data-key="room"[\s\S]*pl-media_player\.den_radio/);
});

test('hidden, the card goes; its menu doesn’t promise the room card on a phone', () => {
  const p = prof(picked());
  assert.doesNotMatch(renderPhoneHome(ctx(hidePatch(p, HOME_CARDS, 'card.media', true))), /a-media/);
  assert.doesNotMatch(homeCardSheet(ctx(picked()), 'media'), /back in the room card/);
  assert.match(homeCardSheet(ctx(picked({room: 'den'}), 'wide'), 'media'), /back in the room card/);
});

test('other layouts are unchanged', () => {
  for (const name of ['wide', 'portrait']) assert.match(renderHome(ctx({room: 'den'}, name)), /a-media/, name);
  assert.equal(hasCard(ctx({room: 'den'}, 'mini'), 'media'), false);
});

test('on a phone, automatic is none: the picker starts with nothing ticked and has no Back to automatic', () => {
  const html = playerPickerSheet(ctx({room: 'den'}), {type: 'players', mode: 'add'});
  assert.doesNotMatch(html, /class="pick sel"/);
  assert.doesNotMatch(html, /automatic/);
  assert.deepEqual(homePlayers(ctx({room: 'den'})).ids, []);
  assert.deepEqual(homePlayers(ctx({room: 'den'}, 'wide')).ids, ['media_player.den_tv'], 'other layouts keep the room’s busiest');
});
