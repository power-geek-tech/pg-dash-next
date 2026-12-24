// 2.36.0: the Home room's shades are a card of their own on Home, which arrange mode moves and hides like the others.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {normalizeHomeLayout, homeArrangement} from '../src/core/homelayout.js';
import {hidePatch, HOME_CARDS} from '../src/core/arrange.js';
import {renderHome, homeCardName, hasCard, shadesCard, homeCardSheet} from '../src/ui/home.js';

const s = (state, attributes = {}) => ({state, attributes});
const states = {
  'light.den_lamp': s('on', {friendly_name: 'Den Lamp'}),
  'cover.den_left': s('open', {friendly_name: 'Den Left Shade', device_class: 'shade', supported_features: 15, current_position: 40}),
  'cover.den_right': s('closed', {friendly_name: 'Den Right Shade', device_class: 'shade', supported_features: 15, current_position: 0}),
};
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: Object.keys(states).map(entity_id => ({entity_id, area_id: 'den'})), states});
const ctx = (p = {}, name = 'wide') => ({m, p: normalizeProfile({...defaultProfile('d'), room: 'den', ...p}), layout: {name}, now: new Date(2026, 11, 20, 9, 0), use24: false, arrange: null, events: [], states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, timers: []});
const card = html => html.split('data-key="shades"')[1]?.split('</section>')[0] || '';
const room = html => html.split('data-key="room"')[1]?.split('</section>')[0] || '';

test('the shades leave the room card for their own card, above Shortcuts', () => {
  const html = renderHome(ctx());
  assert.match(card(html), /cover\.den_left[\s\S]*cover\.den_right/);
  assert.match(card(html), /1 of 2 open/);
  assert.match(card(html), /data-act="shades-room" data-room="den" data-v="open"/);
  assert.doesNotMatch(room(html), /cover\.den_/);
  assert.match(room(html), /light\.den_lamp/);
  assert.ok(html.indexOf('a-shades') < html.indexOf('a-sc'), 'above Shortcuts');
  assert.deepEqual(homeArrangement(ctx().p, 'wide')[2], ['status', 'camera', 'shades', 'energy', 'sports', 'sc', 'hacards']);
});

test('it goes by the name the display gives the Shades page', () => {
  assert.equal(homeCardName(ctx({coversName: 'blinds'}), 'shades'), 'Blinds');
  assert.match(card(renderHome(ctx({coversName: 'drapes'}))), /<h3>Drapes<\/h3>/);
});

test('hidden, or where Home is fixed, they go back to the room card', () => {
  const p = ctx().p, hidden = ctx(hidePatch(p, HOME_CARDS, 'card.shades', true));
  assert.equal(card(renderHome(hidden)), '');
  assert.match(room(renderHome(hidden)), /cover\.den_left/);
  for (const name of ['compact', 'mini']) assert.match(renderHome(ctx({}, name)), /cover\.den_left/, name);
  assert.equal(hasCard(ctx({}, 'phone'), 'shades'), false, 'phones show no room devices on Home');
});

test('a shade hidden from the room stays hidden; a room with none has no card', () => {
  const html = renderHome(ctx({hidden: {'room:den': ['cover.den_left']}}));
  assert.doesNotMatch(html, /cover\.den_left/);
  assert.match(card(html), /cover\.den_right/);
  assert.equal(hasCard(ctx({hidden: {'room:den': ['cover.den_left', 'cover.den_right']}}), 'shades'), false);
});

test('a layout saved before puts Shades above Shortcuts wherever they were moved', () => {
  assert.deepEqual(normalizeHomeLayout({wide: [['sc', 'clock'], ['room'], ['status', 'agenda', 'people']]}).wide[0], ['shades', 'energy', 'sports', 'sc', 'clock', 'glance']);
  assert.deepEqual(normalizeHomeLayout({portrait: ['room', 'clock', 'glance', 'status', 'sc', 'agenda', 'people']}).portrait, ['room', 'media', 'clock', 'glance', 'status', 'camera', 'shades', 'sc', 'agenda', 'energy', 'sports', 'people', 'chores', 'todo', 'hacards']);
  assert.deepEqual(normalizeHomeLayout({wide: [['clock', 'glance', 'agenda', 'people'], ['room'], ['status', 'sc']]}), {}, 'the old standard one is still standard');
});

test('2.38.1: Shades collapse to their title, still saying how many are open, with Open and Close all', () => {
  assert.match(shadesCard(ctx()), /data-k="shadesOpen" data-v="false"[\s\S]*class="tiles/);
  const shut = shadesCard(ctx({shadesOpen: false}));
  assert.match(shut, /a-shades folded[\s\S]*1 of 2 open[\s\S]*data-v="open"[\s\S]*Expand /);
  assert.doesNotMatch(shut, /class="tiles/);
  assert.match(homeCardSheet(ctx(), 'shades'), /data-k="shadesOpen" data-v="false"/);
  assert.equal(normalizeProfile({...defaultProfile('a'), shadesOpen: false}).shadesOpen, false);
});
