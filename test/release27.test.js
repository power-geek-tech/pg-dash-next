// 2.7: one list of speakers and TVs (Settings → Media) behind every page, players added by hand, and Home's players for each Home room.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {addPlayer, switchPlayer, homePlayers, homePlayersPatch, listedPlayers, playersOn, roomPlayersOn} from '../src/core/players.js';
import {quickTap, quickGroups} from '../src/core/quick.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {playerOrder, pickPlayer} from '../src/ui/media.js';
import {playerPickerSheet} from '../src/ui/player.js';
import {addPlayersSheet, addPlayersList, playerInfoSheet, homeRoomSheet} from '../src/ui/playerlist.js';
import {homeCardSheet} from '../src/ui/home.js';
import {roomSheet} from '../src/ui/sheets.js';
import {houseRows} from '../src/ui/house.js';

const MPID = n => `media_player.${n}`, BRIDGE = MPID('den_box_tv_bridge'), BOX = MPID('den_box'), ADB = MPID('den_box_adb'), BAR = MPID('den_sound_bar'), BED = MPID('bedroom_speaker'), HALL = MPID('hall_speaker'), SECRET = MPID('hidden_speaker'), GONE = MPID('attic_radio');
const house = (over = {}) => {
  const st = (id, state, name) => [id, {state: over[id] || state, attributes: {friendly_name: name, supported_features: 16385}}];
  return {
    areas: [['den', 'Den'], ['bedroom', 'Bedroom'], ['hall', 'Hall'], ['attic', 'Attic']].map(([area_id, name]) => ({area_id, name})),
    devices: [], floors: [],
    entities: [[BOX, 'den', 'androidtv_remote'], [ADB, 'den', 'androidtv'], [BRIDGE, 'den', 'androidtv_ha_bridge'], [BAR, 'den', 'cast'], [BED, 'bedroom', 'sonos'], [HALL, 'hall', 'sonos'], [GONE, 'attic', 'cast']]
      .map(([entity_id, area_id, platform]) => ({entity_id, area_id, platform})).concat({entity_id: SECRET, area_id: 'hall', platform: 'cast', hidden: true}),
    states: Object.fromEntries([st(BOX, 'on', 'Den Box'), st(ADB, 'idle', 'Den Box ADB'), st(BRIDGE, 'idle', 'Den Box TV Bridge'), st(BAR, 'idle', 'Den Sound Bar'), st(BED, 'paused', 'Bedroom Speaker'), st(HALL, 'playing', 'Hall Speaker'), st(SECRET, 'idle', 'Hidden Speaker'), st(GONE, 'unavailable', 'Attic Radio')]),
  };
};
const model = (p, over) => buildModel(house(over), {addPlayers: p.mediaAdded});
const prof = (room = 'den', over = {}) => normalizeProfile({...defaultProfile('d', room), ...over});
const put = (p, patch) => normalizeProfile({...p, ...patch});
const add = (p, id, on = true, over) => put(p, addPlayer(p, model(p, over), id, on));

test('copies of one device show as one player until a copy is added by hand, and fold back when it is removed', () => {
  let p = prof(), m = model(p);
  assert.equal(m.playerOf[BRIDGE], BOX);
  assert.ok(!m.players.includes(BRIDGE));
  assert.equal(m.mediaAll.length, 8, 'the full list has every one, hidden or offline too');
  p = add(p, BRIDGE); m = model(p);
  assert.deepEqual(p.mediaAdded, [BRIDGE]);
  assert.deepEqual([m.playerOf[BRIDGE], m.playerOf[ADB], m.entities[BRIDGE].copyOf], [BRIDGE, BOX, BOX]);
  assert.deepEqual(m.entities[BOX].duplicates, [ADB]);
  for (const list of [playersOn(p, m), playerOrder(m, p).map(e => e.id), roomPlayersOn(p, m, 'den').map(e => e.id), m.rooms.den.media]) assert.ok(list.includes(BRIDGE) && list.includes(BOX));
  // Only the copy: the player it came from switched off, and it stays off when another copy takes over.
  p = put(p, switchPlayer(p, m, BOX, false));
  assert.ok(!playersOn(p, model(p)).includes(BOX) && playersOn(p, model(p)).includes(BRIDGE));
  const away = model(p, {[BOX]: 'unavailable'});
  assert.ok(away.players.includes(ADB) && !playersOn(p, away).includes(ADB), 'still the one that was switched off');
  assert.ok(playersOn(p, model(p, {[BOX]: 'unavailable', [ADB]: 'unavailable'})).includes(BRIDGE), 'the added copy is its own choice');
  p = add(p, BRIDGE, false);
  assert.deepEqual([p.mediaAdded, model(p).playerOf[BRIDGE]], [[], BOX]);
});

test('switching one on again works whichever copy was switched off', () => {
  let p = prof('den', {hidden: {players: [ADB]}});
  assert.ok(!playersOn(p, model(p)).includes(BOX));
  p = put(p, quickTap(p, model(p), 'item', {sec: 'players', id: BOX}));
  assert.ok(playersOn(p, model(p)).includes(BOX) && !p.hidden.players);
  assert.equal(quickGroups(p, model(p)).find(g => g.key === 'players').items.every(i => i.on), true);
});

test('the full list adds one in a room that is off, one hidden in Home Assistant, and one that is offline', () => {
  let p = prof('den', {roomsOff: ['hall']});
  assert.ok(!listedPlayers(p, model(p)).includes(HALL));
  for (const id of [HALL, SECRET, GONE]) { p = add(p, id); assert.ok(p.mediaAdded.includes(id) && playersOn(p, model(p)).includes(id), id); }
  for (const id of [HALL, SECRET, GONE]) { p = add(p, id, false); assert.ok(!playersOn(p, model(p)).includes(id), id); }
  assert.ok(!listedPlayers(p, model(p)).includes(GONE));
  // One it already shows only needs its switch.
  p = add(prof(), BED, false); assert.deepEqual([p.mediaAdded, p.hidden.players], [[], [BED]]);
  p = add(p, BED); assert.deepEqual([p.mediaAdded, p.hidden.players], [[], undefined]);
});

test('one switched off is gone from the Media page, Home, its picker, the room and Around the house; its place on Home is kept', () => {
  let p = prof('den', {roomPlayers: {den: [BAR, HALL]}}), m = model(p);
  assert.deepEqual(homePlayers({m, p}).ids, [BAR, HALL]);
  assert.match(houseRows({m, p}), /Hall/);
  const off = put(p, switchPlayer(p, m, HALL, false)), ctx = {m, p: off, layout: {name: 'wide'}, hassUrl: x => x, now: new Date()};
  assert.deepEqual(homePlayers(ctx).ids, [BAR]);
  assert.ok(!playerOrder(m, off).some(e => e.id === HALL));
  assert.notEqual(pickPlayer(m, HALL, 'den', off).id, HALL, 'even when it was the one picked');
  assert.ok(!playerPickerSheet(ctx, {mode: 'add'}).includes(HALL));
  assert.ok(!roomSheet(ctx, 'hall').includes(HALL));
  assert.match(houseRows(ctx), /Nothing playing/);
  assert.deepEqual(homePlayers({m, p: put(off, switchPlayer(off, m, HALL, true))}).ids, [BAR, HALL]);
});

test('Home’s players follow the Home room, and each room keeps the ones chosen for it', () => {
  let p = prof('bedroom'); const m = model(p), ids = () => homePlayers({m, p}).ids;
  assert.deepEqual([ids(), homePlayers({m, p}).auto], [[BED], true]);
  p = put(p, homePlayersPatch(p, [BED, HALL]));
  p = put(p, {room: 'den'}); assert.deepEqual([ids(), homePlayers({m, p}).auto], [[BOX], true], 'a room with no choice shows its own player');
  p = put(p, homePlayersPatch(p, [BAR])); assert.deepEqual(ids(), [BAR]);
  p = put(p, {room: 'bedroom'}); assert.deepEqual(ids(), [BED, HALL]);
  p = put(p, {room: 'den'}); assert.deepEqual(ids(), [BAR]);
  p = put(p, homePlayersPatch(p, [])); assert.deepEqual([ids(), homePlayers({m, p}).auto], [[], false], 'none is a choice too');
  p = put(p, homePlayersPatch(p, null)); assert.equal(homePlayers({m, p}).auto, true);
  p = put(p, {room: 'attic'}); assert.deepEqual(ids(), [], 'a room whose only player is offline');
  p = put(p, {room: null}); p = put(p, homePlayersPatch(p, [HALL])); assert.deepEqual(p.roomPlayers[''], [HALL]);
});

test('the list from before 2.7 becomes that of the Home room, in a saved display and in an older file', () => {
  const p = normalizeProfile({...defaultProfile('d', 'den'), homePlayers: [BAR]});
  assert.deepEqual(p.roomPlayers, {den: [BAR]}); assert.ok(!('homePlayers' in p));
  assert.deepEqual(normalizeProfile({...p, homePlayers: [BED]}).roomPlayers, {den: [BAR]}, 'never over a newer choice');
  assert.deepEqual(normalizeProfile({...defaultProfile('d', 'den'), roomPlayers: {'<b>': [BAR], den: 'x', hall: ['light.x', HALL]}, mediaAdded: ['light.x', BRIDGE, BRIDGE]}).roomPlayers, {hall: [HALL]});
  const has = {entity: id => id !== HALL, area: id => id !== 'attic', device: () => true}, file = JSON.parse(exportSettings(prof('den')));
  delete file.settings.roomPlayers; file.settings.homePlayers = [BED];
  assert.deepEqual(planImport(readSettings(JSON.stringify(file)).file, prof('hall'), has).profile.roomPlayers, {den: [BED]});
  const mine = prof('den', {roomPlayers: {den: [BAR, HALL], attic: [GONE], hall: [HALL]}, mediaAdded: [BRIDGE, HALL]}), plan = planImport(readSettings(exportSettings(mine)).file, prof('hall'), has);
  assert.deepEqual([plan.profile.roomPlayers, plan.profile.mediaAdded, plan.missing], [{den: [BAR]}, [BRIDGE], 2]);
});

test('the popups: entity IDs, copies, search, and changing the Home room', () => {
  let p = prof(), m = model(p), ctx = {m, p, layout: {name: 'wide'}};
  const info = playerInfoSheet(ctx, BOX);
  for (const x of [`<code>${BOX}</code>`, `<code>${BRIDGE}</code>`, 'Android TV Remote', 'Open the full list']) assert.ok(info.includes(x), x);
  assert.equal(playerInfoSheet(ctx, MPID('nothing')), '');
  const list = addPlayersSheet(ctx, {});
  for (const id of m.mediaAll.map(x => x.id)) assert.ok(list.includes(`data-id="${id}"`), id);
  assert.ok(list.includes(`<b>${playersOn(p, m).length}</b> of 8`)); assert.equal(list.match(/class="pick sel"/g).length, playersOn(p, m).length, 'ticked is what shows; not one that is offline');
  assert.match(list, /Part of Den Box[\s\S]*Offline/);
  assert.match(addPlayersList(ctx, 'den bridge'), new RegExp(BRIDGE)); assert.ok(!addPlayersList(ctx, 'den bridge').includes(BED)); assert.match(addPlayersList(ctx, 'zzz'), /Nothing matches/);
  p = add(p, BRIDGE); m = model(p); ctx = {m, p, layout: {name: 'wide'}};
  assert.match(playerInfoSheet(ctx, BRIDGE), /Added by hand[\s\S]*Remove from this list/);
  for (const name of ['wide', 'portrait', 'compact', 'mini']) assert.match(homeCardSheet({...ctx, layout: {name}}, 'room'), /home-room-open[\s\S]*Change Home room/);
  assert.doesNotMatch(homeCardSheet(ctx, 'clock'), /home-room-open/);
  assert.match(homeRoomSheet(ctx), /data-v="den"[^>]*aria-pressed="true"/); assert.match(homeRoomSheet(ctx), /data-v="bedroom"[^>]*aria-pressed="false"/);
});

test('a room panel shows its players, busiest first, and folds a long list', () => {
  const p = prof(), ctx = {m: model(p), p, hassUrl: x => x, now: new Date()}, html = roomSheet(ctx, 'den');
  assert.ok(html.indexOf(`np-${BOX}`) > 0 && html.indexOf(`np-${BOX}`) < html.indexOf(`np-${BAR}`)); assert.doesNotMatch(html, /room-players/);
  const big = house(); for (let i = 0; i < 5; i++) { const id = MPID(`radio_${'abcde'[i]}`); big.entities.push({entity_id: id, area_id: 'attic', platform: 'sonos'}); big.states[id] = {state: 'idle', attributes: {friendly_name: `Radio ${'ABCDE'[i]}`}}; }
  const c2 = {...ctx, m: buildModel(big)}; assert.equal(roomSheet(c2, 'attic').match(/data-key="np-/g).length, 3); assert.match(roomSheet(c2, 'attic'), /Show 2 more/);
  assert.equal(roomSheet(c2, 'attic', {showPlayers: true}).match(/data-key="np-/g).length, 5);
});
