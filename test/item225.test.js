// Item 225: Manage displays says *Last used:* before each display's date, and that date is real use only: a tap, a key or the
// wheel on one of its devices. The display just being open (screensaver, Clock Mode, an idle page), a timer or another display
// changing it never moves it. The open-on-a-device date (usedAt) stays as it was, for sorting.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createProfileStore, normalizeProfile, mergeProfiles, OWN_FIELDS} from '../src/core/profiles.js';
import {displayRows, displaysSheet, displaysPane, lastUsed, canDelete} from '../src/ui/displays.js';

function house() {
  let saved = null;
  const subs = [];
  const connection = {
    sendMessagePromise: async m => (m.type === 'frontend/get_user_data' ? {value: structuredClone(saved)} : (saved = structuredClone(m.value), subs.forEach(f => f({value: structuredClone(saved)})), null)),
    subscribeMessage: async f => { subs.push(f); return () => {}; },
  };
  const disk = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k)}; };
  return {connection, disk, remote: () => saved};
}
let clock = 1000;
const now = () => ++clock;
const device = async h => { const s = createProfileStore({connection: h.connection, local: h.disk(), now}); await s.load(); return s; };
const set = (s, name) => s.save({...s.current(), name, os: 'android', deviceType: 'tablet', deviceSize: 'medium'});
const loc = {origin: 'http://ha.local', pathname: '/dash'};

test('a tap is noted at most once an hour, in the device’s own field, without dating the display', async () => {
  const h = house(), a = await device(h);
  await set(a, 'Kitchen');
  const id = a.current().id, dated = h.remote().displays[id].updatedAt;
  assert.ok(await a.markUse(5e9));
  assert.equal(h.remote().displays[id].interactedAt, 5e9);
  assert.equal(h.remote().displays[id].updatedAt, dated, 'not a change to the display');
  assert.equal(await a.markUse(5e9 + 30 * 60e3), false, 'half an hour later: nothing written');
  assert.ok(await a.markUse(5e9 + 61 * 60e3));
  assert.equal(await a.markUse(0), false, 'no tap: nothing');
  assert.ok(OWN_FIELDS.includes('interactedAt'), 'each synced device keeps its own');
});

test('being open is not use: touch() never sets Last used', async () => {
  const h = house(), a = await device(h);
  await set(a, 'Hall');
  const id = a.current().id;
  await a.touch(7e9);
  const p = h.remote().displays[id];
  assert.equal(p.usedAt, 7e9);
  assert.equal(p.interactedAt, null);
  const [r] = displayRows({[id]: p}, 'elsewhere');
  assert.equal(r.last, null);
  assert.equal(lastUsed(r.last), 'Last used: not recorded yet');
});

test('a synced device’s tap counts for the display; another display changing it does not', async () => {
  const h = house(), a = await device(h);
  await set(a, 'Den');
  const id = a.current().id;
  await a.markUse(5e9);
  const b = await device(h);
  await b.link(id, {os: 'android', deviceType: 'tablet', deviceSize: 'medium'});
  await b.markUse(8e9);
  let p = h.remote().displays[id];
  assert.equal(p.interactedAt, 5e9, 'the first device’s own');
  assert.equal(displayRows({[id]: p}, 'other')[0].last, 8e9, 'the latest of its devices');
  // Another display renames it (as Manage displays does): its date changes, Last used doesn't.
  p = normalizeProfile({...p, name: 'Den 2', updatedAt: 9e9}, id);
  assert.equal(displayRows({[id]: p}, 'other')[0].last, 8e9);
});

test('merging two copies keeps the later tap; older profiles without it stay valid', () => {
  const id = 'd1', x = normalizeProfile({id, name: 'A', updatedAt: 5, interactedAt: 100}, id), y = normalizeProfile({id, name: 'A', updatedAt: 6, interactedAt: 50}, id);
  assert.equal(mergeProfiles({[id]: x}, {[id]: y})[id].interactedAt, 100);
  assert.equal(normalizeProfile({id, name: 'Old'}, id).interactedAt, null);
  assert.equal(normalizeProfile({id, interactedAt: 'x'}, id).interactedAt, null);
});

test('both lists say Last used:, this display is in use now, and deleting still goes by devices, not dates', () => {
  const t = Date.UTC(2026, 11, 31, 12);
  const displays = {
    here: normalizeProfile({id: 'here', name: 'Kitchen', os: 'android', deviceType: 'tablet', updatedAt: 1}, 'here'),
    used: normalizeProfile({id: 'used', name: 'Office', os: 'android', deviceType: 'tablet', deviceSize: 'medium', seen: 'x', interactedAt: t, updatedAt: 1, devices: {}}, 'used'),
    idle: normalizeProfile({id: 'idle', name: 'Hall', os: 'android', deviceType: 'tablet', deviceSize: 'medium', seen: 'x', usedAt: t, updatedAt: 1}, 'idle'),
  };
  const rows = displayRows(displays, 'here');
  const own = rows.find(r => r.own);
  assert.ok(Date.now() - own.last < 5000, 'the display you are on is in use now');
  for (const html of [displaysSheet(rows, {loc}), displaysPane(rows, {loc})]) {
    assert.match(html, /Last used: Dec 31, 2026/);
    assert.match(html, /Last used: not recorded yet/, 'open but never tapped');
    assert.doesNotMatch(html, /never used|· used /);
  }
  const idle = rows.find(r => r.id === 'idle');
  assert.equal(idle.used, t, 'the open-on-a-device date still sorts the list');
  assert.equal(canDelete(idle), canDelete({...idle, last: t}), 'Delete is not decided by Last used');
});

test('the card notes use only after a real tap, key or wheel, from the idle check', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /for \(const t of \['pointerdown', 'keydown', 'wheel'\]\) addEventListener\(t, this\._onTouch/);
  assert.match(src, /this\._store\.touch\(\); this\._markUse\(\);/);
  const body = src.slice(src.indexOf('  _markUse() {'), src.indexOf('  _dropTouch() {'));
  assert.match(body, /const t = this\._touchedAt;/);
  assert.match(body, /if \(!t \|\| t <= \(this\._usedMarked \|\| 0\)\) return;/, 'no new tap since the last check: nothing');
  assert.doesNotMatch(body, /Date\.now\(\)/, 'the tap’s own time, never the clock');
});
