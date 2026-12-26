// Follow-up 13: Quick Setup. Presets suggest pages and rooms, the review adjusts them, and each display keeps its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ha} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile, createProfileStore, startPage, canReachRoom, PRESETS, SERVICES} from '../src/core/profiles.js';
import {startSetup, startQuick, setupSteps, setupPick, setupMove, setupDone, setupIsLast} from '../src/core/device.js';
import {proposePreset, quickPatch, quickTap, quickGroups, quickShortcuts, roomShortcuts, roomOn, withDraft, shownRooms} from '../src/core/quick.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {playerOrder, renderMedia} from '../src/ui/media.js';
import {renderClimate} from '../src/ui/climate.js';
import {renderTasks} from '../src/ui/family.js';
import {renderSetup} from '../src/ui/setup.js';
import {allSettings} from './settings-pages.js';

const s = (state, attributes = {}) => ({state, attributes});
const m = buildModel({...ha, entities: [...ha.entities, {entity_id: 'script.wind_down', area_id: 'sams_room'}, {entity_id: 'scene.stars', area_id: 'sams_room'}], states: {...ha.states,
  'script.wind_down': s('off', {friendly_name: 'Wind Down'}), 'scene.stars': s('unknown', {friendly_name: 'Stars'}), 'script.sam_sleep': s('off', {friendly_name: 'Sam Sleep Mode'}), 'script.same_again': s('off', {friendly_name: 'Same Again'}),
  'calendar.school': s('off', {friendly_name: 'School'}), 'calendar.work': s('off', {friendly_name: 'Work'}), 'todo.chores': s('2', {friendly_name: 'Chores'}), 'todo.groceries': s('1', {friendly_name: 'Groceries'}), 'camera.porch': s('idle', {friendly_name: 'Porch'})}});
const prof = (room, x = {}) => normalizeProfile({...defaultProfile('d', room), os: 'android', deviceType: 'tablet', deviceSize: 'medium', ...x});
const rooms = p => Object.keys(m.rooms).filter(id => roomOn(p, m, id));
const keys = p => quickGroups(p, m).map(g => g.key);

test('each preset suggests its pages and rooms', () => {
  const all = Object.keys(m.rooms);
  for (const [key, services, want] of [['house', SERVICES, all], ['bedroom', SERVICES, all], ['kid', ['climate', 'weather', 'calendar', 'tasks'], ['sams_room']], ['guest', ['media'], ['sams_room']]]) {
    const p = normalizeProfile(proposePreset(prof('sams_room'), key, m));
    assert.deepEqual([p.preset, p.services, rooms(p)], [key, services, want], key);
  }
  assert.deepEqual(Object.values(PRESETS).map(x => x.label), ['Whole Home', 'Bedroom', 'Kids’ Room', 'Guest']);
  assert.deepEqual(rooms(proposePreset(prof(null), 'guest', m)), [], 'no Home room: none is guessed');
});

test('room presets offer the Home room’s shortcuts, but never replace ones already chosen', () => {
  assert.deepEqual(roomShortcuts(m, 'sams_room').sort(), ['scene.stars', 'script.sam_sleep', 'script.wind_down']);
  for (const key of ['bedroom', 'kid']) assert.deepEqual(proposePreset(prof('sams_room'), key, m).shortcuts.sort(), ['script.sam_sleep', 'script.wind_down'], key);
  for (const key of ['house', 'guest']) assert.deepEqual(proposePreset(prof('sams_room'), key, m).shortcuts, [], key);
  for (const key of Object.keys(PRESETS)) assert.deepEqual(proposePreset(prof('sams_room', {shortcuts: ['script.lights_out']}), key, m).shortcuts, ['script.lights_out'], key);
  assert.ok(quickShortcuts(prof('sams_room'), m).some(i => i.id === 'scene.stars' && !i.on), 'the rest are listed, off');
  assert.deepEqual(roomShortcuts(m, null), []);
});

test('Kids’ Room has Media when its room has a speaker or TV, with that room’s players only', () => {
  const p = normalizeProfile(proposePreset(prof('den'), 'kid', m)), inDen = m.players.filter(id => m.entities[id].room === 'den');
  assert.deepEqual(p.services, ['climate', 'weather', 'media', 'calendar', 'tasks']);
  assert.ok(inDen.length);
  assert.deepEqual(playerOrder(m, p).map(e => e.id).sort(), [...inDen].sort());
  assert.deepEqual(quickGroups(p, m).find(g => g.key === 'players').items.map(i => i.id).sort(), [...inDen].sort());
  const unplugged = {...m, players: [], offlinePlayers: inDen};
  assert.ok(proposePreset(prof('den'), 'kid', unplugged).services.includes('media'), 'an offline player still counts');
  for (const room of ['sams_room', null]) assert.ok(!proposePreset(prof(room), 'kid', m).services.includes('media'), 'no players, no Media page');
  const off = {...m, offlinePlayers: ['media_player.den_hub']}, page = room => renderMedia({m: off, p: proposePreset(prof(room), 'guest', m), hassUrl: x => x, now: 0, arrange: null});
  assert.doesNotMatch(page('kitchen'), /offline/, 'another room’s offline players aren’t counted');
});

test('the review lists only what the chosen pages and rooms can show', () => {
  const house = keys(proposePreset(prof('sams_room'), 'house', m)), kid = keys(proposePreset(prof('sams_room'), 'kid', m)), guest = keys(proposePreset(prof('kitchen'), 'guest', m));
  assert.equal(house[0], 'room:sams_room', 'the Home room first');
  for (const k of ['room:kitchen', 'thermostats', 'players', 'cameras', 'locks', 'calendars', 'todos']) assert.ok(house.includes(k), k);
  assert.deepEqual(kid, ['room:sams_room', 'thermostats', 'calendars', 'todos']);
  assert.deepEqual(guest, ['room:kitchen', 'players']);
  const phone = {...proposePreset(prof('kitchen'), 'guest', m), deviceType: 'phone'};
  assert.deepEqual(keys(phone), ['players'], 'a phone’s Home has no room devices');
});

test('tapping switches one thing, and tapping again puts it back', () => {
  for (const key of Object.keys(PRESETS)) {
    const p = proposePreset(prof('sams_room'), key, m);
    for (const k of SERVICES) assert.notEqual(quickTap(p, m, 'page', {id: k}).services.includes(k), p.services.includes(k));
    for (const id of Object.keys(m.rooms).filter(r => r !== 'sams_room')) {
      const once = quickTap(p, m, 'room', {id});
      assert.notEqual(roomOn(once, m, id), roomOn(p, m, id), `${key} ${id}`);
      assert.deepEqual(rooms(quickTap(once, m, 'room', {id})), rooms(p));
    }
    for (const g of quickGroups(p, m)) for (const i of g.items) {
      const once = normalizeProfile(quickTap(p, m, 'item', i)), now = quickGroups(once, m).find(x => x.key === g.key).items.find(x => x.id === i.id);
      assert.equal(now.on, false, `${key} ${i.id}`);
      assert.deepEqual(quickPatch(normalizeProfile(quickTap(once, m, 'item', i))), quickPatch(normalizeProfile(p)));
    }
  }
});

test('the Home room always counts; all on and all off work for rooms and groups', () => {
  let p = quickTap(proposePreset(prof('kitchen'), 'house', m), m, 'rooms');
  assert.deepEqual(rooms(p), ['kitchen']);
  assert.equal(rooms(quickTap(p, m, 'rooms')).length, Object.keys(m.rooms).length);
  const k = prof('kitchen');
  assert.ok(roomOn(quickTap(k, m, 'room', {id: 'kitchen'}), m, 'kitchen'));
  p = quickTap(prof('sams_room'), m, 'group', {id: 'room:sams_room'});
  assert.ok(quickGroups(p, m)[0].items.every(i => !i.on));
  assert.ok(quickGroups(quickTap(p, m, 'group', {id: 'room:sams_room'}), m)[0].items.every(i => i.on));
});

test('a room added later shows on a whole-home display, not on a limited one; a moved display follows its Home room', () => {
  const house = quickTap(proposePreset(prof('kitchen'), 'house', m), m, 'room', {id: 'shed'}), kid = proposePreset(prof('sams_room'), 'kid', m);
  assert.deepEqual([canReachRoom(house, 'shed'), canReachRoom(house, 'new_room'), canReachRoom(kid, 'new_room')], [false, true, false]);
  assert.deepEqual(rooms({...kid, room: 'den'}), ['den']);
});

test('rooms apply to Rooms, Climate and Media alike', () => {
  const p = quickTap(prof('kitchen'), m, 'room', {id: 'sams_room'}), climate = x => renderClimate({m, p: x, weather: null, arrange: null});
  assert.ok(!shownRooms(p, m).flatMap(f => f[2]).includes('sams_room'));
  assert.match(climate(prof('kitchen')), /data-room="sams_room"/);
  assert.doesNotMatch(climate(p), /data-room="sams_room"/);
  const list = x => playerOrder(m, x).map(e => e.room);
  assert.ok(list(prof('kitchen')).includes('den'));
  assert.deepEqual([...new Set(list(proposePreset(prof('kitchen'), 'guest', m)))], ['kitchen']);
  assert.ok(list({...proposePreset(prof('kitchen'), 'guest', m), roomPlayers: {kitchen: ['media_player.den_tv_adb']}}).includes('den'), 'a player chosen for Home still counts, whichever copy was saved');
});

test('thermostats and to-do lists can be hidden', () => {
  let p = quickTap(prof('kitchen'), m, 'item', {sec: 'thermostats', id: 'climate.upstairs'});
  assert.doesNotMatch(renderClimate({m, p, weather: null, arrange: null}), /data-key="ts-/);
  // Family (3.1.0, was Tasks): a list called Chores is the chores card, so here it's turned off to stay an ordinary list.
  const tasks = x => renderTasks({m, p: {...x, choresList: 'off'}, now: new Date(), todo: {}, states: {}});
  p = quickTap(p, m, 'item', {sec: 'todos', id: 'todo.groceries'});
  assert.match(tasks(p), /Chores/); assert.doesNotMatch(tasks(p), /Groceries/);
  assert.match(tasks(quickTap(p, m, 'item', {sec: 'todos', id: 'todo.chores'})), /No to-do lists are on for this display/);
});

test('switching presets changes pages and rooms only, and nothing until it is saved', () => {
  const mine = prof('kitchen', {name: 'Wall', aliases: {'light.den_lamp': 'Lamp'}, hidden: {'room:kitchen': ['light.kitchen_ceiling'], players: ['media_player.kitchen_player']}, order: {players: ['media_player.den_tv']},
    shortcuts: ['script.lights_out'], calendarsOff: ['calendar.work'], defaultPage: 'calendar', skin: 'starship', homePlayers: ['media_player.kitchen_player'], idleHome: 300, roomsOff: ['shed']});
  const before = JSON.stringify(mine);
  for (const key of Object.keys(PRESETS)) {
    const after = normalizeProfile({...mine, ...quickPatch(proposePreset(mine, key, m))});
    const {preset, services, rooms: r, roomsOff, ...rest} = after, {preset: a, services: b, rooms: c, roomsOff: d, ...old} = mine;
    assert.deepEqual(rest, old, key);
  }
  assert.equal(JSON.stringify(mine), before);
  const there = proposePreset(proposePreset(mine, 'guest', m), 'house', m);
  assert.deepEqual([there.services, there.hidden, there.shortcuts], [SERVICES, mine.hidden, mine.shortcuts]);
});

test('hiding the Default Page falls back to Home, the review says so, and the choice returns with the page', () => {
  const mine = prof('kitchen', {defaultPage: 'security'}), draft = proposePreset(mine, 'guest', m);
  assert.deepEqual([startPage(mine), startPage(draft), draft.defaultPage], ['security', 'home', 'security']);
  assert.match(renderSetup(withDraft({...startQuick(mine), step: 'review', preset: 'guest'}, mine, m), {m, p: mine}), /Security is this display’s default page\. While it’s off, Home opens instead/);
  assert.equal(startPage(proposePreset(draft, 'house', m)), 'security');
});

test('a new display ends with Quick Setup; one already in use does not, and finds it in Settings', () => {
  const fresh = defaultProfile('d');
  let x = ['android', 'tablet', 'medium', 'sams_room', 'auto', 'no', 'small'].reduce(setupPick, {...startSetup(fresh, {rooms: m.rooms}), deviceName: 'Sam’s tablet', step: 'os'});
  assert.equal(x.step, 'preset');
  assert.equal(setupMove(x, 1), x, 'a preset is needed');
  assert.match(renderSetup(x, {m, p: fresh}), /Whole Home[\s\S]*Bedroom[\s\S]*Kids’ Room[\s\S]*Climate, Calendar and Family, for Sam.{1,6}s Room only[\s\S]*Guest/);
  x = withDraft(setupPick(x, 'kid'), fresh, m);
  assert.ok(setupIsLast(x) && setupDone(x));
  assert.match(renderSetup(x, {m, p: fresh}), /Review Kids’ Room[\s\S]*Finish</);
  // Back and forward keeps what was adjusted; another preset or Home room starts a new suggestion.
  const tapped = {...x, draft: quickTap(x.draft, m, 'page', {id: 'media'})}, back = setupMove(tapped, -1);
  assert.deepEqual(withDraft(setupPick(back, 'kid'), fresh, m).draft.services, ['climate', 'weather', 'media', 'calendar', 'tasks']);
  assert.deepEqual(withDraft(setupPick(back, 'guest'), fresh, m).draft.services, ['media']);
  const moved = withDraft([1, 1, 1, 1].reduce(setupMove, setupPick({...tapped, step: 'room'}, 'kitchen')), fresh, m)   // past the look (item 115), photos and tiles (3.7.5) and the preset;
  assert.deepEqual([moved.step, rooms(moved.draft)], ['review', ['kitchen']]);
  assert.deepEqual(setupSteps(startSetup({...fresh, accent: 'mint', room: 'den'}, {rooms: m.rooms})), ['os', 'deviceType', 'room']);
});

test('Settings: the card, changing the preset, and adjusting what is there', () => {
  const mine = prof('kitchen', {preset: 'kid', services: ['climate', 'media'], rooms: ['den'], hidden: {players: ['media_player.kitchen_player']}});
  const html = allSettings({m, p: mine, layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: {}, synced: true, version: 't', browser: null});
  assert.match(html, /3 pages[\s\S]*2 rooms[\s\S]*Quick Setup[\s\S]*<b>Devices<\/b>[\s\S]*quick-adjust[\s\S]*Started from Kids’ Room[\s\S]*quick-preset/);
  const adjust = withDraft(startQuick(mine, 'adjust'), mine, m);
  assert.deepEqual([setupSteps(adjust), adjust.draft], [['review'], mine], 'nothing is suggested over it');
  const choose = startQuick(mine);
  assert.deepEqual([choose.step, choose.preset], ['preset', 'kid']);
  assert.match(renderSetup(choose, {m, p: mine}), /Kids’ Room<\/b>(?:(?!<\/button>)[\s\S])*Current/);
  assert.match(renderSetup(adjust, {m, p: mine}), /setup-cancel[\s\S]*Save</);
});

test('two displays keep different presets, after a reload and through Home Assistant', async () => {
  let remote = null;
  const connection = {sendMessagePromise: async x => (x.type === 'frontend/get_user_data' ? {value: remote} : void (remote = JSON.parse(JSON.stringify(x.value))))};
  const device = () => { const mem = new Map(); return {getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v)}; };
  const A = device(), B = device(), open = async local => { const st = createProfileStore({connection, local}); await st.load(); return st; };
  const a = await open(A); await a.save({...a.current(() => 'one'), room: 'sams_room', ...quickPatch(proposePreset(prof('sams_room'), 'kid', m))});
  const b = await open(B); await b.save({...b.current(() => 'two'), room: 'kitchen', ...quickPatch(quickTap(proposePreset(prof('kitchen'), 'house', m), m, 'room', {id: 'shed'}))});
  const [a2, b2] = [(await open(A)).current(), (await open(B)).current()];
  assert.deepEqual([a2.id, a2.preset, a2.services, a2.rooms], ['one', 'kid', ['climate', 'weather', 'calendar', 'tasks'], []]);
  assert.deepEqual([b2.id, b2.preset, b2.services, b2.roomsOff], ['two', 'house', SERVICES, ['shed']]);
});

test('it travels in an export, and older profiles and files show everything as before', () => {
  const has = {entity: () => true, area: id => id !== 'gone', device: () => true};
  const p = prof('kitchen', {preset: 'guest', services: ['media'], roomsOff: ['shed', 'gone']});
  const next = planImport(readSettings(exportSettings(p)).file, prof('den'), has).profile;
  assert.deepEqual([next.preset, next.services, next.roomsOff], ['guest', ['media'], ['shed']]);
  const old = normalizeProfile({id: 'x', room: 'den', navV: 2, preset: 'nope'});
  assert.deepEqual([old.preset, old.roomsOff, rooms(old).length], [null, [], Object.keys(m.rooms).length]);
});
