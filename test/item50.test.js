// Punch list 50: Setup's first step, New display or Sync with another, and displays shared by several devices.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProfileStore, normalizeProfile, defaultProfile, mergeProfiles} from '../src/core/profiles.js';
import {startSetup, setupSteps, setupPick, setupMove, setupPatch, syncChoices} from '../src/core/device.js';
import {renderSetup} from '../src/ui/setup.js';
import {buildModel} from '../src/core/model.js';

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

/** The first device: an Android tablet in the kitchen, set up and customized. */
async function kitchen(h) {
  const a = await device(h);
  const p = a.current();
  await a.save({...p, name: 'Kitchen display', os: 'android', deviceType: 'tablet', deviceSize: 'medium', layout: 'compact', accent: 'mint', learned: true, seen: 'tablet-mark'});
  return a;
}

test('setup starts with New display or Sync with another, once there is a display to sync with', () => {
  const fresh = defaultProfile('d-new'), m = buildModel({states: {}, areas: [], floors: []});
  const tablet = normalizeProfile({id: 'd1', name: 'Kitchen display', os: 'android', deviceType: 'tablet', deviceSize: 'medium', seen: 'x', updatedAt: 5});
  const phone = normalizeProfile({id: 'd2', name: 'Phone', os: 'ios', deviceType: 'phone', seen: 'mine', updatedAt: 9});
  const others = syncChoices({d1: tablet, d2: phone, 'd-new': fresh}, 'd-new', 'mine');
  assert.deepEqual(others, [{id: 'd2', name: 'Phone', words: 'iPhone', room: null, at: 9, used: null, last: null, twin: true}, {id: 'd1', name: 'Kitchen display', words: 'Android tablet', room: null, at: 5, used: null, last: null, twin: false}], 'a look-alike first');
  assert.equal(startSetup(fresh).step, 'name', 'nothing to sync with: named first');
  let s = startSetup(fresh, {others});
  assert.equal(s.step, 'start');
  const html = renderSetup(s, {m});
  assert.match(html, /New display/);
  assert.match(html, /Sync with another/);
  assert.deepEqual(setupSteps(setupPick(s, 'new')), ['start', 'name', 'os', 'deviceType', 'room', 'look', 'photos', 'tiles', 'photoNames', 'preset', 'review'], 'new: named, then setup and Quick Setup as before');
  s = setupPick(s, 'sync');
  assert.equal(s.step, 'name');
  assert.match(renderSetup(s, {m}), /data-setup-name/);
  assert.equal(setupMove(s, 1).step, 'name', 'not without a name');
  s = setupMove({...s, deviceName: 'Office Mac'}, 1);
  assert.equal(s.step, 'syncWith');
  assert.match(renderSetup(s, {m}), /Looks like this one/);
  s = setupPick(s, 'd1');
  assert.equal(s.syncWith, 'd1');
  s = setupPick(setupPick(setupPick(s, 'ios'), 'tablet'), 'ipad');
  assert.deepEqual(setupSteps(s), ['start', 'name', 'syncWith', 'os', 'deviceType', 'deviceSize'], 'synced: a name and the device questions');
  assert.deepEqual(startSetup(tablet, {edit: true, others}).others, [], 'not when changing the device from Settings');
});

test('a device of another kind keeps its own device answers and shares everything else, both ways', async () => {
  const h = house(), a = await kitchen(h), id = a.current().id;
  const b = await device(h);
  const heard = [];
  a.subscribe(p => heard.push(p));
  assert.ok(await b.link(id, {os: 'computer', deviceType: 'desktop', deviceSize: 'pc-large', seen: 'mac-mark'}));
  let pb = b.current();
  assert.equal(pb.id, id);
  assert.equal(b.linked(), true);
  assert.equal(a.linked(), false, 'the first device is the display itself');
  assert.deepEqual([pb.os, pb.deviceType, pb.deviceSize, pb.layout, pb.learned, pb.seen], ['computer', 'desktop', 'pc-large', 'auto', false, 'mac-mark']);
  assert.equal(pb.accent, 'mint', 'the settings are the display’s');
  // A change on the Mac shows on the tablet, and the tablet's own answers stay as they were.
  await b.save({...pb, accent: 'rose', layout: 'wide', learned: true});
  const pa = heard.at(-1);
  assert.equal(pa.accent, 'rose');
  assert.deepEqual([pa.os, pa.deviceSize, pa.layout, pa.learned], ['android', 'medium', 'compact', true]);
  // And back: the tablet's change reaches the Mac, whose layout stays its own.
  const heardB = [];
  b.subscribe(p => heardB.push(p));
  await a.save({...a.current(), skin: 'studio'});
  pb = heardB.at(-1);
  assert.deepEqual([pb.skin, pb.layout, pb.os, pb.learned], ['studio', 'wide', 'computer', true]);
});

test('a reload keeps a synced device synced, and a device of the same kind shares its layout', async () => {
  const h = house(), a = await kitchen(h), id = a.current().id, disk = h.disk();
  const b = await device(h, disk);
  await b.link(id, {os: 'android', deviceType: 'tablet', deviceSize: 'medium', seen: 'other-tablet'});
  const again = await device(h, disk), p = again.current();
  assert.equal(p.id, id);
  assert.equal(p.layout, 'compact', 'same kind: shared');
  assert.equal(p.seen, 'other-tablet', 'but where it was opened is its own');
  await again.save({...p, layout: 'portrait'});
  assert.equal((await device(h)).all()[id].layout, 'portrait');
});

test('stop syncing keeps a copy, the display goes on without it, and a merge doesn’t bring it back', async () => {
  const h = house(), a = await kitchen(h), id = a.current().id, b = await device(h);
  await b.link(id, {os: 'ios', deviceType: 'tablet', deviceSize: 'ipad', seen: 'ipad'});
  const stale = structuredClone(h.remote().displays[id]);
  const mine = await b.unlink({newId: 'display-copy'});
  assert.equal(mine.id, 'display-copy');
  assert.deepEqual([mine.accent, mine.os, mine.deviceSize], ['mint', 'ios', 'ipad']);
  assert.equal(mine.devices && Object.keys(mine.devices).length, 0);
  assert.equal(b.current().id, 'display-copy');
  assert.equal(b.linked(), false);
  const merged = mergeProfiles({[id]: stale}, h.remote().displays)[id];
  assert.ok(Object.values(merged.devices).every(e => e.gone), 'stopped stays stopped');
});

test('a reset or an import on the first device keeps its synced devices', async () => {
  const h = house(), a = await kitchen(h), id = a.current().id, b = await device(h);
  await b.link(id, {os: 'computer', deviceType: 'desktop', deviceSize: 'pc-medium', seen: 'pc'});
  await a.load();
  await a.replace(defaultProfile(id));
  const kept = h.remote().displays[id];
  assert.equal(Object.values(kept.devices).filter(e => !e.gone).length, 1);
});

test('Settings offers Sync with another to a display that isn’t synced, straight to the list', async () => {
  const {renderSettings} = await import('../src/ui/settings.js');
  const others = [{id: 'd1', name: 'Kitchen display', words: 'Android tablet', twin: false}];
  const p = normalizeProfile({id: 'd2', name: 'Phone', os: 'ios', deviceType: 'phone', learned: true});
  let s = {...startSetup(p, {edit: true}), others, start: 'sync', step: 'syncWith'};
  assert.deepEqual(setupSteps(s), ['name', 'syncWith', 'os', 'deviceType']);
  const m = buildModel({states: {}, areas: [], floors: []});
  assert.match(renderSetup(s, {m, p}), /replaced by that display’s/);
  s = setupPick(s, 'd1');
  assert.equal(s.step, 'os');
  assert.match(renderSetup({...s, step: 'deviceType'}, {m, p}), />Sync with [^<]+</);
  const h = house(), a = await kitchen(h), b = await device(h);
  await b.link(a.current().id, {os: 'ios', deviceType: 'phone', seen: 'p', learned: true});
  assert.equal(b.current().learned, true, 'no tutorial again for a device that had it');
  await b.save({...b.current(), deviceName: 'Sam’s phone'});
  assert.equal(a.current().deviceName === 'Sam’s phone', false, 'a device’s name is its own');
  const c = await device(h);
  await c.link(a.current().id, {os: 'computer', deviceType: 'desktop', deviceSize: 'pc-large', seen: 'm', deviceName: 'Office Mac'});
  assert.equal(c.current().name, 'Office Mac', 'Settings shows this device’s name, not the display’s');
  assert.equal(a.current().name, 'Kitchen display');
  await c.save({...c.current(), name: 'Studio Mac'});
  assert.deepEqual([c.current().name, (await device(h)).all()[a.current().id].name], ['Studio Mac', 'Kitchen display']);
  assert.equal(normalizeProfile({id: 'x', devices: {'b-old2340': {at: 1, deviceName: 'Den iPad'}}}).devices['b-old2340'].name, 'Den iPad', 'a device synced in 2.34.0 gets its name back');
  assert.deepEqual(setupPatch({os: 'ios', deviceType: 'phone', room: 'kitchen', deviceName: ' Kitchen iPad '}), {os: 'ios', deviceType: 'phone', deviceSize: undefined, room: 'kitchen', deviceName: 'Kitchen iPad', name: 'Kitchen iPad'});
  assert.equal(typeof renderSettings, 'function');
});
