// Punch list 52, follow-up: each display in the sync list says when it was last used, and one can be deleted for good.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProfileStore, normalizeProfile, defaultProfile, mergeProfiles} from '../src/core/profiles.js';
import {syncChoices} from '../src/core/device.js';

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
import {renderSetup} from '../src/ui/setup.js';
import {buildModel} from '../src/core/model.js';

const set = (s, id) => s.save({...s.current(), name: id, os: 'android', deviceType: 'tablet', deviceSize: 'medium'});

test('a device notes when it has its display open, every 12 hours at most, without dating the display', async () => {
  const h = house(), a = await device(h);
  await set(a, 'Kitchen');
  const id = a.current().id, dated = h.remote().displays[id].updatedAt;
  assert.ok(await a.touch(5e9));
  assert.equal(h.remote().displays[id].usedAt, 5e9);
  assert.equal(h.remote().displays[id].updatedAt, dated, 'not a change');
  assert.equal(await a.touch(5e9 + 3600e3), false, 'an hour later: nothing written');
  assert.ok(await a.touch(5e9 + 13 * 3600e3));
  const b = await device(h);   // another device syncs with it and opens it later
  await b.link(id, {os: 'android', deviceType: 'tablet', deviceSize: 'medium'});
  await b.touch(9e9);
  const p = h.remote().displays[id];
  assert.equal(p.usedAt, 5e9 + 13 * 3600e3, 'the first device’s own');
  const [o] = syncChoices({[id]: p}, 'other', null);
  assert.equal(o.used, 9e9, 'the list gives the latest of its devices');
});

test('the list says Last used (by hand, 236), or Last changed for a display not used by hand since 5.0', () => {
  const m = buildModel({states: {}, areas: [], floors: []}), t = Date.now();
  const html = renderSetup({start: 'sync', step: 'syncWith', others: [{id: 'a', name: 'A', words: 'Computer', at: t - 864e5 * 40, used: t - 864e5, last: t - 864e5 * 3}, {id: 'b', name: 'B', words: 'iPhone', at: t - 864e5 * 200, used: t - 864e5, last: null}]}, {m});
  assert.match(html, /Last used 3 days ago/);
  assert.match(html, /Last changed 7 months ago/);
  assert.match(html, /data-act="sync-del" data-v="a">Delete</);
  assert.match(renderSetup({start: 'sync', step: 'syncWith', delAsk: 'b', others: [{id: 'b', name: 'B', at: 1}]}, {m}), /Tap again to delete[\s\S]*starts setup again/);
});

test('a deleted display is gone from every list and an old copy can’t bring it back', async () => {
  const h = house(), a = await device(h);
  await set(a, 'Old tablet');
  const old = a.current().id, kept = structuredClone(h.remote().displays[old]);
  const b = await device(h);
  await set(b, 'Mac');
  assert.ok(await b.forget(old));
  assert.equal(await b.forget(b.current().id), false, 'never itself');
  assert.deepEqual(syncChoices(b.all(), b.current().id, null), [], 'not offered any more');
  await a.load();   // the old tablet still had its own copy
  assert.deepEqual(syncChoices(mergeProfiles(h.remote().displays, {[old]: kept}), 'x', null).map(o => o.name), ['Mac'], 'the copy loses to the deletion');
  assert.equal(a.current().os, null, 'a device still on it starts setup again');
});
