// 2.3: the pages' order in the dock, set by dragging in Settings → Pages & Rooms.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {PAGES, defaultProfile, normalizeProfile, enabledPages, orderedPages, startPage, togglePage} from '../src/core/profiles.js';
import {phoneNav} from '../src/core/phone.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {SETTINGS_PAGES} from '../src/ui/settings.js';

const prof = (x = {}) => normalizeProfile({...defaultProfile('d'), ...x}), keys = l => l.map(([k]) => k), ALL = keys(PAGES);

test('the order is cleaned, and the standard one isn’t saved', () => {
  assert.deepEqual(keys(enabledPages(prof())), ALL);
  for (const v of [undefined, null, 'x', {}, [], ALL, ['nope']]) assert.deepEqual(prof({pageOrder: v}).pageOrder, [], String(v));
  assert.deepEqual(prof({pageOrder: ['media', 'x', 'media', 'alerts', 4]}).pageOrder, ['media', 'alerts', ...ALL.filter(k => k !== 'media' && k !== 'alerts')]);
});

test('pages follow it; one that is off keeps its place; Home is still where a display falls back to', () => {
  let p = prof({pageOrder: ['media', 'tasks', 'home'], services: ['media', 'tasks', 'rooms']});
  assert.deepEqual(keys(enabledPages(p)), ['media', 'tasks', 'home', 'rooms']);
  assert.equal(startPage(p), 'home');
  p = prof({...p, services: togglePage(p, 'tasks', false), defaultPage: 'tasks'});
  assert.deepEqual([keys(enabledPages(p)), startPage(p)], [['media', 'home', 'rooms'], 'home']);
  p = prof({...p, services: togglePage(p, 'tasks', true)});
  assert.deepEqual([keys(enabledPages(p)), startPage(p)], [['media', 'tasks', 'home', 'rooms'], 'tasks']);
  assert.deepEqual(keys(phoneNav(enabledPages(prof({pageOrder: ['alerts', 'tasks']}))).bar), ['alerts', 'tasks', 'home', 'rooms'], 'what a phone keeps in its bar');
});

test('Settings lists every page in order with a grip and says what it does; the order travels in an export', () => {
  const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {}});
  const page = (p, name) => SETTINGS_PAGES.navigation[2]({m, p, layout: {name}});
  const p = prof({pageOrder: ['tasks', 'home'], services: ['rooms']}), html = page(p, 'wide');
  assert.deepEqual([...html.matchAll(/data-move="page\.(\w+)"/g)].map(x => x[1]), keys(orderedPages(p)));
  assert.match(html, /Drag [\s\S]*order you want[\s\S]*keeps its place/);
  assert.match(html, /data-act="pages-reset"/);
  assert.doesNotMatch(page(prof(), 'wide'), /pages-reset/);
  assert.match(page(prof({navScroll: false}), 'phone'), /first four stay in the bar/);
  assert.match(page(prof(), 'phone'), /slide the bar to see the rest/, 'scrolling navigation, on since 2.15.6');
  assert.match(page(prof(), 'portrait'), /dock at the bottom, from left to right/);
  assert.match(page(prof(), 'wide'), /dock on the left, from top to bottom/);
  assert.match(page(prof({dockWide: 'top'}), 'wide'), /dock at the top, from left to right/);
  const next = planImport(readSettings(exportSettings(p)).file, prof(), {entity: () => true, area: () => true, device: () => true}).profile;
  assert.deepEqual(next.pageOrder, p.pageOrder);
});
