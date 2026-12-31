// 3.0.0, punch list 60: Settings tidied. Layout only: the same settings, in fewer and clearer places; nothing stored changes.
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {ha as house} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {resolveLayout} from '../src/core/layout.js';
import {renderSettings, SETTINGS_PAGES, hiddenPageOf} from '../src/ui/settings.js';

const states = {...house.states, 'sensor.den_next_alarm': {state: '2026-12-22T07:00:00Z', attributes: {device_class: 'timestamp', friendly_name: 'Den alarm'}}};
const m = buildModel({...house, states});
const tablet = {width: 1280, height: 800}, phone = {width: 412, height: 915};
const page = (section, patch = {}, size = tablet) => renderDeep({m, p: normalizeProfile({...defaultProfile('d', 'kitchen'), os: 'android', deviceType: 'tablet', deviceSize: 'medium', ...patch}), section,
  layout: resolveLayout(size), household: {hidden: []}, states, synced: true, version: '9.9.9', browser: null, find: {m, p: normalizeProfile(defaultProfile('d', 'kitchen')), states, registry: new Map()}});
const groups = html => [...html.matchAll(/<h2 class="sect-t">([^<]+)<\/h2>/g)].map(x => x[1]);

test('three groups: This display, Pages & features, Tools & support; Pages & Rooms is gone', () => {
  const html = page(null, {}, phone);
  assert.deepEqual(groups(html), ['This display', 'Pages & features', 'Tools & support']);
  assert.equal(SETTINGS_PAGES.show, undefined);
  assert.equal(SETTINGS_PAGES.navigation[0], 'Layout & Pages');
  assert.deepEqual(Object.keys(SETTINGS_PAGES).slice(0, 5), ['device', 'navigation', 'look', 'clock', 'hidden']);
  assert.deepEqual(Object.keys(SETTINGS_PAGES).slice(-3), ['find', 'backup', 'about']);
});

test('Layout & Pages has the layout, scrolling navigation, the pages and the Default Page; Rooms has the rooms and Quick Setup', () => {
  const nav = page('navigation');
  // 4.1.0: the pages are a page of their own, opened from a row between the layout and the Default page
  assert.ok(nav.indexOf('data-k="navScroll"') < nav.indexOf('data-v="pages"') && nav.indexOf('data-v="pages"') < nav.indexOf('data-set="defaultPage"'));
  assert.ok(nav.indexOf('data-set="defaultPage"') < nav.indexOf('data-section="pages"'), 'the list itself is on its page');
  const rooms = page('rooms');
  assert.match(rooms, /Rooms on this display[\s\S]*data-k="room"[\s\S]*quick-card/);
  assert.doesNotMatch(rooms, /data-v="show"/);
});

test('This Device is shorter: Animation in Appearance, the tutorial in About, Lock & IDs', () => {
  const dev = page('device');
  for (const gone of ['data-k="animations"', 'lesson-open-again', 'data-k="navScroll"', 'Touch and lock']) assert.ok(!dev.includes(gone), gone);
  assert.match(dev, /<h3>Interface<\/h3>[\s\S]*data-k="locked"/);
  assert.match(page('look'), /data-k="animations"/);
  assert.match(page('about'), /PG Dash software update[\s\S]*Support information[\s\S]*Dashboard Tutorial[\s\S]*lesson-open-again[\s\S]*Support PG Dash/);
});

test('Home Page: Cards on Home with each card’s options under it, then Around the house and Shortcuts', () => {
  const html = page('home');
  assert.match(html, /Cards on Home[\s\S]*data-id="card.clock"[\s\S]*data-set="alarm"/, 'the alarm under the Clock card');
  // 4.1.0: each on a page of its own, in that order under On Home
  assert.match(html, /<h3>On Home<\/h3>[\s\S]*data-v="cards"[\s\S]*data-v="favorites"[\s\S]*data-v="around"/);
  assert.match(html, /data-act="add-sc"[\s\S]*data-k="statusCard"[\s\S]*data-k="allSecure"/);
  // Clock's options stay with the card while it's hidden; switching it off hides only the card.
  assert.match(page('home', {hidden: {'home-cards': ['card.clock']}}), /data-id="card.clock"[^>]*aria-checked="false"/);
  // A layout with no Arrange (Mini) has no card switches, only the options that apply.
  const ph = page('home', {}, {width: 960, height: 480});
  assert.doesNotMatch(ph, /data-sec="home-cards"/);
  assert.match(ph, /<h3>On Home<\/h3>[\s\S]*data-set="alarm"/);
});

test('Security links to Around the house; Sports has no switch of its own for Home’s card', () => {
  assert.doesNotMatch(page('security'), /Around the house on Home|sec-status-link/, '4.1.0: set in Home Page only');
  const sp = page('sports');
  assert.doesNotMatch(sp, /data-id="card.sports"/);
});

test('hidden things: one row per page, opening the Hidden list; Hidden Items by page', () => {
  const hidden = {cameras: ['camera.x'], locks: ['lock.front'], teams: ['sensor.otters'], 'room:den': ['light.den_lamp'], 'home-cards': ['card.people']};
  const sec = page('security', {hidden});
  assert.match(sec, /Hidden on this page[\s\S]*2 items[\s\S]*data-act="show-hidden" data-sec="cameras,locks"[^>]*>[\s\S]*Show \(2\)/);
  assert.doesNotMatch(page('climate', {hidden}), /Hidden on this page/, 'nothing hidden there, no row');
  const all = page('hidden', {hidden});
  // 4.1.0: one row per page with something hidden, in page order, each opening that page's list
  const heads = [...all.slice(all.indexOf('data-key="hid-pages"')).split('</section>')[0].matchAll(/data-act="set-sub" data-v="(\w+)"/g)].map(x => x[1]);
  assert.deepEqual(heads, ['home', 'rooms', 'security', 'sports']);
  assert.match(all, /data-key="hid-page-security"[\s\S]*camera\.x|data-key="hid-page-security"[\s\S]*lock\.front/);
  assert.equal(hiddenPageOf('room:den'), 'rooms');
  assert.equal(hiddenPageOf('car-read:x'), 'vehicles');
  assert.equal(hiddenPageOf('something-new'), 'other');
  assert.match(page(null, {hidden}, phone), /Hidden Items<\/b><small>5 items/);
});
