// Punch list 51 and 52: syncing never sends an old copy of the chosen display back, the list tells old copies apart, and Stop syncing brings back what a device had.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProfileStore, normalizeProfile, defaultProfile, mergeProfiles} from '../src/core/profiles.js';
import {syncChoices, agoWords} from '../src/core/device.js';

/** One Home Assistant account; each device has storage of its own. `push` is what a subscription would hear. */
function house() {
  let saved = null;
  const subs = [];
  const connection = {
    sendMessagePromise: async m => (m.type === 'frontend/get_user_data' ? {value: structuredClone(saved)} : (saved = structuredClone(m.value), subs.forEach(f => f({value: structuredClone(saved)})), null)),
    subscribeMessage: async (f, m) => { assert.equal(m.type, 'frontend/subscribe_user_data'); subs.push(f); return () => {}; },
  };
  const disk = () => { const m = new Map(); return {m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k)}; };
  return {connection, disk, remote: () => saved};
}
let clock = 1000;
const now = () => ++clock;
const device = async (h, local = h.disk()) => { const s = createProfileStore({connection: h.connection, local, now}); await s.load(); return s; };

test('51: syncing to a display from an old copy leaves its newer settings alone', async () => {
  const h = house();
  const a = await device(h), id = a.current().id;
  await a.save({...a.current(), name: 'MacOS', os: 'computer', deviceType: 'computer', deviceSize: 'medium', accent: 'blue', seen: 'mac'});
  const b = await device(h);   // the tablet loads now and keeps this copy, with no subscription to hear later changes
  b.current();
  await a.save({...a.current(), accent: 'mint', pageOrder: ['security', 'home']});   // the Mac changes later
  assert.ok(await b.link(id, {os: 'android', deviceType: 'tablet', deviceSize: 'medium', seen: 'tab', deviceName: 'Tablet'}));
  const kept = h.remote().displays[id];
  assert.equal(kept.accent, 'mint', 'the Mac’s newer accent stays');
  assert.deepEqual(kept.pageOrder.slice(0, 2), ['security', 'home']);
  assert.ok(Object.values(kept.devices).some(e => e.name === 'Tablet'), 'the tablet is one of its devices');
  assert.equal(b.current().accent, 'mint', 'the tablet shows the display as it is now');
  await a.load();
  assert.equal(a.current().accent, 'mint', 'and the Mac keeps it after reloading');
});

test('51: Stop syncing brings back what a device had before it synced from Settings', async () => {
  const h = house();
  const a = await device(h), id = a.current().id;
  await a.save({...a.current(), name: 'MacOS', os: 'computer', deviceType: 'computer', deviceSize: 'medium', accent: 'blue'});
  const b = await device(h), mine = {...b.current(), name: 'Tablet', os: 'android', deviceType: 'tablet', deviceSize: 'medium', accent: 'red', pageOrder: ['media']};
  await b.save(mine);
  await b.link(id, {os: 'android', deviceType: 'tablet', deviceSize: 'medium'}, b.current());
  assert.equal(b.current().accent, 'blue');
  const back = await b.unlink();
  assert.equal(back.accent, 'red', 'its own accent is back');
  assert.equal(back.pageOrder[0], 'media');
  assert.notEqual(back.id, id);
  assert.equal(b.beforeSync(), null, 'used once');
  assert.equal(h.remote().displays[id].accent, 'blue', 'the display it left is unchanged');
});

test('52: the list leaves out displays this device already syncs with, and says when each last changed', () => {
  const day = 864e5, t = Date.now();
  const d = {
    mac: {id: 'mac', name: 'MacOS', os: 'computer', deviceType: 'computer', deviceSize: 'medium', room: 'living', updatedAt: t - 3 * day},
    old: {id: 'old', name: 'Living room display', os: 'android', deviceType: 'tablet', deviceSize: 'medium', room: 'living', updatedAt: t - 90 * day},
    joined: {id: 'joined', name: 'Kitchen', os: 'android', deviceType: 'tablet', deviceSize: 'medium', updatedAt: t, devices: {'b-me': {at: 1}}},
    me: {id: 'me', name: 'Tablet', os: 'android', deviceType: 'tablet', deviceSize: 'medium'},
  };
  const list = syncChoices(d, 'me', null, 'b-me');
  assert.deepEqual(list.map(o => o.id), ['mac', 'old'], 'never itself, nor one it already syncs with');
  assert.equal(list[1].room, 'living');
  assert.equal(agoWords(list[0].at, t), '3 days ago');
  assert.equal(agoWords(list[1].at, t), '3 months ago');
  assert.equal(agoWords(t - 1000, t), 'today');
  assert.equal(agoWords(0, t), '');
});
