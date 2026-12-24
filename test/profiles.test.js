import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProfileStore, normalizeProfile, mergeProfiles, applyPreset, canReachRoom, togglePage, PROFILE_KEY} from '../src/core/profiles.js';

const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), map: m}; };
const fakeHA = (initial = null, {fail = false} = {}) => {
  let saved = initial;
  return {
    saved: () => saved,
    sendMessagePromise: async msg => {
      if (fail) throw new Error('offline');
      if (msg.type === 'frontend/get_user_data') return {value: saved};
      if (msg.type === 'frontend/set_user_data') { assert.equal(msg.key, PROFILE_KEY); saved = structuredClone(msg.value); return null; }
      throw new Error('unexpected ' + msg.type);
    },
  };
};

test('normalize drops junk and clamps values', () => {
  const p = normalizeProfile({id: 'x', services: ['rooms', 'hack'], shortcuts: ['script.ok', 'nope', 'script.ok'], zoom: 999, pin: '12', layout: 'sideways', extra: 1});
  assert.deepEqual(p.services, ['rooms', 'covers', 'sports', 'alerts']);   // saved before Alerts, the shades page and Sports existed: switched on once
  assert.deepEqual(normalizeProfile({id: 'x', services: ['rooms'], navV: 5}).services, ['rooms']);   // after that, the display's choice stands
  assert.deepEqual(p.shortcuts, ['script.ok']);
  assert.equal('zoom' in p, false);   // dashboard scaling, removed in 3.1.1
  assert.equal('pin' in p, false);   // the PIN planned before the interface lock was never used
  assert.equal(p.layout, 'auto');
  assert.equal(p.extra, 1);   // from a newer PG Dash: kept, not used (updates.test.js)
});

test('navigation settings: return to Home, dock and primary user', () => {
  const d = normalizeProfile({id: 'a'});
  assert.equal(d.idleHome, 120);
  assert.deepEqual([d.dock, d.dockWide, d.dockPhone], ['bottom', 'left', 'bottom'], 'where each was before it could be chosen');
  assert.equal(d.person, null);
  const p = normalizeProfile({id: 'a', idleHome: '300', dock: 'top', person: 'person.sam'});
  assert.deepEqual([p.idleHome, p.dock, p.person], [300, 'top', 'person.sam']);
  assert.equal(normalizeProfile({id: 'a', idleHome: 0}).idleHome, 0);   // off
  const bad = normalizeProfile({id: 'a', idleHome: 7, dock: 'middle', dockWide: 'middle', dockPhone: 4, person: 'light.lamp'});
  assert.deepEqual([bad.idleHome, bad.dock, bad.dockWide, bad.dockPhone, bad.person], [120, 'bottom', 'left', 'bottom', null]);
  // A position chosen for upright before 2.10 says nothing about landscape or a phone: those stay where they were.
  assert.deepEqual([p.dockWide, p.dockPhone], ['left', 'bottom']);
});

test('pages can be turned off and back on in the standard order', () => {
  const p = normalizeProfile({id: 'k'});
  const kid = ['rooms', 'media', 'security', 'climate', 'weather', 'covers', 'tasks', 'vehicles', 'sports', 'announce', 'alerts'].reduce((q, s) => ({...q, services: togglePage(q, s, false)}), p);
  assert.deepEqual(kid.services, ['calendar']);
  assert.deepEqual(togglePage(kid, 'media', true), ['media', 'calendar']);
  assert.deepEqual(togglePage(kid, 'alerts', true), ['calendar', 'alerts']);
  assert.deepEqual(togglePage(kid, 'settings', false), ['calendar']);   // Settings and Home can't be turned off
  assert.deepEqual(normalizeProfile({...kid, services: kid.services}).services, ['calendar'], 'Alerts stays off after a reload');
});

test("kid's room preset: own room only, chosen services", () => {
  const p = applyPreset(normalizeProfile({id: 'k', room: 'sams_room'}), 'kid');
  assert.deepEqual(p.services, ['climate', 'weather', 'media', 'calendar', 'tasks']);
  assert.equal(canReachRoom(p, 'sams_room'), true);
  assert.equal(canReachRoom(p, 'kitchen'), false);
});

test('merge keeps the newest version of each display', () => {
  const out = mergeProfiles({a: {name: 'old', updatedAt: 1}, b: {name: 'only-local', updatedAt: 1}}, {a: {name: 'new', updatedAt: 2}, c: {name: 'only-ha', updatedAt: 1}});
  assert.deepEqual(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.name])), {a: 'new', b: 'only-local', c: 'only-ha'});
});

test('first run creates and binds a profile for this device, saved to HA and locally', async () => {
  const local = memory(), ha = fakeHA();
  const store = createProfileStore({connection: ha, local, now: () => 1000});
  await store.load();
  const p = store.current(() => 'display-test');
  assert.equal(store.deviceId(), 'display-test');
  const {synced} = await store.save({...p, room: 'kitchen'});
  assert.equal(synced, true);
  assert.equal(ha.saved().displays['display-test'].room, 'kitchen');
  assert.equal(JSON.parse(local.getItem('pg-dash:displays'))['display-test'].room, 'kitchen');
});

test('works offline from the local copy and syncs on the next load', async () => {
  const local = memory();
  const offline = createProfileStore({connection: fakeHA(null, {fail: true}), local, now: () => 5});
  await offline.load();
  const p = offline.current(() => 'kid-tablet');
  const {synced} = await offline.save({...p, room: 'sams_room'});
  assert.equal(synced, false);
  const ha = fakeHA({v: 1, displays: {}});
  const online = createProfileStore({connection: ha, local, now: () => 6});
  await online.load();
  assert.equal(ha.saved().displays['kid-tablet'].room, 'sams_room', 'pending local change reaches HA');
  assert.equal(online.current().room, 'sams_room');
});

test('hidden devices are shared by every display and survive offline edits', async () => {
  const local = memory(), ha = fakeHA({v: 1, displays: {}, household: {hidden: ['light.a'], updatedAt: 1}});
  let t = 10;
  const a = createProfileStore({connection: ha, local, now: () => t});
  await a.load();
  assert.deepEqual(a.household().hidden, ['light.a']);
  await a.setHidden('light.b', true);
  await a.setHidden('light.a', false);
  assert.deepEqual(ha.saved().household.hidden, ['light.b'], 'un-hiding works (newest edit wins, not a union)');
  const b = createProfileStore({connection: ha, local: memory(), now: () => t});
  await b.load();
  assert.deepEqual(b.household().hidden, ['light.b'], 'another tablet sees it');
});

test('aliases are per display, trimmed and validated', () => {
  const p = normalizeProfile({id: 'x', aliases: {'script.sleep': '  Bedtime ', 'bad id': 'x', 'light.a': '', 'light.b': 5}, alarm: 'sensor.tablet_next_alarm'});
  assert.deepEqual(p.aliases, {'script.sleep': 'Bedtime'});
  assert.equal(p.alarm, 'sensor.tablet_next_alarm');
  assert.equal(normalizeProfile({id: 'y', alarm: 'light.nope'}).alarm, null);
});

test('sections: order, hide and restore are per display and per section', async () => {
  const {arranged, hidePatch, orderPatch} = await import('../src/core/arrange.js');
  let p = normalizeProfile({id: 'x', homeV: 1});
  const ids = ['light.a', 'light.b', 'light.c'];
  assert.deepEqual(arranged(p, 'room:den', ids), ids);
  p = {...p, ...orderPatch(p, 'room:den', ['light.c', 'light.a'])};
  assert.deepEqual(arranged(p, 'room:den', ['light.a', 'light.b', 'light.c', 'light.new']), ['light.c', 'light.a', 'light.b', 'light.new']);
  p = {...p, ...hidePatch(p, 'room:den', 'light.a', true)};
  assert.deepEqual(arranged(p, 'room:den', ids), ['light.c', 'light.b']);
  assert.deepEqual(arranged(p, 'shortcuts-elsewhere', ids), ids, 'hidden in one section only');
  p = {...p, ...hidePatch(p, 'room:den', 'light.a', false)};
  assert.deepEqual(p.hidden, {'home-cards': ['card.chores', 'card.todo']}, 'only 3.2.0’s new Home cards, hidden until added');
  // survives a save/load round trip, and junk is dropped
  const back = normalizeProfile(JSON.parse(JSON.stringify({...p, hidden: {'room:den': ['light.b', 'bad id'], 'BAD KEY': ['light.x']}, aliases: {'area.den': 'Study'}})));
  assert.deepEqual(back.hidden, {'room:den': ['light.b']});
  assert.deepEqual(back.order, {'room:den': ['light.c', 'light.a']});
  assert.deepEqual(back.aliases, {'area.den': 'Study'});
});
