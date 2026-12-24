// Follow-up 6: each display's default page, and the idle return to it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {resolveLayout} from '../src/core/layout.js';
import {backDepth, backStep} from '../src/core/phone.js';
import {defaultProfile, normalizeProfile, createProfileStore, enabledPages, startPage, togglePage} from '../src/core/profiles.js';
import {allSettings} from './settings-pages.js';

const settings = p => allSettings({m: buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {}}), p, layout: resolveLayout({width: 1280, height: 800}),
  household: {hidden: []}, states: {}, synced: true, version: 't', browser: null});
const menu = html => html.match(/<select class="field" data-set="defaultPage".*?<\/select>/s)[0];

test('Home stays the default for existing displays, and a bad value falls back to it', () => {
  const {defaultPage: _, ...old} = defaultProfile('d');
  assert.equal(normalizeProfile(old).defaultPage, 'home');
  for (const bad of ['settings', 'nope', 3, null]) assert.equal(normalizeProfile({id: 'd', defaultPage: bad}).defaultPage, 'home');
  assert.equal(startPage(normalizeProfile(old)), 'home');
});

test('a default page that is switched off falls back to Home, and applies again when it is back on', () => {
  let p = normalizeProfile({id: 'd', navV: 2, defaultPage: 'calendar'});
  assert.equal(startPage(p), 'calendar');
  p = normalizeProfile({...p, services: togglePage(p, 'calendar', false)});
  assert.equal(startPage(p), 'home');
  assert.equal(p.defaultPage, 'calendar');
  assert.ok(!enabledPages(p).some(([k]) => k === 'calendar'));
  assert.equal(startPage({...p, services: togglePage(p, 'calendar', true)}), 'calendar');
});

test('the page and the timeout survive a reload', async () => {
  const mem = new Map(), local = {getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v)};
  const a = createProfileStore({connection: null, local});
  await a.load();
  await a.save({...a.current(), defaultPage: 'calendar', idleHome: 30});
  const b = createProfileStore({connection: null, local});
  await b.load();
  assert.deepEqual([b.current().defaultPage, b.current().idleHome], ['calendar', 30]);
});

test('Settings lists only the pages that are on, and names the page it returns to', () => {
  const p = normalizeProfile({id: 'd', navV: 5, services: ['rooms', 'calendar'], defaultPage: 'calendar'});
  const html = settings(p);
  assert.deepEqual([...menu(html).matchAll(/value="(\w+)"/g)].map(x => x[1]), ['home', 'rooms', 'calendar']);
  assert.match(menu(html), /value="calendar" selected/);
  assert.match(html, /<b>Return to the default page<\/b><span>After 2 min without a tap, other pages go back to Calendar/);
  assert.doesNotMatch(html, /Return to Home/);
  const off = settings({...p, services: ['rooms']});
  assert.match(menu(off), /value="home" selected/);
  assert.match(off, /Calendar is off on this display, so Home opens until it’s back on/);
});

test('on a phone, back ends at the default page', () => {
  const base = 'calendar';
  assert.equal(backDepth({view: 'calendar', base}), 0);
  assert.equal(backStep({view: 'calendar', base}), null);
  assert.equal(backDepth({view: 'home', base}), 1);
  assert.equal(backStep({view: 'home', base}), 'base');
});
