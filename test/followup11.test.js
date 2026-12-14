// Follow-up 11: refresh, factory reset, export and import. The taps themselves are checked in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfile, normalizeProfile, createProfileStore} from '../src/core/profiles.js';
import {exportSettings, exportFileName, readSettings, planImport, EXPORT_FORMAT, EXPORT_MAX_BYTES} from '../src/core/transfer.js';
import {scriptUrlOf, freshenScript} from '../src/core/refresh.js';
import {isConfigured} from '../src/core/device.js';
import {resetSheet, exportSheet} from '../src/ui/backup.js';

const all = {entity: () => true, area: () => true, device: () => true};
const rich = () => normalizeProfile({...defaultProfile('echo', 'kitchen'), name: 'Kitchen display', os: 'android', deviceType: 'tablet', deviceSize: 'mini', layout: 'mini', motion: 'off', animations: false,
  rooms: ['kitchen', 'den'], services: ['rooms', 'media', 'calendar'], shortcuts: ['script.lights_out', 'light.sink'], homePlayers: ['media_player.den'], aliases: {'light.sink': 'Sink', 'area.den': 'Snug'},
  hidden: {'room:kitchen': ['light.sink'], cameras: ['camera.yard']}, order: {shortcuts: ['light.sink', 'script.lights_out']}, alarm: 'sensor.phone_alarm', alarmPanel: 'alarm_control_panel.house', confirmSecurity: false,
  person: 'person.sam', calendarsOff: ['calendar.work'], ignored: ['battery|dev1'], dock: 'top', defaultPage: 'media', idleHome: 300, skin: 'starship', theme: 'dark', accent: 'iris', tint: 'blue', locked: true, pin: '4321', updatedAt: 5});
const fileOf = p => readSettings(exportSettings(p, {version: '1.11.0'})).file;

test('the file has a version and no PIN, id or sync time', () => {
  const text = exportSettings(rich(), {version: '1.11.0', now: new Date('2026-12-12T12:00:00Z')}), f = JSON.parse(text);
  assert.deepEqual([f.format, f.version, f.app], [EXPORT_FORMAT, 1, '1.11.0']);
  assert.doesNotMatch(text, /4321|"pin"|"locked"|updatedAt|"echo"|token/);
  for (const k of ['os', 'deviceType', 'deviceSize', 'layout', 'motion', 'animations', 'id', 'zoom']) assert.ok(!(k in f.settings), k);
  assert.match(exportFileName({name: 'Mom & Dad’s Room'}, new Date(2026, 11, 2)), /^pg-dash-mom-dad-s-room-2026-12-02\.json$/);
  assert.match(exportFileName({name: '🙂'}, new Date(2026, 11, 2)), /^pg-dash-display-/);
});

test('round trip onto a fresh device restores everything portable and keeps that device’s own profile', () => {
  const from = rich(), to = normalizeProfile({...defaultProfile('new'), os: 'ios', deviceType: 'tablet', deviceSize: 'ipad', layout: 'wide'});
  const {profile, missing, unsupported} = planImport(fileOf(from), to, all);
  assert.deepEqual([missing, unsupported], [0, []]);
  const same = ({id, os, deviceType, deviceSize, layout, motion, animations, locked, learned, updatedAt, ...rest}) => rest;
  assert.deepEqual(same(profile), same(from));
  assert.deepEqual([profile.id, profile.os, profile.deviceSize, profile.layout, profile.motion, profile.animations, profile.locked], ['new', 'ios', 'ipad', 'wide', 'auto', true, false]);
});

test('layout and motion come along only when asked; the system, type and size never do', () => {
  const to = normalizeProfile({...defaultProfile('new'), os: 'ios', deviceType: 'tablet', deviceSize: 'ipad'});
  const {profile} = planImport(fileOf(rich()), to, all, {fit: true});
  assert.deepEqual([profile.layout, profile.motion, profile.animations, profile.os, profile.deviceSize], ['mini', 'off', false, 'ios', 'ipad']);
});

test('things this Home Assistant doesn’t have are left out and counted once each', () => {
  const has = {entity: id => id !== 'light.sink' && id !== 'person.sam', area: id => id !== 'den', device: () => false};
  const {profile: p, missing} = planImport(fileOf(rich()), defaultProfile('new'), has);
  assert.equal(missing, 3);
  assert.deepEqual([p.shortcuts, p.rooms, p.aliases, p.person, p.ignored], [['script.lights_out'], ['kitchen'], {}, null, []]);
  assert.deepEqual(p.hidden, {cameras: ['camera.yard']});
  const none = planImport(fileOf(rich()), defaultProfile('new'), {entity: () => false, area: () => false, device: () => false}).profile;
  assert.deepEqual([none.room, none.rooms, none.roomPlayers], [null, 'all', {}]);
});

test('choices this version doesn’t offer keep the display’s own', () => {
  const f = JSON.parse(exportSettings(rich()));
  Object.assign(f.settings, {skin: 'vaporwave', accent: 'plaid', someday: 1});
  const {profile, unsupported} = planImport(readSettings(JSON.stringify(f)).file, normalizeProfile({...defaultProfile('n'), skin: 'steampunk', accent: 'mint'}), all);
  assert.deepEqual([profile.skin, profile.accent, unsupported], ['steampunk', 'mint', ['skin', 'accent']]);
  assert.ok(!('someday' in profile));
});

test('a file is refused whole when any part is wrong', () => {
  const f = change => { const o = JSON.parse(exportSettings(rich())); change(o); return JSON.stringify(o); };
  const bad = ['', '   ', 'hello', '[]', 'null', '{}', exportSettings(rich()).slice(0, 300), 'x'.repeat(EXPORT_MAX_BYTES + 1),
    f(o => { o.format = 'other'; }), f(o => { o.version = 2; }), f(o => { delete o.version; }), f(o => { o.settings = {}; }), f(o => { o.settings = []; }), f(o => { o.device = 3; }),
    f(o => { o.settings.aliases = {'light.a': 5}; }), f(o => { o.settings.shortcuts = 'light.a'; }), f(o => { o.settings.hidden = {cameras: [1]}; }), f(o => { o.settings.clock.idle = 'soon'; }), f(o => { o.device.layout = 7; })];
  for (const t of bad) { const r = readSettings(t); assert.ok(r.error && !r.file, t.slice(0, 60)); }
  assert.match(readSettings(f(o => { o.version = 2; })).error, /newer PG Dash/);
  assert.ok(readSettings(`﻿${exportSettings(rich())}`).file, 'a byte order mark is fine');
});

const memory = (o = {}) => { const m = new Map(Object.entries(o)); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m}; };
const server = (value = null) => ({value, down: false, async sendMessagePromise(msg) {
  if (this.down) throw new Error('offline');
  if (msg.type.endsWith('get_user_data')) return {value: structuredClone(this.value)};
  this.value = structuredClone(msg.value); return null;
}});

test('a reset clears this display only, here and in Home Assistant, and setup starts as on a new device', async () => {
  const wall = normalizeProfile({...defaultProfile('wall', 'den'), name: 'Den', updatedAt: 9}), ha = server({v: 1, displays: {echo: rich(), wall}, household: {hidden: ['light.x'], updatedAt: 3}});
  const local = memory({'pg-dash:display-id': 'echo'}), store = createProfileStore({connection: ha, local, now: () => 100});
  await store.load();
  ha.value.displays.wall = {...wall, name: 'Den wall', updatedAt: 50};   // changed on the other display since
  const {ok, profile, synced} = await store.replace(defaultProfile('echo'));
  assert.deepEqual([ok, synced, isConfigured(profile), profile.os, profile.learned], [true, true, false, null, false]);
  assert.equal(ha.value.displays.wall.name, 'Den wall');
  assert.deepEqual(ha.value.household.hidden, ['light.x']);
  const again = createProfileStore({connection: ha, local});
  await again.load();
  assert.equal(isConfigured(again.current()), false);
});

test('a reset while Home Assistant is away isn’t undone by its old copy, even with a clock that runs behind', async () => {
  const ha = server({v: 1, displays: {echo: {...rich(), updatedAt: 1000}}, household: null}), local = memory({'pg-dash:display-id': 'echo'});
  const store = createProfileStore({connection: ha, local, now: () => 10});
  await store.load();
  ha.down = true;
  const r = await store.replace(defaultProfile('echo'));
  assert.deepEqual([r.ok, r.synced], [true, false]);
  ha.down = false;
  await store.load();
  assert.equal(isConfigured(store.current()), false);
  assert.equal(ha.value.displays.echo.skin, 'flat');
});

test('when nothing can be saved, nothing changes', async () => {
  const ha = server(), local = memory({'pg-dash:display-id': 'echo', 'pg-dash:displays': JSON.stringify({echo: rich()})});
  const store = createProfileStore({connection: ha, local});
  await store.load();
  ha.down = true;
  local.setItem = () => { throw new Error('full'); };
  assert.equal((await store.replace(defaultProfile('echo'))).ok, false);
  assert.equal(store.current().skin, 'starship');
});

test('refresh: the stored copies go, the new one is fetched, and no reload when Home Assistant is away', async () => {
  const url = 'http://ha:8123/local/pg-dash-next.js?v=1', origin = 'http://ha:8123', log = [];
  const caches = {keys: async () => ['file-cache'], open: async () => ({delete: async u => log.push(`drop ${u}`)})};
  const fetch = async (u, o) => { log.push(`${o.method || 'GET'} ${o.cache} ${u}`); return {blob: async () => {}}; };
  assert.equal(await freshenScript({url, origin, fetch, caches}), true);
  assert.deepEqual(log, [`HEAD no-store ${url}`, `drop ${url}`, `GET reload ${url}`]);
  assert.equal(await freshenScript({url, origin, fetch, caches: undefined}), true);
  assert.equal(await freshenScript({url, origin, fetch: async () => { throw new Error('offline'); }, caches}), false);
  assert.equal(await freshenScript({url, origin, fetch: () => new Promise(() => {}), wait: 20}), false);
});

test('the script’s own address, from each browser’s stack', () => {
  const u = 'https://ha.example:8123/local/community/pg-dash-next/pg-dash-next.js?v=12-v2.8.0';
  for (const s of [`Error\n    at ${u}:27:14`, `Error\n    at Object.<anonymous> (${u}:27:14)`, `@${u}:27:14\n`, `module code@${u}:27:14`]) assert.equal(scriptUrlOf(s), u);
  assert.equal(scriptUrlOf('Error at file:///x.js:1:1'), null);
  assert.equal(scriptUrlOf(undefined), null);
});

test('the prompts say what they must, and Kiosk Satellite is told how to get the file', () => {
  assert.match(resetSheet({step: 1}), /Are you sure\?/);
  assert.doesNotMatch(resetSheet({step: 1}), /reset-do/);
  assert.match(resetSheet({step: 2}), /permanently erases[\s\S]*can’t be undone[\s\S]*first-run setup[\s\S]*Reset Dashboard</);
  const s = {id: 'echo'}, o = {displays: {echo: rich()}, own: 'echo'};
  assert.match(exportSheet(s, {...o, can: {save: true}}), /export-save/);
  assert.doesNotMatch(exportSheet(s, {...o, can: {save: false}}), /export-save/);
});
