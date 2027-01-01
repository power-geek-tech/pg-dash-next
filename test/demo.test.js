// The demo's stand-in for Home Assistant (demo/mock-ha.js): every control PG Dash has changes the made-up house, and nothing else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import * as A from '../src/core/actions.js';
import {joinCalls, unjoinCalls} from '../src/core/groups.js';
import {historyMessage, parseHistory} from '../src/core/history.js';

const T0 = Date.UTC(2026, 4, 12, 14);
async function setup() {
  let now = T0; const timers = [];
  const home = mockHomeAssistant(demoHouse(new Date(T0)), {clock: () => now, later: (fn, ms) => timers.push([now + ms, fn])});
  const reg = await loadRegistries(home.hass.connection);
  return {home, st: id => home.hass.states[id], model: () => buildModel({states: home.hass.states, ...reg}),
    send: async calls => { assert.ok(calls.length); for (const c of calls) await home.hass.callService(c.domain, c.service, c.data); },
    pass: ms => { now += ms; for (const t of timers.splice(0)) (t[0] <= now ? t[1]() : timers.push(t)); home.tick(); }};
}

test('lights and fans: toggle, dim, color, speed; a light comes back at its own brightness', async () => {
  const {st, model, send} = await setup(), E = id => model().entities[id];
  const L = 'light.living_room_floor_lamp', F = 'fan.living_room_fan';
  await send(A.brightnessCalls(E(L), 33)); assert.equal(E(L).brightness, 33);
  await send(A.tapCalls(E(L))); assert.equal(E(L).on, false); assert.equal(E(L).brightness, null);
  await send(A.tapCalls(E(L))); assert.equal(E(L).on, true); assert.equal(E(L).brightness, 33);
  await send(A.colorCalls(E(L), 200, 80)); assert.deepEqual(E(L).hs, [200, 80]);
  await send(A.kelvinCalls(E(L), 3000)); assert.equal(E(L).kelvin, 3000); assert.equal(E(L).hs, null);
  await send(A.fanSpeedCalls(E(F), 3)); assert.equal(A.fanStep(E(F)), 3);
  await send(A.tapCalls(E(F))); assert.equal(E(F).on, false);
  await send(A.tapCalls(E(F))); assert.equal(A.fanStep(E(F)), 3);
  await send(A.fanDirectionCalls(E(F), 'reverse')); assert.equal(st(F).attributes.direction, 'reverse');
  await send(A.fanPresetCalls(E('fan.office_fan'), 'Sleep')); assert.equal(E('fan.office_fan').preset, 'Sleep');
  await send(A.fanOscillateCalls(E('fan.office_fan'), true)); assert.equal(E('fan.office_fan').oscillating, true);
});

test('media: progress advances, pause holds it, skip and the end of a track change what plays', async () => {
  const {home, st, model, send, pass} = await setup(), K = 'media_player.kitchen_speaker', E = () => model().entities[K];
  const at = () => Math.round(home.position(K)), first = E().title;
  assert.equal(E().state, 'playing'); assert.ok(E().picture && E().artist);
  const p = at(); pass(10e3); assert.equal(at(), p + 10);
  await send(A.mediaCalls(E(), 'toggle')); assert.equal(E().state, 'paused'); pass(60e3); assert.equal(at(), p + 10);
  await send(A.mediaCalls(E(), 'toggle')); pass(5e3); assert.equal(at(), p + 15);
  await send(A.mediaCalls(E(), 'next')); assert.notEqual(E().title, first); assert.equal(at(), 0);
  await send(A.mediaCalls(E(), 'prev')); assert.equal(E().title, first);
  pass(E().duration * 1000 + 1000); assert.notEqual(E().title, first); assert.equal(E().state, 'playing');
  await send(A.volumeCalls(E(), 0.5)); assert.equal(E().volume, 0.5);
  await send(A.volumeStepCalls(E(), true)); assert.equal(E().volume, 0.55);
  await send(A.muteCalls(E(), true)); assert.equal(E().muted, true);
  await send(A.powerCalls(E(), false)); assert.equal(E().state, 'off'); assert.equal(E().title, null);
  await send(A.powerCalls(E(), true)); await send(A.mediaCalls(E(), 'toggle')); assert.equal(E().state, 'playing');
  const lib = await home.hass.connection.sendMessagePromise({type: 'media_player/browse_media'});
  for (const c of lib.children) { await send(A.playMediaCalls(K, c)); assert.equal(st(K).attributes.entity_picture, c.thumbnail); }
});

test('climate: the equipment follows the setpoints, warms the room and stops', async () => {
  const {home, model, send} = await setup(), D = 'climate.downstairs', E = () => model().entities[D];
  assert.equal(E().activity, 'heat');
  await send(A.setpointCalls({...E(), low: 66, high: 74})); assert.equal(E().activity, null); assert.equal(E().low, 66);
  await send(A.setpointCalls({...E(), low: 70, high: 74})); home.tick({warm: true});
  assert.equal(E().current, 70); assert.equal(E().activity, null); assert.equal(model().rooms.living_room.temperature, 70);
  for (const m of ['cool', 'heat', 'off', 'heat_cool']) { await send(A.hvacModeCalls(E(), m)); assert.equal(E().mode, m); assert.ok(m === 'heat_cool' ? E().low < E().high : m === 'off' || E().target != null); }
  await send(A.fanModeCalls(E(), 'on')); assert.equal(E().fanMode, 'on');
});

test('locks, garage, shortcuts and to-do lists', async () => {
  const {home, st, model, send, pass} = await setup(), E = id => model().entities[id];
  await send(A.lockCalls(E('lock.front_door'), false)); pass(1000); assert.equal(st('lock.front_door').state, 'unlocked');
  await send(A.coverCalls(E('cover.garage_door'), true)); pass(3000); assert.equal(st('cover.garage_door').state, 'open');
  for (const id of model().shortcuts) await send(A.tapCalls(E(id)));
  pass(2000); await send(A.tapCalls(E('script.good_night'))); pass(2000);
  assert.deepEqual(Object.values(model().entities).filter(e => e.kind === 'light' && e.on).map(e => e.id), ['light.leos_room_night_light']);
  assert.equal(st('lock.front_door').state, 'locked'); assert.equal(st('script.good_night').state, 'off');
  let items; await home.hass.connection.subscribeMessage(ev => { items = ev.items; }, {type: 'todo/item/subscribe', entity_id: 'todo.groceries'}); pass(50);
  const n = items.length; await send(A.todoAddCalls('todo.groceries', 'Honey')); assert.equal(items.length, n + 1);
  await send(A.todoToggleCalls('todo.groceries', items[0])); assert.equal(items[0].status, 'completed');
  await send(A.todoClearCalls('todo.groceries')); assert.ok(items.every(x => x.status !== 'completed'));
  await assert.rejects(home.hass.callService('lawn_mower', 'start_mowing', {}));
});

test('sensor history ends at the reading shown now', async () => {
  const {home, st} = await setup(), id = 'sensor.kitchen_temperature';
  const pts = parseHistory(await home.hass.connection.sendMessagePromise(historyMessage(id, 24, T0)), id);
  assert.ok(pts.length > 50); assert.equal(pts.at(-1)[1], Number(st(id).state));
});

test('the demo holds no outside address or network code, and its cameras are labeled', () => {
  const dir = new URL('../demo/', import.meta.url);
  // Every file, and those in its folders (the made-up team crests in logos/, 2.48.0).
  const files = fs.readdirSync(dir, {withFileTypes: true}).flatMap(d => (d.isDirectory() ? fs.readdirSync(new URL(`${d.name}/`, dir)).map(f => `${d.name}/${f}`) : [d.name]));
  // The photos' credits (237) link to Unsplash for people to read; the page never loads them. The photos themselves are checked below.
  for (const f of files.filter(f => !/^photos\/.*\.(md|webp)$/.test(f))) {
    // The About page's Home Assistant card shows a made-up LAN address (3.0.0): private, never reached.
    const s = fs.readFileSync(new URL(f, dir), 'utf8').replaceAll('http://www.w3.org/2000/svg', '').replaceAll('http://192.168.1.20:8123', '').replaceAll('192.168.1.20/24', '');
    assert.deepEqual((s.match(/(https?|wss?):\/\/[^"'`\s<>)]+/g) || []).filter(u => u !== 'https://github.com/power-geek-tech/pg-dash-next'), [], f);
    assert.doesNotMatch(s, /\bfetch\(|XMLHttpRequest|new WebSocket|\b\d{1,3}(\.\d{1,3}){3}\b/, f);
  }
  assert.match(fs.readFileSync(new URL('index.html', dir), 'utf8'), /Content-Security-Policy[^>]*connect-src 'self'/);
});

test('237: every demo photo is credited, small, and carries no EXIF or GPS data', () => {
  const dir = new URL('../demo/photos/', import.meta.url), credits = fs.readFileSync(new URL('CREDITS.md', dir), 'utf8');
  const photos = fs.readdirSync(dir).filter(f => f.endsWith('.webp'));
  assert.ok(photos.length >= 25, 'rooms, devices and the family');
  let total = 0;
  for (const f of photos) {
    const b = fs.readFileSync(new URL(f, dir)); total += b.length;
    assert.match(credits, new RegExp(`\\| \`${f.replace('.', '\\.')}\` \\|(?:[^\\n]*unsplash\\.com/photos/[^\\n]*unsplash\\.com/@|[^\\n]*\\(https://commons\\.wikimedia\\.org/wiki/File:[^)\\s]+\\) \\| [^|\\n]+ · CC0 \\|| [^|\\n]+ \\| supplied by Power Geek Technologies \\|)`), `${f} is credited`);
    assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP', `${f} is WebP`);
    assert.ok(!b.includes('EXIF') && !b.includes('XMP '), `${f} has no EXIF or XMP chunk`);
    assert.ok(b.length < 110_000, `${f} is small`);
  }
  assert.ok(total < 800_000, `all of them together stay small (${total} bytes)`);
  for (const line of credits.split('\n').filter(l => /^\| `/.test(l))) assert.ok(photos.includes(line.match(/`([^`]+)`/)[1]), `${line.slice(0, 40)}: the file is there`);
});

test('music: shuffle, repeat, the position, the input and stop', async () => {
  const {st, model, send} = await setup(), K = 'media_player.kitchen_speaker', TV = 'media_player.living_room_tv', E = id => model().entities[id];
  await send(A.shuffleCalls(E(K), false)); assert.equal(E(K).ctl.shuffle.on, false);
  for (const mode of ['one', 'off', 'all']) { await send(A.repeatCalls(E(K), A.nextRepeat(E(K).ctl.repeat.mode))); assert.equal(E(K).ctl.repeat.mode, mode); }
  await send(A.seekCalls(E(K), 42)); assert.equal(st(K).attributes.media_position, 42);
  await send(A.mediaPickCalls(E(TV), 'source', 'Game console')); assert.equal(E(TV).ctl.source.now, 'Game console');
  await send(A.stopCalls(E(K))); assert.deepEqual([st(K).state, E(K).title || null], ['idle', null]);
});

test('music: playing together and apart', async () => {
  const {st, model, send} = await setup(), K = 'media_player.kitchen_speaker', M = 'media_player.mias_room_speaker', E = id => model().entities[id];
  await send(joinCalls(model(), E(K), E(M)));
  assert.deepEqual([E(K).group, E(M).group, st(M).state], [[K, M], [K, M], 'playing']);
  assert.equal(E(M).title, E(K).title);
  await send(unjoinCalls(E(M)));
  assert.deepEqual([E(K).group, E(M).group, st(M).state, st(K).state], [[], [], 'idle', 'playing']);
});

test('the demo page shows every page: HA-nnounce stand-in on unless announce=0, with two speaker groups', async () => {
  const page = fs.readFileSync(new URL('../demo/index.html', import.meta.url), 'utf8');
  assert.match(page, /announce: q\.get\('announce'\) !== '0'/);
  assert.match(page, /announceSets: \[\{id: 'downstairs'/);
  const home = mockHomeAssistant(demoHouse(new Date(T0)), {announce: true});
  assert.ok(home.hass.services.hannounce?.announce);
  const ids = new Set(Object.keys(home.hass.states));
  for (const id of [...page.matchAll(/'(media_player\.[a-z_]+)'/g)].map(m => m[1])) assert.ok(ids.has(id), id);
});
